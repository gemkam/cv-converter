import { extractCvText } from "@/lib/extract";
import { structureCv } from "@/lib/ai";
import { getFormat } from "@/lib/formats";
import { buildBlocks } from "@/lib/layout";
import { renderDocx } from "@/lib/render-docx";
import { renderPdf } from "@/lib/render-pdf";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    const format = getFormat(String(form.get("format") || "universal"));
    const output = String(form.get("output") || "docx") === "pdf" ? "pdf" : "docx";

    if (!file || typeof file === "string") return json({ error: "Please upload your CV file." }, 400);
    if (file.size > 4 * 1024 * 1024) return json({ error: "File is too large. Maximum size is 4 MB." }, 400);

    const text = await extractCvText(file);
    if (text.length < 80) {
      return json({ error: "Could not read text from this file. If it is a scanned PDF, upload a DOCX or text-based PDF instead." }, 400);
    }

    const cv = await structureCv(text, format);
    const blocks = buildBlocks(cv, format);

    // File name: "Full Name Resume.docx" (spaces, no underscores, no country)
    const cleanName = (cv.name || "").replace(/[^\p{L}\p{N} .-]+/gu, " ").replace(/\s+/g, " ").trim();
    const fileName = `${cleanName ? cleanName + " " : ""}Resume.${output}`;
    const asciiName = fileName.replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim() || `Resume.${output}`;

    const body = output === "pdf" ? await renderPdf(blocks, format, cv) : await renderDocx(blocks, format, cv);
    const type =
      output === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "X-File-Name": encodeURIComponent(fileName),
      },
    });
  } catch (err) {
    console.error(err);
    return json({ error: err?.message || "Something went wrong." }, 500);
  }
}

function json(data, status) {
  return Response.json(data, { status });
}
