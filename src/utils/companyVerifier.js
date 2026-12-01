import { COMPANIES_DATABASE } from "../data/companiesData.js";

/**
 * Official MCA CIN Regular Expression:
 * 1 letter (L or U) + 5 digits (NIC) + 2 letters (State) + 4 digits (Year) + 3 letters (Type) + 6 digits (RegNo)
 */
export const MCA_CIN_REGEX = /\b([LUlu]\d{5}[A-Za-z]{2}\d{4}[A-Za-z]{3}\d{6})\b/g;

const FREE_MAIL_HOSTS = new Set([
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "proton.me",
  "protonmail.com",
  "live.com",
  "icloud.com",
  "rediffmail.com",
  "yopmail.com",
  "gmx.com",
  "mail.com",
]);

const SHORTENER_OR_FORM_HOSTS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "forms.gle",
  "docs.google.com",
  "t.me",
  "telegram.me",
  "wa.me",
];

/**
 * Major Global & Enterprise Brands frequently targeted in recruitment posters & impersonation scams,
 * supplementing the 1,000-company MCA dataset (companiesData.js).
 */
export const GLOBAL_BRAND_REGISTRY = [
  { name: "Acer", domain: "acer.com", aliases: ["acer", "acer india", "#acer", "acerhiring"], sector: "Technology & Hardware" },
  { name: "Google", domain: "google.com", aliases: ["google", "google india"], sector: "Information Technology" },
  { name: "Microsoft", domain: "microsoft.com", aliases: ["microsoft", "microsoft india"], sector: "Information Technology" },
  { name: "Amazon", domain: "amazon.com", extraDomains: ["amazon.in", "amazon.jobs"], aliases: ["amazon", "amazon india", "aws"], sector: "E-Commerce & Cloud" },
  { name: "Apple", domain: "apple.com", aliases: ["apple", "apple india"], sector: "Technology & Hardware" },
  { name: "Meta", domain: "meta.com", extraDomains: ["metacareers.com"], aliases: ["meta", "facebook"], sector: "Information Technology" },
  { name: "HP", domain: "hp.com", aliases: ["hewlett packard", "hewlett-packard", "hp inc", "hp india"], sector: "Technology & Hardware" },
  { name: "Dell", domain: "dell.com", aliases: ["dell", "dell technologies", "dell india"], sector: "Technology & Hardware" },
  { name: "Lenovo", domain: "lenovo.com", aliases: ["lenovo", "lenovo india"], sector: "Technology & Hardware" },
  { name: "Cisco", domain: "cisco.com", aliases: ["cisco", "cisco systems"], sector: "Networking & Security" },
  { name: "IBM", domain: "ibm.com", aliases: ["ibm", "ibm india"], sector: "Information Technology" },
  { name: "Oracle", domain: "oracle.com", aliases: ["oracle", "oracle india"], sector: "Enterprise Software" },
  { name: "Adobe", domain: "adobe.com", aliases: ["adobe", "adobe systems"], sector: "Software" },
  { name: "Salesforce", domain: "salesforce.com", aliases: ["salesforce"], sector: "Cloud & CRM" },
  { name: "NVIDIA", domain: "nvidia.com", aliases: ["nvidia"], sector: "Semiconductors & AI" },
  { name: "Intel", domain: "intel.com", aliases: ["intel", "intel india"], sector: "Semiconductors" },
  { name: "Accenture", domain: "accenture.com", aliases: ["accenture"], sector: "IT Consulting" },
  { name: "Capgemini", domain: "capgemini.com", aliases: ["capgemini"], sector: "IT Consulting" },
  { name: "Cognizant", domain: "cognizant.com", aliases: ["cognizant", "cts"], sector: "IT Services" },
  { name: "Deloitte", domain: "deloitte.com", aliases: ["deloitte"], sector: "Consulting" },
  { name: "PwC", domain: "pwc.com", aliases: ["pwc", "pricewaterhousecoopers"], sector: "Consulting" },
  { name: "EY", domain: "ey.com", aliases: ["ernst & young", "ey global", "ey india"], sector: "Consulting" },
  { name: "KPMG", domain: "kpmg.com", aliases: ["kpmg"], sector: "Consulting" },
  { name: "Flipkart", domain: "flipkart.com", aliases: ["flipkart"], sector: "E-Commerce" },
  { name: "Swiggy", domain: "swiggy.com", aliases: ["swiggy"], sector: "Food Tech" },
  { name: "Zomato", domain: "zomato.com", aliases: ["zomato"], sector: "Food Tech" },
  { name: "PhonePe", domain: "phonepe.com", aliases: ["phonepe"], sector: "FinTech" },
  { name: "Paytm", domain: "paytm.com", aliases: ["paytm", "one97"], sector: "FinTech" },
  { name: "Razorpay", domain: "razorpay.com", aliases: ["razorpay"], sector: "FinTech" },
  { name: "Zoho", domain: "zoho.com", extraDomains: ["zohocorp.com"], aliases: ["zoho", "zoho corporation"], sector: "Enterprise Software" },
  { name: "Freshworks", domain: "freshworks.com", aliases: ["freshworks"], sector: "SaaS" },
];

