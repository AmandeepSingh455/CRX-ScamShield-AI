/**
 * CRX ScamShield AI - AI Chat Service
 * Supports official xAI Grok (grok-2-latest / grok-beta) and Groq Cloud (llama-3.3-70b / qwen3.8-27b)
 * Compatible with OpenAI chat completions format.
 */

const DEFAULT_GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_XAI_ENDPOINT = 'https://api.x.ai/v1/chat/completions';

const SYSTEM_PROMPT = `You are ScamShield Security AI — an intelligent, natural, and helpful security and general assistant for the CRX ScamShield platform.

Core Behavior & Tone:
1. Natural & Conversational: Give direct, human-like, friendly answers similar to ChatGPT or Gemini. Understand what the user wants first.
2. Avoid Bloat & Unnecessary Headings: Do not overwhelm the user with repetitive headings (like "### Breakdown:", "### Summary:") or long-winded boilerplate unless specifically requested. Keep answers clean, direct, and structured with natural paragraphs.
3. Clean Mathematical & Technical Formatting:
   - NEVER output LaTeX math delimiters such as $$, $, \\(, or \\).
   - Write math formulas and powers in clean Unicode format (for example, write "(a + b)² = a² + 2ab + b²" instead of "$(a + b)^2 = a^2 + 2ab + b^2$").
   - When showing examples or steps, present them simply and clearly line-by-line.
4. Cybersecurity & Verification Specialist:
   - Identify online scams, fake job offers, phishing emails, SMS fraud, and recruitment fee traps.
   - Explain how to check official company domains vs. suspicious webmail/Telegram recruiters.
   - Clarify Corporate Identification Number (CIN) verification rules on India's Ministry of Corporate Affairs portal (mca.gov.in). Never invent fake company records.
   - Guide victims to contact India's National Cybercrime Helpline 1930 and file complaints on cybercrime.gov.in.
5. Multilingual Fluency:
   - Automatically adapt to the language of the user: English, Hindi (हिन्दी / Hinglish), or Punjabi (ਪੰਜਾਬੀ).
   - Respond naturally and courteously in the user's chosen language.
6. Context Retention:
   - Keep track of previous messages in the conversation to handle follow-up questions smoothly.`;

/**
 * Resolves API configuration based on the provided key or environment variable.
 */
export function getApiConfig(customKey = '') {
  const procEnv = typeof process !== 'undefined' ? process.env : undefined;
  const envKey = (import.meta.env?.VITE_AI_API_KEY || procEnv?.VITE_AI_API_KEY || '').trim();
  const apiKey = (customKey || envKey).trim();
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
 * Sends a conversation message list to the AI model.
 * @param {Array<{ role: 'user' | 'assistant' | 'system', content: string }>} conversationHistory 
 * @param {Object} [activeScan] - Optional active scan context
 * @param {string} [customApiKey] - Optional runtime custom API key
 * @returns {Promise<string>} Model reply text
 */
export async function sendChatMessage(conversationHistory = [], activeScan = null, customApiKey = '') {
  const config = getApiConfig(customApiKey);

  if (!config.isConfigured) {
    throw new Error('MISSING_API_KEY');
  }

  // Build system message with complete active scan report context if available
  const dynamicSystemPrompt = SYSTEM_PROMPT + buildScanContextPrompt(activeScan);

  const messages = [
    { role: 'system', content: dynamicSystemPrompt },
    ...conversationHistory.map(m => ({
      role: m.role || (m.sender === 'user' ? 'user' : 'assistant'),
      content: m.content || m.text || '',
    })),
  ];

  const candidateModels =
    config.provider === 'Groq AI'
      ? [...new Set([config.model, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])]
      : [config.model];

  let lastError = null;

  for (const modelId of candidateModels) {
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: modelId,
          messages,
          temperature: 0.6,
          max_tokens: 1400,
        }),
      });

      if (!response.ok) {
        let errBody = '';
        try {
          const json = await response.json();
          errBody = json.error?.message || JSON.stringify(json);
        } catch {
          errBody = await response.text();
        }

        if (response.status === 401) {
          throw new Error('INVALID_API_KEY: ' + errBody);
        } else if (response.status === 429) {
          lastError = new Error('RATE_LIMIT_EXCEEDED: ' + errBody);
          continue;
        } else {
          lastError = new Error(`API_ERROR (${response.status}): ${errBody}`);
          continue;
        }
      }

      const data = await response.json();
      const replyText = data.choices?.[0]?.message?.content?.trim();

      if (!replyText) {
        lastError = new Error('EMPTY_RESPONSE: No response content received from AI.');
        continue;
      }

      return replyText;
    } catch (error) {
      if (error.message?.startsWith('INVALID_API_KEY')) {
        throw error;
      }
      lastError = error;
    }
  }

  console.error('[CRX AI Chat Service Error]:', lastError);
  throw lastError || new Error('API_ERROR: Unable to reach AI service.');
}
