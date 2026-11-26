import { env } from '../../../lib/server/runtime-env';
import { getSnapshot } from '../../../src/analytics.mjs';
import { geminiSettings } from '../../../src/gemini-config.mjs';
import { runGeminiAnalysis } from '../../../src/gemini-assistant.mjs';
import { apiError, body, cleanText, effectiveSource, json, loadWorkspace, validateDate } from '../workspace';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const input = await body(request);
    const message = cleanText(input.message, 'Question', 3000, true);
    const asOf = input.asOf || '2025-04-20';
    validateDate(asOf);
    const history = Array.isArray(input.history)
      ? input.history.filter((row: any) => row && ['user', 'assistant'].includes(row.role) && typeof row.content === 'string')
        .slice(-12).map((row: any) => ({ role: row.role, content: row.content.slice(0, 5000) }))
      : [];
    const { state, revision } = await loadWorkspace();
    const raw = effectiveSource(state);
    const snapshot = getSnapshot(raw, asOf);
    return json(await runGeminiAnalysis({
      raw, state, snapshot, message, history, asOf, revision,
      apiKey: env.GEMINI_API_KEY, model: geminiSettings(env).model,
    }));
  } catch (error) {
    return apiError(error);
  }
}
