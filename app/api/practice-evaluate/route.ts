
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
const MODEL_CHAIN = Array.from(new Set([
    process.env.GEMINI_MODEL || "",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.1-flash-lite",
    "gemini-2.5-flash-lite",
].filter(Boolean)));

export async function POST(req: Request) {
    try {
        const { subject, question, answer, idealAnswer, keyPoints, parts } = await req.json();

        if (!question || typeof answer !== "string") {
            return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
        }
        if (!GEMINI_API_KEY) {
            return NextResponse.json({ ok: false, error: "no_key" });
        }

        const partsText = Array.isArray(parts) && parts.length
            ? parts.map((p: string, i: number) => `${i + 1}. ${p}`).join("\n")
            : "(single-part question)";

        const prompt = `You are a STRICT and fair interview examiner grading a student's practice answer.

Subject: ${subject || "General"}
Question: ${question}
Required parts of the answer:
${partsText}
Reference answer: ${idealAnswer || "(not provided)"}
Key concepts: ${(keyPoints || []).join(", ")}

Student's answer:
"""
${answer.slice(0, 3000)}
"""

Grade ONLY on factual correctness and coverage compared with the question. Rules:
- Blank, gibberish, copied question text, or off-topic answers: score 0-10.
- Wrong or mostly incorrect answers: score 0-30.
- Correct on some parts but missing or wrong on others: score proportionally (each part is worth an equal share).
- Correct but shallow answers: 50-70. Correct, complete, with a good example: 80-100.
- Do NOT give marks for words that merely repeat the question. Do NOT be generous.

Return ONLY JSON (no markdown):
{"score": <integer 0-100>, "feedback": "<2-3 sentences: what was right, what was wrong or missing>", "covered": ["concepts the student got right"], "missed": ["important concepts missing or wrong"]}`;

        let lastStatus = 0;
        for (const model of MODEL_CHAIN) {
            const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ role: "user", parts: [{ text: prompt }] }],
                        generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
                    }),
                }
            );
            if (!res.ok) {
                lastStatus = res.status;
                const t = (await res.text().catch(() => "")).slice(0, 250);
                console.warn(`practice-evaluate: model ${model} failed (${res.status}): ${t}`);
                if (res.status === 401 || (res.status === 400 && /API key/i.test(t))) break;
                continue;
            }
            const data = await res.json();
            const raw: string = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
            try {
                const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
                let score = Math.round(Number(parsed.score));
                if (!Number.isFinite(score)) continue;
                score = Math.max(0, Math.min(100, score));
                return NextResponse.json({
                    ok: true,
                    score,
                    feedback: String(parsed.feedback || ""),
                    covered: Array.isArray(parsed.covered) ? parsed.covered.map(String).slice(0, 8) : [],
                    missed: Array.isArray(parsed.missed) ? parsed.missed.map(String).slice(0, 8) : [],
                });
            } catch {
                continue;
            }
        }
        return NextResponse.json({ ok: false, error: "ai_failed", status: lastStatus });
    } catch (e) {
        console.error("practice-evaluate error:", e);
        return NextResponse.json({ ok: false, error: "server_error" });
    }
}