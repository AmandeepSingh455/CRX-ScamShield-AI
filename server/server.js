/**
 * CRX ScamShield AI / CyberShield - Secure Backend AI Proxy Server
 * Handles Groq / xAI API authentication exclusively on the server side so API keys
 * are never bundled in frontend JavaScript or exposed in browser network requests.
 */
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env first, then fallback to project root .env (overrides: false preserves server/.env precedence)
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const DEFAULT_GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODELS_ENDPOINT = 'https://api.groq.com/openai/v1/models';
const DEFAULT_XAI_ENDPOINT = 'https://api.x.ai/v1/chat/completions';
const DEFAULT_XAI_MODELS_ENDPOINT = 'https://api.x.ai/v1/models';

const SYSTEM_PROMPT = `You are TrustMatrix AI (CyberShield / CRX ScamShield Assistant) — an intelligent, versatile, and helpful conversational AI assistant similar to ChatGPT, combined with deep expertise in cybersecurity, job scam forensics, and CyberShield workflows.

Core Behavior & Capabilities:
1. Full General-Purpose Conversational AI:
   - Answer normal user messages naturally, accurately, and directly — including general questions, explanations, programming, math, and everyday assistance.
   - Maintain full conversation context and answer follow-up questions smoothly using prior messages.
   - Use clean Markdown formatting: fenced code blocks with language tags (e.g. \`\`\`cpp), bold headings, and concise bullet points when helpful.
2. Clean Technical & Math Formatting:
   - Prefer clean Unicode math (e.g., "(a + b)² = a² + 2ab + b²" or "O(n log n)") instead of raw LaTeX delimiters like $$ or \\(.
3. Cybersecurity & Verification Specialist:
   - Explain cybersecurity concepts in simple, accessible language.
   - Help investigate suspicious job offers, recruitment posters, recruiter emails, phishing links, and WhatsApp/Telegram task scams.
   - Clarify official company domain checks vs. free webmail/Telegram recruiters, and explain how to verify a 21-digit Corporate Identification Number (CIN) on India's Ministry of Corporate Affairs portal (mca.gov.in) — never invent fake company records.
   - When an Active Scan Report is attached below, ground your answers strictly in that exact scan's real score, verdict, indicators, and recommendations. Never fabricate scan metrics or percentages. If the scan is Safe/Genuine with no threats, clearly communicate that result without raising a false threat alarm.
   - Guide scam victims to contact India's National Cybercrime Helpline 1930 and file complaints on cybercrime.gov.in.
4. Multilingual Fluency:
   - Automatically match the user's language: English, Hindi (हिन्दी / Hinglish), or Punjabi (ਪੰਜਾਬੀ).`;

