import fs from "fs";
import path from "path";
import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";

async function gemini(prompt) {
  if (!process.env.GEMINI_API_KEY) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!r.ok) throw new Error(`Gemini error: ${r.status}`);
  const data = await r.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

async function openrouter(prompt) {
  if (!process.env.OPENROUTER_API_KEY) return null;

  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" }
    })
  });

  if (!r.ok) throw new Error(`OpenRouter error: ${r.status}`);
  const data = await r.json();
  return data.choices?.[0]?.message?.content || null;
}

export async function extractResumeText(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".docx") {
    try {
      const res = await mammoth.extractRawText({ path: filePath });
      if (res.value && res.value.trim()) return res.value;
    } catch (err) {
      // Fallback: If docx parsing fails (e.g. sample resume is a plain text file with .docx extension), read as UTF-8
      try {
        const raw = fs.readFileSync(filePath, "utf8");
        if (raw && !raw.includes("\0") && raw.trim().length > 0) {
          return raw;
        }
      } catch (_) {}
      throw new Error(`Failed to extract text from DOCX resume: ${err.message}`);
    }
  }
  if (ext === ".pdf") return (await pdfParse(fs.readFileSync(filePath))).text;
  if (ext === ".txt") return fs.readFileSync(filePath, "utf8");
  throw new Error("Only DOCX and PDF resumes are supported.");
}

function stripCodeFence(text) {
  return text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

/**
 * Pulls out the kinds of tokens that would be alarming to see appear in the
 * tailored output but not in the original resume: years, money amounts,
 * percentages, and capitalized multi-word phrases (likely employer/school/
 * project names). This is a heuristic, not a guarantee — it exists to flag
 * likely fabrications for a human to check, not to silently block output.
 */
function extractFactTokens(text = "") {
  const years = text.match(/\b(19|20)\d{2}\b/g) || [];
  const money = text.match(/\$\s?\d[\d,]*(\.\d+)?[MKmk]?\b/g) || [];
  const percentages = text.match(/\b\d{1,3}(\.\d+)?\s?%/g) || [];
  const properPhrases = text.match(/\b([A-Z][a-zA-Z0-9&.]*(?:\s+[A-Z][a-zA-Z0-9&.]*){0,3})\b/g) || [];

  return {
    years: new Set(years),
    money: new Set(money.map(m => m.replace(/\s+/g, ""))),
    percentages: new Set(percentages.map(p => p.replace(/\s+/g, ""))),
    properPhrases: new Set(properPhrases.map(p => p.trim()).filter(p => p.length > 3))
  };
}

export function flagUnverifiedClaims(originalText, generatedText) {
  const original = extractFactTokens(originalText);
  const generated = extractFactTokens(generatedText);
  const flags = [];

  for (const y of generated.years) {
    if (!original.years.has(y)) flags.push(`Year "${y}" appears in the tailored version but not in the original resume.`);
  }
  for (const m of generated.money) {
    if (!original.money.has(m)) flags.push(`Figure "${m}" appears in the tailored version but not in the original resume.`);
  }
  for (const p of generated.percentages) {
    if (!original.percentages.has(p)) flags.push(`Percentage "${p}" appears in the tailored version but not in the original resume.`);
  }
  for (const phrase of generated.properPhrases) {
    if (!original.properPhrases.has(phrase)) {
      flags.push(`"${phrase}" does not appear in the original resume — verify this isn't a fabricated employer, school, or project name.`);
    }
  }

  // Cap the list so a noisy heuristic doesn't overwhelm the reviewer.
  return flags.slice(0, 25);
}

const RESPONSE_SCHEMA_NOTE = `Return ONLY valid JSON (no markdown fences, no commentary) matching this shape:
{
  "summary": "2-4 sentence professional summary as plain text",
  "sections": [
    { "heading": "EXPERIENCE", "bullets": ["bullet 1", "bullet 2", ...] },
    { "heading": "TECHNICAL SKILLS", "bullets": ["skill or skill group", ...] }
  ],
  "notes": "brief note on what was emphasized or reordered, or any gaps you noticed between the resume and the job description"
}`;

/**
 * Generates tailored content as structured JSON (not a finished file) so it
 * can be reviewed/edited before being turned into a document. Runs the
 * fabrication guardrail before returning.
 */
export async function generateTailoredContent({ resumeText, jobDescription }) {
  const prompt = `Tailor this resume's content to the job description below. Rules:
- Do NOT invent employers, job titles, dates, degrees, certifications, metrics, or technologies that are not already present in the original resume.
- You may reorder, re-emphasize, and rephrase existing content to better match the job description.
- You may tighten wording and merge/split bullets, but every fact must trace back to the original resume.
${RESPONSE_SCHEMA_NOTE}

Original resume:
${resumeText.slice(0, 18000)}

Job description:
${jobDescription.slice(0, 12000)}`;

  const raw = (await gemini(prompt)) || (await openrouter(prompt));
  if (!raw) throw new Error("Configure GEMINI_API_KEY or OPENROUTER_API_KEY.");

  let parsed;
  try {
    parsed = JSON.parse(stripCodeFence(raw));
  } catch (e) {
    throw new Error("The AI response wasn't valid JSON. Try again, or switch AI providers in .env.");
  }

  if (!parsed.summary || !Array.isArray(parsed.sections)) {
    throw new Error("The AI response was missing required fields (summary/sections).");
  }

  const generatedText = [parsed.summary, ...parsed.sections.flatMap(s => s.bullets || [])].join("\n");
  const flags = flagUnverifiedClaims(resumeText, generatedText);

  return { ...parsed, flags };
}

/**
 * Renders structured tailored content into a formatted DOCX: bold section
 * headings, real bullet points, and readable spacing — a step up from
 * dumping the AI's text into one column of plain paragraphs. This still
 * doesn't preserve the original file's exact template (fonts, tables,
 * logos), which would require parsing and rewriting the original DOCX's
 * XML runs directly; that's flagged as a known limitation in the README.
 */
export function buildResumeDocx({ candidateName, contactLine, summary, sections }, outputPath) {
  const children = [];

  children.push(new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text: candidateName || "Candidate", bold: true })]
  }));

  if (contactLine) {
    children.push(new Paragraph({ children: [new TextRun({ text: contactLine, size: 20, color: "555555" })] }));
  }

  children.push(new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children: [new TextRun({ text: "PROFESSIONAL SUMMARY", bold: true })]
  }));
  children.push(new Paragraph({ children: [new TextRun(summary || "")] }));

  for (const section of sections || []) {
    children.push(new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [new TextRun({ text: (section.heading || "SECTION").toUpperCase(), bold: true })]
    }));

    for (const bullet of section.bullets || []) {
      children.push(new Paragraph({
        bullet: { level: 0 },
        children: [new TextRun(bullet)]
      }));
    }
  }

  const doc = new Document({ sections: [{ children }] });

  return Packer.toBuffer(doc).then(buffer => {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, buffer);
    return outputPath;
  });
}

/**
 * Convenience one-shot wrapper (generate + build with no human review step
 * in between). Prefer the preview -> finalize flow in routes/outreach.js
 * when a human should see the flags/content before a file is written.
 */
export async function tailorResume({ resumePath, candidateName, contactLine, jobDescription, outputPath }) {
  const resumeText = await extractResumeText(resumePath);
  const content = await generateTailoredContent({ resumeText, jobDescription });
  await buildResumeDocx({ candidateName, contactLine, summary: content.summary, sections: content.sections }, outputPath);
  return { outputPath, flags: content.flags, notes: content.notes };
}
