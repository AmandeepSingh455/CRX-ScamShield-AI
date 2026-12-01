/**
 * Pure Text Cleaning, Multi-Pass OCR Merging, and Structured Recruitment Evidence Extraction
 * Works identically in browser and Node test environments.
 * CRX ScamShield AI
 */

/**
 * Cleans common OCR artifacts without discarding meaningful URLs, emails, handles, or disclaimers.
 */
export function cleanOcrText(rawText = "") {
  if (!rawText) return "";

  let cleaned = rawText
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\r\n/g, "\n");

  // Rejoin broken hashtags split by narrow column line wraps (e.g. "#C\nareerOpportunities")
  cleaned = cleaned.replace(/#([A-Za-z0-9]{1,4})\n([a-zA-Z][A-Za-z0-9_]+)/g, "#$1$2");

  // Strip pure symbol/icon-noise OCR lines (e.g. "= ® EEE ©", "© YY 5", "Jn", "Foi ”")
  const lines = cleaned.split("\n");
  const filteredLines = lines.filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (/(https?:\/\/|www\.|@|#|₹|\$|INR|Rs\.?)/i.test(trimmed)) return true;
    const alnumCount = (trimmed.match(/[A-Za-z0-9]/g) || []).length;
    const realWords = trimmed.split(/\s+/).filter((w) => /^[A-Za-z0-9][A-Za-z0-9.,:'"-]{2,}$/.test(w));
    if (alnumCount < 4 && !/\b(HR|IT|CV|ID|AI|OK|NO|YES)\b/i.test(trimmed)) return false;
    const symbolCount = trimmed.replace(/[A-Za-z0-9\s.,:'"!?()-]/g, "").length;
    if (symbolCount > 0 && realWords.length < 2 && symbolCount / trimmed.length > 0.15) return false;
    return realWords.length >= 1 || alnumCount >= 6;
  });

  return filteredLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Merges two OCR passes by keeping unique informative lines without duplicating overlapping content.
 */
export function mergeOcrPasses(primaryText = "", secondaryText = "") {
  const clean1 = cleanOcrText(primaryText);
  const clean2 = cleanOcrText(secondaryText);
  if (!clean2) return clean1;
  if (!clean1) return clean2;

  const existingLines = clean1.split("\n").map((l) => l.trim()).filter(Boolean);
  const normalizeForCompare = (str) =>
    str.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  const existingNorms = existingLines.map(normalizeForCompare);
  const extraLines = [];

  for (const line of clean2.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const norm = normalizeForCompare(trimmed);
    if (norm.length < 5) continue;

    const words = norm.split(" ").filter((w) => w.length >= 2);
    if (words.length < 2) continue;

    const isDuplicate = existingNorms.some((en) => {
      if (!en) return false;
      if (en.includes(norm) || norm.includes(en)) return true;
      const enWords = new Set(en.split(" "));
      const overlap = words.filter((w) => enWords.has(w)).length;
      return overlap / words.length >= 0.65;
    });

    if (!isDuplicate) {
      extraLines.push(trimmed);
      existingNorms.push(norm);
    }
  }

  return extraLines.length > 0
    ? `${clean1}\n\n[Additional Poster / Banner Text]:\n${extraLines.join("\n")}`
    : clean1;
}

/**
 * Extracts structured recruitment & scam evidence directly from document/OCR text.
 */
export function extractOcrEvidence(text = "", filename = "") {
  const safeText = cleanOcrText(text || "");
  const lower = safeText.toLowerCase();

  // 1. Classify Document Type
  let documentType = "General Recruitment Document";
  if (/\[INSPECTED SUSPICIOUS LINK\]/i.test(text || "")) {
    documentType = "Job URL / Portal Link";
  } else if (
    /(digital arrest|narcotics control bureau|customs seized|arrest warrant|crime branch notice)/i.test(lower)
  ) {
    documentType = "Law Enforcement / Extortion Notice";
  } else if (
    /(?:#\w+|3rd\+|2nd|follow|comment\s+["'#a-z]|dm\s+for|career update|is hiring!?|campaign associate)/i.test(lower) ||
    /(linkedin|twitter|x\.com|instagram|poster)/i.test(filename || "")
  ) {
    documentType = "Social Media Recruitment Post / Poster";
  } else if (
    /(offer letter|appointment letter|dear candidate|dear applicant|joining date|cost to company|ctc|cin[:\s])/i.test(lower)
  ) {
    documentType = "Appointment / Offer Letter";
  } else if (
    /(telegram|whatsapp|like youtube videos|task account|prepaid task|forward|daily payout)/i.test(lower)
  ) {
    documentType = "Chat Screenshot (Telegram / WhatsApp)";
  }

  // 2. Extract Author & Third-Party Affiliation (e.g. "Campaign Associate @ NetworkEdge Solutions")
  let posterAuthor = null;
  let posterRole = null;
  let posterAffiliation = null;
  const lines = safeText.split("\n").map((l) => l.trim()).filter(Boolean);

  const affiliationMatch = safeText.match(
    /([A-Za-z][A-Za-z0-9 &.\-]{2,45})\s*@\s*([A-Z][A-Za-z0-9 &.\-]{2,55})/
  );
  if (affiliationMatch) {
    posterRole = affiliationMatch[1].trim();
    posterAffiliation = affiliationMatch[2].split("|")[0].trim();
    if (lines.length > 0 && !lines[0].includes("@") && lines[0].length < 65) {
      posterAuthor = lines[0]
        .replace(/[©•+]|3rd\+?|2nd|\bFollow\b|\bX\b/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (posterAuthor.length < 3) posterAuthor = posterRole;
    } else {
      posterAuthor = posterRole;
    }
  }

  // 3. Extract Engagement-Bait Call-To-Actions
  const ctaPatterns = [
    /comment\s+["']?#?[a-z0-9_-]{2,25}["']?(?:\s+for\b[^.\n]{0,60}|\s+and\s+we'?ll\s+share[^.\n]{0,60})?/gi,
    /(?:dm|message|inbox|ping|reply)\s+(?:me|us|for|to\s+get)\s+(?:the\s+)?(?:apply\s*link|application\s*link|job\s*link|details|referral)/gi,
    /(?:want\s+the\s+apply\s+link\??)/gi,
    /(?:drop|type)\s+(?:your\s+)?(?:email|comment|interested|yes|link)\b[^.\n]{0,40}/gi,
  ];
  const callToActions = [];
  for (const rx of ctaPatterns) {
    const matches = safeText.match(rx) || [];
    for (const m of matches) {
      const cleanM = m.trim();
      if (cleanM && !callToActions.some((c) => c.toLowerCase() === cleanM.toLowerCase())) {
        callToActions.push(cleanM);
      }
    }
  }

  // 4. Extract Third-Party / Unverified Disclaimers & Anti-Scam Disclaimers
  const disclaimerSentences = [];
  const sentences = safeText.split(/(?<=[.!?])\s+|\n+/);
  for (const s of sentences) {
    const trimmed = s.trim();
    if (
      trimmed.length >= 15 &&
      /(independent career[- ]information|not an official|not independently verified|have not been independently verified|confirm details through|does not charge|never charge|never solicit|requirements vary by vacancy)/i.test(
        trimmed
      )
    ) {
      disclaimerSentences.push(trimmed);
    }
  }

  // 5. Extract Hashtags, Salary Claims, Job Requisition ID presence
  const hashtags = [...new Set(safeText.match(/#[A-Za-z][A-Za-z0-9_]{1,40}/g) || [])];
  const salaryClaims = [
    ...new Set(
      safeText.match(
        /(?:₹|rs\.?|inr|\$)\s*[\d,]{2,10}(?:\s*(?:to|-)\s*(?:₹|rs\.?|inr|\$)?\s*[\d,]{2,10})?(?:\s*(?:per\s*(?:day|hour|month|annum)|daily|monthly|lpa|p\.a\.))?/gi
      ) || []
    ),
  ];
  const jobRequisitionPresent = /\b(?:job\s*id|req(?:uisition)?\s*(?:id|no)|ref(?:erence)?\s*(?:id|no)|vacancy\s*code)\s*[:#-]?\s*[A-Z0-9-]{4,}/i.test(
    safeText
  );

  return {
    documentType,
    posterAuthor: posterAuthor || null,
    posterRole: posterRole || null,
    posterAffiliation: posterAffiliation || null,
    callToActions,
    disclaimers: [...new Set(disclaimerSentences)].slice(0, 6),
    hashtags,
    salaryClaims,
    jobRequisitionPresent,
    wordCount: safeText ? safeText.split(/\s+/).length : 0,
    cleanedText: safeText,
  };
}
