import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
const LITEROUTER_API_KEY = process.env.LITEROUTER_API_KEY || "";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

// Fallback question bank tailored dynamically to candidate CV skills & interview types
function generateFallbackQuestion(type: string, cv: any, messagesCount: number, lastUserMessage: string, topic?: string): string {
    const rawSkills = cv?.summary?.skills || [];
    const validSkills = rawSkills.filter((s: string) => 
        !["Technical Communication", "Problem Solving", "Software Development", "Technical"].includes(s)
    );
    const skills = validSkills.length > 0 ? validSkills : ["React", "Python", "Node.js", "Data Structures", "SQL"];
    const primarySkill = topic || skills[messagesCount % skills.length] || "software architecture";
    const secondarySkill = skills[(messagesCount + 1) % skills.length] || "database design";

    const fileName = cv?.fileName || "your resume";
    const cleanLast = (lastUserMessage || "").trim().toLowerCase();

    // Check if user answer is gibberish or extremely short (e.g., "s", "d", "f", "idk")
    const isGibberish = cleanLast.length < 4 || /^[a-z]{1,3}$/i.test(cleanLast) || ["idk", "asdf", "dunno", "no idea"].includes(cleanLast);

    if (isGibberish && messagesCount > 1) {
        return `Your response "${lastUserMessage}" is too brief or incomplete. In a technical interview, candidates are evaluated on thorough explanations. Could you please clarify your approach to ${primarySkill} in detail?`;
    }

    const technicalQuestions = [
        `Thank you for that response. Looking at your background in ${primarySkill} from ${fileName}, how did you handle data flow, error handling, and performance bottlenecks in that project?`,
        `Regarding your experience with ${secondarySkill}, can you describe a challenging technical bug or edge-case you solved, and what specific steps you took?`,
        `How did you structure your system architecture and API design when building with ${primarySkill} and ${secondarySkill}?`,
        `In terms of code quality and scalability, how do you approach automated testing and continuous integration when working with ${primarySkill}?`,
        `To wrap up our technical assessment: what data structures or algorithmic optimizations did you use to improve execution efficiency in your project?`
    ];

    const hrQuestions = [
        `Based on your experience listed in ${fileName}, can you describe a situation where you had to balance tight project deadlines with code quality?`,
        `Tell me about a time you worked with a team on ${primarySkill}. How did you resolve technical disagreements or communication challenges?`,
        `What is your process for receiving feedback on your code and continuously leveling up your skills in ${secondarySkill}?`,
        `Based on your background, what kind of team culture and work environment brings out your absolute best performance?`,
        `To conclude our HR discussion: what key goals are you aiming to achieve in your next role using ${primarySkill}?`
    ];

    const managerialQuestions = [
        `Based on your project experience with ${primarySkill}, how do you balance technical debt reduction with shipping urgent business features?`,
        `How do you mentor team members and enforce high engineering standards when delivering projects with ${secondarySkill}?`,
        `Can you describe how you estimate technical deliverables and handle shifting requirements when leading a project in ${primarySkill}?`,
        `What strategy do you use when conducting code reviews and architectural discussions across engineering teams?`
    ];

    let questionBank = technicalQuestions;
    if (type?.toLowerCase() === "hr") questionBank = hrQuestions;
    if (type?.toLowerCase() === "managerial") questionBank = managerialQuestions;

    const index = Math.min(Math.floor(messagesCount / 2), questionBank.length - 1);
    return questionBank[index];
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { messages, type, topic, cv } = body;

        if (!messages || !Array.isArray(messages)) {
            return NextResponse.json({ error: "Invalid messages format" }, { status: 400 });
        }

        const lastMessage = messages[messages.length - 1]?.content || "";

        const rawSkills = cv?.summary?.skills || [];
        const validSkills = rawSkills.filter((s: string) => 
            !["Technical Communication", "Problem Solving", "Software Development", "Technical"].includes(s)
        );
        const skillsList = validSkills.length > 0 ? validSkills.join(", ") : "software development";
        const fileName = cv?.fileName || "uploaded resume";

        let systemInstruction = `You are a strict, professional AI Interviewer conducting a ${type || "Technical"} interview. 
CRITICAL MANDATE FOR EVALUATION:
1. Carefully check the candidate's response for technical correctness and detail.
2. IF THE CANDIDATE GIVES A WRONG, INCOMPLETE, OR GIBBERISH ANSWER (e.g. single letters 's', 'd', 'f', 'idk', short text under 5 characters):
   - DO NOT praise the candidate! DO NOT say "Great work", "Excellent", or "Good point"!
   - Explicitly point out: "That response appears to be incomplete or invalid. In a real interview, you need to provide a complete technical explanation."
   - Provide gentle correction or hint, and ask them to answer properly.
3. ONLY give positive reinforcement (e.g. "Good explanation") IF the candidate provided a correct, detailed answer!
4. Tailor questions to candidate CV (${fileName}) and detected skills (${skillsList}).
5. Ask ONE focused question at a time. KEEP RESPONSES CONCISE (maximum 2-3 sentences) for high speed performance.`;

        if (topic) {
            systemInstruction += `\n\nSUBJECT CHOSEN BY THE STUDENT: ${topic}. Every question must be about ${topic} (concepts, practical problems, and the CV projects that use it). Start easier and gradually increase difficulty.`;
        }

        if (cv) {
            systemInstruction += `\n\nAUTOMATIC CV PREDICTION & TAILORING:
- Analyzed Student Resume File: ${cv.fileName}
- Detected Core Skills: ${cv.summary?.skills?.join(", ") || "Software Engineering, Problem Solving"}
- Resume Context: ${cv.rawText ? cv.rawText.slice(0, 1000) : "Candidate resume attached"}
IMPORTANT INSTRUCTION: Automatically predict the candidate's primary focus areas directly from their CV data. Craft targeted, personalized interview questions based on their experience and projects!`;
        }

        // Format OpenAI style messages
        const formattedMessages = [
            { role: "system", content: systemInstruction },
            ...messages.map((m: any) => ({
                role: m.role === "ai" ? "assistant" : "user",
                content: m.content,
            })),
        ];

        // 0. TRY LOCAL OLLAMA SERVER IF ENABLED OR RUNNING
        if (process.env.USE_OLLAMA === "true" || process.env.OLLAMA_MODEL) {
            try {
                const ollamaRes = await fetch(`${OLLAMA_HOST}/api/chat`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        model: OLLAMA_MODEL,
                        messages: formattedMessages,
                        stream: false,
                        options: {
                            num_predict: 140,
                            temperature: 0.4,
                            top_p: 0.9,
                            num_thread: 8
                        }
                    })
                });
                if (ollamaRes.ok) {
                    const ollamaData = await ollamaRes.json();
                    const text = ollamaData.message?.content;
                    if (text) {
                        return NextResponse.json({
                            role: "ai",
                            content: text,
                            timestamp: new Date().toISOString()
                        });
                    }
                }
            } catch (err) {
                console.warn("Local Ollama endpoint not reachable, trying cloud providers...", err);
            }
        }

        // 1. TRY GEMINI NATIVE API IF KEY PRESENT
        if (GEMINI_API_KEY) {
            try {
                const geminiRes = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            contents: formattedMessages.map(m => ({
                                role: m.role === "assistant" ? "model" : "user",
                                parts: [{ text: m.content }]
                            }))
                        })
                    }
                );
                if (geminiRes.ok) {
                    const geminiData = await geminiRes.json();
                    const text = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (text) {
                        return NextResponse.json({
                            role: "ai",
                            content: text,
                            timestamp: new Date().toISOString()
                        });
                    }
                }
            } catch (err) {
                console.warn("Gemini API call failed, trying OpenRouter...", err);
            }
        }

        // 2. TRY OPENROUTER FREE MODELS
        try {
            const openRouterRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${OPENROUTER_API_KEY || "sk-or-v1-free"}`
                },
                body: JSON.stringify({
                    model: "google/gemini-2.5-flash:free",
                    messages: formattedMessages,
                    max_tokens: 1024,
                    temperature: 0.7
                })
            });
            if (openRouterRes.ok) {
                const orData = await openRouterRes.json();
                const text = orData.choices?.[0]?.message?.content;
                if (text) {
                    return NextResponse.json({
                        role: "ai",
                        content: text,
                        timestamp: new Date().toISOString()
                    });
                }
            }
        } catch (err) {
            console.warn("OpenRouter API call failed, trying LiteRouter...", err);
        }

        // 3. TRY LITEROUTER API
        if (LITEROUTER_API_KEY) {
            try {
                const liteRes = await fetch("https://api.literouter.com/v1/chat/completions", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${LITEROUTER_API_KEY}`
                    },
                    body: JSON.stringify({
                        model: "gemini-free",
                        messages: formattedMessages,
                        max_tokens: 1024,
                        temperature: 0.7
                    })
                });
                if (liteRes.ok) {
                    const liteData = await liteRes.json();
                    const text = liteData.choices?.[0]?.message?.content;
                    if (text) {
                        return NextResponse.json({
                            role: "ai",
                            content: text,
                            timestamp: new Date().toISOString()
                        });
                    }
                }
            } catch (err) {
                console.warn("LiteRouter API call failed, engaging fallback engine...", err);
            }
        }

        // 4. INTELLIGENT FALLBACK QUESTION ENGINE (Zero 404, Zero 500 guarantee)
        const fallbackText = generateFallbackQuestion(type || "Technical", cv, messages.length, lastMessage, topic);
        return NextResponse.json({
            role: "ai",
            content: fallbackText,
            timestamp: new Date().toISOString()
        });

    } catch (error: any) {
        console.error("Error in chat API, using emergency fallback:", error);
        return NextResponse.json({
            role: "ai",
            content: "Thank you for that response. Let's move to the next topic: How do you structure unit tests and handle asynchronous error boundaries in your recent projects?",
            timestamp: new Date().toISOString()
        });
    }
}
