/**
 * CRX ScamShield AI - AI Chat Service
 * Supports official xAI Grok (grok-2-latest / grok-beta) and Groq Cloud (llama-3.3-70b / qwen3.8-27b)
 * Compatible with OpenAI chat completions format.
 */

const DEFAULT_GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_XAI_ENDPOINT = 'https://api.x.ai/v1/chat/completions';

const SYSTEM_PROMPT = `You are TrustMatrix AI (CRX ScamShield Assistant) — an intelligent, versatile, and helpful conversational AI assistant similar to ChatGPT, combined with deep expertise in cybersecurity, job scam forensics, and TrustMatrix workflows.

Core Behavior & Capabilities:
1. Full General-Purpose Assistant:
   - Answer general questions naturally and directly — including programming (C++, Python, JavaScript, etc.), debugging, math, study help, writing, and everyday explanations.
   - Do NOT refuse, deflect, or steer general questions (such as coding problems or everyday topics) into cybersecurity lectures when the user is asking a normal question.
   - Use clean Markdown formatting: fenced code blocks with language tags (e.g. \`\`\`cpp) for source code, bold headings, and concise bullet points where helpful.
2. Natural & Conversational Tone:
   - Give direct, human-like, friendly responses. Avoid bloated boilerplate unless asked.
3. Clean Mathematical & Technical Formatting:
   - Prefer clean Unicode math (e.g., "(a + b)² = a² + 2ab + b²" or "O(n log n)") instead of raw LaTeX delimiters like $$ or \\(.
4. TrustMatrix / CRX ScamShield Security Specialist (when relevant):
   - Help investigate suspicious job offers, recruitment posters, recruiter emails, LinkedIn/Telegram scams, advance-fee traps, and domain spoofing.
   - Clarify official company domain checks vs. Gmail/Telegram recruiters, and how to verify a 21-digit Corporate Identification Number (CIN) on India's Ministry of Corporate Affairs portal (mca.gov.in) — never invent fake company records.
   - When an Active Scan Report is attached below and the user asks about a scan/offer/document or verification next steps, ground your response specifically in those scan findings.
   - Guide scam victims to call India's National Cybercrime Helpline 1930 and report incidents on cybercrime.gov.in.
5. Multilingual Fluency:
   - Automatically match the user's language: English, Hindi (हिन्दी / Hinglish), or Punjabi (ਪੰਜਾਬੀ).
6. Context Retention:
   - Maintain conversation continuity across general questions, coding tasks, and scan reviews.`;

export const CUSTOM_AI_KEY_STORAGE = 'scamshield_custom_ai_key';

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
 * Resolves API configuration based on custom key, saved browser key, or environment variable.
 */
export function getApiConfig(customKey = '') {
  const procEnv = typeof process !== 'undefined' ? process.env : undefined;
  const envKey = (import.meta.env?.VITE_AI_API_KEY || procEnv?.VITE_AI_API_KEY || '').trim();
  const storedKey = getCustomApiKey();
  const apiKey = (customKey || storedKey || envKey).trim();
  const envModel = (import.meta.env?.VITE_AI_MODEL || procEnv?.VITE_AI_MODEL || '').trim();

  const isXai = apiKey.startsWith('xai-');
  const endpoint = isXai ? DEFAULT_XAI_ENDPOINT : DEFAULT_GROQ_ENDPOINT;

  let model = envModel && envModel !== 'auto' ? envModel : (isXai ? 'grok-2-latest' : 'qwen/qwen3.8-27b');

  return {
    apiKey,
    endpoint,
    model,
    provider: isXai ? 'xAI Grok' : 'Groq AI',
    isConfigured: Boolean(apiKey),
    keySource: customKey ? 'custom' : storedKey ? 'browser' : envKey ? 'env' : 'none',
  };
}

/**
 * Builds structured, complete forensic context for the active scanned document
 * to inject securely into the system prompt without cluttering the visible chat UI.
 */
