/**
 * Browser Image Preprocessing, Dual-Pass Tesseract OCR, and PDF Text Extraction
 * CRX ScamShield AI
 */
import { createWorker } from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { cleanOcrText, mergeOcrPasses, extractOcrEvidence } from "./ocrEvidence.js";

export { cleanOcrText, mergeOcrPasses, extractOcrEvidence };

if (pdfjsLib?.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

/**
 * Loads an image Blob/File/DataURL into an HTMLImageElement in browser contexts.
 */
function loadImageElement(source) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl = null;

    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(err);
    };

    if (typeof source === "string") {
      img.src = source;
    } else if (source instanceof Blob) {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    } else {
      reject(new Error("Unsupported image source"));
    }
  });
}

/**
 * Generates Pass 1 (Upscaled Crisp Grayscale) and Pass 2 (Inverted Dark-Banner Pass) canvases.
 */
async function buildPreprocessedCanvases(imageSource) {
  if (typeof document === "undefined") return [];
  const img = await loadImageElement(imageSource);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return [];

  // Upscale smaller screenshots/posters for crisp small-font OCR (capped at 2400px wide)
  const scale = srcW < 1500 ? Math.min(2, Math.max(1.4, 1800 / srcW)) : 1;
  const targetW = Math.round(srcW * scale);
  const targetH = Math.round(srcH * scale);

  // Pass 1: Enhanced grayscale + contrast stretch
  const c1 = document.createElement("canvas");
  c1.width = targetW;
  c1.height = targetH;
  const ctx1 = c1.getContext("2d");
  ctx1.imageSmoothingEnabled = true;
  ctx1.imageSmoothingQuality = "high";
  ctx1.drawImage(img, 0, 0, targetW, targetH);

  const imgData1 = ctx1.getImageData(0, 0, targetW, targetH);
  const d1 = imgData1.data;
  for (let i = 0; i < d1.length; i += 4) {
    const lum = 0.299 * d1[i] + 0.587 * d1[i + 1] + 0.114 * d1[i + 2];
    const stretched = Math.max(0, Math.min(255, Math.round((lum - 128) * 1.32 + 128)));
    d1[i] = stretched;
    d1[i + 1] = stretched;
    d1[i + 2] = stretched;
  }
  ctx1.putImageData(imgData1, 0, 0);

  // Pass 2: Inverted dark-banner pass (captures white text on dark navy/black CTA boxes inside posters)
  const c2 = document.createElement("canvas");
  c2.width = targetW;
  c2.height = targetH;
  const ctx2 = c2.getContext("2d");
  ctx2.drawImage(img, 0, 0, targetW, targetH);

  const imgData2 = ctx2.getImageData(0, 0, targetW, targetH);
  const d2 = imgData2.data;
  for (let i = 0; i < d2.length; i += 4) {
    const lum = 0.299 * d2[i] + 0.587 * d2[i + 1] + 0.114 * d2[i + 2];
    const val = lum < 95 ? 255 : lum > 175 ? 0 : 255 - lum;
    d2[i] = val;
    d2[i + 1] = val;
    d2[i + 2] = val;
  }
  ctx2.putImageData(imgData2, 0, 0);

  return [c1, c2];
}

/**
 * Executes multi-pass Tesseract.js OCR with canvas preprocessing in the browser.
 */
export async function extractTextFromImageFile(imageSource, onProgress) {
  const notify = (pct) => {
    if (typeof onProgress === "function") {
      onProgress(Math.max(0, Math.min(100, Math.round(pct))));
    }
  };

  let passes = [];
  try {
    passes = await buildPreprocessedCanvases(imageSource);
  } catch (err) {
    console.warn("Canvas preprocessing skipped, using raw source:", err);
  }

  const worker = await createWorker("eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text") {
        notify(m.progress * (passes.length > 1 ? 65 : 95));
      }
    },
  });

  try {
    await worker.setParameters({
      preserve_interword_spaces: "1",
    });

    const primaryInput = passes[0] || imageSource;
    const res1 = await worker.recognize(primaryInput);
    let finalText = cleanOcrText(res1.data?.text || "");
    let avgConfidence = res1.data?.confidence || 70;

    if (passes.length > 1) {
      notify(70);
      const res2 = await worker.recognize(passes[1]);
      finalText = mergeOcrPasses(res1.data?.text || "", res2.data?.text || "");
      avgConfidence = Math.round(((res1.data?.confidence || 70) + (res2.data?.confidence || 70)) / 2);
      notify(100);
    } else {
      notify(100);
    }

    return {
      text: finalText,
      rawText: res1.data?.text || "",
      confidence: avgConfidence,
      passesUsed: passes.length > 1 ? 2 : 1,
    };
  } finally {
    await worker.terminate();
  }
}

/**
 * Extracts text directly from PDF files using pdfjs-dist, with automatic canvas OCR fallback for scanned PDFs.
 */
export async function extractTextFromPdfFile(pdfFile, onProgress) {
  const notify = (pct) => {
    if (typeof onProgress === "function") {
      onProgress(Math.max(0, Math.min(100, Math.round(pct))));
    }
  };

  const buffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  const maxPages = Math.min(pdf.numPages, 10);
  const pageTexts = [];

  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str || "").filter(Boolean);
    const joined = strings.join(" ").replace(/\s{2,}/g, " ").trim();
    if (joined) {
      pageTexts.push(joined);
    }
    notify((i / maxPages) * 60);
  }

  let combinedText = cleanOcrText(pageTexts.join("\n\n"));

  // Fallback for image-only scanned PDFs (no embedded text layer)
  if (combinedText.length < 40 && typeof document !== "undefined" && pdf.numPages >= 1) {
    const ocrPages = [];
    const scanLimit = Math.min(pdf.numPages, 2);
    for (let p = 1; p <= scanLimit; p++) {
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport }).promise;
      const ocrRes = await extractTextFromImageFile(canvas, (pct) => {
        notify(60 + ((p - 1) / scanLimit) * 20 + (pct / 100) * (40 / scanLimit));
      });
      if (ocrRes.text) ocrPages.push(ocrRes.text);
    }
    combinedText = cleanOcrText(ocrPages.join("\n\n"));
  } else {
    notify(100);
  }

  return {
    text: combinedText,
    pageCount: pdf.numPages,
    usedOcrFallback: pageTexts.join("").trim().length < 40,
  };
}
