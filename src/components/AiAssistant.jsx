import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext";
import {
  MessageSquare,
  X,
  Send,
  Bot,
  Trash2,
  Sparkles,
  ShieldCheck,
  KeyRound,
  PhoneCall,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  streamChatMessage,
  getApiConfig,
  getCustomApiKey,
  saveCustomApiKey,
  clearCustomApiKey,
} from "../services/aiChatService";
import FormattedMessage from "./FormattedMessage";

const QUICK_PROMPTS = [
  { label: "Verify Company & CIN", query: "How do I check if a company CIN and job recruiter are genuine on MCA portal?" },
  { label: "Is this job offer fake?", query: "How can I tell if a job offer or recruiter demanding fees is a scam?" },
  { label: "What is 1930 Helpline?", query: "What is the 1930 Cyber Crime Helpline and when should I call it?" },
  { label: "Telegram Task Scam", query: "Why are Telegram and WhatsApp part-time rating tasks scams?" }
];

function extractScanFlags(scan) {
  const result = scan?.result || {};
  const rawFlags =
    (Array.isArray(result.indicators) && result.indicators.length > 0 && result.indicators) ||
    (Array.isArray(result.redFlags) && result.redFlags.length > 0 && result.redFlags) ||
    (Array.isArray(result.matchedKeywords) && result.matchedKeywords.length > 0 && result.matchedKeywords) ||
    [];

  return rawFlags
    .slice(0, 3)
    .map((item) => {
      if (typeof item === "string") return item;
      return item?.label || item?.title || item?.keyword || item?.description || "";
    })
    .filter(Boolean);
}

