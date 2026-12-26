import { CLOUD_PROVIDERS, DEFAULT_AGENT_ROUTING } from './profileStore.js';

export const PUBLIC_APP_URL = 'https://narasimhat.github.io/amritha-tutor/';

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64url) {
  const normalized = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encode cloud API keys + agent routing into a compact base64url token
 * for 1-scan QR pairing across devices. Never includes learner name or local Ollama URL.
 */
export function encodePairingToken(aiSettings) {
  const keys = {};
  for (const p of CLOUD_PROVIDERS) {
    const val = String(aiSettings?.keys?.[p] || '').trim();
    if (val) keys[p] = val;
  }
  const routing = {};
  for (const role of Object.keys(DEFAULT_AGENT_ROUTING)) {
    const r = aiSettings?.routing?.[role];
    if (r && CLOUD_PROVIDERS.includes(r)) {
      routing[role] = r;
    }
  }
  const payload = {
    v: 1,
    c: Boolean(aiSettings?.consentAccepted),
    k: keys,
    r: routing
  };
  return toBase64Url(JSON.stringify(payload));
}

/**
 * Extract the raw token from a URL hash (#setup=...), full URL, or "setup:..." code.
 */
export function extractPairingToken(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  const hashMatch = text.match(/#setup=([A-Za-z0-9_-]+)/);
  if (hashMatch) return hashMatch[1];
  const prefixMatch = text.match(/^setup:([A-Za-z0-9_-]+)$/);
  if (prefixMatch) return prefixMatch[1];
  if (/^[A-Za-z0-9_-]{16,}$/.test(text)) return text;
  return '';
}

/**
 * Decode and validate a pairing token into a safe aiSettings patch.
 */
export function decodePairingToken(raw) {
  const token = extractPairingToken(raw);
  if (!token) return { ok: false, error: 'Not a valid pairing link or setup code.' };
  try {
    const parsed = JSON.parse(fromBase64Url(token));
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) {
      return { ok: false, error: 'Unsupported setup code version.' };
    }
    const keys = {};
    let keyCount = 0;
    if (parsed.k && typeof parsed.k === 'object') {
      for (const p of CLOUD_PROVIDERS) {
        if (typeof parsed.k[p] === 'string' && parsed.k[p].trim()) {
          keys[p] = parsed.k[p].trim();
          keyCount += 1;
        }
      }
    }
    if (keyCount === 0) {
      return { ok: false, error: 'Setup code does not contain any API keys.' };
    }
    const routing = {};
    if (parsed.r && typeof parsed.r === 'object') {
      for (const role of Object.keys(DEFAULT_AGENT_ROUTING)) {
        if (CLOUD_PROVIDERS.includes(parsed.r[role])) {
          routing[role] = parsed.r[role];
        }
      }
    }
    return {
      ok: true,
      keyCount,
      aiPatch: {
        consentAccepted: Boolean(parsed.c) || keyCount > 0,
        keys,
        routing
      }
    };
  } catch {
    return { ok: false, error: 'Could not read setup code. Make sure you copied the whole thing.' };
  }
}

export function buildPairingUrl(aiSettings, baseUrl = PUBLIC_APP_URL) {
  const cleanBase = String(baseUrl || PUBLIC_APP_URL).split('#')[0];
  return `${cleanBase}#setup=${encodePairingToken(aiSettings)}`;
}

/**
 * Compact 1-scan Progress Sync (Mac <-> iPhone):
 * Encodes stars, diagnostic flag, learner name, preferred style/interests, and practiced/non-default skills.
 * Never includes API keys.
 */
export function encodeProgressToken(profile) {
  const compactSkills = {};
  for (const [id, s] of Object.entries(profile?.skills || {})) {
    if (!s) continue;
    if (s.mastery > 0 || s.attempts > 0 || s.tier > 1) {
      compactSkills[id] = [
        s.mastery || 0,
        s.tier || 1,
        s.streak || 0,
        s.attempts || 0,
        s.correct || 0,
        s.hintsUsed || 0,
        s.nextReviewAt ? Date.parse(s.nextReviewAt) || 0 : 0
      ];
    }
  }
  const payload = {
    v: 1,
    n: String(profile?.learnerName || '').slice(0, 24),
    d: profile?.diagnosticCompleted ? 1 : 0,
    st: profile?.totalStars || 0,
    ps: profile?.learnerModel?.preferredStyle || 'visual',
    in: (profile?.learnerModel?.interests || []).slice(0, 6),
    sk: compactSkills
  };
  return toBase64Url(JSON.stringify(payload));
}

export function extractProgressToken(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  const hashMatch = text.match(/#sync=([A-Za-z0-9_-]+)/);
  if (hashMatch) return hashMatch[1];
  const prefixMatch = text.match(/^sync:([A-Za-z0-9_-]+)$/);
  if (prefixMatch) return prefixMatch[1];
  return '';
}

export function decodeProgressToken(raw, baseProfile) {
  const token = extractProgressToken(raw);
  if (!token) return { ok: false, error: 'Not a valid progress sync link or code.' };
  try {
    const parsed = JSON.parse(fromBase64Url(token));
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) {
      return { ok: false, error: 'Unsupported progress sync version.' };
    }
    const mergedSkills = { ...(baseProfile?.skills || {}) };
    let syncedCount = 0;
    if (parsed.sk && typeof parsed.sk === 'object') {
      for (const [id, arr] of Object.entries(parsed.sk)) {
        if (!mergedSkills[id] || !Array.isArray(arr)) continue;
        const [mastery, tier, streak, attempts, correct, hintsUsed, nextMs] = arr;
        const prev = mergedSkills[id];
        // Merge smartly: keep higher progress / more attempts
        if ((attempts || 0) >= (prev.attempts || 0) || (mastery || 0) > (prev.mastery || 0)) {
          mergedSkills[id] = {
            ...prev,
            mastery: Math.max(0, Math.min(100, Number(mastery) || 0)),
            tier: Math.max(1, Math.min(3, Number(tier) || 1)),
            streak: Math.max(0, Number(streak) || 0),
            attempts: Math.max(0, Number(attempts) || 0),
            correct: Math.max(0, Number(correct) || 0),
            hintsUsed: Math.max(0, Number(hintsUsed) || 0),
            counter: Math.max(prev.counter || 0, Number(attempts) || 0),
            nextReviewAt: nextMs ? new Date(nextMs).toISOString() : prev.nextReviewAt
          };
          syncedCount += 1;
        }
      }
    }
    const mergedProfile = {
      ...baseProfile,
      learnerName: parsed.n || baseProfile?.learnerName || 'Amritha',
      diagnosticCompleted: Boolean(parsed.d) || Boolean(baseProfile?.diagnosticCompleted),
      totalStars: Math.max(baseProfile?.totalStars || 0, Number(parsed.st) || 0),
      skills: mergedSkills,
      learnerModel: {
        ...(baseProfile?.learnerModel || {}),
        preferredStyle: parsed.ps || baseProfile?.learnerModel?.preferredStyle || 'visual',
        interests: Array.isArray(parsed.in) && parsed.in.length ? parsed.in : baseProfile?.learnerModel?.interests || ['space', 'animals', 'books', 'drawing']
      }
    };
    return { ok: true, syncedCount, profile: mergedProfile };
  } catch {
    return { ok: false, error: 'Could not read progress sync code.' };
  }
}

export function buildProgressSyncUrl(profile, baseUrl = PUBLIC_APP_URL) {
  const cleanBase = String(baseUrl || PUBLIC_APP_URL).split('#')[0];
  return `${cleanBase}#sync=${encodeProgressToken(profile)}`;
}
