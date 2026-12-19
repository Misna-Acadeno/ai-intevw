"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
    Brain, Code, UserCheck, Briefcase, Sparkles, ArrowLeft, 
    CheckCircle2, Lightbulb, Play, BookOpen, Star, HelpCircle, 
    Send, RefreshCw, LayoutDashboard, History, FileText, Award, Target, AlertCircle,
    Lock, Unlock, Trophy, ShieldCheck, Loader2, ArrowRight
} from "lucide-react";
import { getStoredCV } from "@/lib/cv-parser";
import { SUBJECTS, suggestSubjects } from "@/lib/subjects";

interface SubPartItem {
    name: string;
    description: string;
    keywords: string[];
}

interface QuestionItem {
    id: string;
    category: "technical" | "hr" | "managerial" | "domain";
    title: string;
    question: string;
    difficulty: "Easy" | "Medium" | "Hard";
    levelRequired: number; // 1 = Easy (Unlocked), 2 = Medium, 3 = Hard
    idealAnswer: string;
    keyPoints: string[];
    pointsNote?: string;
    subParts?: SubPartItem[];
}

const EASY_QUESTIONS: QuestionItem[] = [
    {
        id: "fresh_py_1",
        category: "technical",
        title: "Python Fundamentals & Syntax",
        difficulty: "Easy",
        levelRequired: 1,
        question: "What is Python, and why is it recommended as a first programming language for beginners?",
        pointsNote: "Answer BOTH parts to earn full marks: 1) What Python is (high-level / interpreted programming language). 2) Why it is recommended as a first language for beginners.",
        subParts: [
            { name: "Part 1", description: "Part 1 (What Python is)", keywords: ["interpreted", "high-level", "programming language", "popular", "code", "language"] },
            { name: "Part 2", description: "Part 2 (Why recommended for beginners)", keywords: ["beginner", "beginners", "easy", "learn", "read", "readable", "syntax", "friendly", "simple", "write"] }
        ],
        idealAnswer: "Python is a high-level, interpreted programming language known for its clean, human-readable syntax. It reduces boiler-plate code, allowing beginners to focus on core programming logic and problem-solving without worrying about complex syntax rules.",
        keyPoints: ["Interpreted Language", "Readable Syntax", "High-level Abstraction", "Rich Ecosystem", "Beginner Friendly"]
    },
    {
        id: "fresh_py_2",
        category: "technical",
        title: "Python Data Types (Lists vs Tuples)",
        difficulty: "Easy",
        levelRequired: 1,
        question: "What is the key difference between a List and a Tuple in Python? Give a simple example.",
        pointsNote: "Answer BOTH parts: 1) Key Difference (Mutable vs Immutable). 2) Provide a simple example of syntax/brackets.",
        subParts: [
            { name: "Part 1", description: "Part 1 (Mutable vs Immutable difference)", keywords: ["mutable", "immutable", "change", "modify", "modified", "read-only"] },
            { name: "Part 2", description: "Part 2 (Example syntax/brackets)", keywords: ["example", "[]", "()", "brackets", "parentheses", "my_list", "my_tuple", "list", "tuple"] }
        ],
        idealAnswer: "Lists are mutable (their elements can be changed, added, or removed after creation using square brackets []), whereas Tuples are immutable (their elements cannot be modified after creation using parentheses ()). For example, my_list = [1, 2, 3] can be modified, but my_tuple = (1, 2, 3) is read-only.",
        keyPoints: ["Mutable vs Immutable", "Square Brackets []", "Parentheses ()", "Performance & Safety", "Usage Scenarios"]
    },
    {
        id: "fresh_py_3",
        category: "technical",
        title: "Basic Control Logic & Functions",
        difficulty: "Easy",
        levelRequired: 1,
        question: "How do you write a simple Python function to check if a number is even or odd?",
        pointsNote: "Answer BOTH parts: 1) Function definition (def function_name). 2) Modulo operator logic (% 2 == 0).",
        subParts: [
            { name: "Part 1", description: "Part 1 (Function definition syntax 'def')", keywords: ["def", "function", "return"] },
            { name: "Part 2", description: "Part 2 (Modulo logic '% 2 == 0')", keywords: ["%", "modulo", "remainder", "even", "odd"] }
        ],
        idealAnswer: "I would define a function using 'def is_even(num):' and use the modulo operator '%'. If 'num % 2 == 0', the number is even; otherwise, it is odd.",
        keyPoints: ["def Function Syntax", "Modulo Operator %", "Conditional if-else", "Return Value"]
    },
    {
        id: "fresh_py_4",
        category: "hr",
        title: "Fresher Academic Background & Career Goals",
        difficulty: "Easy",
        levelRequired: 1,
        question: "Tell me about your academic background (+2/Schooling) and why you want to start a career in software technology.",
        pointsNote: "Answer BOTH parts: 1) Your academic background (+2/schooling). 2) Why you are interested in a software/tech career.",
        subParts: [
            { name: "Part 1", description: "Part 1 (Academic background in +2/schooling)", keywords: ["academic", "school", "schooling", "+2", "twelfth", "percentage", "marks", "college", "studies"] },
            { name: "Part 2", description: "Part 2 (Motivation for software career)", keywords: ["software", "tech", "technology", "programming", "career", "interest", "passionate", "learn"] }
        ],
        idealAnswer: "During my academic studies, I developed a strong interest in logical problem solving and technology. I enjoy building programs in Python to automate tasks and solve challenges, and I am excited to apply my learning to real-world software projects.",
        keyPoints: ["Academic Foundation", "Passion for Tech", "Problem Solving", "Eagerness to Learn"]
    },
    {
        id: "fresh_py_5",
        category: "technical",
        title: "Loops & Iteration in Python",
        difficulty: "Easy",
        levelRequired: 1,
        question: "Explain how a 'for' loop and a 'while' loop work in Python.",
        pointsNote: "Answer BOTH parts: 1) How 'for' loops work (sequence iteration). 2) How 'while' loops work (conditional evaluation).",
        subParts: [
            { name: "Part 1", description: "Part 1 (For loop explanation)", keywords: ["for", "sequence", "range", "iterate", "iteration"] },
            { name: "Part 2", description: "Part 2 (While loop explanation)", keywords: ["while", "condition", "boolean", "true", "until"] }
        ],
        idealAnswer: "A 'for' loop is used to iterate over a sequence (such as a list or range) a specific number of times. A 'while' loop repeatedly executes a block of code as long as a specified boolean condition remains true.",
        keyPoints: ["Sequence Iteration", "Range Function", "Boolean Condition", "Loop Control (Break/Continue)"]
    }
];

