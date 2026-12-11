/*
 * dict-ko.js — common Korean words. Two jobs:
 *  1. They are never auto-corrected into English, even when their keystrokes spell an English
 *     dictionary word: 해 = "go", 새 = "to", 애 = "do", 내 = "so", 양 = "did", 걍 = "rid".
 *  2. The suggestion bubble offers such a word as a "both layouts" option (did -> 양?, 양 -> did?),
 *     because both readings are real words.
 * The first line lists exactly those collisions for the bundled dict-en.js
 * (run `npm run collisions` to re-list them after changing dict-en).
 * The rest is a general safety net of everyday words.
 */
(function (root) {
  "use strict";
  const WORDS = `
해 내 새 애 양 무 행 햇 노 솥 걍 력 둥 뭉 랙 재가 재간 애주 내차 소드 노딜 해미
했 얘
나 너 저 우리 그 이 저기 여기 거기 뭐 왜 네 응 아 어 오 와 예 음 흠 좀 잘 더 덜 또 꼭 막 참 정말 진짜 너무 아주
안 못 다 각 및 등 수 것 거 게 데 때 곳 분 번 년 월 일 시 초 원 개 명 살 집 길 날 밤 낮 물 불 돈 말 눈 손 발
힘 맘 몸 일 차 책 꽃 산 강 별 달 땅 빛 문 옷 밥 국 술 빵 떡 김 귤 감 배 콩 쌀 소 개 닭 쥐 곰 말
네가 내가 제가 니가 우리가 너가 그게 이게 저게 뭐가 누가 어디 언제 어떻게 그래 그래서 그런데 근데 그리고 하지만
그러나 그럼 그냥 아니 아니요 네네 감사 감사합니다 고마워 고맙습니다 미안 미안해 죄송 죄송합니다 안녕 안녕하세요
사랑 사랑해 친구 가족 엄마 아빠 언니 오빠 누나 형 동생 학교 회사 사람 사람들 시간 오늘 내일 어제 지금 나중 다음
처음 마지막 생각 문제 이유 결과 질문 대답 정도 이야기 얘기 사실 경우 부분 의미 상황 방법 세상 마음 주말 아침 저녁
점심 하루 한국 한국어 영어 공부 일본 중국 미국 서울 부산 컴퓨터 핸드폰 전화 문자 사진 영상 음악 노래 영화 게임
있다 없다 하다 되다 보다 오다 가다 주다 먹다 알다 모르다 좋다 싫다 같다 많다 적다 크다 작다 높다 낮다
좋아 싫어 많이 조금 빨리 천천히 같이 함께 혼자 다시 계속 아직 이미 벌써 항상 가끔 자주 보통 정말로 진짜로
`;
  const set = new Set(WORDS.split(/\s+/).filter(Boolean));
  if (typeof module === "object" && module.exports) module.exports = set;
  else root.HanYoungDictKo = set;
})(typeof globalThis !== "undefined" ? globalThis : this);
