// Sends the CV text to an AI model and gets back clean structured JSON,
// already rewritten for the selected country format.
// Uses Groq (free tier) if GROQ_API_KEY is set, otherwise OpenAI if OPENAI_API_KEY is set.

const SCHEMA = `{
  "name": "Full Name",
  "headline": "Target job title or professional headline",
  "contact": { "email": "", "phone": "", "location": "City, Country", "linkedin": "", "website": "" },
  "personal": { "nationality": "", "dateOfBirth": "", "workAuthorisation": "", "drivingLicence": "", "maritalStatus": "" },
  "summary": "Paragraph",
  "skills": [ { "category": "Category name or empty", "items": ["skill", "skill"] } ],
  "experience": [ { "title": "", "company": "", "location": "", "start": "YYYY-MM", "end": "YYYY-MM or Present", "bullets": ["..."] } ],
  "education": [ { "degree": "", "institution": "", "location": "", "start": "YYYY-MM", "end": "YYYY-MM", "details": ["..."] } ],
  "certifications": [ { "name": "", "issuer": "", "date": "YYYY-MM" } ],
  "projects": [ { "name": "", "description": "", "bullets": ["..."] } ],
  "languages": [ { "language": "", "level": "" } ],
  "achievements": ["..."],
  "volunteering": [ { "title": "", "company": "", "location": "", "start": "YYYY-MM", "end": "YYYY-MM", "bullets": ["..."] } ],
  "publications": ["..."],
  "interests": ["..."]
}`;

export async function structureCv(cvText, format) {
  const groqKey = process.env.GROQ_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  let url, key, model;
  if (groqKey) {
    url = "https://api.groq.com/openai/v1/chat/completions";
    key = groqKey;
    model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  } else if (openaiKey) {
    url = "https://api.openai.com/v1/chat/completions";
    key = openaiKey;
    model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  } else {
    throw new Error("Server is missing GROQ_API_KEY or OPENAI_API_KEY. Add one in Vercel Environment Variables.");
  }

  const system = `You are an expert CV writer and ATS (Applicant Tracking System) specialist.
You convert CVs into a target country format. Return ONLY valid JSON matching this schema:
${SCHEMA}

Target format: ${format.label}
Spelling: ${format.spelling}
Format rules: ${format.rules}

Strict rules:
- NEVER invent facts, employers, dates, numbers, degrees or skills. Only use what is in the source CV.
- You may rewrite wording for clarity, impact and the target spelling, and reorder bullets.
- Experience and education in reverse chronological order (newest first).
- Dates as "YYYY-MM" (or "YYYY" if month is unknown). Current roles end with "Present".
- Bullets: one line each, start with an action verb, no full stop needed, no first person.
- Use standard keywords from the candidate's field so ATS can match them.
- Fill "personal" fields ONLY if the source states them. Otherwise leave "".
- Use empty arrays or "" for anything not in the source. Do not add placeholder text.
- Plain text only. No markdown, no emojis, no special symbols.`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: `Source CV:\n\n${cvText.slice(0, 30000)}` },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`AI request failed (${res.status}): ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || "{}";
  return normalise(JSON.parse(content));
}

// Makes sure every field exists with the right type so the renderers never crash.
export function normalise(cv) {
  const arr = (v) => (Array.isArray(v) ? v : []);
  const str = (v) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
  const list = (v) => arr(v).map(str).filter(Boolean);
  const role = (r) => ({
    title: str(r?.title),
    company: str(r?.company),
    location: str(r?.location),
    start: str(r?.start),
    end: str(r?.end),
    bullets: list(r?.bullets),
  });

  return {
    name: str(cv?.name),
    headline: str(cv?.headline),
    contact: {
      email: str(cv?.contact?.email),
      phone: str(cv?.contact?.phone),
      location: str(cv?.contact?.location),
      linkedin: str(cv?.contact?.linkedin),
      website: str(cv?.contact?.website),
    },
    personal: {
      nationality: str(cv?.personal?.nationality),
      dateOfBirth: str(cv?.personal?.dateOfBirth),
      workAuthorisation: str(cv?.personal?.workAuthorisation),
      drivingLicence: str(cv?.personal?.drivingLicence),
      maritalStatus: str(cv?.personal?.maritalStatus),
    },
    summary: str(cv?.summary),
    skills: arr(cv?.skills)
      .map((s) => (typeof s === "string" ? { category: "", items: [s] } : { category: str(s?.category), items: list(s?.items) }))
      .filter((s) => s.items.length),
    experience: arr(cv?.experience).map(role).filter((r) => r.title || r.company),
    education: arr(cv?.education)
      .map((e) => ({
        degree: str(e?.degree),
        institution: str(e?.institution),
        location: str(e?.location),
        start: str(e?.start),
        end: str(e?.end),
        details: list(e?.details),
      }))
      .filter((e) => e.degree || e.institution),
    certifications: arr(cv?.certifications)
      .map((c) => (typeof c === "string" ? { name: c, issuer: "", date: "" } : { name: str(c?.name), issuer: str(c?.issuer), date: str(c?.date) }))
      .filter((c) => c.name),
    projects: arr(cv?.projects)
      .map((p) => ({ name: str(p?.name), description: str(p?.description), bullets: list(p?.bullets) }))
      .filter((p) => p.name),
    languages: arr(cv?.languages)
      .map((l) => (typeof l === "string" ? { language: l, level: "" } : { language: str(l?.language), level: str(l?.level) }))
      .filter((l) => l.language),
    achievements: list(cv?.achievements),
    volunteering: arr(cv?.volunteering).map(role).filter((r) => r.title || r.company),
    publications: list(cv?.publications),
    interests: list(cv?.interests),
  };
}
