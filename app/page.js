"use client";

import { useState } from "react";
import { FORMATS } from "@/lib/formats";

export default function Home() {
  const [file, setFile] = useState(null);
  const [format, setFormat] = useState("ireland");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  const selected = FORMATS.find((f) => f.id === format);

  async function download() {
    setError("");
    setDone(null);
    if (!file) return setError("Please upload your CV first.");

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("format", format);

      const res = await fetch("/api/convert", { method: "POST", body: fd });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Conversion failed. Please try again.");
      }

      const blob = await res.blob();
      const rawName = res.headers.get("X-File-Name");
      const name = rawName ? decodeURIComponent(rawName) : "Resume.pdf";
      const rawLabel = res.headers.get("X-Format-Label");
      const label = rawLabel ? decodeURIComponent(rawLabel) : selected?.label || "";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDone({ name, label });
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
        <p className="sub">Convert your CV into any country format. Every format is ATS friendly. You always get a PDF.</p>

        <label className="label">1. Upload your CV</label>
        <label className={`drop ${file ? "has" : ""}`}>
          <input
            type="file"
            accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setError("");
              setDone(null);
            }}
          />
          <span>{file ? file.name : "Tap to choose a PDF, Word (DOCX), TXT or photo (JPG, PNG)"}</span>
        </label>

        <label className="label" htmlFor="format">2. Choose country format</label>
        <select id="format" value={format} onChange={(e) => setFormat(e.target.value)}>
          {FORMATS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label} (ATS)
            </option>
          ))}
        </select>
        {selected && <p className="note">{selected.note}</p>}

        <p className="note">Your name is taken automatically from the top of your CV.</p>

        <button className="go" onClick={download} disabled={busy}>
          {busy ? "Converting..." : "Convert and download PDF"}
        </button>

        {error && <p className="err">{error}</p>}
        {done && (
          <p className="ok">
            Your CV has been converted to the {done.label} format.
            <br />
            Downloaded as {done.name}
          </p>
        )}

        <p className="tip">Always review the downloaded CV before sending.</p>
      </div>
    </main>
  );
}
