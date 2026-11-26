import { storageMode } from './runtime-config.mjs';

// Stable model with function calling, structured output and a free tier.
// Verified against Google's model and pricing documentation on 2026-11-26.
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function geminiKey(env) {
  if (storageMode(env) === 'local') return undefined;
  return typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() || undefined : undefined;
}

/** Safe metadata only: never put the credential in a state/health response. */
export function geminiSettings(env) {
  return {
    enabled: Boolean(geminiKey(env)),
    provider: 'Google Gemini',
    model: typeof env.GEMINI_MODEL === 'string' && env.GEMINI_MODEL.trim() ? env.GEMINI_MODEL.trim() : DEFAULT_GEMINI_MODEL,
  };
}
