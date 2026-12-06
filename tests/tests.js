// 피타고라스 튜터 계산 함수 테스트
// 페이지를 열면 모든 테스트를 실행하고 #summary에 결과를 적습니다.

var TESTS = [];
function test(name, fn) { TESTS.push({ name: name, fn: fn }); }

function eq(actual, expected, msg) {
  var a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg ? msg + ": " : "") + "기대 " + e + " / 실제 " + a);
}

// ---------- 넓이 · 도형 ----------
test("areas_figures", function () {
  eq(Logic.FIGURES.map(function (f) { return Logic.areas(f.a, f.b); }),
     [{ P: 4, Q: 4, R: 8 }, { P: 9, Q: 1, R: 10 }, { P: 9, Q: 4, R: 13 }]);
});

test("shapes_R_is_square_on_hypotenuse", function () {
  var s = Logic.shapes(3, 2);
  eq(s.R, [[0, 0], [3, 2], [1, 5], [-2, 3]]);
  eq(s.box, [[-2, 0], [3, 0], [3, 5], [-2, 5]]);
});

// ---------- AI 답의 신호 ----------
test("parse_signals_strip", function () {
  eq(Logic.parseSignals("잘했어! 이제 왜 그런지 볼까? [[다음단계]]"),
     { text: "잘했어! 이제 왜 그런지 볼까?", next: true, teacher: false });
});

test("parse_signals_middle_and_both", function () {
  var r = Logic.parseSignals("여기까지 잘 왔어.[[선생님]] 선생님을 불러 볼까? [[다음단계]]");
  eq(r.text, "여기까지 잘 왔어. 선생님을 불러 볼까?");
  eq(r.next, true); eq(r.teacher, true);
});

// ---------- 화면 상태 · 대화 길이 ----------
test("status_with_blank_cells", function () {
  var st = Logic.buildStatus({ stage: 1, table: [{ P: "4", Q: "", R: "abc" }, {}, {}], maker: null, arrangement: "" });
  eq(st.indexOf("Q=?") > 0 && st.indexOf("R=?") > 0 && st.indexOf("관찰") > 0, true, st);
});

test("trim_history", function () {
  var h = []; for (var i = 0; i < 25; i++) h.push({ role: i % 2 ? "model" : "user", text: "" + i });
  var t = Logic.trimHistory(h, 20);
  eq(t[0].role, "user"); eq(t.length <= 20, true); eq(t[t.length - 1].text, "24");
});

// ---------- 세 삼각형 배치 설명 ----------
function sc(list) { return list.map(function (p) { return [p[0] * 10, p[1] * 10]; }); }
var RECT = [
  { name: "a배", labels: ["a²", "ab", "ac"], P: sc([[0, 12], [16, 12], [0, 0]]) },
  { name: "b배", labels: ["ab", "b²", "bc"], P: sc([[25, 12], [25, 0], [16, 12]]) },
  { name: "c배", labels: ["ac", "bc", "c²"], P: sc([[16, 12], [0, 0], [25, 0]]) }
];

test("describe_rectangle", function () {
  var d = Logic.describeArrangement(RECT);
  ["맞붙은 변: a배의 ac 변 = c배의 ac 변", "맞붙은 변: b배의 bc 변 = c배의 bc 변",
   "한 점에 모인 각: a배 ○ + b배 ● + c배 직각 (합 180°, 한 직선)",
   "한 점에 모인 각: a배 ● + c배 ○ (합 90°, 직각)"].forEach(function (s) {
    eq(d.indexOf(s) >= 0, true, s + " / " + d);
  });
});

test("describe_empty", function () {
  var apart = RECT.map(function (t, i) { return { name: t.name, labels: t.labels, P: t.P.map(function (p) { return [p[0] + i * 500, p[1]]; }) }; });
  eq(Logic.describeArrangement(apart), "아직 맞붙은 곳이 없음");
});

test("status_has_arrangement", function () {
  var st = Logic.buildStatus({ stage: 3, table: [{}, {}, {}], maker: null, arrangement: "맞붙은 변: X" });
  eq(st.indexOf("배치: 맞붙은 변: X") > 0 && st.indexOf("정당화") > 0, true, st);
});

// ---------- 응답 해석 ----------
test("send_failure_keeps_input", function () {
  var busy = Logic.handleReply({ ok: false, error: "busy" });
  eq(busy.ok, false); eq(busy.reply, "잠깐 생각 중이야, 조금 뒤 다시 보내 줄래?");
  eq(Logic.handleReply(null).ok, false);
  eq(Logic.handleReply({ ok: false, error: "config" }).reply, "선생님이 아직 AI를 연결하지 않았어요.");
});

test("send_success_strips_signals", function () {
  eq(Logic.handleReply({ ok: true, reply: "좋아! [[다음단계]]" }),
     { ok: true, reply: "좋아!", next: true, teacher: false });
});

// ---------- 실행 ----------
(function run() {
  var pass = 0, fails = 0, list = document.getElementById("results");
  TESTS.forEach(function (t) {
    var li = document.createElement("li");
    try { t.fn(); pass++; li.className = "pass"; li.textContent = "통과 " + t.name; }
    catch (err) { fails++; li.className = "fail"; li.textContent = "실패 " + t.name + " — " + err.message; }
    list.appendChild(li);
  });
  var s = document.getElementById("summary");
  s.textContent = "통과 " + pass + " / 실패 " + fails;
  s.setAttribute("data-fails", String(fails));
  window.TEST_FAILS = fails;
})();
