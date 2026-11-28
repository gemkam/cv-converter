import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

// Reads the uploaded CV (PDF, DOCX or TXT) and returns plain text.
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

  throw new Error("Unsupported file. Please upload a PDF, DOCX or TXT file.");
}

function clean(text) {
  return String(text || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
