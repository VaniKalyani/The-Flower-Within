// Usage: node scripts/simulate.mjs
// Simulates thousands of random players to check each flower is reachable
// and how often the top two flowers are too close to call.
import { QUESTIONS, FLOWERS, pickQuestions, rankFlowers, computeResult, pickTieBreaker, TIE_MARGIN } from "../src/quiz.js";
const N = 100000;
const rnd = () => Math.random();
const randAnswers = (qs) => Object.fromEntries(qs.map((q) => [q.id, q.options[Math.floor(rnd() * q.options.length)].id]));
function run(label, getQs, bonus) {
  const wins = Object.fromEntries(FLOWERS.map((f) => [f.name, 0]));
  let close = 0, bonusShown = 0, stillHard = 0;
  for (let i = 0; i < N; i++) {
    let qs = getQs();
    let ans = randAnswers(qs);
    const { margin } = rankFlowers(ans, qs);
    if (margin < TIE_MARGIN) {
      close++;
      if (bonus) {
        const extra = pickTieBreaker(ans, qs);
        if (extra) { bonusShown++; qs = [...qs, extra]; ans = { ...ans, ...randAnswers([extra]) }; }
        if (rankFlowers(ans, qs).margin < 0.35) stillHard++;
      }
    }
    wins[computeResult(ans, qs).name]++;
  }
  console.log(`\n${label}`);
  for (const [k, v] of Object.entries(wins)) console.log(`  ${k.padEnd(14)} ${(v / N * 100).toFixed(1)}%`);
  console.log(`  top-two within ${TIE_MARGIN}: ${(close / N * 100).toFixed(1)}%` + (bonus ? `  | bonus question shown: ${(bonusShown / N * 100).toFixed(1)}%  | still <0.35 after bonus: ${(stillHard / N * 100).toFixed(2)}%` : ""));
}
run("All 15 questions (original)", () => QUESTIONS, false);
run("Random 10 of 15, balanced by theme", () => pickQuestions(), false);
run("Random 10 of 15 + bonus question when close", () => pickQuestions(), true);
