import { describe, expect, it } from 'vitest';
import { checkAnswer, parseRational } from '../src/engine/normalize.js';

describe('normalize & deterministic grading', () => {
  it('compares exact rationals across decimals, comma decimals, fractions, mixed numbers, and %', () => {
    expect(parseRational('0.5')).toEqual({ num: 1n, den: 2n, isSimplified: true });
    expect(parseRational('0,5')).toEqual({ num: 1n, den: 2n, isSimplified: true });
    expect(parseRational('50%')).toEqual({ num: 1n, den: 2n, isSimplified: true });
    expect(parseRational('1 1/2')).toEqual({ num: 3n, den: 2n, isSimplified: true });
    expect(parseRational('1,000')).toEqual({ num: 1000n, den: 1n, isSimplified: true });
    expect(parseRational('1/0')).toBeNull();
    expect(parseRational('0.' + '9'.repeat(100))).toBeNull();

    const fracItem = { answerType: 'fraction', answer: '1/2', requireSimplified: true };
    expect(checkAnswer(fracItem, '1/2').isCorrect).toBe(true);
    expect(checkAnswer(fracItem, '0,5').isCorrect).toBe(true);
    expect(checkAnswer(fracItem, '2/4')).toEqual({ isCorrect: false, feedbackCode: 'needs_simplification' });

    const relaxedFrac = { answerType: 'fraction', answer: '1/2', requireSimplified: false };
    expect(checkAnswer(relaxedFrac, '2/4').isCorrect).toBe(true);
  });

  it('normalizes German NFC and bidirectional umlaut/ß equivalence while keeping articles exact', () => {
    const umlautItem = { answerType: 'text', language: 'de', answer: 'Äpfel', acceptedAnswers: ['Äpfel'] };
    const nfdInput = 'A\u0308pfel'; // macOS decomposed NFD
    expect(checkAnswer(umlautItem, nfdInput).isCorrect).toBe(true);
    expect(checkAnswer(umlautItem, 'Aepfel').isCorrect).toBe(true);
    expect(checkAnswer(umlautItem, 'Apfel').isCorrect).toBe(false); // bare 'a' rejected by default

    const eszettItem = { answerType: 'text', language: 'de', answer: 'Straße', acceptedAnswers: ['Straße'] };
    expect(checkAnswer(eszettItem, 'Strasse').isCorrect).toBe(true);

    const articleItem = { answerType: 'text', language: 'de', isArticle: true, answer: 'das', acceptedAnswers: ['das'] };
    expect(checkAnswer(articleItem, 'DAS').isCorrect).toBe(true);
    expect(checkAnswer(articleItem, 'die').isCorrect).toBe(false);
  });

  it('grades coding answers via token match with normalized whitespace', () => {
    const codeItem = { answerType: 'code', answer: '15' };
    expect(checkAnswer(codeItem, '  15  ').isCorrect).toBe(true);
    expect(checkAnswer(codeItem, '16').isCorrect).toBe(false);
  });
});
