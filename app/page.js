"use client";

import { useState } from "react";
import { FORMATS } from "@/lib/formats";

export default function Home() {
  const [file, setFile] = useState(null);
  const [format, setFormat] = useState("ireland");
  const [output, setOutput] = useState("docx");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const selected = FORMATS.find((f) => f.id === format);

  async function download() {
    setError("");
    setDone("");
    if (!file) return setError("Please upload your CV first.");

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("format", format);
      fd.append("output", output);

      const res = await fetch("/api/convert", { method: "POST", body: fd });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Conversion failed. Please try again.");
      }

      const blob = await res.blob();
      const rawName = res.headers.get("X-File-Name");
      const name = rawName ? decodeURIComponent(rawName) : `Resume.${output}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDone(`Downloaded ${name}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <div className="card">
        <h1>CV Converter</h1>
        <p className="sub">Convert your CV into any country format. Every format is ATS friendly.</p>

        <label className="label">1. Upload your CV</label>
        <label className={`drop ${file ? "has" : ""}`}>
          <input
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setError("");
              setDone("");
            }}
          />
          <span>{file ? file.name : "Tap to choose a PDF, DOCX or TXT file"}</span>
        </label>

        <label className="label" htmlFor="format">2. Choose format</label>
        <select id="format" value={format} onChange={(e) => setFormat(e.target.value)}>
          {FORMATS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label} (ATS)
            </option>
          ))}
        </select>
        {selected && <p className="note">{selected.note}</p>}

        <label className="label">3. File type</label>
        <div className="toggle">
          <button type="button" className={output === "docx" ? "on" : ""} onClick={() => setOutput("docx")}>
            Word (DOCX)
          </button>
          <button type="button" className={output === "pdf" ? "on" : ""} onClick={() => setOutput("pdf")}>
            PDF
          </button>
        </div>

        <button className="go" onClick={download} disabled={busy}>
          {busy ? "Converting..." : "Download"}
        </button>

        {error && <p className="err">{error}</p>}
        {done && <p className="ok">{done}</p>}

        <p className="tip">
          Tip: Word (DOCX) is read best by most ATS systems. Always review the downloaded CV before sending.
        </p>
      </div>
    </main>
  );
}
