import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
// Tries your GEMINI_MODEL first, then other current models until one works for your key.
const MODEL_CHAIN = Array.from(new Set([
    process.env.GEMINI_MODEL || "",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.1-flash-lite",
    "gemini-2.5-flash-lite",
].filter(Boolean)));

const LEVELS: Record<string, { level: number; count: number; guide: string }> = {
    Easy: { level: 1, count: 5, guide: "beginner / fresher level: definitions, basic syntax or basic concepts, simple examples" },
    Medium: { level: 2, count: 4, guide: "intermediate level: practical use, comparisons, small scenarios, common mistakes" },
    Hard: { level: 3, count: 3, guide: "advanced level: design decisions, optimisation, trade-offs, real-world problem solving" },
};

function slug(s: string) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30);
}

export async function POST(req: Request) {
    try {
        const { subject, difficulty, skills } = await req.json();
        const cfg = LEVELS[difficulty as string];
        if (!subject || !cfg) {
            return NextResponse.json({ questions: [], error: "bad_request" }, { status: 400 });
        }
        if (!GEMINI_API_KEY) {
            return NextResponse.json({ questions: [], error: "no_key" });
        }

        const cvLine = Array.isArray(skills) && skills.length
            ? `The student's CV skills: ${skills.slice(0, 15).join(", ")}. Where natural, relate questions to these.`
            : "";

        const prompt = `You are an interview coach. Create ${cfg.count} practice interview questions ONLY about the subject "${subject}".
Difficulty: ${difficulty} (${cfg.guide}).
${cvLine}

Each question must have exactly TWO parts that the student must answer (e.g. "what is X" + "give an example / why / difference").
Return ONLY a JSON array (no markdown). Each item:
{
  "title": "short topic title",
  "question": "the full question text asking for both parts",
  "pointsNote": "Answer BOTH parts: 1) ... 2) ...",
  "subParts": [
    {"name":"Part 1","description":"Part 1 (what it must cover)","keywords":["6 to 10 lowercase words/phrases a correct answer would contain"]},
    {"name":"Part 2","description":"Part 2 (what it must cover)","keywords":["6 to 10 lowercase words/phrases a correct answer would contain"]}
  ],
  "idealAnswer": "a model answer of 2-4 sentences",
  "keyPoints": ["4 to 5 short key concepts"]
}
Every question must be different, accurate, and clearly about "${subject}".`;

        let res: Response | null = null;
        for (const model of MODEL_CHAIN) {
            const attempt = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ role: "user", parts: [{ text: prompt }] }],
                        generationConfig: { responseMimeType: "application/json", temperature: 0.7 },
                    }),
                }
            );
            if (attempt.ok) {
                console.log(`practice-questions: using model ${model}`);
                res = attempt;
                break;
            }
            const errText = (await attempt.text().catch(() => "")).slice(0, 300);
            console.warn(`practice-questions: model ${model} failed (${attempt.status}): ${errText}`);
            // 400/401/403 with a bad key will fail for every model, so stop early
            if (attempt.status === 401 || (attempt.status === 400 && /API key/i.test(errText))) break;
        }

        if (!res) {
            return NextResponse.json({ questions: [], error: "ai_failed" });
        }

        const data = await res.json();
        const raw: string = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
        let arr: any[] = [];
        try {
            const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
            arr = Array.isArray(parsed) ? parsed : parsed.questions || [];
        } catch {
            return NextResponse.json({ questions: [], error: "bad_ai_json" });
        }

        const base = slug(subject);
        const questions = arr
            .filter((q) => q && q.question && Array.isArray(q.subParts) && q.subParts.length > 0)
            .slice(0, cfg.count)
            .map((q, i) => ({
                id: `${base}_${difficulty.toLowerCase()}_${Date.now().toString(36)}_${i}`,
                category: "technical",
                title: String(q.title || `${subject} question ${i + 1}`),
                question: String(q.question),
                difficulty,
                levelRequired: cfg.level,
                pointsNote: q.pointsNote ? String(q.pointsNote) : undefined,
                subParts: q.subParts.slice(0, 3).map((p: any, k: number) => ({
                    name: String(p.name || `Part ${k + 1}`),
                    description: String(p.description || `Part ${k + 1}`),
                    keywords: (Array.isArray(p.keywords) ? p.keywords : []).map((w: any) => String(w).toLowerCase()).slice(0, 12),
                })),
                idealAnswer: String(q.idealAnswer || ""),
                keyPoints: (Array.isArray(q.keyPoints) ? q.keyPoints : []).map(String).slice(0, 6),
            }));

        if (questions.length === 0) {
            return NextResponse.json({ questions: [], error: "empty" });
        }
        return NextResponse.json({ questions });
    } catch (e) {
        console.error("practice-questions error:", e);
        return NextResponse.json({ questions: [], error: "server_error" });
    }
}