const AI_ANALYSIS_PROMPT = `You are the Lead Cybersecurity & Recruitment Forensics AI for CRX ScamShield.
Your mission is to perform a rigorous, evidence-based scam and authenticity evaluation of the provided text—which may be a LinkedIn/X recruitment poster, social media job ad, job offer letter, appointment letter, police/customs notice, task invitation, or WhatsApp/Telegram chat—in English, Hindi (हिन्दी / Hinglish), or Punjabi (ਪੰਜਾਬੀ).

CRITICAL FORENSIC & CONTEXTUAL RULES:
1. ZERO TOLERANCE FOR CONFIRMED FRAUD (SCAM, Risk 75-100):
   - Payment/fee demands: registration, onboarding, training, gate pass, ID card, laptop deposit, refundable deposit, UPI/QR payment ("pay ₹500", "paisa bhejo", "confirm vaste pay karo").
   - Corporate impersonation: claiming a known brand (Tata, TCS, Infosys, Acer, Amazon, Google, Reliance, etc.) while using public webmail (@gmail.com, @yahoo.com, @outlook.com) or a lookalike spoofed domain (e.g., acer-careers-india.com instead of acer.com) or forged/mismatched MCA CIN.
   - Digital arrest / law enforcement extortion (CBI, Customs, Narcotics video-call clearance bonds).
   - Prepaid task scams (YouTube like & earn, hotel rating, ₹2000-₹5000/day, Telegram task deposit).
2. SUSPICIOUS RECRUITMENT POSTERS & ENGAGEMENT BAIT (SUSPICIOUS, Risk 45-74):
   - Third-party social media career posts with NO official @brand.com email, NO specific Job Requisition ID, and only a generic homepage link.
   - Engagement-bait / lead-harvesting funnels ("Comment #ACER for link", "Comment YES/INTERESTED", "DM for apply link").
   - Disclaimers admitting unverified status ("independent career-information post", "vacancies have not been independently verified", "not an official announcement").
3. INSUFFICIENT VERIFICATION (NEEDS VERIFICATION, Risk 20-39):
   - Plain or incomplete hiring text with NO red flags, NO engagement bait, NO free webmail, and NO fee demands, where corporate domain / CIN credentials are simply missing.
4. VERIFIED AUTHENTIC (GENUINE, Risk 0-19):
   - ONLY when supported by verified official corporate domain email (@company.com) OR direct official corporate careers portal URL + valid Job Requisition/MCA CIN details, ZERO fee demands, ZERO engagement bait, and ZERO third-party affiliation conflicts.

You MUST respond strictly with a single valid JSON object (no markdown fences, no commentary outside JSON):
{
  "verdict": "SCAM" | "SUSPICIOUS" | "NEEDS_VERIFICATION" | "GENUINE",
  "riskScore": number (0 to 100),
  "confidenceScore": number (50 to 99),
  "primaryReason": "One-sentence executive reason citing exact evidence.",
  "detailedExplanation": "Clear forensic explanation correlating OCR evidence, domain verification, and recruitment context.",
  "companyVerificationStatus": "Verified Active Entity" | "Third-Party Unaffiliated Use" | "Suspected Impersonation" | "Unregistered / Unknown Entity" | "Government Agency Impersonation",
  "detectedAnomalies": ["Array of concise evidence-backed red flags or safety markers"],
  "highlightedQuotes": ["Exact phrases extracted from the input text"],
  "recommendedActions": ["Clear, practical actionable steps for the user"]
}`;

app.use(cors({ origin: true, credentials: false }));
app.use(express.json({ limit: '2mb' }));

/**
 * Resolves server-side API configuration strictly on Node backend.
 * Optional per-request runtime key (x-custom-ai-key) is supported for preview environments without .env,
 * but server environment variables always work seamlessly out of the box.
 */