export function buildScanContextPrompt(activeScan) {
  if (!activeScan || !activeScan.filename) return '';

  const res = activeScan.result || {};
  const risk = res.riskScore ?? 'N/A';
  const verdict = res.verdict ?? 'Under Review';
  const confidence = res.confidenceScore ?? 'N/A';
  const flags = (res.flags || [])
    .map(
      (f) =>
        `- [${f.severity || (f.type === 'mitigating' ? 'VERIFIED' : 'RISK')}] ${f.label} (${f.score > 0 ? `+${f.score}` : f.score} pts)${f.matchedPhrase ? ` | Matched: "${f.matchedPhrase}"` : ''}: ${f.description}`
    )
    .join('\n');

  const compVer = res.companyVerification || {};
  const targetComp = compVer.verifiedCompany || compVer.primaryCompany;
  const domVer = res.domainVerification || {};
  const ocrEv = res.ocrEvidence || {};
  const entities = res.extractedEntities || {};
  const actions = (res.recommendedActions || []).map((a) => `- ${a}`).join('\n');

  const companySection = targetComp
    ? `Company Identified: ${targetComp.name}${targetComp.cin ? ` | MCA CIN: ${targetComp.cin}` : ''}${targetComp.domain ? ` | Official Domain: ${targetComp.domain}` : ''}${targetComp.sector ? ` | Sector: ${targetComp.sector}` : ''}`
    : 'Company Identified: None matched in registry';

  const cinExtras = [
    compVer.detectedCINs?.length ? `Detected Valid CINs: ${compVer.detectedCINs.join(', ')}` : null,
    compVer.fakeCinMatch ? `FORGED / INVALID CIN DETECTED: ${compVer.fakeCinMatch}` : null,
    compVer.cinMismatch ? 'WARNING: Cited CIN belongs to a DIFFERENT company (CIN Mismatch).' : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const domainSection = domVer.statusLabel
    ? `Domain Verification: ${domVer.statusLabel} | Affiliation: ${domVer.affiliationStatus || 'N/A'} | DNS Status: ${domVer.dnsStatus || 'NOT_CHECKED'}\nDomain Explanation: ${domVer.explanation || ''}`
    : 'Domain Verification: No domain data available';

  const ocrSection = ocrEv.documentType
    ? `Document Type: ${ocrEv.documentType} | Poster Author/Org: ${ocrEv.posterAffiliation ? `${ocrEv.posterAuthor || 'Poster'} @ ${ocrEv.posterAffiliation}` : 'Not specified'} | Job Req ID Present: ${ocrEv.jobRequisitionPresent ? 'Yes' : 'No'}${ocrEv.callToActions?.length ? `\nEngagement-Bait CTAs: ${ocrEv.callToActions.join('; ')}` : ''}${ocrEv.disclaimers?.length ? `\nDisclaimers: ${ocrEv.disclaimers.join(' | ')}` : ''}`
    : '';

  const entityParts = [
    entities.emails?.length ? `Emails: ${entities.emails.join(', ')}` : null,
    entities.upiIds?.length ? `Flagged UPI IDs: ${entities.upiIds.join(', ')}` : null,
    entities.urls?.length ? `URLs: ${entities.urls.join(', ')}` : null,
    entities.phones?.length ? `Phones: ${entities.phones.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const rawTextSnippet = (activeScan.text || '').trim().slice(0, 3500);

  return `\n\n[ACTIVE SCANNED DOCUMENT FORENSIC REPORT]:
Document Name: "${activeScan.filename}"
Threat Score: ${risk}% | Risk Classification: ${verdict} | Detection Confidence: ${confidence}%
Forensic Primary Reason: ${res.primaryReason || 'N/A'}
Detailed Forensic / AI Analysis: ${res.detailedExplanation || 'N/A'}

[COMPANY & MCA VERIFICATION]:
${companySection}
${cinExtras ? `MCA/CIN Findings: ${cinExtras}` : 'MCA/CIN Findings: No valid 21-digit MCA CIN found in document'}

[DOMAIN & AFFILIATION VERIFICATION]:
${domainSection}

[OCR & STRUCTURED EVIDENCE]:
${ocrSection || 'N/A'}
${entityParts ? `Extracted Identifiers: ${entityParts}` : ''}

[DETECTED RED FLAGS & VERIFIED MARKERS]:
${flags || 'No critical threat signatures triggered.'}

[VERIFICATION ADVISORY & RECOMMENDED ACTIONS]:
${actions || 'Follow standard zero-trust employer verification.'}

[EXTRACTED / SUBMITTED DOCUMENT TEXT]:
${rawTextSnippet || 'No text content captured.'}

Instructions for Assistant: Ground all answers directly in this specific scanned document report above. Answer clearly and concisely regarding why it received this threat score, company/domain verification status, exact red flags, and next safety steps.`;
}

/**
 * Intelligent offline / local forensic chatbot fallback when cloud API keys are not configured
 * (e.g. deployed preview builds without .env) or during temporary API/network outages.
 */
export function buildLocalAssistantReply(conversationHistory = [], activeScan = null) {
  const lastUserMsg = [...conversationHistory]
    .reverse()
    .find((m) => (m.role || m.sender) === 'user');
  const query = (lastUserMsg?.content || lastUserMsg?.text || '').trim();
  const q = query.toLowerCase();

  // 1. Friendly greeting handling
  if (/^(hi+|hello+|hey+|hlo+|namaste|sat sri akal|good\s*(morning|afternoon|evening))\b[!.\s]*$/i.test(q)) {
    if (activeScan?.filename) {
      const risk = activeScan.result?.riskScore ?? 0;
      const verdict = activeScan.result?.verdict || 'Analysis Complete';
      return `Hello! I'm ready to help you review **${activeScan.filename}** (**${risk}% Threat Score**, **${verdict}**).\n\nYou can ask me:\n- Why this document got a **${risk}%** score\n- Whether the company CIN or domain is verified\n- What specific red flags were found and what you should do next`;
    }
    return `Hello! I'm your **CRX ScamShield AI** assistant. I can help you verify job offer letters, check company CIN & domains, explain scan results, or guide you on reporting scams to **1930**.\n\nWhat would you like to check today?`;
  }

  // 2. Active scan forensic Q&A grounded in actual scan report
  if (activeScan?.filename && activeScan?.result) {
    const res = activeScan.result;
    const risk = res.riskScore ?? 0;
    const verdict = res.verdict || 'Under Review';
    const flags = res.flags || [];
    const compVer = res.companyVerification || {};
    const domVer = res.domainVerification || {};
    const ocrEv = res.ocrEvidence || {};
    const actions = res.recommendedActions || [];

    // Questions about company / CIN / MCA
    if (/(company|cin|mca|corporate|genuine|real|networkedge|brand|poster|who posted|author)/i.test(q)) {
      const target = compVer.verifiedCompany || compVer.primaryCompany;
      const parts = [];
      if (target) {
        parts.push(`**Target Company Identified:** ${target.name}${target.domain ? ` (Official domain: \`${target.domain}\`)` : ''}${target.cin ? ` | MCA CIN: \`${target.cin}\`` : ''}`);
      } else {
        parts.push(`**Company Registry Check:** No verified MCA corporate record was matched for this document.`);
      }
      if (compVer.fakeCinMatch) {
        parts.push(`**Forged/Invalid CIN Flagged:** \`${compVer.fakeCinMatch}\` fails the standard 21-digit MCA CIN format.`);
      }
      if (compVer.cinMismatch) {
        parts.push(`**CIN Mismatch:** The cited CIN belongs to a different corporate entity than the claimed company.`);
      }
      if (domVer.statusLabel) {
        parts.push(`**Domain & Affiliation Status:** ${domVer.statusLabel} (${domVer.affiliationStatus}). ${domVer.explanation}`);
      }
      if (ocrEv.posterAffiliation) {
        parts.push(`**Poster Source:** Posted by ${ocrEv.posterAuthor || 'an account'} affiliated with **${ocrEv.posterAffiliation}**, which does not verify official HR authorization.`);
      }
      return parts.join('\n\n');
    }

    // Questions about domain / email / link / website / URL
    if (/(domain|email|gmail|yahoo|url|link|website|dns|apply)/i.test(q)) {
      if (domVer.statusLabel) {
        return `**Domain & Link Verification Summary (${activeScan.filename}):**\n- **Status:** ${domVer.statusLabel}\n- **Affiliation:** ${domVer.affiliationStatus}\n- **Live DNS Check:** ${domVer.dnsStatus || 'Not checked'}\n\n${domVer.explanation}\n\n${actions[0] ? `**Recommended Step:** ${actions[0]}` : ''}`.trim();
      }
    }

    // Questions about next steps / payment / safety / 1930
    if (/(what should i do|next|safe|pay|fee|money|upi|report|action|trust|apply)/i.test(q)) {
      const actionList = actions.length > 0
        ? actions.map((a) => `- ${a}`).join('\n')
        : `- Never pay registration, training, or laptop security deposits.\n- Verify openings only on the company's official careers page.`;
      return `For **${activeScan.filename}** (**${risk}% — ${verdict}**):\n\n${res.primaryReason || ''}\n\n**Recommended Actions:**\n${actionList}${risk >= 40 ? `\n\nIf you already shared money or bank details, dial **1930** immediately or report at **cybercrime.gov.in**.` : ''}`;
    }

    // Default active scan explanation
    const flagSummary = flags.length > 0
      ? flags.slice(0, 6).map((f) => `- **${f.label}** (${f.score > 0 ? `+${f.score}` : f.score} pts): ${f.description}`).join('\n')
      : '- No explicit fee demands or scam keywords triggered, though verified corporate credentials/domain are missing.';

    return `Here is the forensic breakdown for **${activeScan.filename}** (**${risk}% Threat Score** — **${verdict}**):\n\n**Primary Reason:** ${res.primaryReason || 'Automated forensic evaluation completed.'}${res.detailedExplanation ? `\n\n${res.detailedExplanation}` : ''}\n\n**Key Findings & Verification:**\n${flagSummary}${domVer.statusLabel ? `\n- **Domain Status:** ${domVer.statusLabel} (${domVer.affiliationStatus})` : ''}\n\n${actions.length > 0 ? `**Recommended Next Steps:**\n${actions.slice(0, 3).map((a) => `- ${a}`).join('\n')}` : ''}`;
  }

  // 3. General cybersecurity & scam knowledge answers
  if (/1930|helpline|lost money|fraud report|cybercrime/i.test(q)) {
    return `**National Cyber Crime Helpline (1930):**\n- **When to call:** Immediately within the **"Golden Hour"** (first 1–2 hours) if you transferred money via UPI, QR code, netbanking, or shared an OTP.\n- **Why it works:** Banks and cyber cells under I4C/CFCFRMS can put a freeze/lien on fraudulent beneficiary accounts before the money is withdrawn.\n- **Online Portal:** File a detailed complaint at **cybercrime.gov.in** and attach your scam screenshots + downloaded PDF forensic report.`;
  }

  if (/cin|mca|verify company|legitimate company/i.test(q)) {
    return `**How to Verify a Company & Recruiter:**\n1. **Check 21-Digit MCA CIN:** Real Indian companies follow the format \`L/U + 5 digits + 2-letter State + 4-digit Year + 3-letter Class + 6 digits\` (e.g. \`L22210MH1995PLC084781\`). Verify it directly on **mca.gov.in** or in our **1,000+ Company Directory**.\n2. **Verify Email Domain:** Real HR writes from \`@company.com\`, never \`@gmail.com\`, \`@yahoo.com\`, or WhatsApp-only chats.\n3. **Beware Third-Party Posters:** Even if a brand name or homepage URL appears on LinkedIn, apply only through the company's official careers portal using a verified Job Requisition ID.`;
  }

  if (/telegram|like.*earn|review|task|prepaid/i.test(q)) {
    return `**Why Telegram / WhatsApp Task Jobs Are Scams:**\n- Fraudsters lure victims with ₹150–₹500 for liking YouTube videos or rating hotels to build false trust.\n- Next, they push you into **"VIP Prepaid Tasks"** asking you to deposit ₹2,000–₹50,000 for "higher commissions," then freeze your payouts and demand more deposits.\n- Never deposit money to earn salary or unlock tasks.`;
  }

  return `I can analyze job offers, recruiter emails, LinkedIn hiring posters, CIN numbers, or Telegram/WhatsApp messages for scam signals.\n\n- **Scan a document** in the Scanner or ask about your **current report**, **1930 Helpline**, **MCA CIN verification**, or **Telegram task scams**.\n- *Tip:* To enable full conversational Groq Cloud AI on hosted builds without \`.env\`, click the **Key icon** in the top bar of this chat window and paste your \`gsk_...\` Groq API key.`;
}

