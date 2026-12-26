/**
 * Browser-native SpeechSynthesis pronunciation helper (zero external calls, works on macOS & iOS Safari).
 */

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function speakText(text, lang = 'en-US') {
  if (!isSpeechSupported() || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = lang;
    utter.rate = lang.startsWith('de') ? 0.9 : 0.96;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const prefix = lang.slice(0, 2).toLowerCase();
    const preferred =
      voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
