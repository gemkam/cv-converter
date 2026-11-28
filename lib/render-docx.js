import { Document, Packer, Paragraph, TextRun, BorderStyle, AlignmentType } from "docx";

// ATS-safe Word file: one column, no tables, no text boxes, no images,
// no headers/footers holding contact info, standard font, real bullets.

const FONT = "Calibri";
const PAGE = {
  A4: { width: 11906, height: 16838 },
  LETTER: { width: 12240, height: 15840 },
};

function run(text, opts = {}) {
  return new TextRun({ text, font: FONT, size: opts.size || 21, bold: !!opts.bold, color: opts.color || "000000" });
}

export async function renderDocx(blocks, format, cv) {
  const children = [];

  for (const b of blocks) {
    switch (b.type) {
      case "name":
        children.push(
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [run(b.text, { size: 34, bold: true })] })
        );
        break;
      case "headline":
        children.push(
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [run(b.text, { size: 23, bold: true, color: "333333" })] })
        );
        break;
      case "contact":
        children.push(
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [run(b.text, { size: 20 })] })
        );
        break;
      case "heading":
        children.push(
          new Paragraph({
            spacing: { before: 200, after: 80 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "555555", space: 2 } },
            children: [run(b.text.toUpperCase(), { size: 23, bold: true })],
          })
        );
        break;
      case "para":
        children.push(new Paragraph({ spacing: { after: 80 }, children: [run(b.text)] }));
        break;
      case "line":
        children.push(new Paragraph({ spacing: { after: 40 }, children: [run(`${b.label}: `, { bold: true }), run(b.text)] }));
        break;
      case "entryTitle":
        children.push(new Paragraph({ spacing: { before: 100, after: 20 }, children: [run(b.text, { bold: true })] }));
        break;
      case "entryMeta":
        children.push(new Paragraph({ spacing: { after: 40 }, children: [run(b.text, { color: "444444" })] }));
        break;
      case "bullet":
        children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 30 }, children: [run(b.text)] }));
        break;
    }
  }

  const size = PAGE[format.paper] || PAGE.A4;
  const doc = new Document({
    creator: cv.name || "Candidate",
    title: `${cv.name || "Candidate"} ${format.title}`,
    styles: { default: { document: { run: { font: FONT, size: 21 } } } },
    sections: [
      {
        properties: {
          page: { size, margin: { top: 1000, bottom: 1000, left: 1080, right: 1080 } },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
