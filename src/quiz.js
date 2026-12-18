// Quiz content + scoring. Pure JS (no React) so it can be unit-tested / simulated in Node.
const BASE = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";

export const QUESTIONS = [
  {
    id: "q1",
    prompt: "Your plans suddenly get cancelled. What do you do?",
    options: [
      { id: "a", text: "Make new plans.", scores: { openness: 2, dominance: 1, extraversion: 1 } },
      { id: "b", text: "Enjoy some quiet time.", scores: { steadiness: 2, agreeableness: 1, neuroticism: -1 } },
      { id: "c", text: "Get things done.", scores: { oceanC: 2, discC: 2, steadiness: 1 } },
    ],
  },
  {
    id: "q2",
    prompt: "You're in a room where you don't know anyone. What do you do?",
    options: [
      { id: "a", text: "Introduce myself to someone.", scores: { extraversion: 2, influence: 2 } },
      { id: "b", text: "Observe the room first.", scores: { openness: 1, oceanC: 2, discC: 1 } },
      { id: "c", text: "Find someone approachable.", scores: { agreeableness: 2, steadiness: 1 } },
    ],
  },
  {
    id: "q3",
    prompt: "Your friends can't decide where to eat.",
    options: [
      { id: "a", text: "Pick a place.", scores: { dominance: 2 } },
      { id: "b", text: "Ask what everyone wants.", scores: { agreeableness: 2, influence: 1, steadiness: 1 } },
      { id: "c", text: "Compare the options.", scores: { oceanC: 2, discC: 2 } },
    ],
  },
  {
    id: "q4",
    prompt: "Someone suggests doing something you've never tried.",
    options: [
      { id: "a", text: '"Absolutely. Let\'s go!"', scores: { openness: 2, extraversion: 1, dominance: 1 } },
      { id: "b", text: '"Tell me more first."', scores: { openness: 1, oceanC: 1, discC: 1 } },
      { id: "c", text: '"Sure, let\'s plan the basics."', scores: { oceanC: 2, steadiness: 1, discC: 1 } },
    ],
  },
  {
    id: "q5",
    prompt: "You suddenly have an entire day to yourself.",
    options: [
      { id: "a", text: "Explore somewhere new.", scores: { openness: 2, extraversion: 1, dominance: 1 } },
      { id: "b", text: "Make plans with friends.", scores: { extraversion: 2, influence: 2 } },
      { id: "c", text: "Work on something I've been meaning to.", scores: { oceanC: 2, discC: 2, steadiness: 1 } },
    ],
  },
  {
    id: "q6",
    prompt: "A friend is having a terrible day.",
    options: [
      { id: "a", text: "Listen; I'm here for them.", scores: { agreeableness: 2, steadiness: 2 } },
      { id: "b", text: "Cheer them up.", scores: { extraversion: 1, influence: 2 } },
      { id: "c", text: "Help them figure it out.", scores: { dominance: 1, oceanC: 1, discC: 1 } },
    ],
  },
  {
    id: "q7",
    prompt: "You walk into a shop you've never been to. What catches your attention first?",
    options: [
      { id: "a", text: "Something new and unusual.", scores: { openness: 2 } },
      { id: "b", text: "Something beautiful.", scores: { openness: 1, extraversion: 1, agreeableness: 1 } },
      { id: "c", text: "Something useful.", scores: { oceanC: 1, discC: 1 } },
    ],
  },
  {
    id: "q8",
    prompt: "A friend strongly disagrees with you.",
    options: [
      { id: "a", text: "Stand by my point.", scores: { dominance: 2, neuroticism: 1 } },
      { id: "b", text: "Understand their side.", scores: { agreeableness: 2, openness: 1, steadiness: 1 } },
      { id: "c", text: "Think it over first.", scores: { openness: 1, oceanC: 1 } },
    ],
  },
  {
    id: "q9",
    prompt: "You're planning a trip with friends.",
    options: [
      { id: "a", text: '"Let\'s pick a place and go."', scores: { dominance: 1, openness: 1 } },
      { id: "b", text: '"Let\'s keep everyone happy."', scores: { agreeableness: 2, steadiness: 1 } },
      { id: "c", text: '"Let\'s research first."', scores: { oceanC: 2, discC: 2 } },
    ],
  },
  {
    id: "q10",
    prompt: 'Your friend says, "I have a crazy idea."',
    options: [
      { id: "a", text: '"Tell me everything!"', scores: { openness: 2, influence: 2 } },
      { id: "b", text: '"What\'s the plan?"', scores: { oceanC: 1, discC: 2 } },
      { id: "c", text: '"I\'m in. Let\'s do it!"', scores: { dominance: 2, extraversion: 1 } },
    ],
  },
  {
    id: "q11",
    prompt: "Someone gives you unexpected criticism.",
    options: [
      { id: "a", text: '"What exactly did I do?"', scores: { oceanC: 1, discC: 2 } },
      { id: "b", text: "Think about it first.", scores: { openness: 1, oceanC: 1 } },
      { id: "c", text: "Talk it through.", scores: { agreeableness: 1, influence: 1, dominance: 1 } },
    ],
  },
  {
    id: "q12",
    prompt: 'You\'re given a blank canvas and told, "Make whatever you want."',
    options: [
      { id: "a", text: "Start with my first idea.", scores: { openness: 1, dominance: 1 } },
      { id: "b", text: "Experiment and see what happens.", scores: { openness: 2 } },
      { id: "c", text: "Find references and plan.", scores: { oceanC: 2, discC: 2 } },
    ],
  },
  {
    id: "q13",
    prompt: "Which would bother you the most?",
    options: [
      { id: "a", text: "Being told what to do.", scores: { dominance: 2 } },
      { id: "b", text: "Unnecessary conflict.", scores: { agreeableness: 2, steadiness: 2 } },
      { id: "c", text: "Someone being unreliable.", scores: { steadiness: 2, oceanC: 1 } },
    ],
  },
  {
    id: "q14",
    prompt: "You're going somewhere you've never been.",
    options: [
      { id: "a", text: "Plan the essentials.", scores: { openness: 1, oceanC: 1 } },
      { id: "b", text: "Research everything.", scores: { oceanC: 2, discC: 2 } },
      { id: "c", text: "Just explore.", scores: { openness: 2 } },
    ],
  },
  {
    id: "q15",
    prompt: "Imagine your personality is a place.",
    options: [
      { id: "a", text: "A bright, lively garden.", scores: { extraversion: 2, openness: 1, dominance: 1 } },
      { id: "b", text: "A warm, welcoming home.", scores: { agreeableness: 2, steadiness: 2 } },
      { id: "c", text: "A quiet studio full of ideas.", scores: { openness: 2, oceanC: 1, discC: 1 } },
    ],
  },
];

