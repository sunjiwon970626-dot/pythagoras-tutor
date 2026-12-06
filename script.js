// 피타고라스와 함께 찾는 정리 — 학생 화면
(function () {
  var NS = "http://www.w3.org/2000/svg";
  function $(id) { return document.getElementById(id); }

  // 화면 상태 (AI에게 함께 보냄)
  var state = { stage: 1, table: [{}, {}, {}], maker: null, arrangement: "" };
  Object.keys(Logic.PREFILLED).forEach(function (i) {
    var pre = Logic.PREFILLED[i];
    Object.keys(pre).forEach(function (k) { state.table[i][k] = String(pre[k]); });
  });

  // ---------- SVG 도우미 ----------
  function el(parent, tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    parent.appendChild(e);
    return e;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  // ---------- 모눈 위 직각삼각형과 세 정사각형 ----------
  var FIG_BOUNDS = { minX: -3, maxX: 5, minY: -4, maxY: 6 };
  function drawGrid(svg, a, b, showBox, bounds) {
    var s = 16, W = bounds.maxX - bounds.minX, H = bounds.maxY - bounds.minY;
    clear(svg);
    svg.setAttribute("viewBox", "0 0 " + (W * s) + " " + (H * s));
    function pts(list) { return list.map(function (p) { return ((p[0] - bounds.minX) * s) + "," + ((bounds.maxY - p[1]) * s); }).join(" "); }
    function lab(p, t, dx, dy) {
      el(svg, "text", { x: (p[0] - bounds.minX) * s + dx, y: (bounds.maxY - p[1]) * s + dy, "font-size": 12, "font-style": "italic", "font-family": "Times New Roman, serif" }, t);
    }
    for (var i = 0; i <= W; i++) el(svg, "line", { x1: i * s, y1: 0, x2: i * s, y2: H * s, stroke: "#dde3ea", "stroke-width": 1 });
    for (var j = 0; j <= H; j++) el(svg, "line", { x1: 0, y1: j * s, x2: W * s, y2: j * s, stroke: "#dde3ea", "stroke-width": 1 });
    var sh = Logic.shapes(a, b);
    if (showBox) el(svg, "polygon", { points: pts(sh.box), fill: "none", stroke: "#5b8fc7", "stroke-dasharray": "4 3", "stroke-width": 1.5 });
    el(svg, "polygon", { points: pts(sh.P), fill: "#f4c7cf", stroke: "#d9788a" });
    el(svg, "polygon", { points: pts(sh.Q), fill: "#fbd9ae", stroke: "#e39a45" });
    el(svg, "polygon", { points: pts(sh.R), fill: "#bcd6f0", stroke: "#5b8fc7", "fill-opacity": 0.85 });
    el(svg, "polygon", { points: pts([sh.B, sh.C, sh.A]), fill: "#fff", stroke: "#333", "stroke-width": 1.5 });
    // C의 직각 표시
    var c = sh.C, m = 0.35;
    el(svg, "polyline", { points: pts([[c[0] - m, c[1]], [c[0] - m, c[1] + m], [c[0], c[1] + m]]), fill: "none", stroke: "#333", "stroke-width": 1 });
    lab([a / 2, -a / 2], "P", -4, 4); lab([a + b / 2, b / 2], "Q", -4, 4); lab([(a - b) / 2, (a + b) / 2], "R", -4, 4);
    lab(sh.B, "B", -11, 12); lab(sh.C, "C", 3, 13); lab(sh.A, "A", 3, -3);
  }

  var showBox1 = false, showBox2 = false;
  function drawFigures() {
    Logic.FIGURES.forEach(function (f, i) { drawGrid($("fig" + (i + 1)), f.a, f.b, showBox1, FIG_BOUNDS); });
  }
  var maker = { a: 4, b: 3 };
  function drawMaker() {
    $("makerA").textContent = maker.a; $("makerB").textContent = maker.b;
    drawGrid($("makerFig"), maker.a, maker.b, showBox2,
      { minX: -maker.b - 1, maxX: maker.a + maker.b + 1, minY: -maker.a - 1, maxY: maker.a + maker.b + 1 });
  }

  // ---------- 넓이 표 ----------
  function buildTable() {
    var body = $("areaRows");
    for (var i = 0; i < 3; i++) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<th>[그림 " + (i + 1) + "]</th>";
      ["P", "Q", "R"].forEach(function (k) {
        var td = document.createElement("td"), pre = Logic.PREFILLED[i] && Logic.PREFILLED[i][k];
        if (pre != null) {
          td.innerHTML = '<span class="fixed">' + pre + "</span>";
        } else {
          var inp = document.createElement("input");
          inp.inputMode = "numeric"; inp.setAttribute("aria-label", "[그림 " + (i + 1) + "] " + k + "의 넓이");
          (function (row) { inp.addEventListener("input", function () { state.table[row][k] = inp.value; }); })(i);
          td.appendChild(inp);
        }
        tr.appendChild(td);
      });
      body.appendChild(tr);
    }
  }

  // ---------- 정당화: 세 삼각형 직접 조작 (승인된 preview-manipulate.html) ----------
  // 표시 약속: 직각 □, a와 c 사이의 각 ○, b와 c 사이의 각 ●, 변 길이는 바깥쪽 점선 호. a:b = 4:3
  function unit(V, P) { var dx = P[0] - V[0], dy = P[1] - V[1], d = Math.hypot(dx, dy); return [dx / d, dy / d]; }
  function rightMark(g, V, P1, P2) {
    var s = 8, a = unit(V, P1), b = unit(V, P2);
    el(g, "polyline", { points: [V[0] + a[0] * s, V[1] + a[1] * s, V[0] + (a[0] + b[0]) * s, V[1] + (a[1] + b[1]) * s, V[0] + b[0] * s, V[1] + b[1] * s].join(","), fill: "none", stroke: "#222", "stroke-width": 1 });
  }
  function angleMark(g, V, P1, P2, open) {
    var a = unit(V, P1), b = unit(V, P2), m = [a[0] + b[0], a[1] + b[1]], d = Math.hypot(m[0], m[1]);
    var half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
    var dist = Math.max(13, 6.5 / Math.sin(half));
    el(g, "circle", { cx: V[0] + m[0] / d * dist, cy: V[1] + m[1] / d * dist, r: 3, fill: open ? "#fff" : "#222", stroke: "#222", "stroke-width": 1 });
  }
  function dim(g, P1, P2, Opp, label, bulge) {
    var mx = (P1[0] + P2[0]) / 2, my = (P1[1] + P2[1]) / 2;
    var dx = P2[0] - P1[0], dy = P2[1] - P1[1], d = Math.hypot(dx, dy);
    var nx = -dy / d, ny = dx / d;
    if ((Opp[0] - mx) * nx + (Opp[1] - my) * ny > 0) { nx = -nx; ny = -ny; }
    el(g, "path", { d: "M" + P1[0] + " " + P1[1] + " Q" + (mx + nx * bulge * 2) + " " + (my + ny * bulge * 2) + " " + P2[0] + " " + P2[1], fill: "none", stroke: "#666", "stroke-width": 1, "stroke-dasharray": "4 3" });
    el(g, "text", { x: mx + nx * (bulge + 9), y: my + ny * (bulge + 9) + 5, "font-size": 15, "font-style": "italic", "font-family": "Times New Roman, serif", "text-anchor": "middle" }, label);
  }
  // 꼭짓점 [직각 R, ○ O, ● D]
  function drawTri(g, P, fill, strokeW) {
    el(g, "polygon", { points: P.map(function (p) { return p.join(","); }).join(" "), fill: fill, stroke: "#222", "stroke-width": strokeW, "stroke-linejoin": "round" });
    rightMark(g, P[0], P[1], P[2]);
    angleMark(g, P[1], P[0], P[2], true);
    angleMark(g, P[2], P[0], P[1], false);
  }
  // 라벨 [R–O, R–D, O–D]; skip[k]가 참이면 그 변의 길이 표시는 그리지 않음
  function drawDims(g, P, labels, skip, bulge) {
    if (!skip[0]) dim(g, P[0], P[1], P[2], labels[0], bulge);
    if (!skip[1]) dim(g, P[0], P[2], P[1], labels[1], bulge);
    if (!skip[2]) dim(g, P[1], P[2], P[0], labels[2], bulge);
  }

  var K = 8, BOARD_W = 700, BOARD_H = 470;   // 한 단위 = 8px, a=4, b=3, c=5
  function makeTri(name, scale, fill, labels, x, y) {
    var w = 4 * scale * K, h = 3 * scale * K, cx = 2 * w / 3, cy = 2 * h / 3;
    return { name: name, fill: fill, labels: labels, local: [[w - cx, h - cy], [-cx, h - cy], [w - cx, -cy]], x: x, y: y, rot: 0, flip: false };
  }
  var tris = [], selected = null, drag = null;
  function resetBoard() {
    tris = [
      makeTri("a배", 4, "#f6cdd5", ["a²", "ab", "ac"], 140, 140),
      makeTri("b배", 3, "#c3d9ef", ["ab", "b²", "bc"], 380, 110),
      makeTri("c배", 5, "#fbdcb4", ["ac", "bc", "c²"], 500, 330)
    ];
    selected = null;
  }
  function world(t) {
    var c = Math.cos(t.rot), s = Math.sin(t.rot);
    return t.local.map(function (p) {
      var px = t.flip ? -p[0] : p[0], py = p[1];
      return [t.x + px * c - py * s, t.y + px * s + py * c];
    });
  }
  function handlePos(t) {
    var r = Math.max.apply(null, t.local.map(function (p) { return Math.hypot(p[0], p[1]); })) + 22;
    return [t.x + Math.sin(t.rot) * r, t.y - Math.cos(t.rot) * r];
  }
  function near2(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) < 2; }

  function renderBoard() {
    var board = $("board");
    clear(board);
    var order = tris.filter(function (t) { return t !== selected; });
    if (selected) order.push(selected);
    // 맞붙은 변: 변 i(꼭짓점 i–i+1) → 라벨 번호 [0, 2, 1][i]
    var W = tris.map(world), glued = tris.map(function () { return false; }), skip = tris.map(function () { return []; });
    for (var u = 0; u < 3; u++) for (var v = u + 1; v < 3; v++) for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var p1 = W[u][i], p2 = W[u][(i + 1) % 3], q1 = W[v][j], q2 = W[v][(j + 1) % 3];
      if ((near2(p1, q1) && near2(p2, q2)) || (near2(p1, q2) && near2(p2, q1))) {
        glued[u] = glued[v] = true;
        skip[v][[0, 2, 1][j]] = true;   // 길이 표시는 한쪽에서만
      }
    }
    order.forEach(function (t) { drawTri(el(board, "g", {}), W[tris.indexOf(t)], t.fill, t === selected ? 2.6 : 1.8); });
    // 길이 표시와 이름은 모든 삼각형 위에
    order.forEach(function (t) {
      var n = tris.indexOf(t), g = el(board, "g", {});
      drawDims(g, W[n], t.labels, skip[n], 6);
      if (!glued[n]) {
        var maxY = Math.max(W[n][0][1], W[n][1][1], W[n][2][1]);
        el(g, "text", { x: t.x, y: maxY + 34, "font-size": 15, "font-weight": 700, fill: "#2f5d62", "text-anchor": "middle" }, t.name);
      }
    });
    if (selected) {
      var h = handlePos(selected);
      el(board, "line", { x1: selected.x, y1: selected.y, x2: h[0], y2: h[1], stroke: "#2f5d62", "stroke-width": 1.5, "stroke-dasharray": "3 3" });
      el(board, "circle", { cx: h[0], cy: h[1], r: 13, fill: "#2f5d62", stroke: "#fff", "stroke-width": 2 });
      el(board, "text", { x: h[0], y: h[1] + 5, "font-size": 15, fill: "#fff", "text-anchor": "middle" }, "⟳");
    }
    $("flipBtn").disabled = !selected;
    $("selHint").textContent = selected ? selected.name + " 삼각형을 골랐어요. 끌어서 옮기고, 동그라미 손잡이로 돌려 보세요." : "삼각형을 눌러 고르세요.";
  }
  function updateArrangement() {
    var moved = tris.some(function (t) { return t.rot !== 0 || t.flip; }) || tris.some(function (t, i) { return t.x !== [140, 380, 500][i] || t.y !== [140, 110, 330][i]; });
    state.arrangement = moved ? Logic.describeArrangement(tris.map(function (t) { return { name: t.name, labels: t.labels, P: world(t) }; })) : "";
  }

  // 자석: 같은 길이의 변끼리 가까우면 딱 맞게, 아니면 꼭짓점끼리
  function snap(t) {
    var P = world(t), best = null;
    tris.forEach(function (o) {
      if (o === t) return;
      var Q = world(o);
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
        var p1 = P[i], p2 = P[(i + 1) % 3], q1 = Q[j], q2 = Q[(j + 1) % 3];
        if (Math.abs(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) - Math.hypot(q2[0] - q1[0], q2[1] - q1[1])) > 1) continue;
        [[q1, q2], [q2, q1]].forEach(function (qq) {
          var a = qq[0], b = qq[1];
          var dRot = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
          dRot = Math.atan2(Math.sin(dRot), Math.cos(dRot));
          var dist = Math.hypot((p1[0] + p2[0]) / 2 - (a[0] + b[0]) / 2, (p1[1] + p2[1]) / 2 - (a[1] + b[1]) / 2);
          if (Math.abs(dRot) < 0.45 && dist < 40) {
            var score = dist + Math.abs(dRot) * 60;
            if (!best || score < best.score) best = { score: score, dRot: dRot, i: i, a: a };
          }
        });
      }
    });
    if (best) {
      t.rot += best.dRot;
      var p = world(t)[best.i];
      t.x += best.a[0] - p[0]; t.y += best.a[1] - p[1];
      return;
    }
    var bestV = null;
    tris.forEach(function (o) {
      if (o === t) return;
      world(o).forEach(function (qv) {
        P.forEach(function (pv) {
          var d = Math.hypot(pv[0] - qv[0], pv[1] - qv[1]);
          if (d < 16 && (!bestV || d < bestV.d)) bestV = { d: d, dx: qv[0] - pv[0], dy: qv[1] - pv[1] };
        });
      });
    });
    if (bestV) { t.x += bestV.dx; t.y += bestV.dy; }
  }

  function setupBoard() {
    var o = $("origTri");
    drawTri(o, [[96, 72], [24, 72], [96, 18]], "#d4d0ea", 1.8);
    drawDims(o, [[96, 72], [24, 72], [96, 18]], ["a", "b", "c"], [], 6);

    var board = $("board");
    function svgPoint(e) {
      var pt = board.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(board.getScreenCTM().inverse()); return [p.x, p.y];
    }
    function inside(P, q) {
      function side(a, b) { return (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); }
      var d1 = side(P[0], P[1]), d2 = side(P[1], P[2]), d3 = side(P[2], P[0]);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    }
    board.addEventListener("pointerdown", function (e) {
      var q = svgPoint(e);
      if (selected) {
        var h = handlePos(selected);
        if (Math.hypot(q[0] - h[0], q[1] - h[1]) < 22) {
          drag = { mode: "rotate", t: selected, offset: Math.atan2(q[1] - selected.y, q[0] - selected.x) - selected.rot };
          board.setPointerCapture(e.pointerId); return;
        }
      }
      var order = tris.filter(function (t) { return t !== selected; }), hit = null;
      if (selected) order.push(selected);
      for (var i = order.length - 1; i >= 0; i--) if (inside(world(order[i]), q)) { hit = order[i]; break; }
      selected = hit;
      if (hit) { drag = { mode: "move", t: hit, dx: q[0] - hit.x, dy: q[1] - hit.y }; board.setPointerCapture(e.pointerId); }
      renderBoard();
    });
    board.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var q = svgPoint(e), t = drag.t;
      if (drag.mode === "move") { t.x = Math.max(0, Math.min(BOARD_W, q[0] - drag.dx)); t.y = Math.max(0, Math.min(BOARD_H, q[1] - drag.dy)); }
      else t.rot = Math.atan2(q[1] - t.y, q[0] - t.x) - drag.offset;
      renderBoard();
    });
    function endDrag() { if (!drag) return; snap(drag.t); drag = null; updateArrangement(); renderBoard(); }
    board.addEventListener("pointerup", endDrag);
    board.addEventListener("pointercancel", endDrag);
    $("flipBtn").addEventListener("click", function () { if (selected) { selected.flip = !selected.flip; snap(selected); updateArrangement(); renderBoard(); } });
    $("resetBtn").addEventListener("click", function () { resetBoard(); updateArrangement(); renderBoard(); });
    resetBoard(); renderBoard();
  }

  // ---------- 단계 ----------
  var GREETINGS = {
    1: "안녕! 나는 피타고라스야. 모눈종이 위에 정사각형 P, Q, R이 보이지? 칸을 세어서 넓이를 구해 표를 채워 보렴. 막히면 언제든 말해 줘.",
    2: "표에서 세 넓이 사이에 어떤 관계가 보이니? 네 말로 먼저 이야기해 줄래? 직각삼각형을 직접 만들어서 확인해 봐도 좋아.",
    3: "찾은 규칙이 정말 모든 직각삼각형에서 성립할까? 세 삼각형을 이리저리 붙여서 도형을 만들어 보고, 그 도형으로 왜 그런지 네 생각을 말해 줘."
  };
  var greeted = {};
  function setStage(n) {
    state.stage = n;
    document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.stage) === n); });
    for (var i = 1; i <= 3; i++) $("stage" + i).hidden = i !== n;
    var next = $("nextBtn");
    next.hidden = n >= 3;
    next.textContent = n === 1 ? "다음 단계: 발견 →" : "다음 단계: 정당화 →";
    highlightNext(false);
    if (n === 2 && !state.maker) drawMaker();
    if (!greeted[n]) { greeted[n] = true; addModel(GREETINGS[n]); }
  }
  function highlightNext(on) { $("nextBtn").classList.toggle("glow", !!on && state.stage < 3); }

  // ---------- 힌트 창구 ----------
  var history = [];   // AI에게 보내는 대화 {role: "user"|"model", text}
  function bubble(cls, text) {
    var d = document.createElement("div");
    d.className = "msg " + cls; d.textContent = text;
    $("chat").appendChild(d);
    $("chat").scrollTop = $("chat").scrollHeight;
    return d;
  }
  function addModel(text) {
    bubble("ai", text);
    var last = history[history.length - 1];
    if (last && last.role === "model") last.text += "\n" + text;
    else history.push({ role: "model", text: text });
  }

  var sending = false;
  function setSending(on) {
    sending = on;
    $("sendBtn").disabled = on; $("input").readOnly = on;
  }
  function send() {
    var text = $("input").value.trim();
    if (!text || sending) return;
    setSending(true);
    var mine = bubble("me", text), wait = bubble("ai wait", "…");
    var userMsg = { role: "user", text: text + "\n" + Logic.buildStatus(state) };
    function done(data) {
      wait.remove();
      var r = Logic.handleReply(data);
      if (r.ok) {
        history.push(userMsg);
        addModel(r.reply);
        $("input").value = "";
        if (r.next) highlightNext(true);
        if (r.teacher) $("teacherCall").hidden = false;
      } else {
        mine.remove();
        bubble("ai err", r.reply);
      }
      setSending(false);
    }
    var url = window.TUTOR_CONFIG && TUTOR_CONFIG.scriptUrl;
    if (!url) { done({ ok: false, error: "config" }); return; }
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ history: Logic.trimHistory(history.concat([userMsg]), 20) })
    }).then(function (res) { return res.json(); })
      .then(done)
      .catch(function () { done(null); });
  }

  // ---------- 캐릭터 ----------
  function drawCharacter() {
    var s = $("pyth");
    el(s, "circle", { cx: 32, cy: 32, r: 31, fill: "#cfe3df" });
    el(s, "circle", { cx: 32, cy: 27, r: 14, fill: "#f6d6b8" });
    el(s, "path", { d: "M18 26c0-12 28-12 28 0c-3-6-8-8-14-8s-11 2-14 8z", fill: "#e9e4da" });
    el(s, "path", { d: "M18 28c0 20 28 20 28 0c-3 4-6 5-14 5s-11-1-14-5z", fill: "#f4f1ea", stroke: "#d6d0c4" });
    el(s, "circle", { cx: 27, cy: 26, r: 1.7, fill: "#333" }); el(s, "circle", { cx: 37, cy: 26, r: 1.7, fill: "#333" });
    el(s, "path", { d: "M28 33q4 2 8 0", stroke: "#8a6d5a", "stroke-width": 1.5, fill: "none" });
    el(s, "path", { d: "M17 20q15-10 30 0", stroke: "#6aa36a", "stroke-width": 3, fill: "none", "stroke-linecap": "round" });
    el(s, "path", { d: "M12 62c3-10 37-10 40 0", fill: "#3e7c8a" });
  }

  // ---------- 시작 ----------
  function init() {
    drawCharacter();
    buildTable();
    drawFigures();
    setupBoard();

    document.querySelectorAll(".tabs button").forEach(function (b) {
      b.addEventListener("click", function () { setStage(Number(b.dataset.stage)); });
    });
    $("nextBtn").addEventListener("click", function () { if (state.stage < 3) setStage(state.stage + 1); });
    $("boxToggle1").addEventListener("click", function () {
      showBox1 = !showBox1; this.classList.toggle("on", showBox1); drawFigures();
    });
    $("boxToggle2").addEventListener("click", function () {
      showBox2 = !showBox2; this.classList.toggle("on", showBox2); drawMaker();
    });
    document.querySelectorAll(".btn.step").forEach(function (b) {
      b.addEventListener("click", function () {
        var side = b.dataset.side;
        maker[side] = Math.min(6, Math.max(1, maker[side] + Number(b.dataset.d)));
        state.maker = { a: maker.a, b: maker.b };
        drawMaker();
      });
    });
    $("callClose").addEventListener("click", function () { $("teacherCall").hidden = true; });
    $("composer").addEventListener("submit", function (e) { e.preventDefault(); send(); });
    $("input").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
    });
    setStage(1);
  }
  init();
})();