export function isValidCINFormat(cinStr = "") {
  if (!cinStr) return false;
  return /^[LUlu]\d{5}[A-Za-z]{2}\d{4}[A-Za-z]{3}\d{6}$/.test(cinStr.trim());
}

export function extractCINs(text = "") {
  if (!text) return [];
  const matches = text.match(MCA_CIN_REGEX);
  if (!matches) return [];
  return [...new Set(matches.map((c) => c.toUpperCase()))];
}

export function findCompanyByCIN(cin = "") {
  if (!cin) return null;
  const upper = cin.trim().toUpperCase();
  return COMPANIES_DATABASE.find((c) => c.cin.toUpperCase() === upper) || null;
}

export function searchCompanies(query = "", limit = 25) {
  if (!query || !query.trim()) return [];
  const q = query.trim().toLowerCase();

  return COMPANIES_DATABASE.filter((c) => {
    return (
      c.name.toLowerCase().includes(q) ||
      c.cin.toLowerCase().includes(q) ||
      c.domain.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.sector.toLowerCase().includes(q) ||
      (c.aliases && c.aliases.some((a) => a.toLowerCase().includes(q)))
    );
  }).slice(0, limit);
}

/**
 * Extracts hostname cleanly from a URL string.
 */
function parseUrlSafe(urlStr = "") {
  try {
    const normalized = /^https?:\/\//i.test(urlStr) ? urlStr : `https://${urlStr}`;
    const u = new URL(normalized);
    return {
      hostname: u.hostname.replace(/^www\./i, "").toLowerCase(),
      pathname: u.pathname || "/",
      href: u.href,
    };
  } catch {
    return null;
  }
}

/**
 * Checks whether a hostname is an exact match or subdomain of an official corporate domain.
 */
function domainMatchesOfficial(candidateHost = "", allowedDomains = []) {
  const host = candidateHost.replace(/^www\./i, "").toLowerCase();
  return allowedDomains.some((dom) => {
    const d = dom.replace(/^www\./i, "").toLowerCase();
    return host === d || host.endsWith("." + d);
  });
}

/**
 * Checks whether a hostname looks like a spoofed brand domain (e.g., "acer-careers.com", "tcs-hr.in").
 */
