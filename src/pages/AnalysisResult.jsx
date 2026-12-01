import React, { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { jsPDF } from "jspdf";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Download,
  Copy,
  MessageSquare,
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Building2,
  PhoneCall,
  CheckCircle2,
  Globe,
  FileSearch,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

export default function AnalysisResult() {
  const {
    activeScan,
    setActiveScan,
    history,
    user,
    isLeftDrawerOpen,
    setIsLeftDrawerOpen,
    setIsRightDrawerOpen,
    openHelpline,
    t,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [copied, setCopied] = useState(false);

  // Resolve scan data with multi-layer fallback so results are NEVER lost
  const currentScan = location.state?.scan || activeScan || (() => {
    try {
      const saved = sessionStorage.getItem("scamshield_active_scan");
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return (history && history.length > 0) ? history[0] : null;
  })();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        setIsRightDrawerOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsLeftDrawerOpen(false);
        setIsRightDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setIsLeftDrawerOpen, setIsRightDrawerOpen]);

  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
    } else if (currentScan && (!activeScan || activeScan.id !== currentScan.id)) {
      setActiveScan(currentScan);
    }
  }, [user, currentScan, activeScan, navigate, setActiveScan]);

  if (!currentScan) {
    return (
      <div className="min-h-screen flex flex-col bg-app-bg text-text-primary transition-all duration-300 pt-18">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full p-8 rounded-2xl border border-border-color bg-card-bg shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-accent-color/10 text-accent-color flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-text-primary">No Scan Diagnostic Found</h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              Upload a document or paste recruitment message text to generate a full forensic scam and authenticity report.
            </p>
            <button
              onClick={() => navigate("/dashboard")}
              className="px-5 py-2.5 rounded-xl bg-btn-bg text-btn-text text-xs font-bold hover:opacity-90 transition-all cursor-pointer shadow-sm"
            >
              Go to Document Scanner
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const { filename = "Scanned Document", text = "", result = {}, timestamp = new Date().toISOString() } = currentScan;
  const {
    riskScore = 0,
    confidenceScore = 92,
    verdict = "Suspicious",
    flags = [],
    highlightedText = text,
  } = result || {};

  const dateFormatted = new Date(timestamp).toLocaleString();

  const handleCopy = () => {
    const summary = `
=== CRX SCAMSHIELD AI ANALYSIS REPORT ===
Filename: ${filename}
Scan Date: ${dateFormatted}
Threat Level (Risk Score): ${riskScore}%
Confidence Score: ${confidenceScore}%
Verdict: ${verdict}

DETECTED RED FLAGS:
${flags.length > 0 ? flags.map((f) => `- ${f.label} (+${f.score}): matched "${f.matchedPhrase}". ${f.description}`).join("\n") : "No significant red flags detected."}

Parsed Document Snippet:
${text.slice(0, 300)}...
===========================================
    `.trim();

    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const primaryColor = "#0f172a"; // Deep Slate
    const emeraldColor = "#10b981"; // Emerald Green
    const redColor = "#ef4444"; // Red
    const amberColor = "#f59e0b"; // Amber

    let statusColor = emeraldColor;
    if (riskScore >= 50) statusColor = redColor;
    else if (riskScore >= 20) statusColor = amberColor;

    doc.setFillColor(primaryColor);
    doc.rect(0, 0, 210, 40, "F");

    doc.setTextColor("#f8fafc");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("CRX SCAMSHIELD AI", 15, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("FAKE JOB & DOCUMENT SCAM DETECTOR REPORT", 15, 26);
    doc.text(`Generated: ${dateFormatted}`, 145, 26);

    doc.setFillColor("#f1f5f9");
    doc.roundedRect(15, 48, 180, 32, 3, 3, "F");

    doc.setTextColor(primaryColor);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("THREAT DIAGNOSTIC:", 22, 58);

    doc.setFontSize(20);
    doc.setTextColor(statusColor);
    doc.text(`${verdict} (${riskScore}%)`, 22, 68);

    doc.setTextColor(primaryColor);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`File Name: ${filename}`, 110, 58);
    doc.text(`Confidence Score: ${confidenceScore}%`, 110, 64);
    doc.text(`Security Engine: ScamShield-v4.2`, 110, 70);

    doc.setTextColor(primaryColor);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("DETECTED RISK METRICS", 15, 92);

    doc.setDrawColor("#cbd5e1");
    doc.setLineWidth(0.5);
    doc.line(15, 95, 195, 95);

    let yPosition = 104;

    if (flags.length === 0) {
      doc.setTextColor('#555555');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(10);
      const emptyStateLines = doc.splitTextToSize(
        'No critical security risks or fraudulent keywords identified in this document.',
        168
      );
      doc.text(emptyStateLines, 15, yPosition);
      yPosition += (emptyStateLines.length * 5) + 10;
    } else {
      flags.forEach((flag) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }

        doc.setFillColor(statusColor);
        doc.circle(18, yPosition - 1.5, 1.5, "F");

        doc.setTextColor(primaryColor);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.text(`${flag.label} (Score: +${flag.score})`, 24, yPosition);

        yPosition += 5;
        doc.setTextColor("#555555");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.text(`Matched term: "${flag.matchedPhrase}"`, 24, yPosition);

        yPosition += 4.5;
        const descLines = doc.splitTextToSize(flag.description, 168);
        doc.text(descLines, 24, yPosition);

        yPosition += descLines.length * 4.5 + 6;
      });
    }

    if (result.companyVerification?.verifiedCompany || result.companyVerification?.primaryCompany || result.domainVerification) {
      if (yPosition > 225) {
        doc.addPage();
        yPosition = 20;
      }
      yPosition += 6;
      doc.setTextColor(primaryColor);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("COMPANY & DOMAIN VERIFICATION STATUS:", 15, yPosition);
      yPosition += 5.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      const comp = result.companyVerification?.verifiedCompany || result.companyVerification?.primaryCompany;
      if (comp) {
        doc.text(`Target Company: ${comp.name}${comp.cin ? ` | CIN: ${comp.cin}` : ""} | Official Domain: ${comp.domain || "N/A"}`, 15, yPosition);
        yPosition += 5;
      }
      if (result.domainVerification) {
        doc.text(`Domain Status: ${result.domainVerification.statusLabel} | Affiliation: ${result.domainVerification.affiliationStatus}`, 15, yPosition);
        yPosition += 5;
        if (result.domainVerification.dnsStatus && result.domainVerification.dnsStatus !== "NOT_CHECKED") {
          doc.text(`Live DNS Verification: ${result.domainVerification.dnsStatus}`, 15, yPosition);
          yPosition += 5;
        }
      }
      yPosition += 4;
    }

    if (result.detailedExplanation) {
      if (yPosition > 235) {
        doc.addPage();
        yPosition = 20;
      }
      doc.setTextColor(primaryColor);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("DETAILED AI & CORRELATED ANALYSIS:", 15, yPosition);
      yPosition += 5.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      const aiLines = doc.splitTextToSize(result.detailedExplanation, 175);
      doc.text(aiLines.slice(0, 12), 15, yPosition);
      yPosition += Math.min(aiLines.length, 12) * 4.5 + 6;
    }

    if (riskScore >= 40) {
      if (yPosition > 240) {
        doc.addPage();
        yPosition = 20;
      }
      doc.setFillColor("#fee2e2");
      doc.rect(15, yPosition, 180, 14, "F");
      doc.setTextColor("#991b1b");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.text("CRITICAL ADVISORY: DIAL NATIONAL CYBER HELPLINE 1930", 20, yPosition + 6);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text("If funds have been transferred or credentials compromised, immediately lodge a complaint at cybercrime.gov.in or dial 1930.", 20, yPosition + 10.5);
      yPosition += 20;
    }

    if (yPosition > 220) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setTextColor(primaryColor);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("SCANNED DOCUMENT PREVIEW", 15, yPosition);

    doc.line(15, yPosition + 3, 195, yPosition + 3);
    yPosition += 10;

    doc.setTextColor("#333333");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);

    const previewLines = doc.splitTextToSize(text, 175);
    doc.text(previewLines.slice(0, 30), 15, yPosition);

    const cleanName = filename.replace(/[^a-z0-9]/gi, "_").toLowerCase();
    doc.save(`ScamShield_Report_${cleanName}.pdf`);
  };

  const getSeverityColors = () => {
    if (riskScore >= 75 || verdict === "Scam") {
      return {
        bg: "bg-red-500/10 dark:bg-red-500/15",
        border: "border-red-200 dark:border-red-900/60",
        text: "text-red-600 dark:text-red-400",
        badge: "bg-red-500 text-white font-bold",
        verdictLabel: "CONFIRMED FRAUD / SCAM",
        statusText: "HIGH THREAT",
        icon: <ShieldAlert className="w-8 h-8 text-red-500" />,
      };
    } else if (riskScore >= 35 || verdict === "Suspicious") {
      return {
        bg: "bg-amber-500/10 dark:bg-amber-500/15",
        border: "border-amber-200 dark:border-amber-900/60",
        text: "text-amber-600 dark:text-amber-400",
        badge: "bg-amber-500 text-slate-950 font-bold",
        verdictLabel: "SUSPICIOUS CONTENT",
        statusText: "MODERATE-HIGH RISK",
        icon: <AlertTriangle className="w-8 h-8 text-amber-500" />,
      };
    } else if (verdict === "Needs Verification" || riskScore >= 20) {
      return {
        bg: "bg-blue-500/10 dark:bg-blue-500/15",
        border: "border-blue-200 dark:border-blue-900/60",
        text: "text-blue-600 dark:text-blue-400",
        badge: "bg-blue-600 text-white font-bold",
        verdictLabel: "INSUFFICIENT EVIDENCE",
        statusText: "NEEDS VERIFICATION",
        icon: <AlertTriangle className="w-8 h-8 text-blue-500" />,
      };
    } else {
      return {
        bg: "bg-emerald-500/10 dark:bg-emerald-500/15",
        border: "border-emerald-200 dark:border-emerald-900/60",
        text: "text-emerald-600 dark:text-emerald-400",
        badge: "bg-emerald-500 text-white font-bold",
        verdictLabel: "VERIFIED AUTHENTIC",
        statusText: "VERIFIED SAFE",
        icon: <ShieldCheck className="w-8 h-8 text-emerald-500" />,
      };
    }
  };

  const severity = getSeverityColors();

  const radius = 60;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (riskScore / 100) * circumference;

  return (
    <div className="min-h-screen flex flex-col bg-app-bg text-text-primary transition-all duration-300 pt-18">
      <Navbar />
      <div className="grow w-full flex flex-col min-w-0 overflow-hidden">
        <motion.main
          animate={{
            marginLeft: isDesktop && isLeftDrawerOpen ? "320px" : "0px",
            width: isDesktop && isLeftDrawerOpen ? "calc(100% - 320px)" : "100%",
          }}
          transition={{ type: "tween", ease: "easeInOut", duration: 0.25 }}
          className="flex-1 p-6 lg:p-8 space-y-8 overflow-x-hidden min-w-0"
        >
          <div className="flex justify-between items-center border-b border-border-color pb-5">
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('backToDashboard')}
            </button>
            <div className="flex gap-2.5">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-border-color bg-card-bg hover:bg-app-bg transition-all cursor-pointer shadow-xs text-text-primary"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-accent-color" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied ? t('copied') : t('copySummary')}
              </button>
              <button
                onClick={handleDownloadPDF}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-btn-bg text-btn-text hover:opacity-90 transition-all cursor-pointer shadow-sm active:scale-98 btn-premium"
              >
                <Download className="w-4 h-4" />
                {t('downloadPdf')}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-8 items-start">
            <div className="xl:col-span-2 space-y-6">
              <div className="rounded-2xl border border-border-color bg-card-bg p-6 shadow-xs flex flex-col items-center text-center card-premium">
                <span className="text-[10px] font-bold text-text-secondary dark:text-accent-color uppercase tracking-widest mb-6">
                  {t('threatAnalysisIndex')}
                </span>
                <div className="relative flex items-center justify-center">
                  <svg className="w-36 h-36 transform -rotate-90">
                    <circle
                      className="text-border-color/30"
                      strokeWidth={strokeWidth}
                      stroke="currentColor"
                      fill="transparent"
                      r={normalizedRadius}
                      cx={radius + strokeWidth}
                      cy={radius + strokeWidth}
                    />
                    <motion.circle
                      className={
                        riskScore >= 50
                          ? "text-danger-color"
                          : riskScore >= 20
                            ? "text-warning-color"
                            : verdict === "Needs Verification"
                            ? "text-blue-500"
                            : "text-accent-color"
                      }
                      strokeWidth={strokeWidth}
                      strokeDasharray={circumference + " " + circumference}
                      style={{ strokeDashoffset }}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                      r={normalizedRadius}
                      cx={radius + strokeWidth}
                      cy={radius + strokeWidth}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset }}
                      transition={{ duration: 1.2, ease: "easeOut" }}
                    />
                  </svg>

                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-3xl font-extrabold font-mono tracking-tight text-text-primary">
                      {riskScore}%
                    </span>
                    <span className="text-[9px] uppercase tracking-widest font-bold text-text-secondary mt-0.5">
                      Threat
                    </span>
                  </div>
                </div>

                <div
                  className={`mt-6 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider ${severity.badge}`}
                >
                  {severity.verdictLabel}
                </div>
                <div className="mt-4 text-xs text-text-secondary max-w-64 leading-relaxed">
                  {riskScore >= 70
                    ? "Zero-trust evaluation identified critical scam signatures and unverified payment demands."
                    : riskScore >= 35
                    ? "Moderate anomalies identified. Cross-verify recruiter details before transferring any funds or data."
                    : verdict === "Needs Verification" || riskScore >= 15
                    ? "Unverified document lacking corporate domain credentials or official MCA registration. Further verification required before taking action."
                    : "Official recruitment standards met. No suspicious payment requests or forged credentials found."}
                </div>
              </div>
              <div className="rounded-2xl border border-border-color bg-card-bg p-5 shadow-sm space-y-4 card-premium">
                <h4 className="text-[10px] font-bold text-text-secondary dark:text-accent-color uppercase tracking-wider">
                  Detection Confidence
                </h4>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-text-secondary">
                      Confidence Score
                    </span>
                    <span className="text-text-primary">
                      {confidenceScore}%
                    </span>
                  </div>
                  <div className="w-full bg-app-bg h-2.5 rounded-full overflow-hidden">
                    <motion.div
                      className="bg-accent-color h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${confidenceScore}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>
                  <p className="text-[10px] text-text-secondary">
                    Accuracy rates are computed based on word counts, document
                    layout formatting, and exact phrasing densities.
                  </p>
                </div>
              </div>
            </div>
            <div className="xl:col-span-3 space-y-6">
              {/* Executive Forensic Assessment & Detailed AI Analysis */}
              <div className="rounded-2xl border border-border-color bg-card-bg p-5 shadow-sm space-y-3 card-premium text-left">
                <div className="flex items-center justify-between border-b border-border-color pb-2.5 flex-wrap gap-2">
                  <h3 className="text-xs font-bold text-text-primary dark:text-accent-color uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-accent-color" />
                    Detailed AI & Forensic Verdict Rationale
                  </h3>
                  {result.aiAssisted ? (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                      {result.aiSource || "AI Enhanced Analysis"}
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-500/10 text-text-secondary border border-border-color">
                      Local Forensic Engine
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-text-primary leading-snug">
                  {result.primaryReason || (riskScore >= 75 ? "High-threat scam indicators identified." : "Document evaluated with multi-factor forensic rules.")}
                </p>
                {result.detailedExplanation && (
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {result.detailedExplanation}
                  </p>
                )}
              </div>

              {/* OCR & Structured Poster/Document Evidence Card */}
              {result.ocrEvidence && (
                <div className="rounded-2xl border border-border-color bg-card-bg p-5 shadow-sm space-y-3 text-left card-premium">
                  <div className="flex items-center justify-between border-b border-border-color pb-2.5">
                    <h3 className="text-xs font-bold text-text-primary dark:text-accent-color uppercase tracking-wider flex items-center gap-1.5">
                      <FileSearch className="w-4 h-4 text-blue-500" />
                      OCR & Structured Document Evidence
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-500 border border-blue-500/20">
                      {result.ocrEvidence.documentType}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-app-bg/50 border border-border-color">
                      <span className="text-[10px] font-bold text-text-secondary uppercase block">Poster Author / Affiliation</span>
                      <span className="font-semibold text-text-primary mt-0.5 block">
                        {result.ocrEvidence.posterAffiliation
                          ? `${result.ocrEvidence.posterAuthor || "Poster"} @ ${result.ocrEvidence.posterAffiliation}`
                          : "Not specified / Direct document"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-app-bg/50 border border-border-color">
                      <span className="text-[10px] font-bold text-text-secondary uppercase block">Job Requisition / Ref ID</span>
                      <span className={`font-semibold mt-0.5 block ${result.ocrEvidence.jobRequisitionPresent ? "text-emerald-500" : "text-amber-500"}`}>
                        {result.ocrEvidence.jobRequisitionPresent ? "Present in Document" : "Missing / Not Provided"}
                      </span>
                    </div>
                  </div>

                  {result.ocrEvidence.callToActions?.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs">
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase block mb-1">
                        Engagement-Bait Call-to-Actions Found
                      </span>
                      <ul className="list-disc pl-4 space-y-0.5 text-text-primary">
                        {result.ocrEvidence.callToActions.map((cta, idx) => (
                          <li key={idx} className="font-mono text-[11px]">{cta}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.ocrEvidence.disclaimers?.length > 0 && (
                    <div className="p-3 rounded-xl bg-app-bg/60 border border-border-color text-xs">
                      <span className="text-[10px] font-bold text-text-secondary uppercase block mb-1">
                        Fine-Print Disclaimers Extracted
                      </span>
                      <ul className="list-disc pl-4 space-y-0.5 text-text-secondary text-[11px]">
                        {result.ocrEvidence.disclaimers.map((d, idx) => (
                          <li key={idx}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Needs Verification Checklist Box */}
              {verdict === "Needs Verification" && (
                <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/30 p-5 shadow-xs space-y-3 text-left">
                  <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold text-xs uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    Verification Advisory: Why This Document is Unverified
                  </div>
                  <p className="text-xs text-blue-900/80 dark:text-blue-200/80 leading-relaxed">
                    This document does not contain explicit fee demands, but it cannot be certified as <strong>Genuine</strong> because it lacks an authenticated 21-digit MCA Corporate Identification Number (CIN) or communication originating from a verified enterprise email domain (@company.com).
                  </p>
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-bold text-blue-950 dark:text-blue-100 uppercase tracking-wide">
                      Mandatory Verification Steps Before Responding:
                    </div>
                    <ul className="text-xs text-blue-900/90 dark:text-blue-200/90 space-y-1 list-disc pl-4">
                      <li>Demand that all recruitment communications come directly from an official company email domain (e.g. <code>recruiter@company.com</code>), never Gmail, Yahoo, or Telegram.</li>
                      <li>Ask for the company's 21-digit CIN and verify its active status on the official MCA portal (<code>mca.gov.in</code>).</li>
                      <li>Check the official company career portal to confirm the exact Job Requisition ID exists.</li>
                      <li><strong>Strict Golden Rule:</strong> Legitimate employers NEVER demand training fees, laptop security deposits, or ID card charges. If asked for any payment, terminate contact immediately.</li>
                    </ul>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-border-color bg-card-bg p-6 shadow-sm space-y-4 card-premium">
                <div className="flex justify-between items-center border-b border-border-color pb-3">
                  <h3 className="text-xs font-bold text-text-primary dark:text-accent-color uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-warning-color" />
                    {t('highlightedTextTitle')}
                  </h3>
                  <span className="text-[10px] text-danger-color font-semibold px-2 py-0.5 rounded border border-danger-color/20 bg-danger-color/5">
                    {t('detectedFlags')}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-app-bg/50 border border-border-color max-h-55 overflow-y-auto">
                  <p
                    className="text-xs leading-relaxed font-sans whitespace-pre-wrap select-text text-left text-text-primary"
                    dangerouslySetInnerHTML={{ __html: highlightedText }}
                  />
                </div>
              </div>

              {/* Emergency Cyber Helpline 1930 Warning for High Threats */}
              {riskScore >= 40 && (
                <div className="p-4.5 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 flex items-start gap-3.5 text-left shadow-xs">
                  <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/80 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-300 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <PhoneCall className="w-4 h-4 text-red-600 dark:text-red-300" />
                  </div>
                  <div className="space-y-1.5 grow">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-lg tracking-wider text-red-600 dark:text-red-400">
                          1930
                        </span>
                        <span className="text-xs font-bold text-red-800 dark:text-red-200 uppercase tracking-wide">
                          {t('criticalAdvisoryTitle')} &bull; {t('cyberHelpline')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={openHelpline}
                        className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-mono text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-98"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-white" />
                        <span>{t('callNowBtn')}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed font-medium">
                      {t("call1930Notice")}
                    </p>
                  </div>
                </div>
              )}

              {/* Company & Domain Verification Section */}
              {(result.companyVerification?.primaryCompany || result.companyVerification?.verifiedCompany || result.companyVerification?.fakeCinMatch || result.companyVerification?.matchedCompanies?.length > 0 || result.domainVerification) && (
                <div className="rounded-2xl border border-border-color bg-card-bg p-5 shadow-sm space-y-3.5 text-left card-premium">
                  <div className="flex items-center justify-between border-b border-border-color pb-3 flex-wrap gap-2">
                    <h3 className="text-xs font-bold text-text-primary dark:text-accent-color uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-accent-color" />
                      Company & Domain Verification Status
                    </h3>

                    {result.companyVerification?.fakeCinMatch || result.domainVerification?.status === "LOOKALIKE_SPOOF_DOMAIN" || result.domainVerification?.status === "DOMAIN_MISMATCH_IMPERSONATION" || result.domainVerification?.dnsStatus === "NXDOMAIN_INVALID" ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/10 text-red-500 border border-red-500/20">
                        {result.companyVerification?.fakeCinMatch ? "Fake / Invalid CIN" : "Impersonation / Domain Mismatch"}
                      </span>
                    ) : result.companyVerification?.cinMismatch || result.domainVerification?.thirdPartyMismatch ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                        {result.domainVerification?.thirdPartyMismatch ? "Third-Party Unaffiliated" : "CIN Mismatch"}
                      </span>
                    ) : result.domainVerification?.hasOfficialDomainEmail || result.domainVerification?.hasCareerPortalLink || result.companyVerification?.verifiedCompany ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        Verified Corporate Credentials
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 border border-blue-500/20">
                        Company Referenced (Unverified Listing)
                      </span>
                    )}
                  </div>

                  {/* Verified MCA Company OR Global Target Brand Details */}
                  {(result.companyVerification?.verifiedCompany || result.companyVerification?.primaryCompany) && (() => {
                    const comp = result.companyVerification?.verifiedCompany || result.companyVerification?.primaryCompany;
                    return (
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-border-color/30">
                          <span className="text-text-secondary">Identified Target Company:</span>
                          <span className="font-bold text-text-primary text-right">{comp.name}</span>
                        </div>
                        {comp.cin && (
                          <div className="flex justify-between py-1 border-b border-border-color/30">
                            <span className="text-text-secondary">{t("verifiedCIN")}:</span>
                            <span className="font-mono font-bold text-accent-color">{comp.cin}</span>
                          </div>
                        )}
                        {comp.sector && (
                          <div className="flex justify-between py-1 border-b border-border-color/30">
                            <span className="text-text-secondary">{t("sector")}:</span>
                            <span className="text-text-primary">{comp.sector}</span>
                          </div>
                        )}
                        {comp.domain && (
                          <div className="flex justify-between py-1 border-b border-border-color/30">
                            <span className="text-text-secondary">{t("officialDomain")}:</span>
                            <span className="font-mono text-accent-color">{comp.domain}</span>
                          </div>
                        )}
                        {comp.city && (
                          <div className="flex justify-between py-1 border-b border-border-color/30">
                            <span className="text-text-secondary">{t("headquarters")}:</span>
                            <span className="text-text-primary">{comp.city}, {comp.state}</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Domain & Affiliation Verification Box */}
                  {result.domainVerification && (
                    <div className="p-3.5 rounded-xl bg-app-bg/50 border border-border-color space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-bold text-text-primary flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-blue-500" />
                          Domain Verification: {result.domainVerification.statusLabel}
                        </span>
                        {result.domainVerification.dnsStatus && result.domainVerification.dnsStatus !== "NOT_CHECKED" && (
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                            result.domainVerification.dnsStatus === "NXDOMAIN_INVALID"
                              ? "bg-red-500/10 text-red-500 border-red-500/20"
                              : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          }`}>
                            DNS: {result.domainVerification.dnsStatus}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-text-secondary">
                        Affiliation: <span className="text-text-primary">{result.domainVerification.affiliationStatus}</span>
                      </div>
                      <p className="text-[11px] text-text-secondary leading-relaxed">
                        {result.domainVerification.explanation}
                      </p>
                      {result.companyVerification?.liveSourceVerification?.publicEntityMatch && (
                        <div className="text-[10px] text-text-secondary pt-1 border-t border-border-color/40">
                          Public Registry Check: <strong>{result.companyVerification.liveSourceVerification.publicEntityMatch.title}</strong> ({result.companyVerification.liveSourceVerification.publicEntityMatch.description}) — entity existence confirmed, poster authorization still requires official domain/job portal verification.
                        </div>
                      )}
                    </div>
                  )}

                  {result.companyVerification?.fakeCinMatch && (
                    <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-500 space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                        Forged / Invalid CIN: "{result.companyVerification.fakeCinMatch}"
                      </div>
                      <div className="text-[11px] text-red-500/80 leading-relaxed">
                        This registration number fails the 21-digit alphanumeric Ministry of Corporate Affairs standard. It is likely forged to fabricate legitimacy.
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-border-color bg-card-bg p-6 shadow-sm space-y-4 card-premium">
                <h3 className="text-xs font-bold text-text-primary dark:text-accent-color uppercase tracking-wider">
                  Threat Diagnostics ({flags.length} Flags Detected)
                </h3>

                <div className="flex flex-col gap-3">
                  {flags.length === 0 ? (
                    verdict === "Needs Verification" ? (
                      <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-600 dark:text-blue-400">
                        <AlertTriangle className="w-5 h-5 shrink-0 text-blue-500" />
                        <span>
                          No critical scam keywords detected, but this document lacks official corporate domain credentials or MCA registration. Independent verification is recommended.
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-500" />
                        <span>
                          Security scanning verified legitimate enterprise credentials with 0 fee demands. Authentic communication.
                        </span>
                      </div>
                    )
                  ) : (
                    flags.map((flag) => {
                      const isMitigating = flag.type === "mitigating" || flag.score < 0;
                      return (
                      <div
                        key={flag.id}
                        className="p-4 rounded-xl border border-border-color bg-app-bg/40 space-y-2 text-left"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${isMitigating ? "bg-emerald-500" : "bg-danger-color animate-pulse"}`} />
                            {flag.label}
                          </span>
                          <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded border shrink-0 ${
                            isMitigating
                              ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                              : "text-danger-color bg-danger-color/10 border-danger-color/20"
                          }`}>
                            {flag.score > 0 ? `+${flag.score}` : flag.score} Pts
                          </span>
                        </div>
                        <p className="text-[11px] text-text-secondary">
                          {isMitigating ? "Verified Marker: " : "Matched Evidence: "}
                          <span className={`font-semibold font-mono ${isMitigating ? "text-emerald-500" : "text-warning-color"}`}>
                            &ldquo;{flag.matchedPhrase}&rdquo;
                          </span>
                        </p>
                        <p className="text-[10px] text-text-secondary/80">
                          {flag.description}
                        </p>
                      </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Recommended Action Checklist */}
              {result.recommendedActions && result.recommendedActions.length > 0 && (
                <div className="rounded-2xl border border-border-color bg-card-bg p-5 shadow-sm space-y-3 card-premium text-left">
                  <h3 className="text-xs font-bold text-text-primary dark:text-accent-color uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-accent-color" />
                    Recommended Actions
                  </h3>
                  <div className="space-y-2">
                    {result.recommendedActions.map((action, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs text-text-primary">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-color mt-1.5 shrink-0" />
                        <span className="leading-relaxed">{action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Contacts, UPI IDs & Links */}
              {result.extractedEntities && (result.extractedEntities.emails?.length > 0 || result.extractedEntities.upiIds?.length > 0 || result.extractedEntities.urls?.length > 0 || result.extractedEntities.phones?.length > 0) && (
                <div className="rounded-2xl border border-border-color bg-card-bg p-5 shadow-sm space-y-3 card-premium text-left">
                  <h3 className="text-xs font-bold text-text-primary dark:text-accent-color uppercase tracking-wider">
                    Extracted Identifiers & Contact Channels
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {result.extractedEntities.emails?.length > 0 && (
                      <div className="p-3 rounded-xl bg-app-bg/50 border border-border-color">
                        <span className="text-[10px] font-bold text-text-secondary uppercase block mb-1">Emails Found</span>
                        <div className="space-y-1 font-mono text-text-primary">
                          {result.extractedEntities.emails.map((e, idx) => (
                            <div key={idx} className="truncate">{e}</div>
                          ))}
                        </div>
                      </div>
                    )}
                    {result.extractedEntities.upiIds?.length > 0 && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                        <span className="text-[10px] font-bold text-red-500 uppercase block mb-1">Flagged UPI IDs</span>
                        <div className="space-y-1 font-mono text-red-600 dark:text-red-400 font-bold">
                          {result.extractedEntities.upiIds.map((u, idx) => (
                            <div key={idx} className="truncate">{u}</div>
                          ))}
                        </div>
                      </div>
                    )}
                    {result.extractedEntities.urls?.length > 0 && (
                      <div className="p-3 rounded-xl bg-app-bg/50 border border-border-color">
                        <span className="text-[10px] font-bold text-text-secondary uppercase block mb-1">Web Links</span>
                        <div className="space-y-1 font-mono text-text-primary">
                          {result.extractedEntities.urls.slice(0, 3).map((u, idx) => (
                            <div key={idx} className="truncate">{u}</div>
                          ))}
                        </div>
                      </div>
                    )}
                    {result.extractedEntities.phones?.length > 0 && (
                      <div className="p-3 rounded-xl bg-app-bg/50 border border-border-color">
                        <span className="text-[10px] font-bold text-text-secondary uppercase block mb-1">Phone Numbers</span>
                        <div className="space-y-1 font-mono text-text-primary">
                          {result.extractedEntities.phones.map((p, idx) => (
                            <div key={idx} className="truncate">{p}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl border border-border-color bg-card-bg flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm card-premium">
                <div className="space-y-1 text-left">
                  <h4 className="text-xs font-bold text-text-primary dark:text-accent-color flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-accent-color" />
                    Unsure about these results?
                  </h4>
                  <p className="text-[10px] text-text-secondary">
                    Ask our specialized AI Advisor to help you write an inquiry
                    email or report this sender.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const botBtn = document.querySelector(
                      'button[aria-label="Toggle AI Advisor"]',
                    );
                    if (botBtn) {
                      botBtn.dispatchEvent(
                        new MouseEvent("click", { bubbles: true }),
                      );
                    }
                  }}
                  className="px-4 py-2 bg-btn-bg text-btn-text hover:opacity-90 font-bold text-xs rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5 btn-premium active:scale-95"
                >
                  Discuss Offer With AI
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </motion.main>
      </div>

      <Footer />
    </div>
  );
}
