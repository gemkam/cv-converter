import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { transcribeImage } from "./ai.js";

const IMAGE_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

// Reads the uploaded CV (PDF, DOCX, TXT or a photo/image) and returns plain text.
export async function extractCvText(file) {
  const name = (file.name || "").toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    return clean(text);
  }

  if (name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer });
    return clean(value);
  }

  if (name.endsWith(".txt") || name.endsWith(".md")) {
    return clean(buffer.toString("utf8"));
  }

  const ext = Object.keys(IMAGE_TYPES).find((e) => name.endsWith(e));
  const mime = ext ? IMAGE_TYPES[ext] : Object.values(IMAGE_TYPES).includes(file.type) ? file.type : "";
  if (mime) {
    const text = await transcribeImage(buffer, mime);
    return clean(text);
  }

  if (name.endsWith(".heic") || name.endsWith(".heif")) {
    throw new Error("HEIC photos are not supported. Please take a screenshot or save the photo as JPG and upload again.");
  }
  if (name.endsWith(".doc")) {
    throw new Error("Old Word (.doc) files are not supported. Please save it as DOCX or PDF and upload again.");
  }

  throw new Error("Unsupported file. Please upload a PDF, DOCX, TXT, JPG or PNG file.");
}

// Takes the person's name from the top of the CV (first short line that looks like a name).
export function nameFromTop(text) {
  const lines = String(text || "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8);
  for (const line of lines) {
    if (/@|\d|https?:|www\.|curriculum|resume|vitae|\bcv\b/i.test(line)) continue;
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 5 && /^[\p{L} .'-]+$/u.test(line)) return line;
  }
  return "";
}

function clean(text) {
  return String(text || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
