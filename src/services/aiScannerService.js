/**
 * CRX ScamShield AI - AI Document, Poster & Live Stream Scanning Engine
 * Evaluates extracted content via the secure backend (/api/scan/analyze) so no secret
 * API keys are bundled into the frontend or exposed to browser network logs.
 */
import { getApiConfig, getCustomApiKey } from './aiChatService.js';

/**
 * Evaluates document, poster, or conversation text with Groq / xAI LLM via the backend proxy.
 */
export async function analyzeWithAi(text = '', filename = '', forensicContext = null) {
  if (!text || text.trim().length < 15) {
    return null;
  }

  const config = getApiConfig();
  const overrideKey = getCustomApiKey();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);

  try {
    const response = await fetch(config.scanEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(overrideKey ? { 'x-custom-ai-key': overrideKey } : {}),
      },
      body: JSON.stringify({
        text: text.slice(0, 4500),
        filename,
        forensicContext,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      console.warn(
        '[CRX AI Scanner] Backend AI scan unavailable, falling back to local forensic engine:',
        errJson.errorCode || response.status
      );
      return null;
    }

    const data = await response.json();
    if (data?.ok && data.analysis) {
      return data.analysis;
    }
    return null;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn(
      '[CRX AI Scanner] AI scan request failed, relying on local forensic engine:',
      err?.name === 'AbortError' ? 'TIMEOUT' : err?.message
    );
    return null;
  }
}
