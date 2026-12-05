/**
 * CRX ScamShield AI / CyberShield - Frontend AI Chat Service
 * Communicates strictly with the secure CyberShield backend proxy (/api/chat, /api/health)
 * so secret Groq / xAI API keys remain server-side and are never exposed in the browser.
 */

export const CUSTOM_AI_KEY_STORAGE = 'scamshield_custom_ai_key';

export function getApiBaseUrl() {
  const procEnv = typeof process !== 'undefined' ? process.env : undefined;
  const rawBase = (import.meta.env?.VITE_API_BASE_URL || procEnv?.VITE_API_BASE_URL || '').trim();
  return rawBase.replace(/\/+$/, '');
}

export function getCustomApiKey() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return (window.localStorage.getItem(CUSTOM_AI_KEY_STORAGE) || '').trim();
    }
  } catch {
    // ignore storage access errors
  }
  return '';
}

export function saveCustomApiKey(key = '') {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const cleaned = (key || '').trim();
      if (cleaned) {
        window.localStorage.setItem(CUSTOM_AI_KEY_STORAGE, cleaned);
      } else {
        window.localStorage.removeItem(CUSTOM_AI_KEY_STORAGE);
      }
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function clearCustomApiKey() {
  saveCustomApiKey('');
}

/**
 * Returns safe client-side metadata describing backend proxy mode (never exposes server secret keys).
 */
export function getApiConfig(customKey = '') {
  const overrideKey = (customKey || getCustomApiKey() || '').trim();
  const isXai = overrideKey.startsWith('xai-');
  const apiBase = getApiBaseUrl();

  return {
    endpoint: `${apiBase}/api/chat`,
    healthEndpoint: `${apiBase}/api/health`,
    scanEndpoint: `${apiBase}/api/scan/analyze`,
    model: isXai ? 'grok-2-latest' : 'openai/gpt-oss-120b',
    provider: isXai ? 'xAI Grok' : 'Groq AI',
    isConfigured: true,
    hasCustomOverride: Boolean(overrideKey),
    keySource: overrideKey ? 'custom-header' : 'backend-env',
  };
}

/**
 * Queries /api/health on the Express backend to verify server & Groq API connectivity.
 */
export async function checkBackendAiHealth(validate = true, customApiKey = '') {
  const config = getApiConfig(customApiKey);
  const overrideKey = (customApiKey || getCustomApiKey() || '').trim();
  const headers = overrideKey ? { 'x-custom-ai-key': overrideKey } : {};
  const url = `${config.healthEndpoint}${validate ? '?validate=true' : ''}`;

  try {
    const response = await fetch(url, { method: 'GET', headers });
    const contentType = response.headers.get('content-type') || '';

    if (!response.ok || !contentType.includes('application/json')) {
      return {
        reachable: false,
        configured: false,
        valid: false,
        provider: 'Groq AI',
        model: config.model,
        error: `BACKEND_HTTP_${response.status}: Backend health endpoint unavailable.`,
      };
    }

    const data = await response.json();
    return {
      reachable: true,
      configured: Boolean(data.configured),
      valid: data.valid,
      provider: data.provider || 'Groq AI',
      model: data.model || config.model,
      keySource: data.keySource || 'none',
      error: data.error || null,
    };
  } catch (err) {
    console.warn('[CRX AI Chat Service] Backend health check failed:', err?.message);
    return {
      reachable: false,
      configured: false,
      valid: false,
      provider: 'Groq AI',
      model: config.model,
      error: `BACKEND_UNREACHABLE: ${err?.message || 'Cannot connect to /api/health'}`,
    };
  }
}

function buildConversationMessages(conversationHistory = []) {
  return conversationHistory
    .filter((m) => (m.content || m.text || '').trim().length > 0 && !m.isError)
    .map((m) => ({
      role: m.role || (m.sender === 'user' ? 'user' : 'assistant'),
      content: (m.content || m.text || '').trim(),
    }));
}

async function parseBackendError(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    const rawText = await response.text().catch(() => '');
    return { errorCode: `HTTP_${response.status}`, error: rawText || `HTTP ${response.status}` };
  }
  return {
    errorCode: payload?.errorCode || `HTTP_${response.status}`,
    error: payload?.error || payload?.message || `HTTP ${response.status}`,
  };
}

