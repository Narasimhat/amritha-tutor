import { expect, it } from 'vitest';
import { careers, projects } from '../src/mentor/library.js';
import { plan } from '../src/mentor/planner.js';
import { encryptBackup, decryptBackup, snapshot } from '../src/mentor/store.js';
import { ALL_SKILL_IDS } from '../src/curriculum/index.js';
import { createInitialProfile } from '../src/engine/adaptiveEngine.js';
import { buildExportBackup } from '../src/storage/profileStore.js';

const profile = createInitialProfile(ALL_SKILL_IDS);
const sunday = new Date(2027, 0, 3, 15);
it('links every career and project to an existing skill', () => {
  expect(new Set(careers.map((c) => c.title)).size).toBe(30);
  for (const id of [
    ...careers.map((c) => c.skill),
    ...projects.map((p) => p[1]),
  ])
    expect(ALL_SKILL_IDS).toContain(id);
});
it('plans across years and respects a pinned choice over a prerequisite', () => {
  const book = { focus: 'coding.debugging' };
  const week = plan(profile, book, sunday);
  expect(week.days).toHaveLength(7);
  expect(week.days[0].day).toBe('2026-12-28');
  expect(week.skill).toBe('coding.conditionals');
  book['plan/2027-01-03'] = 'math.geometry';
  expect(plan(profile, book, sunday).skill).toBe('math.geometry');
});
it('uses interests and handles finishing all careers', () => {
  expect(plan(profile, { likes: 'space' }, sunday).career.area).toBe('Space');
  const book = Object.fromEntries(
    careers.map((c) => ['tried/' + c.title, 'yes']),
  );
  expect(plan(profile, book, sunday).career).toBeTruthy();
});
it('keeps reflections out of tutoring exports and family totals', () => {
  const journal = { 'journal/2027-01-03/text': 'my personal notes' };
  expect(snapshot(profile, journal)).toBe(snapshot(profile, {}));
  expect(buildExportBackup(profile).json).not.toContain('my personal notes');
});
it('round trips the full archive and rejects an incorrect passphrase', async () => {
  const book = { 'journal/2027-01-03/text': 'Sample entry' };
  const password = 'sample words for testing';
  const data = await (
    await encryptBackup(password, profile, book)
  ).arrayBuffer();
  expect((await decryptBackup(password, data)).book).toEqual(book);
  await expect(decryptBackup('incorrect passphrase', data)).rejects.toThrow();
});