export const DIMENSIONS = [
  "openness", "oceanC", "extraversion", "agreeableness", "neuroticism",
  "dominance", "influence", "steadiness", "discC",
];

export const FLOWERS = [
  {
    id: "sunflower",
    name: "Sunflower",
    image: `${BASE}Sunflower.png`,
    mobileImage: `${BASE}Sunflower_Mobile.png`,
    saveImage: `${BASE}Sunflower_Save.png`,
    mobileSaveImage: `${BASE}Sunflower_Mbl_Save.png`,
    target: { openness: 6.85, oceanC: 1.39, extraversion: 7.55, agreeableness: 1.53, neuroticism: 10, dominance: 10, influence: 3.7, steadiness: 1, discC: 1.43 },
  },
  {
    id: "rose",
    name: "Rose",
    image: `${BASE}Rose.png`,
    mobileImage: `${BASE}Rose_Mobile.png`,
    saveImage: `${BASE}Rose_Save.png`,
    mobileSaveImage: `${BASE}Rose_Mbl_Save.png`,
    target: { openness: 5.95, oceanC: 2.17, extraversion: 8.36, agreeableness: 6.82, neuroticism: 5.5, dominance: 2.69, influence: 7.3, steadiness: 5.5, discC: 2.71 },
  },
  {
    id: "orchid",
    name: "Orchid",
    image: `${BASE}Orchid.png`,
    mobileImage: `${BASE}Orchid_Mobile.png`,
    saveImage: `${BASE}Orchid_Save.png`,
    mobileSaveImage: `${BASE}Orchid_Mbl_Save.png`,
    target: { openness: 4.15, oceanC: 8.04, extraversion: 1, agreeableness: 3.12, neuroticism: 5.5, dominance: 1.56, influence: 1, steadiness: 4.21, discC: 8.71 },
  },
  {
    id: "hydrangea",
    name: "Hydrangea",
    image: `${BASE}Hydrangea.png`,
    mobileImage: `${BASE}Hydrangea_Mobile.png`,
    saveImage: `${BASE}Hydrangea_Save.png`,
    mobileSaveImage: `${BASE}Hydrangea_Mbl_Save.png`,
    target: { openness: 1.9, oceanC: 8.04, extraversion: 1, agreeableness: 3.12, neuroticism: 5.5, dominance: 2.69, influence: 1, steadiness: 4.86, discC: 8.29 },
  },
  {
    id: "chrysanthemum",
    name: "Chrysanthemum",
    image: `${BASE}Chrysanthemum.png`,
    mobileImage: `${BASE}Chrysanthemum_Mobile.png`,
    saveImage: `${BASE}Chrysanthemum_Save.png`,
    mobileSaveImage: `${BASE}Chrysanthemum_Mbl_Save.png`,
    target: { openness: 3.25, oceanC: 3.35, extraversion: 1.82, agreeableness: 10, neuroticism: 1, dominance: 1.56, influence: 2.8, steadiness: 10, discC: 3.14 },
  },
];