/**
 * Streams a conversational AI response from the backend Groq proxy (/api/chat) token-by-token.
 * Throws descriptive errors for missing server key, invalid key, rate limits, or unreachable backend.
 *
 * @param {Array<{ role?: string, sender?: string, content?: string, text?: string }>} conversationHistory
 * @param {Object|null} [activeScan]
 * @param {{ customApiKey?: string, onToken?: (delta: string, fullText: string) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<string>} Complete streamed assistant reply
 */
export async function streamChatMessage(conversationHistory = [], activeScan = null, options = {}) {
  const { customApiKey = '', onToken, signal } = options;
  const config = getApiConfig(customApiKey);
  const overrideKey = (customApiKey || getCustomApiKey() || '').trim();
  const messages = buildConversationMessages(conversationHistory);

  const headers = {
    'Content-Type': 'application/json',
    ...(overrideKey ? { 'x-custom-ai-key': overrideKey } : {}),
  };

  let response;
  try {
    response = await fetch(config.endpoint, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        messages,
        activeScan,
        stream: true,
      }),
    });
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') {
      throw networkErr;
    }
    const err = new Error(
      `NETWORK_ERROR: Cannot reach CyberShield AI backend (${config.endpoint}). Start the backend server with "npm run dev" or "npm run server".`
    );
    console.error('[CRX AI Chat Service]', err.message, networkErr);
    throw err;
  }

  if (!response.ok) {
    const parsedErr = await parseBackendError(response);
    const errCode = parsedErr.errorCode || '';
    const errText = parsedErr.error || '';

    if (response.status === 503 || errCode === 'MISSING_API_KEY' || errText.includes('MISSING_API_KEY')) {
      const err = new Error(
        `MISSING_API_KEY: ${errText || 'GROQ_API_KEY is not configured in server/.env.'}`
      );
      console.error('[CRX AI Chat Service]', err.message);
      throw err;
    }

    if (response.status === 401 || response.status === 403 || errCode === 'INVALID_API_KEY') {
      const err = new Error(`INVALID_API_KEY: ${errText || 'Groq API key was rejected.'}`);
      console.error('[CRX AI Chat Service]', err.message);
      throw err;
    }

    if (response.status === 429 || errCode === 'RATE_LIMIT_EXCEEDED') {
      const err = new Error(`RATE_LIMIT_EXCEEDED: ${errText || 'Rate limit reached.'}`);
      console.error('[CRX AI Chat Service]', err.message);
      throw err;
    }

    if (response.status === 404 || response.status === 502 || response.status === 504) {
      const err = new Error(
        `BACKEND_UNAVAILABLE (${response.status}): ${errText || 'CyberShield AI backend proxy is unavailable.'}`
      );
      console.error('[CRX AI Chat Service]', err.message);
      throw err;
    }

    const err = new Error(`API_ERROR (${response.status}): ${errText}`);
    console.error('[CRX AI Chat Service]', err.message);
    throw err;
  }

  const contentType = response.headers.get('content-type') || '';

  if (!response.body || !contentType.includes('text/event-stream')) {
    const data = await response.json();
    const replyText = (data.reply || data.choices?.[0]?.message?.content || '').trim();
    if (!replyText) {
      throw new Error('EMPTY_RESPONSE: Backend returned no AI response text.');
    }
    if (typeof onToken === 'function') {
      onToken(replyText, replyText);
    }
    return replyText;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';

  const processLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line || !line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (payload === '[DONE]') return;

    try {
      const parsed = JSON.parse(payload);
      const delta = parsed.choices?.[0]?.delta?.content;
      if (typeof delta === 'string' && delta.length > 0) {
        fullText += delta;
        if (typeof onToken === 'function') {
          onToken(delta, fullText);
        }
      }
    } catch {
      // Ignore partial chunk or keep-alive SSE payload
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      processLine(line);
    }
  }

  const trailing = decoder.decode();
  if (trailing) {
    buffer += trailing;
  }
  for (const line of buffer.split(/\r?\n/)) {
    processLine(line);
  }

  const trimmed = fullText.trim();
  if (!trimmed) {
    throw new Error('EMPTY_RESPONSE: AI stream finished without producing content.');
  }

  return trimmed;
}

/**
 * Non-streaming wrapper around `streamChatMessage`.
 */
export async function sendChatMessage(conversationHistory = [], activeScan = null, customApiKey = '') {
  return streamChatMessage(conversationHistory, activeScan, { customApiKey });
}
