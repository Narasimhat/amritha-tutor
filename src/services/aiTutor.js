/**
 * Optional BYOK AI Coach client (off by default, behind explicit parent consent).
 * - Never sends learner name or full history — ONLY current question, her answer, and skill title.
 * - Uses AbortController timeout (15s) and graceful offline fallback on CORS/network errors.
 * - Anthropic direct browser header + Gemini x-goog-api-key header (never in URL).
 */

export const SOCRATIC_SYSTEM_PROMPT = [
  'You are a warm, patient, encouraging tutor for an 11-year-old student (Grade 5/6).',
  'Use a Socratic style: celebrate effort, spot what she did well, and give ONE clear, age-appropriate nudge or mini-example.',
  'Do NOT give away the final answer on the first ask—help her discover the next step herself.',
  'Keep your reply short (3–5 sentences max) and friendly.'
].join(' ');

export function buildSafeTutorPayload({ skillTitle, questionPrompt, learnerAnswer }) {
  return [
    `Skill: ${String(skillTitle || 'General Practice')}`,
    `Question: ${String(questionPrompt || '')}`,
    learnerAnswer ? `Student attempt: ${String(learnerAnswer)}` : 'Student attempt: (asking for a hint before answering)',
    'Please give a warm Socratic hint without giving away the final answer.'
  ].join('\n');
}

export async function askAiCoach(
  { provider, apiKey, model, skillTitle, questionPrompt, learnerAnswer },
  { fetchImpl = globalThis.fetch, timeoutMs = 15000 } = {}
) {
  if (!apiKey || !String(apiKey).trim()) {
    return { ok: false, offlineFallback: true, message: 'No API key configured. Using offline hints instead.' };
  }
  const key = String(apiKey).trim();
  const userMessage = buildSafeTutorPayload({ skillTitle, questionPrompt, learnerAnswer });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response;
    if (provider === 'anthropic') {
      response = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: model || 'claude-haiku-4-5',
          max_tokens: 220,
          system: SOCRATIC_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userMessage }]
        })
      });
      if (!response.ok) {
        return { ok: false, offlineFallback: true, message: `AI Coach unavailable (HTTP ${response.status}). Offline hints are still ready!` };
      }
      const data = await response.json();
      const text = data?.content?.[0]?.text || '';
      return text
        ? { ok: true, text }
        : { ok: false, offlineFallback: true, message: 'Empty response from AI Coach. Try the offline hints!' };
    }

    if (provider === 'gemini') {
      const targetModel = encodeURIComponent(model || 'gemini-helium');
      response = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': key
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SOCRATIC_SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: userMessage }] }],
            generationConfig: {
              thinkingConfig: { thinkingLevel: 'minimal' }
            }
          })
        }
      );
      if (!response.ok) {
        return { ok: false, offlineFallback: true, message: `AI Coach unavailable (HTTP ${response.status}). Offline hints are still ready!` };
      }
      const data = await response.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.filter((p) => !p.thought && p.text).map((p) => p.text).join('') || parts[0]?.text || '';
      return text
        ? { ok: true, text }
        : { ok: false, offlineFallback: true, message: 'Empty response from AI Coach. Try the offline hints!' };
    }

    // Default: OpenAI
    response = await fetchImpl('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        max_completion_tokens: 220,
        messages: [
          { role: 'system', content: SOCRATIC_SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ]
      })
    });
    if (!response.ok) {
      return { ok: false, offlineFallback: true, message: `AI Coach unavailable (HTTP ${response.status}). Offline hints are still ready!` };
    }
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content || '';
    return text
      ? { ok: true, text }
      : { ok: false, offlineFallback: true, message: 'Empty response from AI Coach. Try the offline hints!' };
  } catch (err) {
    const isAbort = err?.name === 'AbortError';
    return {
      ok: false,
      offlineFallback: true,
      message: isAbort
        ? 'AI Coach timed out. Falling back to offline hints!'
        : 'AI Coach could not connect (offline or browser CORS blocked). Falling back to offline hints!'
    };
  } finally {
    clearTimeout(timer);
  }
}