function isLookalikeBrandDomain(candidateHost = "", targetBrand) {
  if (!candidateHost || !targetBrand) return false;
  const host = candidateHost.replace(/^www\./i, "").toLowerCase();
  const allowed = [targetBrand.domain, ...(targetBrand.extraDomains || [])];
  if (domainMatchesOfficial(host, allowed)) return false;

  const brandTokens = [
    targetBrand.name.toLowerCase().replace(/\s+limited|\s+ltd\.?|\s+private|\s+pvt\.?/g, "").trim(),
    ...(targetBrand.aliases || []).map((a) => a.toLowerCase().replace(/^#/, "")),
  ].filter((t) => t.length >= 4);

  return brandTokens.some((tok) => host.includes(tok));
}

/**
 * Evaluates corporate domain, email, URL, and third-party recruiter affiliation consistency.
 */
export function evaluateDomainAndAffiliation(text = "", companyData = {}, ocrEvidence = null) {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const urlRegex = /(?:https?:\/\/|www\.)[^\s/$.?#].[^\s)]*/gi;

  const extractedEmails = [...new Set(text.match(emailRegex) || [])];
  const extractedUrls = [...new Set(text.match(urlRegex) || [])];

  const emailDomains = extractedEmails.map((e) => e.split("@")[1].toLowerCase());
  const parsedUrls = extractedUrls.map(parseUrlSafe).filter(Boolean);

  const primaryCompany =
    companyData.verifiedCompany ||
    companyData.matchedCompanies?.[0] ||
    companyData.matchedGlobalBrand ||
    null;

  const allowedDomains = primaryCompany
    ? [primaryCompany.domain, ...(primaryCompany.extraDomains || [])].filter(Boolean)
    : [];

  const usesFreeWebmail = emailDomains.some((d) => FREE_MAIL_HOSTS.has(d));
  const hasOfficialDomainEmail =
    allowedDomains.length > 0 && emailDomains.some((d) => domainMatchesOfficial(d, allowedDomains));

  const lookalikeDomains = [];
  if (primaryCompany) {
    for (const ed of emailDomains) {
      if (!FREE_MAIL_HOSTS.has(ed) && isLookalikeBrandDomain(ed, primaryCompany)) {
        lookalikeDomains.push(ed);
      }
    }
    for (const pu of parsedUrls) {
      if (isLookalikeBrandDomain(pu.hostname, primaryCompany)) {
        lookalikeDomains.push(pu.hostname);
      }
    }
  }

  const uniqueLookalikeDomains = [...new Set(lookalikeDomains)];
  const officialUrls = parsedUrls.filter(
    (pu) => allowedDomains.length > 0 && domainMatchesOfficial(pu.hostname, allowedDomains)
  );
  const hasCareerPortalLink = officialUrls.some(
    (pu) =>
      pu.hostname.startsWith("careers.") ||
      pu.hostname.startsWith("jobs.") ||
      /\/(careers?|jobs?|apply|join|opening|requisition|talent)/i.test(pu.pathname)
  );
  const hasHomepageOnlyLink = officialUrls.length > 0 && !hasCareerPortalLink && officialUrls.every((pu) => pu.pathname === "/" || pu.pathname === "");

  const shortenerOrFormUrls = parsedUrls
    .filter((pu) => SHORTENER_OR_FORM_HOSTS.some((sh) => pu.hostname === sh || pu.hostname.endsWith("." + sh)))
    .map((pu) => pu.href);

  // Check third-party poster mismatch (e.g. NetworkEdge Solutions posting an Acer hiring poster)
  const posterOrg = ocrEvidence?.posterAffiliation || null;
  let thirdPartyMismatch = false;
  if (posterOrg && primaryCompany) {
    const pLower = posterOrg.toLowerCase();
    const targetTokens = [
      primaryCompany.name.toLowerCase().split(" ")[0],
      ...(primaryCompany.aliases || []).map((a) => a.toLowerCase().replace(/^#/, "")),
    ].filter((t) => t.length >= 3);
    if (!targetTokens.some((t) => pLower.includes(t))) {
      thirdPartyMismatch = true;
    }
  }

  let status = "NO_DOMAIN_PROVIDED";
  let statusLabel = "No Corporate Email or Official Career Link";
  let affiliationStatus = primaryCompany
    ? "Unverified Use of Company Name"
    : "Unverified Organization";
  let explanation =
    "No corporate email domain (@company.com) or verified career requisition link was found.";

  if (uniqueLookalikeDomains.length > 0) {
    status = "LOOKALIKE_SPOOF_DOMAIN";
    statusLabel = "Lookalike / Spoofed Domain Detected";
    affiliationStatus = "Suspected Brand Impersonation";
    explanation = `Domain(s) ${uniqueLookalikeDomains.join(", ")} mimic ${primaryCompany.name} but do not match its official domain (${primaryCompany.domain}).`;
  } else if (usesFreeWebmail && primaryCompany) {
    status = "DOMAIN_MISMATCH_IMPERSONATION";
    statusLabel = "Free Webmail Used for Corporate Brand";
    affiliationStatus = "Suspected Brand Impersonation";
    explanation = `Communication references ${primaryCompany.name} (${primaryCompany.domain}) but routes contact through public webmail (${emailDomains.join(", ")}).`;
  } else if (usesFreeWebmail) {
    status = "FREE_WEBMAIL_ONLY";
    statusLabel = "Public Webmail Inbox Only";
    affiliationStatus = "Unverified Recruiter Contact";
    explanation = `Recruiter uses public free webmail (${emailDomains.join(", ")}) instead of an enterprise domain.`;
  } else if (thirdPartyMismatch) {
    status = hasHomepageOnlyLink
      ? "THIRD_PARTY_HOMEPAGE_ONLY"
      : "THIRD_PARTY_UNVERIFIED";
    statusLabel = hasHomepageOnlyLink
      ? "Third-Party Poster + Generic Homepage Link Only"
      : "Unaffiliated Third-Party Recruiter";
    affiliationStatus = `Posted by Third Party (${posterOrg}) — Not Official ${primaryCompany.name}`;
    explanation = `Although ${primaryCompany.name} (${primaryCompany.domain}) is a real brand, this post originates from "${posterOrg}" with no official @${primaryCompany.domain} contact or specific job listing URL.`;
  } else if (hasOfficialDomainEmail && !thirdPartyMismatch) {
    status = "VERIFIED_CORPORATE_DOMAIN";
    statusLabel = "Official Corporate Email Domain Verified";
    affiliationStatus = "Matches Registered Corporate Domain";
    explanation = `Recruiter email matches official domain ${primaryCompany.domain}.`;
  } else if (hasCareerPortalLink) {
    status = "VERIFIED_CAREER_PORTAL";
    statusLabel = "Official Corporate Careers URL";
    affiliationStatus = "Official Careers Portal Linked";
    explanation = `Links directly to an official ${primaryCompany.name} careers endpoint (${officialUrls[0].hostname}${officialUrls[0].pathname}).`;
  } else if (shortenerOrFormUrls.length > 0) {
    status = "UNVERIFIED_EXTERNAL_URL";
    statusLabel = "URL Shortener / External Form / Messaging Redirect";
    affiliationStatus = "Unverified Application Redirect";
    explanation = `Uses an external redirect, Google Form, or messaging URL (${shortenerOrFormUrls[0]}) rather than an official corporate ATS.`;
  } else if (hasHomepageOnlyLink && primaryCompany) {
    status = "HOMEPAGE_ONLY_UNVERIFIED_LISTING";
    statusLabel = "Generic Company Homepage Only (No Job Listing)";
    affiliationStatus = `${primaryCompany.name} Mentioned — Posting Unverified`;
    explanation = `Cites ${primaryCompany.name}'s root homepage (${officialUrls[0].href}) rather than an official job requisition page, so the vacancy itself is not confirmed.`;
  } else if (parsedUrls.length > 0) {
    status = "UNVERIFIED_EXTERNAL_URL";
    statusLabel = "External Domain (Unmatched)";
    explanation = `References external domain(s): ${parsedUrls.map((u) => u.hostname).join(", ")}.`;
  }

  return {
    status,
    statusLabel,
    affiliationStatus,
    explanation,
    officialDomain: primaryCompany?.domain || null,
    emailDomains,
    urlDomains: parsedUrls.map((u) => u.hostname),
    usesFreeWebmail,
    hasOfficialDomainEmail,
    hasCareerPortalLink,
    hasHomepageOnlyLink,
    lookalikeDomains: uniqueLookalikeDomains,
    shortenerOrFormUrls,
    thirdPartyMismatch,
    posterAffiliation: posterOrg,
    dnsStatus: "NOT_CHECKED",
  };
}

/**
 * Verifies company names, global brands, CIN mentions, and domain alignment within candidate text.
 */
export function verifyDocumentCompanyAndCIN(text = "", ocrEvidence = null) {
  if (!text) return null;
  const normalized = text.toLowerCase();

  // 1. Extract valid 21-char CINs
  const detectedCINs = extractCINs(text);

  // 2. Check for malformed/fake CIN citations (e.g. "CIN-FAKE99999")
  const suspiciousCINPattern = /(?:cin|corporate identity no|registration no)[\s:.-]*([a-z0-9-]{5,25})/gi;
  let fakeCinMatch = null;
  let rawMatch;
  while ((rawMatch = suspiciousCINPattern.exec(text)) !== null) {
    const candidate = rawMatch[1].trim().replace(/^CIN-/i, "");
    if (candidate.length >= 4 && candidate.length <= 25 && !isValidCINFormat(candidate)) {
      fakeCinMatch = rawMatch[1].trim();
      break;
    }
  }

  // 3. Match against 1,000 MCA registered companies
  const matchedCompanies = [];
  for (const company of COMPANIES_DATABASE) {
    const compNameLower = company.name.toLowerCase();
    if (normalized.includes(compNameLower)) {
      matchedCompanies.push(company);
      continue;
    }
    if (company.aliases && company.aliases.length > 0) {
      const aliasMatch = company.aliases.find((alias) => {
        if (alias.length < 3) return false;
        const escaped = alias.toLowerCase().replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
        return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(normalized);
      });
      if (aliasMatch) {
        matchedCompanies.push(company);
      }
    }
  }

  // 4. Match against Global Enterprise & Tech Brand Registry (if not already covered or for domain reference)
  let matchedGlobalBrand = null;
  for (const brand of GLOBAL_BRAND_REGISTRY) {
    const tokens = [brand.name.toLowerCase(), ...(brand.aliases || [])];
    const hit = tokens.some((tok) => {
      const escaped = tok.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
      return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(normalized);
    });
    if (hit) {
      matchedGlobalBrand = { ...brand, status: "Known Global Brand (Official Domain Known)", cin: null };
      break;
    }
  }

  // 5. Cross-reference CIN with matched MCA companies
  let verifiedCompany = null;
  let cinMismatch = false;

  if (detectedCINs.length > 0) {
    for (const cin of detectedCINs) {
      const found = findCompanyByCIN(cin);
      if (found) {
        verifiedCompany = found;
        break;
      }
    }
    if (matchedCompanies.length > 0 && verifiedCompany) {
      const isConsistent = matchedCompanies.some((mc) => mc.cin === verifiedCompany.cin);
      if (!isConsistent) {
        cinMismatch = true;
      }
    }
  }

  const companyData = {
    detectedCINs,
    fakeCinMatch,
    matchedCompanies: matchedCompanies.slice(0, 5),
    matchedGlobalBrand,
    verifiedCompany,
    cinMismatch,
  };

  const domainVerification = evaluateDomainAndAffiliation(text, companyData, ocrEvidence);

  return {
    ...companyData,
    primaryCompany: verifiedCompany || matchedCompanies[0] || matchedGlobalBrand || null,
    domainVerification,
    liveSourceVerification: null,
  };
}

/**
 * Queries reliable public browser-accessible sources (Google DNS-over-HTTPS + Wikipedia Entity API)
 * to verify domain DNS records and public company existence without blocking offline usage.
 */
async function fetchWithTimeout(url, timeoutMs = 2400) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyCompanyAndDomainLive(text = "", syncVerification = null, ocrEvidence = null) {
  const base = syncVerification || verifyDocumentCompanyAndCIN(text, ocrEvidence);
  if (!base) return null;

  const dv = { ...base.domainVerification };
  const targetDomain =
    dv.lookalikeDomains[0] ||
    dv.emailDomains.find((d) => !FREE_MAIL_HOSTS.has(d)) ||
    dv.urlDomains.find((d) => !SHORTENER_OR_FORM_HOSTS.some((s) => d.endsWith(s))) ||
    dv.officialDomain;

  const liveChecks = {
    dnsCheckedDomain: targetDomain || null,
    dnsValid: null,
    hasMxRecords: null,
    publicEntityMatch: null,
    posterOrgMatch: null,
  };

  const tasks = [];

  // 1. Live DNS check via Google Public DoH
  if (targetDomain && typeof fetch === "function") {
    tasks.push(
      (async () => {
        const [aRec, mxRec] = await Promise.all([
          fetchWithTimeout(`https://dns.google/resolve?name=${encodeURIComponent(targetDomain)}&type=A`),
          fetchWithTimeout(`https://dns.google/resolve?name=${encodeURIComponent(targetDomain)}&type=MX`),
        ]);
        if (aRec) {
          liveChecks.dnsValid = aRec.Status === 0 && Array.isArray(aRec.Answer) && aRec.Answer.length > 0;
          liveChecks.hasMxRecords = mxRec?.Status === 0 && Array.isArray(mxRec.Answer) && mxRec.Answer.length > 0;
          if (aRec.Status === 3) {
            dv.dnsStatus = "NXDOMAIN_INVALID";
          } else if (liveChecks.dnsValid && liveChecks.hasMxRecords) {
            dv.dnsStatus = "ACTIVE_WITH_MX";
          } else if (liveChecks.dnsValid) {
            dv.dnsStatus = "ACTIVE_NO_MX";
          }
        }
      })()
    );
  }

  // 2. Public Company Verification via Wikidata Entity Search API (CORS-friendly & browser/Node compatible)
  const entityName = base.primaryCompany?.name?.replace(/\s+Limited$/i, "") || null;
  if (entityName && typeof fetch === "function") {
    tasks.push(
      (async () => {
        const qData = await fetchWithTimeout(
          `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=6&origin=*&search=${encodeURIComponent(entityName)}`
        );
        const candidates = qData?.search || [];
        const companyHint = /(company|corporation|enterprise|multinational|technology|manufacturer|software|bank|conglomerate|business|brand|retail|electronics|semiconductor|consulting)/i;
        const top =
          candidates.find((c) => companyHint.test(c.description || "")) ||
          candidates[0];
        if (top && top.label) {
          liveChecks.publicEntityMatch = {
            id: top.id,
            title: top.label,
            description: top.description || "",
            source: "Wikidata Public Registry",
          };
        }
      })()
    );
  }

  // 3. Check third-party poster organization existence via Wikidata if present
  if (dv.posterAffiliation && typeof fetch === "function") {
    tasks.push(
      (async () => {
        const pData = await fetchWithTimeout(
          `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=2&origin=*&search=${encodeURIComponent(dv.posterAffiliation)}`
        );
        const hit = pData?.search?.find((s) =>
          s.label?.toLowerCase().includes(dv.posterAffiliation.toLowerCase().split(" ")[0])
        );
        liveChecks.posterOrgMatch = Boolean(hit);
      })()
    );
  }

  try {
    await Promise.all(tasks);
  } catch {
    // Live checks are strictly non-blocking enhancements
  }

  return {
    ...base,
    domainVerification: dv,
    liveSourceVerification: liveChecks,
  };
}
