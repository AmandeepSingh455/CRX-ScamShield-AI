/**
 * CRX ScamShield AI - AI Document, Poster & Live Stream Scanning Engine
 * Performs deep contextual verification using Groq (Qwen / GPT-OSS) or xAI Grok.
 * Correlates OCR evidence, corporate/domain checks, and multi-factor fraud indicators.
 */
import { getApiConfig } from './aiChatService.js';

const AI_ANALYSIS_PROMPT = `You are the Lead Cybersecurity & Recruitment Forensics AI for CRX ScamShield.
Your mission is to perform a rigorous, evidence-based scam and authenticity evaluation of the provided text—which may be a LinkedIn/X recruitment poster, social media job ad, job offer letter, appointment letter, police/customs notice, task invitation, or WhatsApp/Telegram chat—in English, Hindi (हिन्दी / Hinglish), or Punjabi (ਪੰਜਾਬੀ).

CRITICAL FORENSIC & CONTEXTUAL RULES:
1. ZERO TOLERANCE FOR CONFIRMED FRAUD (SCAM, Risk 75-100):
   - Payment/fee demands: registration, onboarding, training, gate pass, ID card, laptop deposit, refundable deposit, UPI/QR payment ("pay ₹500", "paisa bhejo", "confirm vaste pay karo").
   - Corporate impersonation: claiming a known brand (Tata, TCS, Infosys, Acer, Amazon, Google, Reliance, etc.) while using public webmail (@gmail.com, @yahoo.com, @outlook.com) or a lookalike spoofed domain (e.g., acer-careers-india.com instead of acer.com) or forged/mismatched MCA CIN.
   - Digital arrest / law enforcement extortion (CBI, Customs, Narcotics video-call clearance bonds).
   - Prepaid task scams (YouTube like & earn, hotel rating, ₹2000-₹5000/day, Telegram task deposit).
2. SUSPICIOUS RECRUITMENT POSTERS & ENGAGEMENT BAIT (SUSPICIOUS, Risk 45-74):
   - Third-party social media career posts (e.g., an unrelated marketing/campaign associate or third-party page posting "BRAND IS HIRING!") with NO official @brand.com email, NO specific Job Requisition ID, and only a generic company homepage link (e.g., https://www.acer.com/ instead of a specific job application URL).
   - Engagement-bait / lead-harvesting funnels ("Comment #ACER for link", "Comment YES/INTERESTED", "DM for apply link") used to harvest candidate profiles or redirect them to unverified external links.
   - Disclaimers admitting unverified status ("independent career-information post", "vacancies have not been independently verified", "not an official announcement").
   - Distinguish this clearly from confirmed monetary fraud: flag as SUSPICIOUS (Risk 50-72) unless spoofed domains, personal UPI/WhatsApp fee demands, or phishing links push it into SCAM (>= 75).
3. INSUFFICIENT VERIFICATION (NEEDS VERIFICATION, Risk 20-39):
   - Plain or incomplete hiring text with NO red flags, NO engagement bait, NO free webmail, and NO fee demands, where corporate domain / CIN credentials are simply missing.
4. VERIFIED AUTHENTIC (GENUINE, Risk 0-19):
   - ONLY when supported by verified official corporate domain email (@company.com) OR direct official corporate careers portal URL + valid Job Requisition/MCA CIN details, ZERO fee demands, ZERO engagement bait, and ZERO third-party affiliation conflicts. Never mark a post Genuine merely because a real company's name or homepage URL is mentioned!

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

/**
 * Calls a single OpenAI-compatible chat-completions endpoint with timeout & JSON sanitization.
 */
async function invokeForensicModel(endpoint, apiKey, model, userContent, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: AI_ANALYSIS_PROMPT },
          { role: 'user', content: userContent },
        ],
        temperature: 0.1,
        max_tokens: 1800,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return { ok: false, reason: `HTTP_${response.status}: ${errText.slice(0, 120)}` };
    }

    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content?.trim();
    const finishReason = data.choices?.[0]?.finish_reason;

    if (!rawContent) {
      return { ok: false, reason: 'EMPTY_RESPONSE' };
    }

    const cleanJson = rawContent
      .replace(/^```json/i, '')
      .replace(/^```/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanJson);
    return { ok: true, parsed, finishReason };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      ok: false,
      reason: err?.name === 'AbortError' ? 'TIMEOUT' : err?.message || 'REQUEST_FAILED',
    };
  }
}

/**
 * Evaluates document, poster, or conversation text with Groq / xAI LLM using full verification context.
 */
export async function analyzeWithAi(text = '', filename = '', forensicContext = null) {
  const config = getApiConfig();

  if (!config.isConfigured || !text || text.trim().length < 15) {
    return null;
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
${text.slice(0, 4500)}

Correlate ALL signals above with the text and return only valid JSON.`;

  const isGroq = config.provider === 'Groq AI';
  const candidateModels = isGroq
    ? [...new Set([config.model, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])]
    : [config.model];

  let lastReason = 'UNKNOWN_ERROR';

  for (const modelId of candidateModels) {
    const attempt = await invokeForensicModel(config.endpoint, config.apiKey, modelId, userContent);
    if (attempt.ok && attempt.parsed) {
      const parsed = attempt.parsed;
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

      return {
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
      };
    }
    lastReason = attempt.reason;
  }

  console.warn('AI Scan failed across candidate models, relying on correlated local forensic engine:', lastReason);
  return null;
}