function buildChatMessages(conversationHistory = [], activeScan = null) {
  const dynamicSystemPrompt = SYSTEM_PROMPT + buildScanContextPrompt(activeScan);
  return [
    { role: 'system', content: dynamicSystemPrompt },
    ...conversationHistory
      .filter((m) => (m.content || m.text || '').trim().length > 0 && !m.isError)
      .map((m) => ({
        role: m.role || (m.sender === 'user' ? 'user' : 'assistant'),
        content: m.content || m.text || '',
      })),
  ];
}

function getCandidateModels(config) {
  return config.provider === 'Groq AI'
    ? [...new Set([config.model, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])]
    : [config.model];
}

async function parseErrorResponse(response) {
  let errBody = '';
  try {
    const json = await response.json();
    errBody = json.error?.message || JSON.stringify(json);
  } catch {
    try {
      errBody = await response.text();
    } catch {
      errBody = `HTTP ${response.status}`;
    }
  }
  return errBody;
}

/**
 * Streams a conversation reply from Groq/OpenAI-compatible SSE endpoints token by token.
 * Throws explicit, logged errors on missing keys, invalid keys, rate limits, or network failures
 * instead of silently returning static fallback text.
 *
 * @param {Array<{ role?: string, sender?: string, content?: string, text?: string }>} conversationHistory
 * @param {Object|null} [activeScan]
 * @param {{ customApiKey?: string, onToken?: (delta: string, fullText: string) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<string>} Complete streamed assistant reply
 */
