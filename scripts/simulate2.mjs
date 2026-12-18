// Realistic players: each "leans" toward one flower and answers mostly in line with it.
import { QUESTIONS, FLOWERS, DIMENSIONS, pickQuestions, rankFlowers, computeResult, pickTieBreaker } from "../src/quiz.js";
const N = 6000, K = 0.6; // K = how strongly a player follows their flower (0 = random)
const pickOpt = (q, f) => {
  const w = q.options.map((o) => Math.exp(K * DIMENSIONS.reduce((s, d) => s + (o.scores[d] || 0) * (f.target[d] - 5.5) / 4.5, 0)));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return q.options[i].id; }
  return q.options[0].id;
};
const answers = (qs, f) => Object.fromEntries(qs.map((q) => [q.id, pickOpt(q, f)]));
function trial(label, getQs, margin) {
  console.log("\n" + label);
  let tot = 0, hit = 0, bonus = 0;
  for (const f of FLOWERS) {
    let h = 0;
    for (let i = 0; i < N; i++) {
      let qs = getQs(), a = answers(qs, f);
      if (margin && rankFlowers(a, qs).margin < margin) {
        const extra = pickTieBreaker(a, qs);
        if (extra) { bonus++; qs = [...qs, extra]; a = { ...a, [extra.id]: pickOpt(extra, f) }; }
      }
      if (computeResult(a, qs).id === f.id) h++;
    }
    console.log(`  leans ${f.name.padEnd(14)} -> gets it ${(h / N * 100).toFixed(0)}%`);
    tot += N; hit += h;
  }
  console.log(`  overall match: ${(hit / tot * 100).toFixed(0)}%` + (margin ? `  (bonus shown ${(bonus / tot * 100).toFixed(0)}% of runs)` : ""));
}
trial("15 questions", () => QUESTIONS);
trial("Random 10 (balanced)", () => pickQuestions());
for (const m of [0.3, 0.45, 0.6]) trial(`Random 10 + bonus if margin < ${m}`, () => pickQuestions(), m);
// 8 and 6 questions for comparison
const THEMES = [["q2","q5","q15"],["q3","q9","q14"],["q4","q7","q12"],["q6","q13","q8"],["q1","q10","q11"]];
const by = Object.fromEntries(QUESTIONS.map(q=>[q.id,q]));
const pick = (n)=>()=>{const out=[];THEMES.forEach(t=>{const s=[...t].sort(()=>Math.random()-.5).slice(0,n);out.push(...s)});return out.map(id=>by[id]).sort(()=>Math.random()-.5)};
trial("Random 5 (1 per theme)", pick(1));
