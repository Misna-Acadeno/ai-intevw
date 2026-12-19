import { NextResponse } from "next/server";
import { inflateRawSync } from "zlib";
import { detectSkills } from "@/lib/subjects";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

/** Minimal .docx text extraction (a .docx is a zip containing word/document.xml). No extra packages needed. */
function extractDocxText(buf: Buffer): string {
    // Find End Of Central Directory record
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
        if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return "";
    const entries = buf.readUInt16LE(eocd + 10);
    let ptr = buf.readUInt32LE(eocd + 16);

    for (let n = 0; n < entries; n++) {
        if (buf.readUInt32LE(ptr) !== 0x02014b50) break;
        const method = buf.readUInt16LE(ptr + 10);
        const compSize = buf.readUInt32LE(ptr + 20);
        const nameLen = buf.readUInt16LE(ptr + 28);
        const extraLen = buf.readUInt16LE(ptr + 30);
        const commentLen = buf.readUInt16LE(ptr + 32);
        const localOffset = buf.readUInt32LE(ptr + 42);
        const name = buf.toString("utf8", ptr + 46, ptr + 46 + nameLen);

        if (name === "word/document.xml") {
            const lhNameLen = buf.readUInt16LE(localOffset + 26);
            const lhExtraLen = buf.readUInt16LE(localOffset + 28);
            const start = localOffset + 30 + lhNameLen + lhExtraLen;
            const data = buf.subarray(start, start + compSize);
            const xml = (method === 0 ? data : inflateRawSync(data)).toString("utf8");
            return xml
                .replace(/<\/w:p>/g, "\n")
                .replace(/<w:tab\/>/g, " ")
                .replace(/<w:br\/>/g, "\n")
                .replace(/<[^>]+>/g, "")
                .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
                .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
                .replace(/\n{3,}/g, "\n\n")
                .trim();
        }
        ptr += 46 + nameLen + extraLen + commentLen;
    }
    return "";
}

/** Ask Gemini to read a PDF (or image) CV and return structured data. */
async function extractWithGemini(buf: Buffer, mimeType: string) {
    if (!GEMINI_API_KEY) return null;
    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{
                        role: "user",
                        parts: [
                            { inline_data: { mime_type: mimeType, data: buf.toString("base64") } },
                            { text: 'This is a student\'s CV/resume. Return ONLY JSON (no markdown) in this shape: {"text": "full plain text of the CV, max 6000 characters", "skills": ["technical and soft skills found in the CV"], "education": "highest education, short", "roles": ["roles / project titles"]}' },
                        ],
                    }],
                    generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
                }),
            }
        );
        if (!res.ok) {
            console.warn("Gemini CV parse failed:", res.status, await res.text().catch(() => ""));
            return null;
        }
        const data = await res.json();
        const raw: string = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
        const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
        return {
            text: String(parsed.text || ""),
            skills: Array.isArray(parsed.skills) ? parsed.skills.map(String) : [],
            education: parsed.education ? String(parsed.education) : undefined,
            roles: Array.isArray(parsed.roles) ? parsed.roles.map(String) : undefined,
        };
    } catch (e) {
        console.warn("Gemini CV parse error:", e);
        return null;
    }
}

export async function POST(req: Request) {
    try {
        const form = await req.formData();
        const file = form.get("file");
        if (!(file instanceof File)) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
        }
        if (file.size > MAX_BYTES) {
            return NextResponse.json({ error: "File is too large (max 8 MB)" }, { status: 413 });
        }

        const buf = Buffer.from(await file.arrayBuffer());
        const name = file.name.toLowerCase();
        let text = "";
        let skills: string[] = [];
        let education: string | undefined;
        let roles: string[] | undefined;
        let method: "text" | "docx" | "gemini" | "none" = "none";

        if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) {
            text = buf.toString("utf8");
            method = "text";
        } else if (name.endsWith(".docx")) {
            text = extractDocxText(buf);
            method = text ? "docx" : "none";
        } else if (name.endsWith(".pdf") || file.type === "application/pdf") {
            const g = await extractWithGemini(buf, "application/pdf");
            if (g) { text = g.text; skills = g.skills; education = g.education; roles = g.roles; method = "gemini"; }
        } else if (/\.(png|jpe?g|webp)$/.test(name)) {
            const g = await extractWithGemini(buf, file.type || "image/jpeg");
            if (g) { text = g.text; skills = g.skills; education = g.education; roles = g.roles; method = "gemini"; }
        }

        text = text.replace(/\u0000/g, "").trim();
        const merged = Array.from(new Set([...skills, ...detectSkills(text)])).slice(0, 24);

        return NextResponse.json({
            ok: text.length > 20,
            method,
            text: text.slice(0, 6000),
            skills: merged,
            education,
            roles,
        });
    } catch (error: any) {
        console.error("parse-cv error:", error);
        return NextResponse.json({ ok: false, method: "none", text: "", skills: [], error: "Could not read this file" }, { status: 200 });
    }
}