const MEDIUM_QUESTIONS: QuestionItem[] = [
    {
        id: "med_py_1",
        category: "technical",
        title: "Python Object-Oriented Programming",
        difficulty: "Medium",
        levelRequired: 2,
        question: "Explain the concept of Inheritance in Python OOP. Give a simple example.",
        pointsNote: "Answer BOTH parts: 1) Concept of Inheritance (reusing parent attributes/methods). 2) Code/real-world example (Parent class vs Child class).",
        subParts: [
            { name: "Part 1", description: "Part 1 (Inheritance OOP Concept)", keywords: ["inheritance", "parent", "child", "class", "base", "derived", "reuse"] },
            { name: "Part 2", description: "Part 2 (Example Parent vs Child)", keywords: ["example", "super()", "def", "class animal", "class dog", "class vehicle", "method"] }
        ],
        idealAnswer: "Inheritance allows a child class to inherit attributes and methods from a parent class, promoting code reusability. For example, a child class 'Dog' can inherit from a parent class 'Animal' and reuse its 'eat()' method while adding its own 'bark()' method.",
        keyPoints: ["Code Reusability", "Parent & Child Classes", "Method Overriding", "super() Function"]
    },
    {
        id: "med_acc_1",
        category: "domain",
        title: "Financial Valuation (FIFO vs LIFO)",
        difficulty: "Medium",
        levelRequired: 2,
        question: "Explain how a change in inventory valuation method (FIFO vs LIFO) affects balance sheet and income statement during inflation.",
        pointsNote: "Answer BOTH parts: 1) Balance sheet inventory impact. 2) Income statement COGS & net income impact.",
        subParts: [
            { name: "Part 1", description: "Part 1 (Balance Sheet inventory impact)", keywords: ["balance sheet", "ending inventory", "inventory valuation"] },
            { name: "Part 2", description: "Part 2 (Income Statement COGS & Net Income impact)", keywords: ["cogs", "cost of goods sold", "income statement", "net income", "tax"] }
        ],
        idealAnswer: "In times of inflation, FIFO results in higher ending inventory value on the balance sheet and lower cost of goods sold (COGS) on the income statement, producing higher net income. LIFO results in higher COGS, lower net income, and tax savings.",
        keyPoints: ["COGS Impact", "Ending Inventory Valuation", "Tax Savings", "Inflationary Adjustments"]
    },
    {
        id: "med_swe_1",
        category: "technical",
        title: "RESTful API Design & HTTP Methods",
        difficulty: "Medium",
        levelRequired: 2,
        question: "What is a RESTful API, and what is the difference between HTTP GET and HTTP POST requests?",
        pointsNote: "Answer BOTH parts: 1) What RESTful API means. 2) Difference between GET (retrieve data) and POST (create/submit data).",
        subParts: [
            { name: "Part 1", description: "Part 1 (RESTful API definition)", keywords: ["rest", "api", "stateless", "endpoint", "resource", "json"] },
            { name: "Part 2", description: "Part 2 (GET vs POST difference)", keywords: ["get", "post", "retrieve", "fetch", "submit", "create", "body", "payload"] }
        ],
        idealAnswer: "A RESTful API is an architectural style for stateless web communication using standard HTTP protocols. HTTP GET is used to retrieve data from a server without side effects, whereas HTTP POST submits data in the request body to create or update server resources.",
        keyPoints: ["Stateless Architecture", "HTTP Verbs", "GET vs POST", "Request Body Payload"]
    }
];