/* ---------------------------------------------------------
   Question selection — ask 10 of the 15, balanced by theme.
   Every theme is asked twice, so no run can be lopsided
   (e.g. 6 "plans & research" questions and no "people" ones).
--------------------------------------------------------- */
export const QUESTIONS_PER_RUN = 10;
const THEMES = [
  ["q2", "q5", "q15"],   // social energy
  ["q3", "q9", "q14"],   // planning vs. spontaneity
  ["q4", "q7", "q12"],   // curiosity / newness
  ["q6", "q13", "q8"],   // care & harmony
  ["q1", "q10", "q11"],  // reactions & reflection
];

function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickQuestions(rand = Math.random) {
  const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
  const chosen = THEMES.flatMap((ids) => shuffle(ids, rand).slice(0, 2));
  return shuffle(chosen, rand).map((id) => byId[id]);
}

/* ---------------------------------------------------------
   Scoring — bounds are computed from the questions actually
   asked, so 10-question runs still scale to the 1–10 range.
--------------------------------------------------------- */
function computeBounds(questions) {
  const bounds = {};
  DIMENSIONS.forEach((d) => (bounds[d] = { min: 0, max: 0 }));
  questions.forEach((q) => {
    DIMENSIONS.forEach((d) => {
      const vals = q.options.map((o) => o.scores[d] || 0);
      bounds[d].max += Math.max(0, ...vals, 0);
      bounds[d].min += Math.min(0, ...vals, 0);
    });
  });
  return bounds;
}

export function rankFlowers(answers, questions) {
  const bounds = computeBounds(questions);
  const raw = {};
  DIMENSIONS.forEach((d) => (raw[d] = 0));
  questions.forEach((q) => {
    const opt = q.options.find((o) => o.id === answers[q.id]);
    if (!opt) return;
    DIMENSIONS.forEach((d) => (raw[d] += opt.scores[d] || 0));
  });
  const scaled = {};
  DIMENSIONS.forEach((d) => {
    const { min, max } = bounds[d];
    const span = max - min;
    scaled[d] = span === 0 ? 5.5 : 1 + ((raw[d] - min) / span) * 9;
  });
  const ranked = FLOWERS.map((f) => {
    let sumSq = 0;
    DIMENSIONS.forEach((d) => { const diff = scaled[d] - f.target[d]; sumSq += diff * diff; });
    return { flower: f, distance: Math.sqrt(sumSq) };
  }).sort((a, b) => a.distance - b.distance);
  return { ranked, scaled, margin: ranked[1].distance - ranked[0].distance };
}

// If the top two are this close, we ask one bonus question (see pickTieBreaker).
export const TIE_MARGIN = 0.3;
// If it is *still* closer than this after the bonus question, fall back to the
// deterministic "biggest difference between the two flowers" rule.
const HARD_TIE = 0.15;

export function computeResult(answers, questions) {
  const { ranked, scaled, margin } = rankFlowers(answers, questions);
  if (margin < HARD_TIE) {
    const [first, second] = ranked;
    let bestDim = null, bestGap = -1;
    DIMENSIONS.forEach((d) => {
      const gap = Math.abs(first.flower.target[d] - second.flower.target[d]);
      if (gap > bestGap) { bestGap = gap; bestDim = d; }
    });
    const firstCloser =
      Math.abs(scaled[bestDim] - first.flower.target[bestDim]) <=
      Math.abs(scaled[bestDim] - second.flower.target[bestDim]);
    return firstCloser ? first.flower : second.flower;
  }
  return ranked[0].flower;
}

/* Pick the unused question whose answers best separate the two leading flowers. */
export function pickTieBreaker(answers, questions) {
  const { ranked } = rankFlowers(answers, questions);
  const [a, b] = [ranked[0].flower, ranked[1].flower];
  const asked = new Set(questions.map((q) => q.id));
  let best = null, bestSep = -1;
  QUESTIONS.filter((q) => !asked.has(q.id)).forEach((q) => {
    const projections = q.options.map((o) =>
      DIMENSIONS.reduce((s, d) => s + (o.scores[d] || 0) * (a.target[d] - b.target[d]), 0)
    );
    const sep = Math.max(...projections) - Math.min(...projections);
    if (sep > bestSep) { bestSep = sep; best = q; }
  });
  return best;
}
