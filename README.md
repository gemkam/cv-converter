# CV Converter

Upload a CV (PDF, DOCX or TXT), pick a country format, download an ATS-friendly CV as Word or PDF.

## Formats (all ATS)
American (USA), Canadian, UK, Irish, European (Europass), German, Australian, New Zealand, Gulf / Middle East, Indian, Academic CV, Universal ATS.

Each format changes: title (Resume or CV), paper size (Letter or A4), spelling, date style, section names and order, personal details shown, and the closing line (References / Referees / Declaration).

ATS rules applied to all: single column, no tables, no images, no text boxes, standard fonts, standard headings, plain bullets, selectable text.

## Setup
1. Get a free API key at https://console.groq.com/keys
2. In Vercel: Project Settings > Environment Variables > add `GROQ_API_KEY`
   (or `OPENAI_API_KEY` if you prefer OpenAI)
3. Deploy

## Local
```
npm install
cp .env.example .env.local   # add your key
npm run dev
```
