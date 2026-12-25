import { gcdBigInt } from '../engine/normalize.js';

function simplify(n, d) {
  const g = Number(gcdBigInt(BigInt(n), BigInt(d)));
  return [n / g, d / g];
}

function formatFrac(n, d) {
  const [sn, sd] = simplify(n, d);
  return sd === 1 ? `${sn}` : `${sn}/${sd}`;
}

export const MATH_SKILLS = [
  { id: 'math.fractions', subjectId: 'math', title: 'Fractions & Decimals', summary: 'Equivalent fractions, adding fractions, and decimals' },
  { id: 'math.prealgebra', subjectId: 'math', title: 'Pre-Algebra & Equations', summary: 'Order of operations and solving for x' },
  { id: 'math.wordproblems', subjectId: 'math', title: 'Word Problems & Ratios', summary: 'Real-world rates, ratios, and percentages' },
  { id: 'math.geometry', subjectId: 'math', title: 'Geometry & Measurement', summary: 'Perimeter, area, triangles, and angles' }
];

export function generateMathItem(skillId, tier, rng) {
  if (skillId === 'math.fractions') {
    if (tier === 1) {
      const d = rng.pick([4, 5, 6, 8, 10]);
      const a = rng.int(1, d - 2);
      const b = rng.int(1, d - a);
      const ans = formatFrac(a + b, d);
      return {
        id: `math.fractions.t1.${rng.seed}`,
        skillId,
        subjectId: 'math',
        tier,
        seed: rng.seed,
        answerType: 'fraction',
        requireSimplified: true,
        prompt: `Add the fractions and write your answer in simplest form: ${a}/${d} + ${b}/${d}`,
        answer: ans,
        hints: [
          `Both fractions already have the same denominator (${d}). Add the top numbers (numerators).`,
          `${a} + ${b} = ${a + b}, so you get ${a + b}/${d}. Now divide top and bottom by their greatest common factor if possible.`
        ],
        explanation: `${a}/${d} + ${b}/${d} = ${a + b}/${d}${ans !== `${a + b}/${d}` ? `, which simplifies to ${ans}` : ''}.`
      };
    }
    if (tier === 2) {
      const pairs = [
        [1, 2, 1, 4], [1, 3, 1, 6], [2, 3, 1, 6], [1, 4, 3, 8],
        [2, 5, 3, 10], [3, 4, 1, 8], [1, 2, 1, 6], [3, 5, 1, 10]
      ];
      const [a, d1, b, d2] = rng.pick(pairs);
      const mult = d2 / d1;
      const num = a * mult + b;
      const ans = formatFrac(num, d2);
      return {
        id: `math.fractions.t2.${rng.seed}`,
        skillId,
        subjectId: 'math',
        tier,
        seed: rng.seed,
        answerType: 'fraction',
        requireSimplified: true,
        prompt: `Compute and simplify: ${a}/${d1} + ${b}/${d2}`,
        answer: ans,
        hints: [
          `Find a common denominator first. Notice that ${d2} is a multiple of ${d1}.`,
          `Convert ${a}/${d1} to ${a * mult}/${d2}, then add ${b}/${d2} and simplify.`
        ],
        explanation: `${a}/${d1} = ${a * mult}/${d2}. Adding ${b}/${d2} gives ${num}/${d2}, which simplifies to ${ans}.`
      };
    }
    // Tier 3: fraction of a quantity or percentage conversion
    const pctChoices = [
      { pct: 25, frac: '1/4', base: rng.pick([20, 24, 36, 48, 60]) },
      { pct: 20, frac: '1/5', base: rng.pick([25, 35, 45, 65, 80]) },
      { pct: 75, frac: '3/4', base: rng.pick([16, 20, 28, 32, 40]) },
      { pct: 40, frac: '2/5', base: rng.pick([15, 25, 30, 45, 50]) }
    ];
    const p = rng.pick(pctChoices);
    const val = (p.pct * p.base) / 100;
    return {
      id: `math.fractions.t3.${rng.seed}`,
      skillId,
      subjectId: 'math',
      tier,
      seed: rng.seed,
      answerType: 'number',
      prompt: `What is ${p.pct}% of ${p.base}?`,
      answer: String(val),
      hints: [
        `Think of ${p.pct}% as the simple fraction ${p.frac}.`,
        `Multiply ${p.base} by ${p.frac} (divide by the bottom, multiply by the top).`
      ],
      explanation: `${p.pct}% = ${p.frac}. ${p.frac} of ${p.base} is ${val}.`
    };
  }

  if (skillId === 'math.prealgebra') {
    if (tier === 1) {
      const x = rng.int(3, 18);
      const b = rng.int(4, 15);
      const total = x + b;
      return {
        id: `math.prealgebra.t1.${rng.seed}`,
        skillId,
        subjectId: 'math',
        tier,
        seed: rng.seed,
        answerType: 'number',
        prompt: `Solve for x: x + ${b} = ${total}`,
        answer: String(x),
        hints: [
          `To get x alone, undo "+ ${b}" on both sides of the equation.`,
          `Subtract ${b} from ${total}.`
        ],
        explanation: `Subtract ${b} from both sides: x = ${total} - ${b} = ${x}.`
      };
    }
    if (tier === 2) {
      const a = rng.int(2, 6);
      const x = rng.int(2, 12);
      const b = rng.int(3, 14);
      const rhs = a * x + b;
      return {
        id: `math.prealgebra.t2.${rng.seed}`,
        skillId,
        subjectId: 'math',
        tier,
        seed: rng.seed,
        answerType: 'number',
        prompt: `Solve for x: ${a}x + ${b} = ${rhs}`,
        answer: String(x),
        hints: [
          `First undo "+ ${b}" by subtracting ${b} from both sides.`,
          `You get ${a}x = ${rhs - b}. Now divide both sides by ${a}.`
        ],
        explanation: `Subtract ${b}: ${a}x = ${rhs - b}. Divide by ${a}: x = ${x}.`
      };
    }
    // Tier 3: Order of operations with parentheses and exponents
    const a = rng.int(2, 5);
    const b = rng.int(2, 6);
    const c = rng.int(1, 5);
    const d = rng.int(2, 4);
    const ans = a * (b + c) - d * d;
    return {
      id: `math.prealgebra.t3.${rng.seed}`,
      skillId,
      subjectId: 'math',
      tier,
      seed: rng.seed,
      answerType: 'number',
      prompt: `Evaluate using order of operations: ${a} × (${b} + ${c}) - ${d}²`,
      answer: String(ans),
      hints: [
        `Remember PEMDAS/BODMAS: parentheses first, then exponents, then multiplication, then subtraction.`,
        `Inside parentheses: ${b} + ${c} = ${b + c}. And ${d}² = ${d * d}. Now compute ${a} × ${b + c} - ${d * d}.`
      ],
      explanation: `${a} × (${b + c}) - ${d * d} = ${a * (b + c)} - ${d * d} = ${ans}.`
    };
  }

  if (skillId === 'math.wordproblems') {
    if (tier === 1) {
      const packs = rng.int(3, 8);
      const perPack = rng.int(4, 9);
      const extra = rng.int(2, 7);
      const ans = packs * perPack + extra;
      return {
        id: `math.wordproblems.t1.${rng.seed}`,
        skillId,
        subjectId: 'math',
        tier,
        seed: rng.seed,
        answerType: 'number',
        prompt: `A craft box has ${packs} packs of ${perPack} stickers, plus ${extra} loose stickers. How many stickers are there in total?`,
        answer: String(ans),
        hints: [
          `First find how many stickers are inside the ${packs} packs.`,
          `Multiply ${packs} × ${perPack} = ${packs * perPack}, then add the ${extra} loose stickers.`
        ],
        explanation: `${packs} × ${perPack} = ${packs * perPack}, and ${packs * perPack} + ${extra} = ${ans} stickers.`
      };
    }
    if (tier === 2) {
      const ratioA = rng.int(2, 5);
      const ratioB = rng.int(2, 5);
      const scale = rng.int(3, 7);
      const knownA = ratioA * scale;
      const ans = ratioB * scale;
      return {
        id: `math.wordproblems.t2.${rng.seed}`,
        skillId,
        subjectId: 'math',
        tier,
        seed: rng.seed,
        answerType: 'number',
        prompt: `A trail mix uses raisins and almonds in the ratio ${ratioA}:${ratioB}. If you use ${knownA} scoops of raisins, how many scoops of almonds do you need?`,
        answer: String(ans),
        hints: [
          `Find what number you multiply ${ratioA} by to get ${knownA}.`,
          `${knownA} ÷ ${ratioA} = ${scale}. Multiply the almonds part (${ratioB}) by ${scale}.`
        ],
        explanation: `Scale factor is ${knownA} ÷ ${ratioA} = ${scale}, so almonds = ${ratioB} × ${scale} = ${ans} scoops.`
      };
    }
    // Tier 3: Speed / distance / time
    const speed = rng.pick([12, 15, 18, 20, 24]);
    const mins = rng.pick([30, 45, 90, 120]);
    const ans = (speed * mins) / 60;
    return {
      id: `math.wordproblems.t3.${rng.seed}`,
      skillId,
      subjectId: 'math',
      tier,
      seed: rng.seed,
      answerType: 'number',
      prompt: `A cyclist rides at a steady speed of ${speed} km per hour. How many km do they travel in ${mins} minutes?`,
      answer: String(ans),
      hints: [
        `Convert ${mins} minutes into hours by dividing by 60.`,
        `${mins} minutes = ${mins / 60} hours. Multiply speed (${speed}) by time (${mins / 60}).`
      ],
      explanation: `Distance = speed × time = ${speed} × (${mins}/60) = ${ans} km.`
    };
  }

  // math.geometry
  if (tier === 1) {
    const w = rng.int(4, 14);
    const h = rng.int(3, 12);
    const ans = 2 * (w + h);
    return {
      id: `math.geometry.t1.${rng.seed}`,
      skillId,
      subjectId: 'math',
      tier,
      seed: rng.seed,
      answerType: 'number',
      prompt: `A rectangle is ${w} cm long and ${h} cm wide. What is its perimeter (in cm)?`,
      answer: String(ans),
      hints: [
        `Perimeter is the total distance all the way around all 4 sides.`,
        `Add ${w} + ${h} = ${w + h}, then double it (or add ${w} + ${w} + ${h} + ${h}).`
      ],
      explanation: `Perimeter = 2 × (${w} + ${h}) = ${ans} cm.`
    };
  }
  if (tier === 2) {
    const base = rng.int(2, 10) * 2; // always even -> integer area
    const height = rng.int(3, 12);
    const ans = (base * height) / 2;
    return {
      id: `math.geometry.t2.${rng.seed}`,
      skillId,
      subjectId: 'math',
      tier,
      seed: rng.seed,
      answerType: 'number',
      prompt: `A triangle has a base of ${base} cm and a height of ${height} cm. What is its area (in cm²)?`,
      answer: String(ans),
      hints: [
        `The area of a triangle is half of a rectangle with the same base and height.`,
        `Use Area = (base × height) ÷ 2 = (${base} × ${height}) ÷ 2.`
      ],
      explanation: `Area = (${base} × ${height}) ÷ 2 = ${base * height} ÷ 2 = ${ans} cm².`
    };
  }
  // Tier 3: Missing angle in a triangle
  const a1 = rng.int(35, 75);
  const a2 = rng.int(30, 75);
  const ans = 180 - a1 - a2;
  return {
    id: `math.geometry.t3.${rng.seed}`,
    skillId,
    subjectId: 'math',
    tier,
    seed: rng.seed,
    answerType: 'number',
    prompt: `Two interior angles of a triangle measure ${a1}° and ${a2}°. What is the third angle (in degrees)?`,
    answer: String(ans),
    hints: [
      `All three interior angles inside any triangle always add up to 180°.`,
      `Add ${a1} + ${a2} = ${a1 + a2}, then subtract from 180.`
    ],
    explanation: `180° - (${a1}° + ${a2}°) = 180° - ${a1 + a2}° = ${ans}°.`
  };
}
