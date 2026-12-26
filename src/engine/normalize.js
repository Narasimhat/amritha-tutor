/**
 * Pure answer normalization & deterministic grading across all 5 subjects.
 * - Math: BigInt exact rationals (integers, decimals, comma decimals, fractions, mixed numbers, %)
 * - German: NFC normalization + bidirectional ä/ae, ö/oe, ü/ue, ß/ss; exact case-insensitive articles
 * - English: acceptedAnswers[] exact normalized matching
 * - Coding: whitespace-normalized token matching (zero eval/Function)
 */

export function gcdBigInt(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

/**
 * Parse a math string into an exact rational { num: BigInt, den: BigInt, isSimplified: boolean }.
 * Returns null if unparseable or division by zero.
 */
export function parseRational(raw) {
  if (raw === null || raw === undefined) return null;
  let s = String(raw).normalize('NFKC').trim();
  if (!s || s.length > 64) return null;

  // Strip optional leading "x =" / "=" (e.g. "x = 7" -> "7") and unicode minus
  s = s.replace(/^[a-z]\s*=\s*/i, '').replace(/^=\s*/, '');
  s = s.replace(/\u2212/g, '-'); // unicode minus -> ASCII hyphen
  s = s.replace(/\s+/g, ' ');

  let isPercent = false;
  if (s.endsWith('%')) {
    isPercent = true;
    s = s.slice(0, -1).trim();
    if (!s) return null;
  }

  let num = 0n;
  let den = 1n;
  let rawNum = 0n;
  let rawDen = 1n;
  let hadFraction = false;

  // Mixed number: e.g. "1 1/2" or "-2 3/4"
  const mixedMatch = s.match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixedMatch) {
    const whole = BigInt(mixedMatch[1]);
    const fracNum = BigInt(mixedMatch[2]);
    const fracDen = BigInt(mixedMatch[3]);
    if (fracDen === 0n) return null;
    hadFraction = true;
    rawNum = fracNum;
    rawDen = fracDen;
    const sign = s.startsWith('-') ? -1n : 1n;
    const absWhole = whole < 0n ? -whole : whole;
    num = sign * (absWhole * fracDen + fracNum);
    den = fracDen;
  } else {
    // Simple fraction: e.g. "3/4" or "-6 / 8"
    const fracMatch = s.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
    if (fracMatch) {
      const n = BigInt(fracMatch[1]);
      const d = BigInt(fracMatch[2]);
      if (d === 0n) return null;
      hadFraction = true;
      rawNum = n;
      rawDen = d;
      num = d < 0n ? -n : n;
      den = d < 0n ? -d : d;
    } else {
      // Handle English thousands grouping (e.g. "1,000") vs European decimal comma (e.g. "0,5")
      const normalizedDec = /^[+-]?\d{1,3}(,\d{3})+$/.test(s)
        ? s.replace(/,/g, '')
        : s.includes(',') && !s.includes('.')
          ? s.replace(',', '.')
          : s;
      const decMatch = normalizedDec.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
      if (!decMatch) {
        const leadingDot = normalizedDec.match(/^([+-]?)\.(\d+)$/);
        if (!leadingDot) return null;
        const sign = leadingDot[1] === '-' ? -1n : 1n;
        const fracPart = leadingDot[2];
        den = 10n ** BigInt(fracPart.length);
        num = sign * BigInt(fracPart);
      } else {
        const sign = decMatch[1] === '-' ? -1n : 1n;
        const intPart = decMatch[2];
        const fracPart = decMatch[3] || '';
        den = 10n ** BigInt(fracPart.length);
        num = sign * (BigInt(intPart) * den + (fracPart ? BigInt(fracPart) : 0n));
      }
    }
  }

  if (isPercent) {
    den *= 100n;
  }

  const g = gcdBigInt(num, den);
  const reducedNum = num / g;
  const reducedDen = den / g;
  const isSimplified = !hadFraction || gcdBigInt(rawNum, rawDen) === 1n;

  return {
    num: reducedNum,
    den: reducedDen,
    isSimplified
  };
}

export function normalizeGerman(raw, { allowAsciiFallback = false } = {}) {
  let s = String(raw ?? '')
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/g, '');

  // Canonicalize umlauts & Eszett bidirectionally: ä<->ae, ö<->oe, ü<->ue, ß<->ss
  s = s
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');

  if (allowAsciiFallback) {
    s = s.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
  }
  return s;
}

export function normalizeEnglish(raw) {
  return String(raw ?? '')
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/g, '');
}

export function normalizeCodeToken(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n+/g, '\n');
}

/**
 * Deterministic answer grading.
 * Returns { isCorrect: boolean, feedbackCode: string }.
 */
export function checkAnswer(item, userInput) {
  if (!item) return { isCorrect: false, feedbackCode: 'invalid_item' };
  const raw = String(userInput ?? '').trim();
  if (!raw) return { isCorrect: false, feedbackCode: 'empty' };

  const type = item.answerType || 'text';

  if (type === 'choice') {
    const expected = normalizeEnglish(item.answer);
    const actual = normalizeEnglish(raw);
    return {
      isCorrect: actual === expected,
      feedbackCode: actual === expected ? 'exact' : 'mismatch'
    };
  }

  if (type === 'number' || type === 'fraction') {
    const expected = parseRational(item.answer);
    const actual = parseRational(raw);
    if (!expected || !actual) {
      return { isCorrect: false, feedbackCode: 'invalid_number' };
    }
    const equal = expected.num === actual.num && expected.den === actual.den;
    if (!equal) {
      return { isCorrect: false, feedbackCode: 'mismatch' };
    }
    if (type === 'fraction' && item.requireSimplified !== false && !actual.isSimplified) {
      return { isCorrect: false, feedbackCode: 'needs_simplification' };
    }
    return { isCorrect: true, feedbackCode: 'exact' };
  }

  if (type === 'code') {
    const actual = normalizeCodeToken(raw);
    const accepted = item.acceptedAnswers?.length ? item.acceptedAnswers : [item.answer];
    const match = accepted.some((ans) => normalizeCodeToken(ans) === actual);
    return { isCorrect: match, feedbackCode: match ? 'exact' : 'mismatch' };
  }

  // Text (German or English)
  const accepted = item.acceptedAnswers?.length ? item.acceptedAnswers : [item.answer];
  if (item.language === 'de') {
    if (item.isArticle) {
      const actual = raw.normalize('NFC').trim().toLowerCase();
      const match = accepted.some((ans) => String(ans).normalize('NFC').trim().toLowerCase() === actual);
      return { isCorrect: match, feedbackCode: match ? 'exact' : 'mismatch' };
    }
    const opts = { allowAsciiFallback: Boolean(item.allowAsciiFallback) };
    const actual = normalizeGerman(raw, opts);
    const match = accepted.some((ans) => normalizeGerman(ans, opts) === actual);
    return { isCorrect: match, feedbackCode: match ? 'exact' : 'mismatch' };
  }

  const actual = normalizeEnglish(raw);
  const match = accepted.some((ans) => normalizeEnglish(ans) === actual);
  return { isCorrect: match, feedbackCode: match ? 'exact' : 'mismatch' };
}
