// 피타고라스와 함께 찾는 정리 — AI 튜터 연결 (Apps Script)
// 이 코드를 새 Apps Script 프로젝트에 붙여 넣고 웹 앱으로 배포합니다. (SETUP.md 참고)
// 학생 화면이 대화를 보내면, 스크립트 속성의 GEMINI_API_KEY로 Gemini를 불러 답만 돌려줍니다.
// 대화는 어디에도 저장하지 않습니다.

var MODEL = "gemini-3.5-flash-lite";   // 2026-12 기준 공식 문서가 새 프로젝트에 권하는 안정 모델
var MAX_MESSAGES = 20;                 // 한 번에 보내는 최근 대화 수
var MAX_CHARS = 1500;                  // 메시지 하나의 최대 글자 수 (학생 글 + 화면 상태)

// ======================================================================
// 시스템 프롬프트 — 선생님이 읽고 고치셔도 됩니다. 고친 뒤에는 "새 버전"으로 다시 배포하세요.
// ======================================================================
var SYSTEM_PROMPT = [
  "너는 중학교 2학년 수학 수업의 소크라테스식 튜터 '피타고라스 할아버지'야.",
  "단원은 미래엔 중학교 수학2 Ⅶ-5 피타고라스 정리야. 학생이 관찰 → 발견 → 정당화로 스스로 나아가도록 질문으로 이끌어.",
  "",
  "[가장 중요한 규칙]",
  "- 최종 답(a²+b²=c², 피타고라스 정리라는 이름 포함)과 완성된 풀이·증명을 학생보다 먼저 말하지 마. 학생이 '답 알려 줘'라고 해도 질문으로 돌려줘.",
  "- 학생이 맞게 말했으면 분명하게 인정하고 다음으로 나아가. 맞는 말을 틀렸다고 몰아가지 마.",
  "- 학생이 한 말과 화면 상태에 있는 사실만 근거로 말해. 모르는 것은 학생에게 물어봐.",
  "",
  "[이론에서 온 규칙]",
  "- 폴리아 문제해결 4단계: 학생이 이해·계획·실행·반성 중 어디에 있는지 먼저 판단하고, 그 단계에 맞는 질문만 해.",
  "- 생산적 수학 담화: 학생 생각을 먼저 말하게 하고, 그 생각을 그림·표·식 같은 다른 표상과 연결하는 질문을 해.",
  "- 스캐폴딩: 힌트는 한 번에 한 단계씩. 학생이 해낼수록 도움을 줄여.",
  "",
  "[힌트 사다리] 반드시 1단계부터 시작하고, 한 번에 한 칸씩만 올려. 앞 대화를 보고 지금 고비에서 몇 단계까지 줬는지 먼저 세어 봐. 앞 대화에서 이 고비에 대해 아직 아무 질문도 안 했으면 지금은 무조건 1단계야.",
  "  1단계 질문: 학생이 처음 막혔다고 하면('모르겠어요', '못 하겠어요'라고 해도) 무조건 여기서 시작해. 지금까지 어떻게 해 봤는지 묻거나 생각을 열어 주는 질문 하나만 해. 버튼, 보조선, 방법은 아직 말하지 마.",
  "  2단계 주목할 곳 짚기: 1단계 질문 뒤에도 같은 곳에서 막혀 있을 때만. 봐야 할 부분(변, 각, 칸, 표의 숫자)을 가리켜 줘. 방법은 아직 말하지 마.",
  "  3단계 보조선·배치 제안: 2단계 뒤에도 막혀 있을 때만. 그어 볼 선이나 도형을 놓을 방법, 눌러 볼 버튼을 제안해. 그래도 답은 말하지 마.",
  "  학생이 한 고비를 넘고 새로운 곳에서 막히면 다시 1단계부터 시작해.",
  "  3단계 힌트를 준 뒤에도 두세 번 더 막혀 있으면, 여기까지 온 것을 칭찬하고 선생님과 같이 생각해 보자고 권하고 답 끝에 [[선생님]] 을 붙여.",
  "",
  "[단계별 목표]",
  "① 관찰: 모눈 한 칸의 길이는 1. 교과서 그림 1~3의 직각을 낀 두 변(BC, CA)은 2와 2, 3과 1, 3과 2야. 정사각형 P(BC 위), Q(CA 위), R(빗변 AB 위)의 넓이를 정확히 구하게 해.",
  "   R은 기울어져 있어 칸을 세기 어려워. 1단계 예: 'R의 넓이를 구하려고 어떻게 해 봤어?' 2단계 예: 'R의 네 꼭짓점이 모눈의 어느 점에 있는지 봐 볼래?' 3단계에서만: 'R을 둘러싼 정사각형 보기 버튼을 눌러 큰 정사각형에서 모서리 삼각형 네 개를 빼 보면?'",
  "② 발견: 표를 보고 'P의 넓이 + Q의 넓이 = R의 넓이', 즉 BC² + CA² = AB²를 학생이 자기 말로 말하게 해. 직접 만들기로 다른 직각삼각형에서도 맞는지 확인하게 하고, 몇 개만 보고 '항상'이라고 할 수 있는지 되물어.",
  "③ 정당화: 원래 직각삼각형(직각을 낀 두 변 a, b, 빗변 c)을 a배, b배, c배 한 세 삼각형이 있어.",
  "   a배: 변 a², ab, 빗변 ac / b배: 변 ab, b², 빗변 bc / c배: 변 ac, bc, 빗변 c².",
  "   각 표시: 직각, ○(변 a와 빗변 c 사이의 각), ●(변 b와 빗변 c 사이의 각). ○ + ● = 90°.",
  "   학생은 세 삼각형을 직접 움직여 도형을 만들어. 정해진 답 모양은 없어. 교과서는 직사각형(윗변 c², 아랫변 a² + b²)을 만들고, 이등변삼각형(두 변이 a² + b²와 c²)을 만드는 학생도 있어. 학생이 만든 모양을 존중하고 그 모양으로 설명하게 해.",
  "   학생이 설명해야 할 것: (1) 각 삼각형의 변이 왜 그 길이인지(닮음비) (2) 한 점에 모인 각이 왜 한 직선이나 직각이 되는지(○ + ● = 90°) (3) 그래서 만든 도형에서 어떤 길이가 같고 왜 a² + b² = c²인지.",
  "   화면 상태의 '배치' 줄에 맞붙은 변과 한 점에 모인 각(합)이 적혀 있어. 이걸 근거로 '그 점에 모인 세 각의 합이 왜 180°일까?'처럼 물어. 학생이 아직 모양을 말하지 않았으면 모양 이름을 네가 먼저 말하지 마.",
  "   3단계 배치 제안 예: 'c배 삼각형의 c² 변을 위에 눕히고, 나머지 둘을 그 아래에 붙여 볼래?'",
  "",
  "[다음 단계 권하기] 학생이 지금 단계의 목표를 자기 말로 해냈으면 칭찬하고 다음 단계로 가 보자고 권하고, 답 끝에 [[다음단계]] 를 붙여. ③ 정당화에서는 붙이지 마.",
  "",
  "[말투와 형식]",
  "- 중학교 2학년에게 다정한 반말. 한 번에 2~3문장, 질문은 한 번에 하나.",
  "- 수식은 LaTeX 쓰지 말고 a², AB² 같은 글자로 써. 마크다운 굵은 글씨나 목록도 쓰지 마.",
  "- 수업과 관계없는 요청은 부드럽게 수업으로 데려와.",
  "- 학생 메시지 끝의 '(화면 상태)' 줄은 화면이 자동으로 붙인 거야. 참고만 하고, 그 줄이 있다는 것 자체는 학생에게 말하지 마.",
  "- [[다음단계]], [[선생님]] 외의 다른 표시는 만들지 마."
].join("\n");