const HARD_QUESTIONS: QuestionItem[] = [
    {
        id: "hard_swe_1",
        category: "technical",
        title: "System Scalability & High Availability",
        difficulty: "Hard",
        levelRequired: 3,
        question: "How would you design a scalable REST API to handle sudden spikes of 100,000 requests per minute?",
        pointsNote: "Answer BOTH parts: 1) Load Balancing & Horizontal Autoscaling. 2) Caching & Async Queue Decoupling (Redis & RabbitMQ).",
        subParts: [
            { name: "Part 1", description: "Part 1 (Load balancing & autoscaling)", keywords: ["load balancer", "autoscaling", "nginx", "alb"] },
            { name: "Part 2", description: "Part 2 (Caching & queue decoupling)", keywords: ["redis", "cache", "caching", "queue", "rabbitmq", "kafka", "async"] }
        ],
        idealAnswer: "I would implement horizontal autoscaling with a load balancer (e.g. AWS ALB or NGINX), decouple heavy background processing using message queues (RabbitMQ/Kafka), utilize Redis caching for frequent read queries, and apply rate limiting middleware to prevent server overload.",
        keyPoints: ["Load Balancing", "Redis Caching", "Asynchronous Queues", "Rate Limiting", "Database Read Replicas"]
    },
    {
        id: "hard_swe_2",
        category: "technical",
        title: "Algorithm Complexity: QuickSort vs MergeSort",
        difficulty: "Hard",
        levelRequired: 3,
        question: "Explain the time and space complexity of QuickSort vs MergeSort, and when you would prefer one over the other.",
        pointsNote: "Answer BOTH parts: 1) Complexity comparison (O(N log N) vs O(N) space). 2) Selection scenario (Arrays vs Linked lists).",
        subParts: [
            { name: "Part 1", description: "Part 1 (Complexity analysis)", keywords: ["n log n", "complexity", "o(n)", "space", "time", "auxiliary"] },
            { name: "Part 2", description: "Part 2 (Preference scenario)", keywords: ["array", "linked list", "in-place", "cache", "sorting"] }
        ],
        idealAnswer: "QuickSort has average time complexity O(N log N) and space complexity O(log N) in-place, but worst-case O(N²). MergeSort guarantees O(N log N) time in all cases but requires O(N) auxiliary memory space. QuickSort is preferred for cache performance on arrays, whereas MergeSort is preferred for linked lists or external sorting.",
        keyPoints: ["O(N log N) Average", "O(N) Auxiliary Space", "Cache Locality", "Worst-case Avoidance"]
    }
];

type Difficulty = "Easy" | "Medium" | "Hard";

// Subjects shown in the practice picker (technical subjects + a few non-technical ones)
const PRACTICE_SUBJECTS: { name: string; group: string; keywords: string[] }[] = [
    ...SUBJECTS.filter(s => s.type === "Technical").map(s => ({ name: s.name, group: s.group, keywords: s.keywords })),
    { name: "Accounting & Finance", group: "Business & Finance", keywords: ["accounting", "finance", "audit", "auditing", "tally", "gst", "taxation", "financial"] },
    { name: "Business & Marketing", group: "Business & Finance", keywords: ["marketing", "sales", "business", "seo", "branding"] },
    { name: "HR & Behavioral", group: "Soft Skills", keywords: ["communication", "teamwork", "hr", "leadership"] },
];

const PLACEHOLDER_QUESTION: QuestionItem = {
    id: "placeholder", category: "technical", title: "", question: "", difficulty: "Easy", levelRequired: 1,
    idealAnswer: "", keyPoints: [],
};

// Built-in questions that work even without an AI key (Python + Accounting only).
// Every other subject is generated by AI through /api/practice-questions.
const STATIC_BANK: Record<string, Record<Difficulty, QuestionItem[]>> = {
    "Python": {
        Easy: EASY_QUESTIONS,
        Medium: MEDIUM_QUESTIONS.filter(q => q.id !== "med_acc_1"),
        Hard: HARD_QUESTIONS,
    },
    "Accounting & Finance": {
        Easy: [],
        Medium: MEDIUM_QUESTIONS.filter(q => q.id === "med_acc_1"),
        Hard: [],
    },
};

const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30);
const LEVEL_NUM: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };

export default function PracticeAreaPage() {
    const router = useRouter();
    const [unlockedLevel, setUnlockedLevel] = useState<number>(3); // all levels are open (no locking)
    const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>("Easy");
    const [selectedQuestion, setSelectedQuestion] = useState<QuestionItem>(PLACEHOLDER_QUESTION);

    // ---- Subject selection + AI generated questions
    const [subject, setSubject] = useState<string | null>(null);
    const [customSubject, setCustomSubject] = useState("");
    const [cvSkills, setCvSkills] = useState<string[]>([]);
    const [cvText, setCvText] = useState("");
    const [bank, setBank] = useState<Record<Difficulty, QuestionItem[]>>({ Easy: [], Medium: [], Hard: [] });
    const [loadingLevel, setLoadingLevel] = useState<Difficulty | null>(null);
    const [loadError, setLoadError] = useState<string>("");

    const loadQuestions = async (sub: string, diff: Difficulty, forceNew = false) => {
        setLoadError("");
        const cacheKey = `practice_q__${slugOf(sub)}__${diff}`;

        // 1) built-in bank (Python / Accounting)
        const builtIn = STATIC_BANK[sub]?.[diff];
        if (builtIn && builtIn.length > 0 && !forceNew) {
            setBank(prev => ({ ...prev, [diff]: builtIn }));
            setSelectedQuestion(builtIn[0]);
            return;
        }

        // 2) cached AI questions
        if (!forceNew) {
            try {
                const cached = localStorage.getItem(cacheKey);
                if (cached) {
                    const list: QuestionItem[] = JSON.parse(cached);
                    if (list.length > 0) {
                        setBank(prev => ({ ...prev, [diff]: list }));
                        setSelectedQuestion(list[0]);
                        return;
                    }
                }
            } catch { }
        }

        // 3) ask the AI
        setLoadingLevel(diff);
        try {
            const res = await fetch("/api/practice-questions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ subject: sub, difficulty: diff, skills: cvSkills }),
            });
            const data = await res.json();
            if (data.questions && data.questions.length > 0) {
                localStorage.setItem(cacheKey, JSON.stringify(data.questions));
                setBank(prev => ({ ...prev, [diff]: data.questions }));
                setSelectedQuestion(data.questions[0]);
                setShowIdealAnswer(false); setUserAnswer(""); setEvaluationResult(null);
            } else if (builtIn && builtIn.length > 0) {
                setBank(prev => ({ ...prev, [diff]: builtIn }));
                setSelectedQuestion(builtIn[0]);
            } else {
                setBank(prev => ({ ...prev, [diff]: [] }));
                setLoadError(
                    data.error === "no_key"
                        ? "Questions for this subject are generated by AI. Add GEMINI_API_KEY to .env.local and restart the server."
                        : "Could not generate questions right now. Please try again."
                );
            }
        } catch {
            setLoadError("Network error while generating questions. Please try again.");
        } finally {
            setLoadingLevel(null);
        }
    };

    const chooseSubject = (name: string) => {
        const clean = name.trim();
        if (!clean) return;
        setSubject(clean);
        setBank({ Easy: [], Medium: [], Hard: [] });
        setSelectedDifficulty("Easy");
        setSelectedQuestion(PLACEHOLDER_QUESTION);
        setShowIdealAnswer(false); setUserAnswer(""); setEvaluationResult(null); setUnlockNotice(null);
        setUnlockedLevel(3);
        loadQuestions(clean, "Easy");
    };

    const switchDifficulty = (diff: Difficulty) => {
        if (!subject) return;
        setSelectedDifficulty(diff);
        setShowIdealAnswer(false); setUserAnswer(""); setEvaluationResult(null);
        if (bank[diff].length > 0) setSelectedQuestion(bank[diff][0]);
        else { setSelectedQuestion(PLACEHOLDER_QUESTION); loadQuestions(subject, diff); }
    };
    const [showIdealAnswer, setShowIdealAnswer] = useState(false);
    const [userAnswer, setUserAnswer] = useState("");
    const [evaluationResult, setEvaluationResult] = useState<{ score: number; feedback: string; matchedKeywords: string[] } | null>(null);
    const [isEvaluating, setIsEvaluating] = useState(false);
    const [cvContextLabel, setCvContextLabel] = useState<string>("Tailored to CV & Academic Profile");
    const [unlockNotice, setUnlockNotice] = useState<string | null>(null);
    const [incompleteModalInfo, setIncompleteModalInfo] = useState<{
        show: boolean;
        missingParts: string[];
    } | null>(null);

    // Helper function to verify if user answer completes all required sub-parts
    const checkSubPartsStatus = (question: QuestionItem, answerText: string) => {
        if (!question.subParts || question.subParts.length === 0) {
            const isAllComplete = answerText.trim().length >= 15;
            return { isAllComplete, parts: [] };
        }
        const lower = answerText.toLowerCase();
        const parts = question.subParts.map(part => {
            const isCovered = part.keywords.some(kw => lower.includes(kw.toLowerCase()));
            return {
                name: part.name,
                description: part.description,
                isCovered
            };
        });
        const isAllComplete = parts.every(p => p.isCovered) && answerText.trim().length >= 15;
        return { isAllComplete, parts };
    };

    useEffect(() => {
        if (typeof window !== "undefined") {
            const storedCv = getStoredCV();
            if (storedCv) {
                setCvSkills(storedCv.summary?.skills || []);
                setCvText(storedCv.rawText || "");
            }
            let modeLabel = "Choose a subject to start practising";
            setCvContextLabel(modeLabel);
        }
    }, []);

    // Filter questions by active difficulty tier
    const currentQuestions = bank[selectedDifficulty];

    const handleSelectQuestion = (q: QuestionItem) => {
        setSelectedQuestion(q);
        setShowIdealAnswer(false);
        setUserAnswer("");
        setEvaluationResult(null);
        setIncompleteModalInfo(null);
    };

    // Move through the questions freely (answering is optional)
    const currentIndex = currentQuestions.findIndex(q => q.id === selectedQuestion.id);
    const goToQuestion = (i: number) => {
        const q = currentQuestions[i];
        if (q) handleSelectQuestion(q);
    };
    const nextLevel: Difficulty | null = selectedDifficulty === "Easy" ? "Medium" : selectedDifficulty === "Medium" ? "Hard" : null;

    // ---------- Strict local scoring (used if the AI grader is unavailable) ----------
    const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const hasTerm = (text: string, term: string) => {
        const t = term.toLowerCase().trim();
        if (!t) return false;
        return new RegExp(`(?<![a-z0-9])${escapeRe(t)}(?![a-z0-9])`, "i").test(text);
    };

    const scoreLocally = (q: QuestionItem, answer: string) => {
        const text = answer.toLowerCase();
        const words = text.split(/\s+/).filter(w => /[a-z0-9]/.test(w));
        const unique = new Set(words);

        // Blank / gibberish / one-word answers
        if (words.length < 4 || unique.size < 4) {
            return { score: words.length === 0 ? 0 : 5, feedback: "Your answer is too short to be marked. Explain the concept in a few sentences.", matched: [] as string[] };
        }

        let coverage = 0;
        let feedback = "";
        const matchedAll: string[] = [];

        if (q.subParts && q.subParts.length > 0) {
            const partScores = q.subParts.map(part => {
                const kws = Array.from(new Set(part.keywords.map(k => k.toLowerCase().trim()).filter(Boolean)));
                const hits = kws.filter(k => hasTerm(text, k));
                matchedAll.push(...hits);
                // need about 40% of the part's keywords (at least 2, or all if the part has fewer)
                const needed = Math.max(1, Math.min(kws.length, Math.max(2, Math.ceil(kws.length * 0.4))));
                return { name: part.name, description: part.description, ratio: Math.min(1, hits.length / needed) };
            });
            coverage = partScores.reduce((sum, p) => sum + p.ratio, 0) / partScores.length;

            const missing = partScores.filter(p => p.ratio < 0.5).map(p => p.description);
            if (coverage >= 0.8) feedback = "Good answer. You covered the main points of every part.";
            else if (coverage > 0) feedback = `Partly correct. ${missing.length ? "Missing or weak: " + missing.join("; ") + "." : "Add more detail and examples."}`;
            else feedback = "This answer doesn't match the question. Re-read the question, or tap 'Show Ideal Answer' to learn it.";
        } else {
            const kps = q.keyPoints.map(k => k.toLowerCase().trim()).filter(Boolean);
            const hits = kps.filter(k => hasTerm(text, k));
            matchedAll.push(...hits);
            coverage = kps.length ? hits.length / kps.length : 0;
            feedback = coverage >= 0.8 ? "Good answer. You hit the core points." : coverage > 0 ? "Partly correct. Several key points are missing." : "This answer doesn't match the question.";
        }

        // Very short answers can't earn full marks
        let factor = 1;
        if (words.length < 10) factor = 0.5;
        else if (words.length < 20) factor = 0.8;

        return { score: Math.round(Math.min(100, coverage * 100 * factor)), feedback, matched: Array.from(new Set(matchedAll)) };
    };

    const handleEvaluateAnswer = async () => {
        if (!userAnswer.trim()) {
            setEvaluationResult({
                score: 0,
                feedback: "You haven't typed an answer yet. Write what you know, or tap 'Show Ideal Answer' to learn it and move on to the next question.",
                matchedKeywords: [],
            });
            return;
        }

        setIsEvaluating(true);
        const q = selectedQuestion;
        let result: { score: number; feedback: string; matched: string[] } | null = null;

        // 1) AI grader (accurate: checks whether the answer is actually correct)
        try {
            const res = await fetch("/api/practice-evaluate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    subject,
                    question: q.question,
                    answer: userAnswer,
                    idealAnswer: q.idealAnswer,
                    keyPoints: q.keyPoints,
                    parts: (q.subParts || []).map(p => p.description),
                }),
            });
            const data = await res.json();
            if (data.ok) {
                const missed = (data.missed || []).length ? ` Missing: ${data.missed.join(", ")}.` : "";
                result = { score: data.score, feedback: `${data.feedback}${missed}`.trim(), matched: data.covered || [] };
            }
        } catch { /* fall back below */ }

        // 2) Strict keyword grader if the AI is not available
        if (!result) {
            const local = scoreLocally(q, userAnswer);
            result = { score: local.score, feedback: `${local.feedback} (Keyword-based check — add GEMINI_API_KEY for smarter grading.)`, matched: local.matched };
        }

        setEvaluationResult({ score: result.score, feedback: result.feedback, matchedKeywords: result.matched });
        setIsEvaluating(false);
    };

    // ---------------- Subject picker (shown first) ----------------
    if (!subject) {
        const suggestedNames = new Set(
            suggestSubjects(cvText, cvSkills).map(x => x.name)
        );
        const groups = Array.from(new Set(PRACTICE_SUBJECTS.map(x => x.group)));
        return (
            <div className="min-h-screen bg-slate-100 text-slate-900">
                <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-3 shadow-xs">
                    <Link href="/candidate/dashboard" className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors">
                        <ArrowLeft size={18} />
                    </Link>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            <Target className="text-blue-600 w-5 h-5" /> Practice Area
                        </h1>
                        <p className="text-[11px] text-slate-500">Choose a subject — the questions will be based on it.</p>
                    </div>
                </header>
                <main className="max-w-4xl mx-auto p-6 sm:p-8 space-y-8">
                    {suggestedNames.size > 0 && (
                        <div>
                            <p className="text-sm font-bold text-blue-700 flex items-center gap-2 mb-3"><Sparkles size={14} /> Suggested from your CV</p>
                            <div className="flex flex-wrap gap-3">
                                {PRACTICE_SUBJECTS.filter(x => suggestedNames.has(x.name)).map(x => (
                                    <button key={x.name} onClick={() => chooseSubject(x.name)}
                                        className="px-4 py-2.5 rounded-xl text-sm font-bold border bg-blue-50 text-blue-800 border-blue-300 hover:bg-blue-600 hover:text-white transition-all">
                                        {x.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {groups.map(g => (
                        <div key={g}>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">{g}</p>
                            <div className="flex flex-wrap gap-3">
                                {PRACTICE_SUBJECTS.filter(x => x.group === g).map(x => (
                                    <button key={x.name} onClick={() => chooseSubject(x.name)}
                                        className="px-4 py-2.5 rounded-xl text-sm font-bold border bg-white text-slate-700 border-slate-200 hover:border-blue-500 hover:text-blue-700 hover:shadow-sm transition-all">
                                        {x.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}

                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm max-w-md">
                        <label className="text-sm font-bold text-slate-700">Or type your own subject</label>
                        <div className="flex gap-2 mt-2">
                            <input
                                value={customSubject}
                                onChange={(e) => setCustomSubject(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && chooseSubject(customSubject)}
                                placeholder="e.g. Embedded Systems, Cost Accounting"
                                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button onClick={() => chooseSubject(customSubject)} disabled={!customSubject.trim()}
                                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold disabled:opacity-40">
                                Start
                            </button>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900 flex font-sans">
            {/* Left Sidebar Navigation */}
            <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col justify-between hidden md:flex shrink-0 shadow-xs">
                <div className="space-y-8">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-blue-600/30">
                            <Brain className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-bold text-lg text-slate-900 tracking-tight">AI Interview</span>
                    </div>

                    <nav className="space-y-1.5">
                        <Link
                            href="/candidate/dashboard"
                            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all"
                        >
                            <LayoutDashboard size={18} />
                            Dashboard
                        </Link>
                        <Link
                            href="/practice"
                            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold bg-blue-50 text-blue-700 border border-blue-200 shadow-xs transition-all"
                        >
                            <Target size={18} />
                            Practice Area
                        </Link>
                        <Link
                            href="/history"
                            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all"
                        >
                            <History size={18} />
                            Interview History
                        </Link>
                    </nav>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
                    <span className="text-[11px] text-slate-500 font-medium">Practice Module</span>
                    <p className="text-xs font-bold text-slate-900">Subject-wise Practice</p>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
                <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs">
                    <div className="flex items-center gap-3">
                        <Link href="/candidate/dashboard" className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors">
                            <ArrowLeft size={18} />
                        </Link>
                        <div>
                            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <Target className="text-blue-600 w-5 h-5" />
                                Student Interview Practice Area
                            </h1>
                            <p className="text-[11px] text-slate-500">Practise by subject: Easy → Medium → Hard.</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                    <button
                        onClick={() => setSubject(null)}
                        className="px-3 py-2 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl text-xs font-bold hover:bg-blue-100 transition-all"
                    >
                        Subject: {subject} · Change
                    </button>
                    <Link
                        href="/interview/setup"
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-md shadow-blue-600/20"
                    >
                        <Sparkles size={14} />
                        Start Full Mock Round
                    </Link>
                    </div>
                </header>

                <main className="p-6 sm:p-8 space-y-8 max-w-7xl mx-auto w-full">
                    {/* Level Unlock Celebration Alert Banner */}
                    {unlockNotice && (
                        <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-950 p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-lg animate-bounce">
                            <div className="flex items-center gap-3">
                                <Trophy size={20} className="text-amber-500 animate-spin" />
                                <span>{unlockNotice}</span>
                            </div>
                            <button 
                                onClick={() => setUnlockNotice(null)} 
                                className="px-3 py-1 bg-emerald-600 text-white rounded-xl text-[11px] hover:bg-emerald-700 transition-colors"
                            >
                                Dismiss
                            </button>
                        </div>
                    )}

                    {/* Gamified Difficulty Level Progression Bar */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-xl flex items-center justify-center font-bold shadow-md">
                                    <Trophy size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900">Choose Level</h3>
                                </div>
                            </div>
                        </div>

                        {/* Level Tier Selector Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                            {/* Tier 1: Easy */}
                            <div 
                                onClick={() => {
                                    switchDifficulty("Easy");
                                }}
                                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                                    selectedDifficulty === "Easy"
                                        ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md"
                                        : "bg-slate-50 border-slate-200 hover:bg-white"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs">
                                        L1
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-900">Level 1: Easy Mode</h4>
                                        <p className="text-[10px] text-slate-500">Beginner {subject} fundamentals</p>
                                    </div>
                                </div>
                            </div>

                            {/* Tier 2: Medium */}
                            <div 
                                onClick={() => {
                                    switchDifficulty("Medium");
                                }}
                                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                                    selectedDifficulty === "Medium"
                                        ? "bg-amber-50 border-amber-500 ring-2 ring-amber-500/20 shadow-md"
                                        : "bg-slate-50 border-slate-200 hover:bg-white"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-xs">
                                        L2
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-900">Level 2: Medium Mode</h4>
                                        <p className="text-[10px] text-slate-500">Practical {subject} scenarios</p>
                                    </div>
                                </div>
                            </div>

                            {/* Tier 3: Hard */}
                            <div 
                                onClick={() => {
                                    switchDifficulty("Hard");
                                }}
                                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                                    selectedDifficulty === "Hard"
                                        ? "bg-purple-50 border-purple-500 ring-2 ring-purple-500/20 shadow-md"
                                        : "bg-slate-50 border-slate-200 hover:bg-white"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-800 font-bold flex items-center justify-center text-xs">
                                        L3
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-900">Level 3: Hard Mode</h4>
                                        <p className="text-[10px] text-slate-500">Advanced {subject} problem solving</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {loadingLevel === selectedDifficulty && currentQuestions.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center gap-3 text-slate-600 shadow-sm">
                            <Loader2 className="animate-spin text-blue-600" size={32} />
                            <p className="font-semibold text-sm">Generating {selectedDifficulty} questions on {subject}…</p>
                        </div>
                    ) : currentQuestions.length === 0 ? (
                        <div className="bg-white border border-amber-200 rounded-2xl p-8 space-y-4 shadow-sm">
                            <p className="text-sm font-semibold text-amber-900">{loadError || "No questions yet for this level."}</p>
                            <button
                                onClick={() => subject && loadQuestions(subject, selectedDifficulty, true)}
                                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700"
                            >
                                Try again
                            </button>
                        </div>
                    ) : (
                    <>
                    {/* Main Grid: Question Selection Column + Interactive Sandbox Column */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Question Selector List */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                                    {selectedDifficulty} Mode Questions ({currentQuestions.length})
                                </h3>
                                {!(STATIC_BANK[subject || ""]?.[selectedDifficulty]?.length) && (
                                    <button
                                        onClick={() => subject && loadQuestions(subject, selectedDifficulty, true)}
                                        disabled={loadingLevel !== null}
                                        className="text-[11px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 disabled:opacity-50"
                                    >
                                        <RefreshCw size={12} className={loadingLevel ? "animate-spin" : ""} /> New questions
                                    </button>
                                )}
                            </div>
                            <div className="space-y-3">
                                {currentQuestions.map((q) => {
                                    const isLocked = q.levelRequired > unlockedLevel;
                                    return (
                                        <div
                                            key={q.id}
                                            onClick={() => handleSelectQuestion(q)}
                                            className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                                                isLocked ? "bg-slate-100 border-slate-200 opacity-60" :
                                                selectedQuestion.id === q.id
                                                    ? "bg-blue-50 border-blue-500 ring-2 ring-blue-500/20 shadow-md"
                                                    : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                                    {q.category}
                                                </span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                                    q.difficulty === "Easy" ? "bg-emerald-100 text-emerald-800" :
                                                    q.difficulty === "Medium" ? "bg-amber-100 text-amber-800" : "bg-purple-100 text-purple-800"
                                                }`}>
                                                    {isLocked && <Lock size={10} />}
                                                    {q.difficulty}
                                                </span>
                                            </div>
                                            <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{q.title}</h4>
                                            <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">{q.question}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Interactive Sandbox & AI Rubric View */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* Selected Question Box */}
                            <div className="bg-white border border-slate-200 p-6 md:p-8 rounded-2xl space-y-6 shadow-md">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-blue-50 text-blue-700 rounded-xl flex items-center justify-center border border-blue-200">
                                            <HelpCircle size={20} />
                                        </div>
                                        <div>
                                            <h2 className="text-base font-bold text-slate-900">{selectedQuestion.title}</h2>
                                            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                                                Level {selectedQuestion.levelRequired} • {selectedQuestion.difficulty} Level Practice
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowIdealAnswer(!showIdealAnswer)}
                                        className="px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                    >
                                        <Lightbulb size={14} className="text-amber-600" />
                                        {showIdealAnswer ? "Hide Ideal Answer" : "Show Ideal Answer"}
                                    </button>
                                </div>

                                {/* Question Prompt */}
                                <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-extrabold text-blue-600 uppercase tracking-wider">Interview Question Prompt</span>
                                        {selectedQuestion.subParts && (
                                            <span className="text-[10px] font-bold bg-blue-100 text-blue-900 px-2.5 py-0.5 rounded-md border border-blue-200">
                                                Multi-Part Question
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm font-bold text-slate-900 leading-relaxed">{selectedQuestion.question}</p>
                                </div>

                                {/* Ideal Answer Guide (Toggleable) */}
                                {showIdealAnswer && (
                                    <div className="bg-amber-50/60 border border-amber-200 p-5 rounded-xl space-y-3 animate-in fade-in duration-300">
                                        <h4 className="text-xs font-bold text-amber-900 flex items-center gap-2 uppercase tracking-wider">
                                            <Sparkles size={14} className="text-amber-600" />
                                            Ideal Answer & Rubric Guide
                                        </h4>
                                        <p className="text-xs text-slate-800 leading-relaxed font-medium">{selectedQuestion.idealAnswer}</p>
                                        <div className="pt-2 border-t border-amber-200/60 flex flex-wrap gap-1.5 items-center">
                                            <span className="text-[10px] font-bold text-amber-900 uppercase mr-1">Key Rubric Terms:</span>
                                            {selectedQuestion.keyPoints.map((kp, idx) => (
                                                <span key={idx} className="text-[10px] bg-white border border-amber-300 text-amber-900 px-2 py-0.5 rounded-md font-bold">
                                                    ✓ {kp}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* User Answer Input Textarea */}
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-slate-800 uppercase flex items-center justify-between">
                                        <span>Type Your Answer Here to Test AI Evaluation:</span>
                                        <span className="text-[10px] text-slate-500 font-normal">{userAnswer.length} characters</span>
                                    </label>
                                    <textarea
                                        value={userAnswer}
                                        onChange={(e) => setUserAnswer(e.target.value)}
                                        placeholder="Formulate your response here..."
                                        rows={5}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-900 leading-relaxed font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all resize-none"
                                    />
                                    
                                    {/* Action Bar */}
                                    <div className="flex justify-end pt-2">
                                        <button
                                            onClick={handleEvaluateAnswer}
                                            disabled={isEvaluating}
                                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/20 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                                        >
                                            {isEvaluating ? (
                                                <>
                                                    <RefreshCw size={14} className="animate-spin" />
                                                    <span>Evaluating with AI...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Send size={14} />
                                                    <span>Evaluate Answer with AI</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Instant AI Evaluation Score Card */}
                                {evaluationResult && (
                                    <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-4 animate-in fade-in duration-300 shadow-sm">
                                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-12 h-12 rounded-full border-4 flex items-center justify-center font-black text-slate-900 text-base ${
                                                    evaluationResult.score >= 80 ? "border-emerald-500 bg-emerald-50" : "border-amber-500 bg-amber-50"
                                                }`}>
                                                    {evaluationResult.score}%
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-bold text-slate-900">AI Evaluation Feedback</h4>
                                                    <p className="text-xs text-slate-500 font-medium">Scored on how correct and complete your answer is</p>
                                                </div>
                                            </div>
                                            <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                                                evaluationResult.score >= 80 ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-amber-100 text-amber-800 border-amber-200"
                                            }`}>
                                                {evaluationResult.score >= 80 ? "High Proficiency" : evaluationResult.score >= 50 ? "Partial Answer" : "Needs Work"}
                                            </span>
                                        </div>

                                        <p className="text-xs text-slate-800 leading-relaxed font-semibold">{evaluationResult.feedback}</p>

                                        {evaluationResult.matchedKeywords.length > 0 && (
                                            <div className="space-y-1.5">
                                                <span className="text-[11px] font-bold text-slate-700">Concepts You Covered:</span>
                                                <div className="flex flex-wrap gap-2">
                                                    {evaluationResult.matchedKeywords.map((kw, idx) => (
                                                        <span key={idx} className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-lg border border-emerald-200 flex items-center gap-1">
                                                            <CheckCircle2 size={12} />
                                                            {kw}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Navigation: move on whether or not you answered */}
                                <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
                                    <button
                                        onClick={() => goToQuestion(currentIndex - 1)}
                                        disabled={currentIndex <= 0}
                                        className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-800 font-bold text-xs rounded-xl flex items-center gap-2 transition-all"
                                    >
                                        <ArrowLeft size={14} /> Previous
                                    </button>

                                    <span className="text-[11px] font-bold text-slate-500">
                                        Question {currentIndex + 1} of {currentQuestions.length}
                                    </span>

                                    {currentIndex < currentQuestions.length - 1 ? (
                                        <button
                                            onClick={() => goToQuestion(currentIndex + 1)}
                                            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md shadow-blue-600/20 transition-all"
                                        >
                                            Next Question <ArrowRight size={14} />
                                        </button>
                                    ) : nextLevel ? (
                                        <button
                                            onClick={() => switchDifficulty(nextLevel)}
                                            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
                                        >
                                            Next Level: {nextLevel} <ArrowRight size={14} />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setSubject(null)}
                                            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all"
                                        >
                                            Choose Another Subject <ArrowRight size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    </>
                    )}
                </main>
            </div>
        </div>
    );
}