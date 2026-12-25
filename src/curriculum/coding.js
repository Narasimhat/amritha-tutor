export const CODING_SKILLS = [
  { id: 'coding.loops', subjectId: 'coding', title: 'Sequences & Loops', summary: 'Repeat loops, counters, and step-by-step tracing' },
  { id: 'coding.conditionals', subjectId: 'coding', title: 'Conditionals & Booleans', summary: 'if/else branches, AND, OR, NOT logic' },
  { id: 'coding.debugging', subjectId: 'coding', title: 'Debugging & Trace Output', summary: 'Spotting bugs and predicting program output' },
  { id: 'coding.patterns', subjectId: 'coding', title: 'Logic Puzzles & Patterns', summary: 'Sequences, binary basics, and algorithmic thinking' }
];

export function generateCodingItem(skillId, tier, rng) {
  if (skillId === 'coding.loops') {
    if (tier === 1) {
      const start = rng.int(0, 4);
      const step = rng.int(2, 5);
      const times = rng.int(3, 5);
      const total = start + step * times;
      return {
        id: `cod.loops.t1.${rng.seed}`,
        skillId,
        subjectId: 'coding',
        tier,
        seed: rng.seed,
        answerType: 'code',
        prompt: `Trace this Scratch/Python-style code. What number is printed?\n\ntotal = ${start}\nrepeat ${times} times:\n    total = total + ${step}\nprint(total)`,
        answer: String(total),
        hints: [
          `Start at ${start}, and add ${step} each time the loop runs (${times} times).`,
          `That is ${start} + (${times} × ${step}).`
        ],
        explanation: `The loop adds ${step} a total of ${times} times: ${start} + ${times * step} = ${total}.`
      };
    }
    if (tier === 2) {
      const n = rng.int(4, 6);
      let sum = 0;
      for (let i = 1; i <= n; i += 1) sum += i;
      return {
        id: `cod.loops.t2.${rng.seed}`,
        skillId,
        subjectId: 'coding',
        tier,
        seed: rng.seed,
        answerType: 'code',
        prompt: `What does this Python loop print?\n\ns = 0\nfor i in range(1, ${n + 1}):\n    s = s + i\nprint(s)`,
        answer: String(sum),
        hints: [
          `In Python, range(1, ${n + 1}) gives the numbers 1 through ${n} (it stops before ${n + 1}).`,
          `Add 1 + 2 + ... + ${n}.`
        ],
        explanation: `range(1, ${n + 1}) produces 1..${n}, whose sum is ${sum}.`
      };
    }
    // Tier 3: Nested loop count
    const outer = rng.int(3, 5);
    const inner = rng.int(2, 4);
    const total = outer * inner;
    return {
      id: `cod.loops.t3.${rng.seed}`,
      skillId,
      subjectId: 'coding',
      tier,
      seed: rng.seed,
      answerType: 'code',
      prompt: `How many stars ("*") does this nested loop print in total?\n\ncount = 0\nfor row in range(${outer}):\n    for col in range(${inner}):\n        count = count + 1\nprint(count)`,
      answer: String(total),
      hints: [
        `For EACH of the ${outer} outer rows, the inner loop runs ${inner} times.`,
        `Multiply outer (${outer}) × inner (${inner}).`
      ],
      explanation: `An outer loop of ${outer} wrapping an inner loop of ${inner} executes ${outer} × ${inner} = ${total} times.`
    };
  }

  if (skillId === 'coding.conditionals') {
    if (tier === 1) {
      const score = rng.int(60, 95);
      const threshold = 75;
      const ans = score >= threshold ? 'Gold' : 'Silver';
      return {
        id: `cod.cond.t1.${rng.seed}`,
        skillId,
        subjectId: 'coding',
        tier,
        seed: rng.seed,
        answerType: 'choice',
        prompt: `What badge is printed when score = ${score}?\n\nif score >= ${threshold}:\n    print("Gold")\nelse:\n    print("Silver")`,
        choices: ['Gold', 'Silver'],
        answer: ans,
        hints: [
          `Check whether ${score} >= ${threshold} is True or False.`,
          `If True, run the "if" branch; if False, run the "else" branch.`
        ],
        explanation: `Since ${score} >= ${threshold} is ${score >= threshold ? 'True' : 'False'}, the program prints "${ans}".`
      };
    }
    if (tier === 2) {
      const a = rng.int(4, 12);
      const b = rng.int(4, 12);
      const cond = a > 6 && b < 10;
      const ans = cond ? 'Go' : 'Wait';
      return {
        id: `cod.cond.t2.${rng.seed}`,
        skillId,
        subjectId: 'coding',
        tier,
        seed: rng.seed,
        answerType: 'choice',
        prompt: `What is printed when a = ${a} and b = ${b}?\n\nif a > 6 and b < 10:\n    print("Go")\nelse:\n    print("Wait")`,
        choices: ['Go', 'Wait'],
        answer: ans,
        hints: [
          `With "and", BOTH parts must be True.`,
          `Is ${a} > 6? (${a > 6 ? 'Yes' : 'No'}). Is ${b} < 10? (${b < 10 ? 'Yes' : 'No'}).`
        ],
        explanation: `a > 6 is ${a > 6} and b < 10 is ${b < 10}, so the combined "and" is ${cond}, printing "${ans}".`
      };
    }
    const x = rng.int(1, 20);
    const ans = x % 2 === 0 ? (x > 10 ? 'BigEven' : 'SmallEven') : 'Odd';
    return {
      id: `cod.cond.t3.${rng.seed}`,
      skillId,
      subjectId: 'coding',
      tier,
      seed: rng.seed,
      answerType: 'choice',
      prompt: `What is printed when x = ${x}? (Remember % gives the remainder after division.)\n\nif x % 2 == 0:\n    if x > 10:\n        print("BigEven")\n    else:\n        print("SmallEven")\nelse:\n    print("Odd")`,
      choices: ['BigEven', 'SmallEven', 'Odd'],
      answer: ans,
      hints: [
        `First check if ${x} is divisible by 2 (${x} % 2 == ${x % 2}).`,
        `If even, check whether ${x} > 10.`
      ],
      explanation: `${x} % 2 is ${x % 2}${x % 2 === 0 ? ` (even) and ${x} > 10 is ${x > 10}` : ' (odd)'}, so it prints "${ans}".`
    };
  }

  if (skillId === 'coding.debugging') {
    if (tier === 1) {
      return {
        id: `cod.dbg.t1.${rng.seed}`,
        skillId,
        subjectId: 'coding',
        tier,
        seed: rng.seed,
        answerType: 'choice',
        prompt: 'A student wants to print numbers 1, 2, 3, 4, 5, but writes:\n\nfor i in range(1, 5):\n    print(i)\n\nWhat bug happens?',
        choices: [
          'It stops at 4 and misses 5',
          'It prints 0 through 5',
          'It runs forever',
          'It prints only the number 5'
        ],
        answer: 'It stops at 4 and misses 5',
        hints: [
          'Python’s range(start, stop) does NOT include the stop number.',
          'To include 5, you need range(1, 6).'
        ],
        explanation: 'range(1, 5) produces 1, 2, 3, 4. Stopping one short is called an off-by-one bug.'
      };
    }
    if (tier === 2) {
      const a = rng.int(3, 8);
      const b = rng.int(2, 6);
      return {
        id: `cod.dbg.t2.${rng.seed}`,
        skillId,
        subjectId: 'coding',
        tier,
        seed: rng.seed,
        answerType: 'code',
        prompt: `Trace carefully! What does this code print?\n\nx = ${a}\ny = ${b}\nx = x + y\ny = x - y\nprint(y)`,
        answer: String(a),
        hints: [
          `Track x and y line by line. After line 3, x becomes ${a} + ${b} = ${a + b}.`,
          `Now line 4 sets y = (${a + b}) - ${b}.`
        ],
        explanation: `After x = ${a + b}, y = ${a + b} - ${b} = ${a}. (This is a classic variable-swap trick!)`
      };
    }
    return {
      id: `cod.dbg.t3.${rng.seed}`,
      skillId,
      subjectId: 'coding',
      tier,
      seed: rng.seed,
      answerType: 'choice',
      prompt: 'This function is supposed to return the largest number in a list of positive numbers, but fails when the list is [9, 3, 5]. Why?\n\ndef find_max(nums):\n    best = 0\n    for n in nums:\n        if n < best:\n            best = n\n    return best',
      choices: [
        'The comparison is backwards (n < best instead of n > best)',
        'for loops cannot read lists',
        'return should be inside the if block',
        'Lists must be sorted first'
      ],
      answer: 'The comparison is backwards (n < best instead of n > best)',
      hints: [
        'Look closely at the "<" sign inside the if statement.',
        'If best starts at 0 and all numbers are positive, is n < 0 ever True?'
      ],
      explanation: 'n < best checks for smaller numbers instead of larger ones, so best stays 0. Changing it to n > best (and initializing best = nums[0]) fixes it.'
    };
  }

  // coding.patterns
  if (tier === 1) {
    const start = rng.int(2, 9);
    const diff = rng.int(3, 7);
    const seq = [0, 1, 2, 3].map((k) => start + k * diff);
    const nextVal = start + 4 * diff;
    return {
      id: `cod.pat.t1.${rng.seed}`,
      skillId,
      subjectId: 'coding',
      tier,
      seed: rng.seed,
      answerType: 'number',
      prompt: `Find the next number in the pattern: ${seq.join(', ')}, ___`,
      answer: String(nextVal),
      hints: [
        `Find the difference between consecutive numbers: ${seq[1]} - ${seq[0]}.`,
        `Each step adds ${diff}. Add ${diff} to ${seq[3]}.`
      ],
      explanation: `This arithmetic sequence adds ${diff} each step, so ${seq[3]} + ${diff} = ${nextVal}.`
    };
  }
  if (tier === 2) {
    const n = rng.int(5, 15);
    const bin = n.toString(2);
    return {
      id: `cod.pat.t2.${rng.seed}`,
      skillId,
      subjectId: 'coding',
      tier,
      seed: rng.seed,
      answerType: 'number',
      prompt: `Computers store numbers in binary (place values 8, 4, 2, 1). What normal decimal number is binary ${bin}?`,
      answer: String(n),
      hints: [
        `Label the digits of ${bin} from right to left with place values 1, 2, 4, 8.`,
        `Add the place values wherever there is a "1".`
      ],
      explanation: `Binary ${bin} equals ${n} in base-10.`
    };
  }
  // Tier 3: doubling / growing step pattern
  const base = rng.int(1, 3);
  const seq = [base, base + 2, base + 5, base + 9, base + 14];
  const nextVal = base + 20;
  return {
    id: `cod.pat.t3.${rng.seed}`,
    skillId,
    subjectId: 'coding',
    tier,
    seed: rng.seed,
    answerType: 'number',
    prompt: `Find the next number in this growing-step pattern: ${seq.join(', ')}, ___`,
    answer: String(nextVal),
    hints: [
      `Write down the differences between neighbors: +2, +3, +4, +5...`,
      `The next jump is +6. Add 6 to ${seq[4]}.`
    ],
    explanation: `The step grows by +1 each time (+2, +3, +4, +5, +6), so ${seq[4]} + 6 = ${nextVal}.`
  };
}