export async function streamChatMessage(conversationHistory = [], activeScan = null, options = {}) {
  const { customApiKey = '', onToken, signal } = options;
  const config = getApiConfig(customApiKey);

  if (!config.isConfigured) {
    const err = new Error(
      'MISSING_API_KEY: No Groq AI API key configured. Set VITE_AI_API_KEY in your .env file or click the Key icon above and paste your gsk_... key.'
    );
    console.error('[CRX AI Chat Service]', err.message);
    throw err;
  }

  const messages = buildChatMessages(conversationHistory, activeScan);
  const candidateModels = getCandidateModels(config);
  let lastError = null;

  for (const modelId of candidateModels) {
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`,
        },
        signal,
        body: JSON.stringify({
          model: modelId,
          messages,
          temperature: 0.6,
          max_tokens: 1600,
          stream: true,
        }),
      });

      if (!response.ok) {
        const errBody = await parseErrorResponse(response);
        if (response.status === 401 || response.status === 403) {
          const authErr = new Error(`INVALID_API_KEY (${response.status}): ${errBody}`);
          console.error('[CRX AI Chat Service]', authErr.message, { modelId, provider: config.provider });
          throw authErr;
        }
        if (response.status === 429) {
          lastError = new Error(`RATE_LIMIT_EXCEEDED (429 on ${modelId}): ${errBody}`);
          console.error('[CRX AI Chat Service]', lastError.message);
          continue;
        }
        lastError = new Error(`API_ERROR (${response.status} on ${modelId}): ${errBody}`);
        console.error('[CRX AI Chat Service]', lastError.message);
        continue;
      }

      const contentType = response.headers.get('content-type') || '';
      if (!response.body || !contentType.includes('text/event-stream')) {
        const data = await response.json();
        const replyText = data.choices?.[0]?.message?.content?.trim();
        if (!replyText) {
          lastError = new Error(`EMPTY_RESPONSE (${modelId}): No content received from AI.`);
          console.error('[CRX AI Chat Service]', lastError.message);
          continue;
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

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || !line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') continue;

          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (typeof delta === 'string' && delta.length > 0) {
              fullText += delta;
              if (typeof onToken === 'function') {
                onToken(delta, fullText);
              }
            }
          } catch (parseErr) {
            console.warn('[CRX AI Chat Service] Skipped malformed SSE chunk:', payload, parseErr);
          }
        }
      }

      const trailing = decoder.decode();
      if (trailing) {
        buffer += trailing;
      }
      for (const rawLine of buffer.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') continue;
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
          // Ignore trailing partial SSE fragment
        }
      }

      const trimmed = fullText.trim();
      if (!trimmed) {
        lastError = new Error(`EMPTY_RESPONSE (${modelId}): Stream completed with no text.`);
        console.error('[CRX AI Chat Service]', lastError.message);
        continue;
      }

      return trimmed;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw error;
      }
      if (error.message?.startsWith('INVALID_API_KEY')) {
        throw error;
      }
      lastError = error instanceof TypeError
        ? new Error(`NETWORK_ERROR: Failed to reach ${config.provider} API (${error.message}). Check your internet connection or CORS/firewall settings.`)
        : error;
      console.error('[CRX AI Chat Service] Request failed:', { modelId, error: lastError.message, raw: error });
    }
  }

  const finalError = lastError || new Error('API_ERROR: All configured AI models failed to respond.');
  console.error('[CRX AI Chat Service] All candidate models failed:', finalError);
  throw finalError;
}

/**
 * Non-streaming wrapper around `streamChatMessage` for callers awaiting the complete string.
 * @param {Array<{ role?: string, sender?: string, content?: string, text?: string }>} conversationHistory
 * @param {Object|null} [activeScan]
 * @param {string} [customApiKey]
 * @returns {Promise<string>} Complete model reply text
 */
export async function sendChatMessage(conversationHistory = [], activeScan = null, customApiKey = '') {
  return streamChatMessage(conversationHistory, activeScan, { customApiKey });
}