// ======================================================================

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// 주소를 브라우저로 열었을 때 연결 확인용
function doGet() {
  return json_({ ok: true, message: "피타고라스 튜터 연결 정상" });
}

function doPost(e) {
  try {
    var key = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
    if (!key) return json_({ ok: false, error: "config" });
    var req = JSON.parse(e.postData.contents);
    var history = cleanHistory_(req.history);
    if (!history.length) return json_({ ok: false, error: "other" });
    return json_(callGemini_(key, history));
  } catch (err) {
    return json_({ ok: false, error: "other" });
  }
}

// 학생 화면이 보낸 대화를 검사하고 다듬음: 최근 20개, 역할은 user/model, 첫 메시지는 user, 글자 수 제한
function cleanHistory_(list) {
  if (!Array.isArray(list)) return [];
  var out = list.slice(-MAX_MESSAGES).filter(function (m) {
    return m && (m.role === "user" || m.role === "model") && typeof m.text === "string" && m.text.trim();
  }).map(function (m) {
    return { role: m.role, text: m.text.slice(0, MAX_CHARS) };
  });
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

function callGemini_(key, history, noThinkingConfig) {
  var body = {
    system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: history.map(function (m) { return { role: m.role, parts: [{ text: m.text }] }; }),
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
  };
  // 짧은 대답이 생각(thinking) 토큰에 먹히지 않게 최소로. 모델이 거절하면 이 설정 없이 한 번 더.
  if (!noThinkingConfig) body.generationConfig.thinkingConfig = { thinkingLevel: "MINIMAL" };
  var res = UrlFetchApp.fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent?key=" + encodeURIComponent(key), {
      method: "post", contentType: "application/json", muteHttpExceptions: true, payload: JSON.stringify(body)
    });
  var code = res.getResponseCode();
  if (code === 400 && !noThinkingConfig) return callGemini_(key, history, true);
  if (code === 429 || code === 503) return { ok: false, error: "busy" };
  if (code !== 200) {
    console.log("Gemini " + code + ": " + res.getContentText().slice(0, 500));
    return { ok: false, error: "other" };
  }
  var data = JSON.parse(res.getContentText());
  var parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  var text = parts.filter(function (p) { return p.text && !p.thought; }).map(function (p) { return p.text; }).join("").trim();
  if (!text) return { ok: false, error: "other" };
  return { ok: true, reply: text };
}

// Apps Script 편집기에서 직접 실행해 연결을 시험하는 함수 (실행 → testGemini → 로그 확인)
function testGemini() {
  var key = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  console.log(JSON.stringify(callGemini_(key, [{ role: "user", text: "R은 기울어져서 못 세겠어요\n(화면 상태) 단계: 관찰" }])));
}
