import 'server-only';
import { geminiKey } from '../../src/gemini-config.mjs';

// This object is never imported by a Client Component or exposed as JSON.
export const env = new Proxy(process.env, {
  get(target, property) {
    // Local QA remains disconnected even when the host has a real Gemini key.
    if (property === 'GEMINI_API_KEY') return geminiKey(target);
    return Reflect.get(target, property);
  },
});