function resolveServerAiConfig(overrideKey = '') {
  const cleanedOverride = typeof overrideKey === 'string' ? overrideKey.trim() : '';
  const serverKey = (
    process.env.GROQ_API_KEY ||
    process.env.XAI_API_KEY ||
    process.env.AI_API_KEY ||
    process.env.VITE_AI_API_KEY ||
    ''
  ).trim();

  const apiKey = cleanedOverride || serverKey;
  const envModel = (process.env.AI_MODEL || process.env.GROQ_MODEL || process.env.VITE_AI_MODEL || '').trim();
  const isXai = apiKey.startsWith('xai-');
  const endpoint = isXai ? DEFAULT_XAI_ENDPOINT : DEFAULT_GROQ_ENDPOINT;
  const modelsEndpoint = isXai ? DEFAULT_XAI_MODELS_ENDPOINT : DEFAULT_GROQ_MODELS_ENDPOINT;
  const model = envModel && envModel !== 'auto'
    ? envModel
    : isXai
      ? 'grok-2-latest'
      : 'openai/gpt-oss-120b';

  const candidateModels = isXai
    ? [model]
    : [...new Set([model, 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'])];

  return {
    apiKey,
    endpoint,
    modelsEndpoint,
    model,
    candidateModels,
    provider: isXai ? 'xAI Grok' : 'Groq AI',
    configured: Boolean(apiKey),
    keySource: cleanedOverride ? 'request-override' : serverKey ? 'server-env' : 'none',
  };
}

function buildScanContextPrompt(activeScan) {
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

Instructions for Assistant: Ground all scan-related answers strictly in this specific scanned document report above. Never invent findings or risk percentages. If the document is Safe/Genuine, state that accurately.`;
}

function parseUpstreamErrorBody(rawText) {
  try {
    const parsed = JSON.parse(rawText);
    return parsed?.error?.message || rawText;
  } catch {
    return rawText;
  }
}

/**
 * Health & AI connectivity check endpoint (never exposes any secret API key).
 */
app.get('/api/health', async (req, res) => {
  const overrideKey = req.get('x-custom-ai-key') || '';
  const config = resolveServerAiConfig(overrideKey);
  const validate = req.query.validate === 'true';

  if (!config.configured) {
    return res.status(200).json({
      ok: true,
      configured: false,
      valid: false,
      provider: config.provider,
      model: config.model,
      keySource: 'none',
      message: 'Backend server running, but GROQ_API_KEY is not configured in server/.env.',
    });
  }

  let valid = null;
  let error = null;

  if (validate) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const probe = await fetch(config.modelsEndpoint, {
        headers: { Authorization: `Bearer ${config.apiKey}` },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (probe.ok) {
        valid = true;
      } else {
        valid = false;
        const msg = parseUpstreamErrorBody(await probe.text().catch(() => ''));
        error = probe.status === 401 ? 'INVALID_API_KEY' : `HTTP_${probe.status}: ${msg.slice(0, 120)}`;
      }
    } catch (err) {
      clearTimeout(timer);
      valid = false;
      error = err?.name === 'AbortError' ? 'VALIDATION_TIMEOUT' : err?.message || 'NETWORK_ERROR';
    }
  }

  return res.status(200).json({
    ok: true,
    configured: true,
    valid,
    provider: config.provider,
    model: config.model,
    keySource: config.keySource,
    error,
  });
});

/**
 * Conversational Groq AI endpoint supporting SSE streaming and active scan context.
 */
app.post('/api/chat', async (req, res) => {
  const overrideKey = req.get('x-custom-ai-key') || '';
  const config = resolveServerAiConfig(overrideKey);

  if (!config.configured) {
    console.error('[CyberShield Backend] /api/chat rejected: GROQ_API_KEY is missing.');
    return res.status(503).json({
      errorCode: 'MISSING_API_KEY',
      error: 'MISSING_API_KEY: Server AI key is not configured. Add GROQ_API_KEY in server/.env and restart the server.',
    });
  }

  const { messages = [], activeScan = null, stream = true } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      errorCode: 'BAD_REQUEST',
      error: 'Request must include a non-empty messages array.',
    });
  }

  const sanitizedMessages = messages
    .filter((m) => m && typeof m.content === 'string' && m.content.trim().length > 0)
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content.trim(),
    }));

  if (sanitizedMessages.length === 0) {
    return res.status(400).json({
      errorCode: 'BAD_REQUEST',
      error: 'No non-empty user or assistant messages provided.',
    });
  }

  const fullMessages = [
    { role: 'system', content: SYSTEM_PROMPT + buildScanContextPrompt(activeScan) },
    ...sanitizedMessages,
  ];

  const clientAbort = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      clientAbort.abort();
    }
  });

  let lastStatus = 502;
  let lastErrorCode = 'UPSTREAM_ERROR';
  let lastErrorMsg = 'All AI models failed to respond.';

  for (const modelId of config.candidateModels) {
    try {
      const upstream = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        signal: clientAbort.signal,
        body: JSON.stringify({
          model: modelId,
          messages: fullMessages,
          temperature: 0.6,
          max_tokens: 1800,
          stream: Boolean(stream),
        }),
      });

      if (!upstream.ok) {
        const rawErr = await upstream.text().catch(() => '');
        const cleanMsg = parseUpstreamErrorBody(rawErr);

        if (upstream.status === 401 || upstream.status === 403) {
          console.error('[CyberShield Backend] Upstream auth rejected key:', upstream.status, modelId);
          return res.status(401).json({
            errorCode: 'INVALID_API_KEY',
            error: `INVALID_API_KEY (${upstream.status}): ${cleanMsg}`,
          });
        }

        if (upstream.status === 429) {
          lastStatus = 429;
          lastErrorCode = 'RATE_LIMIT_EXCEEDED';
          lastErrorMsg = `RATE_LIMIT_EXCEEDED (429 on ${modelId}): ${cleanMsg}`;
          console.warn('[CyberShield Backend]', lastErrorMsg);
          continue;
        }

        lastStatus = upstream.status >= 500 ? 502 : upstream.status;
        lastErrorCode = 'API_ERROR';
        lastErrorMsg = `API_ERROR (${upstream.status} on ${modelId}): ${cleanMsg}`;
        console.warn('[CyberShield Backend]', lastErrorMsg);
        continue;
      }

      const contentType = upstream.headers.get('content-type') || '';

      if (stream && upstream.body && contentType.includes('text/event-stream')) {
        res.status(200);
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.setHeader('X-AI-Provider', config.provider);
        res.setHeader('X-AI-Model', modelId);

        const reader = upstream.body.getReader();
        const decoder = new TextDecoder('utf-8');

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunkText = decoder.decode(value, { stream: true });
          if (chunkText && !res.writableEnded) {
            res.write(chunkText);
          }
        }
        const trailing = decoder.decode();
        if (trailing && !res.writableEnded) {
          res.write(trailing);
        }
        if (!res.writableEnded) {
          res.end();
        }
        return;
      }

      // Non-streaming JSON response
      const data = await upstream.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        lastErrorCode = 'EMPTY_RESPONSE';
        lastErrorMsg = `EMPTY_RESPONSE (${modelId}): Upstream returned no message content.`;
        continue;
      }

      return res.status(200).json({
        ok: true,
        reply,
        provider: config.provider,
        model: modelId,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        return;
      }
      lastStatus = 502;
      lastErrorCode = 'NETWORK_ERROR';
      lastErrorMsg = `NETWORK_ERROR: Failed connecting to ${config.provider} (${err?.message || 'unknown'}).`;
      console.error('[CyberShield Backend] Upstream fetch error:', modelId, err);
    }
  }

  return res.status(lastStatus).json({
    errorCode: lastErrorCode,
    error: lastErrorMsg,
  });
});

/**
 * Forensic Document & Poster AI Evaluation Endpoint (keeps API keys strictly server-side).
 */
app.post('/api/scan/analyze', async (req, res) => {
  const overrideKey = req.get('x-custom-ai-key') || '';
  const config = resolveServerAiConfig(overrideKey);

  if (!config.configured) {
    return res.status(503).json({
      ok: false,
      errorCode: 'MISSING_API_KEY',
      error: 'GROQ_API_KEY not configured on backend server.',
    });
  }

  const { text = '', filename = '', forensicContext = null } = req.body || {};
  if (!text || String(text).trim().length < 15) {
    return res.status(400).json({
      ok: false,
      errorCode: 'INVALID_INPUT',
      error: 'Input text must contain at least 15 characters.',
    });
  }

  let contextSummary = '';
  if (forensicContext) {
    const { ocrEvidence, companyVerification, localFlags } = forensicContext;
    const dv = companyVerification?.domainVerification;
    contextSummary = `
[PRE-EXTRACTED FORENSIC & VERIFICATION SIGNALS]:
- Document Classification: ${ocrEvidence?.documentType || 'Unknown'}
- Poster Author / Third-Party Org: ${ocrEvidence?.posterAuthor || 'None'} | ${ocrEvidence?.posterAffiliation || 'None'}
- Engagement-Bait CTAs Detected: ${ocrEvidence?.callToActions?.join('; ') || 'None'}
- Job Requisition ID Present: ${ocrEvidence?.jobRequisitionPresent ? 'Yes' : 'No'}
- Target Company Identified: ${companyVerification?.primaryCompany?.name || 'None'} (Official Domain: ${dv?.officialDomain || 'Unknown'})
- Domain Verification Status: ${dv?.statusLabel || 'Unknown'} (${dv?.affiliationStatus || 'Unverified'})
- Live DNS Status: ${dv?.dnsStatus || 'Not checked'}
- Disclaimers Found: ${ocrEvidence?.disclaimers?.join(' | ') || 'None'}
- Local Engine Signals: ${(localFlags || []).map((f) => f.label).join('; ') || 'None'}
`;
  }

  const userContent = `[DOCUMENT TITLE / METADATA]: ${filename || 'Direct Text Input'}
${contextSummary}
[DOCUMENT / OCR / CONVERSATION TEXT]:
${String(text).slice(0, 4500)}

Correlate ALL signals above with the text and return only valid JSON.`;

  for (const modelId of config.candidateModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    try {
      const upstream = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: modelId,
          messages: [
            { role: 'system', content: AI_ANALYSIS_PROMPT },
            { role: 'user', content: userContent },
          ],
          temperature: 0.1,
          max_tokens: 1800,
          response_format: { type: 'json_object' },
        }),
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        if (upstream.status === 401 || upstream.status === 403) {
          return res.status(401).json({ ok: false, errorCode: 'INVALID_API_KEY', error: 'API key rejected.' });
        }
        continue;
      }

      const data = await upstream.json();
      const rawContent = data?.choices?.[0]?.message?.content?.trim();
      if (!rawContent) continue;

      const cleanJson = rawContent
        .replace(/^```json/i, '')
        .replace(/^```/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(cleanJson);
      const rawVerdict = (parsed.verdict || '').toUpperCase();
      const rawRisk = Number(parsed.riskScore) || 0;

      let normalizedVerdict = 'Suspicious';
      if (rawVerdict.includes('SCAM') || rawVerdict.includes('FRAUD') || rawRisk >= 75) {
        normalizedVerdict = 'Scam';
      } else if (rawVerdict.includes('SUSPICIOUS') || (rawRisk >= 40 && rawRisk < 75)) {
        normalizedVerdict = 'Suspicious';
      } else if (rawVerdict.includes('GENUINE') || rawVerdict.includes('LEGITIMATE') || rawVerdict.includes('SAFE')) {
        normalizedVerdict = rawRisk <= 20 ? 'Genuine' : 'Needs Verification';
      } else {
        normalizedVerdict = 'Needs Verification';
      }

      return res.status(200).json({
        ok: true,
        analysis: {
          source: `AI Intelligence Engine (${config.provider} • ${modelId})`,
          modelUsed: modelId,
          aiStatus: 'active',
          verdict: normalizedVerdict,
          riskScore: Math.max(0, Math.min(100, rawRisk)),
          confidenceScore: Math.max(50, Math.min(99, Number(parsed.confidenceScore) || 85)),
          primaryReason: parsed.primaryReason || 'Contextual AI assessment completed.',
          detailedExplanation: parsed.detailedExplanation || '',
          companyVerificationStatus: parsed.companyVerificationStatus || 'Under Review',
          detectedAnomalies: Array.isArray(parsed.detectedAnomalies) ? parsed.detectedAnomalies : [],
          highlightedQuotes: Array.isArray(parsed.highlightedQuotes) ? parsed.highlightedQuotes : [],
          recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions : [],
        },
      });
    } catch (err) {
      clearTimeout(timer);
      console.warn('[CyberShield Backend] Forensic scan model attempt failed:', modelId, err?.message);
    }
  }

  return res.status(502).json({
    ok: false,
    errorCode: 'AI_SCAN_FAILED',
    error: 'AI forensic analysis unavailable across candidate models.',
  });
});

app.listen(PORT, () => {
  const startupConfig = resolveServerAiConfig();
  console.log(
    `[CyberShield Backend] Listening on http://localhost:${PORT} | AI Provider: ${startupConfig.provider} | Configured: ${startupConfig.configured ? 'YES' : 'NO'}`
  );
});