function buildScanSummaryMessage(scan, sourceLabel = "Scan Completed") {
  const riskScore = scan?.result?.riskScore ?? 0;
  const trustScore = Math.max(0, 100 - riskScore);
  const verdict = scan?.result?.verdict || scan?.result?.status || "Analysis Complete";
  const targetName = scan?.filename || "Submitted Content";
  const flags = extractScanFlags(scan);
  const summaryReason = scan?.result?.reason || scan?.result?.summary || "";

  let body = `**${sourceLabel}: ${targetName}**\n`;
  body += `- **Threat Score:** ${riskScore}% (${trustScore}% Trust) — **${verdict}**\n`;

  if (flags.length > 0) {
    body += `- **Key Findings:** ${flags.join("; ")}\n`;
  } else if (summaryReason) {
    body += `- **Finding:** ${summaryReason}\n`;
  } else {
    body += `- **Finding:** Review completed. Ask me anything about this offer or check next steps below.`;
  }

  return {
    id: `scan-summary-${scan?.id || Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender: "ai",
    isScanSummary: true,
    scanTarget: targetName,
    riskScore,
    text: body.trim(),
    timestamp: new Date().toISOString(),
  };
}

export default function AiAssistant() {
  const {
    activeScan,
    updateScanChat,
    isAiChatOpen,
    setIsAiChatOpen,
    discussionTrigger,
    latestAnalysisNotice,
    openHelpline,
    t,
  } = useApp();
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isStreamingActive, setIsStreamingActive] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isKeyBarOpen, setIsKeyBarOpen] = useState(false);
  const [keyInput, setKeyInput] = useState(() => getCustomApiKey());
  const [apiStatus, setApiStatus] = useState(() => getApiConfig());

  const makeInitialGreeting = () => ({
    id: "init-1",
    sender: "ai",
    text: t("aiAssistantGreeting"),
    timestamp: new Date().toISOString(),
  });

  const [messages, setMessages] = useState(() => [makeInitialGreeting()]);
  const messagesRef = useRef(messages);
  const lastNoticeIdRef = useRef(null);
  const lastSummarizedScanIdRef = useRef(null);
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const scrollToBottom = (instant = false) => {
    messagesEndRef.current?.scrollIntoView({ behavior: instant ? "auto" : "smooth" });
  };

  useEffect(() => {
    scrollToBottom(isStreamingActive);
  }, [messages, isAiChatOpen, isTyping, isStreamingActive]);

  useEffect(() => {
    if (isAiChatOpen) {
      setUnreadCount(0);
      if (inputRef.current) {
        const timer = setTimeout(() => {
          inputRef.current?.focus();
          scrollToBottom(true);
        }, 150);
        return () => clearTimeout(timer);
      }
    }
  }, [isAiChatOpen, discussionTrigger]);

  // Append a concise automatic summary whenever ANY scan or Live Monitor finding finishes (preserving existing chat)
  useEffect(() => {
    if (!latestAnalysisNotice || latestAnalysisNotice.noticeId === lastNoticeIdRef.current) return;
    lastNoticeIdRef.current = latestAnalysisNotice.noticeId;

    const { scan, sourceLabel } = latestAnalysisNotice;
    if (!scan) return;

    lastSummarizedScanIdRef.current = scan.id || null;
    const summaryMsg = buildScanSummaryMessage(scan, sourceLabel || "Scan Completed");

    setMessages((prev) => [...prev, summaryMsg]);
    if (!isAiChatOpen) {
      setUnreadCount((prev) => prev + 1);
    }
  }, [latestAnalysisNotice, isAiChatOpen]);

  // If user opens "Discuss Offer With AI" on an older scan not yet summarized in chat, append its summary without erasing history
  useEffect(() => {
    if (discussionTrigger === 0 || !activeScan || !activeScan.filename) return;
    if (activeScan.id === lastSummarizedScanIdRef.current) return;

    lastSummarizedScanIdRef.current = activeScan.id;
    const summaryMsg = buildScanSummaryMessage(activeScan, "Selected Scan Context");
    setMessages((prev) => [...prev, summaryMsg]);
  }, [discussionTrigger, activeScan]);

  const handleClearChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsTyping(false);
    setIsStreamingActive(false);
    lastSummarizedScanIdRef.current = null;
    setMessages([
      {
        id: `init-${Date.now()}`,
        sender: "ai",
        text: t("aiAssistantGreeting"),
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleSendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? inputText).trim();
    if (!trimmed || isTyping) return;

    if (!textToSend) {
      setInputText("");
    }

    const userMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messagesRef.current, userMessage];
    setMessages(nextMessages);

    if (activeScan) {
      updateScanChat(activeScan.id, "user", trimmed);
    }

    setIsTyping(true);
    setIsStreamingActive(false);

    const streamMessageId = `ai-${Date.now()}`;
    let hasCreatedStreamBubble = false;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const history = nextMessages
        .filter((m) => !m.isError && (m.sender === "user" || m.sender === "ai"))
        .map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.text,
        }));

      const fullReply = await streamChatMessage(history, activeScan, {
        customApiKey: getCustomApiKey(),
        signal: controller.signal,
        onToken: (_delta, fullText) => {
          if (!hasCreatedStreamBubble) {
            hasCreatedStreamBubble = true;
            setIsStreamingActive(true);
            setMessages((prev) => [
              ...prev,
              {
                id: streamMessageId,
                sender: "ai",
                text: fullText,
                isStreaming: true,
                timestamp: new Date().toISOString(),
              },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((m) => (m.id === streamMessageId ? { ...m, text: fullText } : m))
            );
          }
        },
      });

      setMessages((prev) => {
        if (!hasCreatedStreamBubble) {
          return [
            ...prev,
            {
              id: streamMessageId,
              sender: "ai",
              text: fullReply,
              isStreaming: false,
              timestamp: new Date().toISOString(),
            },
          ];
        }
        return prev.map((m) =>
          m.id === streamMessageId ? { ...m, text: fullReply, isStreaming: false } : m
        );
      });

      if (activeScan) {
        updateScanChat(activeScan.id, "ai", fullReply);
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        return;
      }

      console.error("[AiAssistant] Chat request failed:", err);
      const rawMessage = err?.message || "Unknown API failure";
      let errorNotice = `⚠️ **AI Request Failed:** ${rawMessage}`;
      let shouldPromptKey = false;

      if (rawMessage.includes("MISSING_API_KEY")) {
        errorNotice =
          "⚠️ **API Key Not Configured:** Set `VITE_AI_API_KEY` in `.env` or click the **Key icon** above and paste your `gsk_...` Groq API key.";
        shouldPromptKey = true;
        setIsKeyBarOpen(true);
      } else if (rawMessage.includes("INVALID_API_KEY")) {
        errorNotice =
          "⚠️ **Invalid API Key (401/403):** Your Groq / xAI API key was rejected. Click the **Key icon** above to enter a valid `gsk_...` key.";
        shouldPromptKey = true;
        setIsKeyBarOpen(true);
      } else if (rawMessage.includes("RATE_LIMIT_EXCEEDED")) {
        errorNotice =
          "⚠️ **Rate Limit Exceeded (429):** Groq API quota or requests-per-minute limit reached. Please wait a few seconds and try again.";
      } else if (rawMessage.includes("NETWORK_ERROR")) {
        errorNotice = `⚠️ **Network Error:** Could not reach the Groq AI endpoint. Check your internet connection or browser network panel.\n\nDetails: \`${rawMessage}\``;
      }

      const errorBubble = {
        id: `err-${Date.now()}`,
        sender: "ai",
        isError: true,
        needsKeySetup: shouldPromptKey,
        text: errorNotice,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => {
        const cleaned = hasCreatedStreamBubble
          ? prev.filter((m) => m.id !== streamMessageId)
          : prev;
        return [...cleaned, errorBubble];
      });
    } finally {
      abortControllerRef.current = null;
      setIsTyping(false);
      setIsStreamingActive(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
      <AnimatePresence>
        {isAiChatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="w-[calc(100vw-2rem)] sm:w-[410px] h-[500px] sm:h-[550px] max-h-[82dvh] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden mb-4"
          >
            {/* Header Layout */}
            <div className="px-4 py-3 bg-slate-900 dark:bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white tracking-wide">
                    {t('aiAssistantTitle')}
                  </h3>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1.5 font-medium mt-0.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        apiStatus.isConfigured ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                      }`}
                    />
                    {apiStatus.isConfigured
                      ? `${apiStatus.provider} • Streaming • EN / HI / PA`
                      : "API Key Required • Click Key Icon"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {/* Optional Runtime API Key Config Toggle */}
                <button
                  type="button"
                  onClick={() => setIsKeyBarOpen((prev) => !prev)}
                  title="Configure Groq / xAI API Key"
                  aria-label="Configure Groq / xAI API Key"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isKeyBarOpen || apiStatus.isConfigured
                      ? "text-emerald-400 hover:bg-slate-800"
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                </button>

                {/* Clear Chat Button */}
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setIsAiChatOpen(false)}
                  title="Close chat"
                  aria-label="Close chat"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Optional Runtime API Key Drawer (for hosted sites without .env) */}
            {isKeyBarOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveCustomApiKey(keyInput);
                  setApiStatus(getApiConfig());
                  setIsKeyBarOpen(false);
                }}
                className="px-3 py-2 bg-slate-100 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700 flex items-center gap-1.5 shrink-0"
              >
                <input
                  type="password"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="Paste Groq (gsk_...) or xAI (xai-...) key"
                  className="grow bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 font-mono"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0"
                >
                  Save
                </button>
                {getCustomApiKey() && (
                  <button
                    type="button"
                    onClick={() => {
                      clearCustomApiKey();
                      setKeyInput("");
                      setApiStatus(getApiConfig());
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-700 hover:bg-red-500/80 text-white text-[10px] font-semibold cursor-pointer shrink-0"
                  >
                    Reset
                  </button>
                )}
              </form>
            )}

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-slate-50/70 dark:bg-slate-950/40">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed shadow-xs ${
                      m.sender === "user"
                        ? "bg-slate-900 text-white dark:bg-emerald-600 dark:text-white rounded-br-xs font-medium"
                        : m.isError
                        ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50 rounded-bl-xs"
                        : m.isScanSummary
                        ? "bg-emerald-50/80 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-emerald-200 dark:border-emerald-500/30 rounded-bl-xs"
                        : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-bl-xs"
                    }`}
                  >
                    <FormattedMessage text={m.text} isUser={m.sender === "user"} />
                    {m.isStreaming && (
                      <span className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-emerald-500 animate-pulse rounded-xs" />
                    )}

                    {/* Quick follow-up actions for completed scans */}
                    {m.isScanSummary && !isTyping && (
                      <div className="mt-2.5 pt-2 border-t border-emerald-200/70 dark:border-slate-800 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleSendMessage(
                              `Based on "${m.scanTarget || "this scan"}" (${m.riskScore ?? 0}% threat score), what are the exact next safe steps I should take?`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700/60 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Next safe steps
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendMessage(
                              `How do I verify the company domain, official recruiter email, and MCA/CIN credentials for "${m.scanTarget || "this offer"}"?`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3 text-emerald-500" />
                          Verify credentials
                        </button>
                        {(m.riskScore ?? 0) >= 40 && (
                          <button
                            type="button"
                            onClick={openHelpline}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/60 text-[10px] font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
                          >
                            <PhoneCall className="w-3 h-3" />
                            Report to 1930
                          </button>
                        )}
                      </div>
                    )}

                    {/* Quick API Key button on missing/invalid key errors */}
                    {m.needsKeySetup && (
                      <button
                        type="button"
                        onClick={() => setIsKeyBarOpen(true)}
                        className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-semibold transition-colors cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        Open API Key Setup
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Thinking Loader (shown before first streamed token arrives) */}
              {isTyping && !isStreamingActive && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-bl-xs px-3 py-2.5 shadow-xs flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" />
                    </div>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Thinking...
                    </span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts Chips */}
            {messages.length <= 3 && !isTyping && (
              <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 flex gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
                {activeScan && (
                  <button
                    type="button"
                    onClick={() => handleSendMessage(`Analyze the threat score and flags for "${activeScan.filename}". Why is it flagged?`)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/50 text-[10px] text-emerald-800 dark:text-emerald-300 font-semibold rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors shrink-0 cursor-pointer"
                  >
                    <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    Why is this flagged?
                  </button>
                )}
                {QUICK_PROMPTS.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(qp.query)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-700 dark:text-slate-300 font-medium rounded-lg hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-emerald-500" />
                    {qp.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input Action Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-2 items-center"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                disabled={isTyping}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isTyping ? "AI is analyzing..." : t('aiInputPlaceholder')}
                className="grow bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-500 font-medium disabled:opacity-50 transition-colors"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isTyping}
                title="Send message"
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsAiChatOpen(!isAiChatOpen)}
        className="w-13 h-13 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 shadow-xl flex items-center justify-center text-white dark:text-slate-950 border border-slate-800 dark:border-emerald-400/20 cursor-pointer relative transition-all"
        aria-label="Toggle AI Cybersecurity Advisor"
        title="Open AI Cybersecurity Advisor"
      >
        <MessageSquare className="w-5 h-5" />
        {(unreadCount > 0 || (activeScan && (activeScan.result?.riskScore ?? 0) >= 50)) && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-500 border-2 border-white dark:border-slate-950 text-[9px] font-bold text-white shadow-xs">
            {unreadCount > 0 ? unreadCount : "!"}
          </span>
        )}
      </motion.button>
    </div>
  );
}
