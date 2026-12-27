import { createStore, entries, setMany, delMany } from 'idb-keyval';
import { useEffect, useState } from 'react';
import { ALL_SKILL_IDS } from '../curriculum/index.js';
import {
  buildExportBackup,
  parseImportBackup,
} from '../storage/profileStore.js';

let store;
const database = () => (store ??= createStore('amritha-mentor', 'notes'));
export function useNotebook() {
  const [book, setBook] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => entries(database()))
      .then((rows) => {
        if (active) setBook(Object.fromEntries(rows));
      })
      .catch(() =>
        setError(
          'Mira could not open browser storage. Allow site storage and reload to use the notebook.',
        ),
      );
    return () => {
      active = false;
    };
  }, []);
  function save(patch) {
    const removed = Object.keys(patch).filter((k) => !patch[k]);
    const kept = Object.entries(patch).filter(([, v]) => v);
    setBook((prev) => {
      const next = { ...prev, ...patch };
      removed.forEach((k) => delete next[k]);
      return next;
    });
    Promise.all([
      removed.length && delMany(removed, database()),
      kept.length && setMany(kept, database()),
    ]).catch(() =>
      setError(
        'Some changes could not be saved. Download an encrypted copy before leaving.',
      ),
    );
  }
  return { book, save, error };
}
export const dateKey = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
export function snapshot(profile, book) {
  const skills = Object.values(profile.skills);
  const trials = skills.filter((s) => s.attempts);
  const count = (prefix) =>
    Object.keys(book).filter((k) => k.startsWith(prefix)).length;
  return [
    skills.reduce((n, s) => n + s.attempts, 0),
    trials.length,
    count('tried/'),
    count('done/'),
    count('learn/'),
    count('day/'),
  ].join(',');
}
const encoder = new TextEncoder();
async function archiveKey(password, salt) {
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
export async function encryptBackup(password, profile, book) {
  if (password.length < 12) throw new Error('Use at least 12 characters.');
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = JSON.stringify({
    version: 1,
    profile: buildExportBackup(profile).json,
    book,
  });
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await archiveKey(password, salt),
    encoder.encode(plain),
  );
  return new Blob([salt, iv, data]);
}
export async function decryptBackup(password, bytes) {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(16, 28) },
    await archiveKey(password, bytes.slice(0, 16)),
    bytes.slice(28),
  );
  const { version, profile, book } = JSON.parse(
    new TextDecoder().decode(plain),
  );
  const result = parseImportBackup(profile, ALL_SKILL_IDS);
  if (
    version !== 1 ||
    !result.ok ||
    !book ||
    Array.isArray(book) ||
    typeof book !== 'object' ||
    Object.values(book).some((v) => typeof v !== 'string')
  )
    throw new Error('Invalid archive');
  return { profile: result.profile, book };
}
// Replace notebook keys in a single transaction.
export async function replaceNotebook(book) {
  await database()(
    'readwrite',
    (object) =>
      new Promise((resolve, reject) => {
        object.transaction.oncomplete = resolve;
        object.transaction.onabort = reject;
        object.clear();
        for (const [key, value] of Object.entries(book)) object.put(value, key);
      }),
  );
}
