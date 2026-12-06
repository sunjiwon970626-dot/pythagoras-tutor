// 피타고라스 튜터 계산 함수 (화면과 테스트가 함께 씀). 전역 Logic
var Logic = (function () {
  var FIGURES = [{ a: 2, b: 2 }, { a: 3, b: 1 }, { a: 3, b: 2 }];   // 교과서 218쪽 [그림 1~3]의 BC, CA
  var PREFILLED = { 0: { P: 4 }, 1: { Q: 1 }, 2: { R: 13 } };        // 교과서 표에 미리 적힌 칸
  var STAGE_NAMES = ["관찰", "발견", "정당화"];
  var SIGNAL_NEXT = "[[다음단계]]", SIGNAL_TEACHER = "[[선생님]]";

  // 모눈 단위 좌표, y는 위쪽. B=(0,0), C=(a,0), A=(a,b)
  function shapes(a, b) {
    return {
      B: [0, 0], C: [a, 0], A: [a, b],
      P: [[0, 0], [a, 0], [a, -a], [0, -a]],
      Q: [[a, 0], [a + b, 0], [a + b, b], [a, b]],
      R: [[0, 0], [a, b], [a - b, b + a], [-b, a]],
      box: [[-b, 0], [a, 0], [a, a + b], [-b, a + b]]
    };
  }

  function areas(a, b) { return { P: a * a, Q: b * b, R: a * a + b * b }; }

  function parseSignals(text) {
    var s = String(text == null ? "" : text);
    var next = s.indexOf(SIGNAL_NEXT) >= 0, teacher = s.indexOf(SIGNAL_TEACHER) >= 0;
    s = s.split(SIGNAL_NEXT).join(" ").split(SIGNAL_TEACHER).join(" ");
    s = s.replace(/[ \t]+/g, " ").replace(/ +([.,!?])/g, "$1").replace(/ *\n */g, "\n").trim();
    return { text: s, next: next, teacher: teacher };
  }

  function cell(v) {
    var s = String(v == null ? "" : v).trim();
    return /^\d+(\.\d+)?$/.test(s) ? s : "?";
  }

  // AI에게 함께 보내는 화면 상태 한 줄
  function buildStatus(st) {
    var parts = ["(화면 상태) 단계: " + (STAGE_NAMES[st.stage - 1] || "?")];
    var rows = (st.table || []).map(function (r, i) {
      r = r || {};
      return "그림" + (i + 1) + " P=" + cell(r.P) + " Q=" + cell(r.Q) + " R=" + cell(r.R);
    });
    parts.push("표: " + rows.join(", "));
    parts.push("직접 만들기: " + (st.maker ? "BC=" + st.maker.a + "칸, CA=" + st.maker.b + "칸" : "아직 안 함"));
    parts.push("배치: " + (st.arrangement || "아직 안 움직임"));
    return parts.join(" / ");
  }

  function trimHistory(history, max) {
    var t = history.slice(-max);
    while (t.length && t[0].role !== "user") t = t.slice(1);
    return t;
  }

  // ---------- 세 삼각형 배치 설명 (AI에게 보냄) ----------
  // 꼭짓점 순서 [직각 R, ○ O, ● D]. a:b = 4:3 이라 ○ ≈ 36.87°, ● ≈ 53.13°
  var ANGLE_NAMES = ["직각", "○", "●"];
  var ANGLE_DEG = [90, Math.atan2(3, 4) * 180 / Math.PI, Math.atan2(4, 3) * 180 / Math.PI];
  // 변 i는 꼭짓점 i–(i+1): 변 0 = R–O(labels[0]), 변 1 = O–D(labels[2]), 변 2 = D–R(labels[1])
  var EDGE_LABEL = [0, 2, 1];
  function near(p, q) { return Math.abs(p[0] - q[0]) < 2 && Math.abs(p[1] - q[1]) < 2; }

  function describeArrangement(items) {
    var lines = [], n = items.length;
    for (var u = 0; u < n; u++) for (var v = u + 1; v < n; v++) for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var p1 = items[u].P[i], p2 = items[u].P[(i + 1) % 3], q1 = items[v].P[j], q2 = items[v].P[(j + 1) % 3];
      if ((near(p1, q1) && near(p2, q2)) || (near(p1, q2) && near(p2, q1)))
        lines.push("맞붙은 변: " + items[u].name + "의 " + items[u].labels[EDGE_LABEL[i]] + " 변 = " + items[v].name + "의 " + items[v].labels[EDGE_LABEL[j]] + " 변");
    }
    var used = {};
    for (var a = 0; a < n; a++) for (var k = 0; k < 3; k++) {
      if (used[a + ":" + k]) continue;
      var group = [[a, k]];
      for (var b = a + 1; b < n; b++) for (var m = 0; m < 3; m++) if (near(items[a].P[k], items[b].P[m])) group.push([b, m]);
      if (group.length < 2) continue;
      var sum = 0;
      var names = group.map(function (g) { used[g[0] + ":" + g[1]] = true; sum += ANGLE_DEG[g[1]]; return items[g[0]].name + " " + ANGLE_NAMES[g[1]]; });
      var s = Math.round(sum);
      lines.push("한 점에 모인 각: " + names.join(" + ") + " (합 " + s + "°" + (s === 180 ? ", 한 직선" : s === 90 ? ", 직각" : s === 360 ? ", 한 바퀴" : "") + ")");
    }
    return lines.length ? lines.join("\n") : "아직 맞붙은 곳이 없음";
  }

  var ERROR_TEXT = {
    busy: "잠깐 생각 중이야, 조금 뒤 다시 보내 줄래?",
    config: "선생님이 아직 AI를 연결하지 않았어요.",
    other: "앗, 연결이 잠깐 끊겼어. 조금 뒤 다시 보내 줄래?"
  };

  // Apps Script 응답 해석. data가 null이면 네트워크 실패
  function handleReply(data) {
    if (!data || !data.ok) {
      var kind = data && ERROR_TEXT[data.error] ? data.error : (data ? "other" : "busy");
      return { ok: false, reply: ERROR_TEXT[kind], next: false, teacher: false };
    }
    var p = parseSignals(data.reply);
    return { ok: true, reply: p.text, next: p.next, teacher: p.teacher };
  }

  return {
    FIGURES: FIGURES, PREFILLED: PREFILLED, STAGE_NAMES: STAGE_NAMES,
    shapes: shapes, areas: areas, parseSignals: parseSignals,
    buildStatus: buildStatus, trimHistory: trimHistory, handleReply: handleReply,
    ANGLE_NAMES: ANGLE_NAMES, describeArrangement: describeArrangement
  };
})();
