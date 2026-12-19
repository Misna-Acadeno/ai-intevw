"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { 
    Brain, Code, UserCheck, Briefcase, Mic, Video, Keyboard, 
    FileText, CheckCircle2, ArrowLeft, Sparkles, Check, Upload, Loader2, X, Plus, AlertCircle
} from "lucide-react";
import { getStoredCV, CandidateCV, parseUploadedCVFile } from "@/lib/cv-parser";
import { SUBJECTS, suggestSubjects } from "@/lib/subjects";

// Dynamic imports to render interview chat components inline without page bouncing
const InterviewChat = dynamic(
    () => import("@/components/InterviewChat").then(mod => mod.InterviewChat),
    { ssr: false }
);

const VoiceInterviewChat = dynamic(
    () => import("@/components/VoiceInterviewChat").then(mod => mod.VoiceInterviewChat),
    { ssr: false }
);

const VideoInterviewChat = dynamic(
    () => import("@/components/VideoInterviewChat").then(mod => mod.VideoInterviewChat),
    { ssr: false }
);

function InterviewSetupContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const rawCategory = searchParams.get("category") || "technical";

    const [selectedCategory, setSelectedCategory] = useState<string>(rawCategory.toLowerCase());
    const [mode, setMode] = useState<"text" | "voice" | "video">("text");
    const [isStarted, setIsStarted] = useState(false);
    const [cv, setCv] = useState<CandidateCV | null>(null);
    const [parsing, setParsing] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [newSkill, setNewSkill] = useState("");
    const [subject, setSubject] = useState<string>("");
    const [customSubject, setCustomSubject] = useState("");
    const [subjectError, setSubjectError] = useState(false);
    const chosenSubject = customSubject.trim() || subject;

    const handleCvFile = async (file?: File | null) => {
        if (!file) return;
        setUploadError("");
        if (!/\.(pdf|docx|txt|md|png|jpe?g|webp)$/i.test(file.name)) {
            setUploadError("Please upload a PDF, Word (.docx) or text file.");
            return;
        }
        if (file.size > 8 * 1024 * 1024) { setUploadError("File is too large (max 8 MB)."); return; }
        setParsing(true);
        try { setCv(await parseUploadedCVFile(file)); }
        catch { setUploadError("Could not read this file. Try another one."); }
        finally { setParsing(false); }
    };

    const updateSkills = (skills: string[]) => {
        if (!cv) return;
        const next = { ...cv, summary: { ...cv.summary, skills } };
        setCv(next);
        localStorage.setItem("candidate_student_cv", JSON.stringify(next));
        localStorage.setItem("active_interview_cv", JSON.stringify(next));
    };
    const addSkill = () => {
        const v = newSkill.trim();
        if (!v || !cv) return;
        if (!cv.summary.skills.some(x => x.toLowerCase() === v.toLowerCase())) updateSkills([...cv.summary.skills, v]);
        setNewSkill("");
    };
    const suggestedIds = new Set(cv ? suggestSubjects(cv.rawText, cv.summary.skills).map(x => x.name) : []);

    useEffect(() => {
        if (chosenSubject) localStorage.setItem("active_interview_topic", chosenSubject);
        else localStorage.removeItem("active_interview_topic");
    }, [chosenSubject]);

    // Format category string for child components
    const formattedType: "Technical" | "HR" | "Managerial" = 
        selectedCategory === "hr" ? "HR" : 
        selectedCategory === "managerial" ? "Managerial" : "Technical";

    useEffect(() => {
        // Load active candidate CV if present
        const activeCv = getStoredCV();
        if (activeCv) {
            setCv(activeCv);
            localStorage.setItem("active_interview_cv", JSON.stringify(activeCv));
        } else {
            localStorage.removeItem("active_interview_cv");
        }
    }, [selectedCategory]);

    const handleStartRound = (cat: string) => {
        if (!chosenSubject) {
            setSubjectError(true);
            document.getElementById("subject-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }
        setSubjectError(false);
        setSelectedCategory(cat);
        setIsStarted(true);
    };

    const getCategoryDetails = () => {
        switch (selectedCategory) {
            case "hr":
                return {
                    title: "HR & Behavioral Interview",
                    description: "Assess cultural alignment, communication skills, and STAR behavioral scenarios.",
                    icon: UserCheck,
                    color: "emerald",
                };
            case "managerial":
                return {
                    title: "Managerial & Leadership",
                    description: "Evaluate strategic decision making, project management, and conflict resolution.",
                    icon: Briefcase,
                    color: "purple",
                };
            default:
                return {
                    title: "Technical Interview",
                    description: "Master algorithms, system architecture, frontend/backend engineering concepts.",
                    icon: Code,
                    color: "blue",
                };
        }
    };

    const details = getCategoryDetails();
    const CategoryIcon = details.icon;

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
            {/* Header / Nav */}
            <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-40 px-6 py-4 shadow-xs">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <button 
                        onClick={() => router.push("/candidate/dashboard")} 
                        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-semibold transition-colors"
                    >
                        <ArrowLeft size={16} />
                        Back to Dashboard
                    </button>
                    <div className="flex items-center gap-3">
                        <Link href="/practice" className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl hover:bg-blue-100 transition-colors">
                            Practice Area
                        </Link>
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
                            <Brain className="text-white w-5 h-5" />
                        </div>
                        <span className="font-bold text-slate-900 tracking-tight">AI Interview Session</span>
                    </div>
                </div>
            </header>

            <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-8">
                {/* Hero Title */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-full text-xs font-bold mb-2">
                            <Sparkles size={14} />
                            Live AI Interview Room
                        </div>
                        <h1 className="text-3xl font-extrabold text-slate-900 flex items-center gap-3">
                            <CategoryIcon className="w-8 h-8 text-blue-600" />
                            {details.title}
                        </h1>
                        <p className="text-slate-600 text-sm mt-1">{details.description}</p>
                    </div>

                    {/* Candidate CV Status Pill */}
                    {cv ? (
                        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2 flex items-center gap-3 shrink-0">
                            <FileText size={18} className="text-blue-600" />
                            <div>
                                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    {cv.fileName}
                                    <CheckCircle2 size={12} className="text-emerald-600" />
                                </p>
                                <p className="text-[10px] text-slate-500 font-medium">AI CV Tailoring Active</p>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-500 flex items-center gap-2 shrink-0">
                            <FileText size={16} className="text-slate-400" />
                            <span>No CV attached (General Mode)</span>
                        </div>
                    )}
                </div>

                {/* Step A: CV upload + subject */}
                <section id="subject-section" className="space-y-5">
                    <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center font-bold text-xs">1</span>
                        <h2 className="text-lg font-bold text-slate-900">Upload your CV &amp; choose a subject</h2>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                        {!cv ? (
                            <label className="block cursor-pointer border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl p-8 text-center transition-all">
                                <input type="file" hidden accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp" onChange={(e) => handleCvFile(e.target.files?.[0])} />
                                {parsing ? (
                                    <div className="flex flex-col items-center gap-2 text-slate-600"><Loader2 className="animate-spin text-blue-600" size={30} /><p className="font-semibold text-sm">Reading your CV…</p></div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2">
                                        <Upload className="text-blue-600" size={28} />
                                        <p className="font-bold text-slate-900">Click to upload your CV</p>
                                        <p className="text-xs text-slate-500">PDF, DOCX or TXT · up to 8 MB</p>
                                    </div>
                                )}
                            </label>
                        ) : (
                            <div className="space-y-3">
                                {cv.readStatus === "limited" && (
                                    <div className="flex gap-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs">
                                        <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                        <p>We couldn&apos;t read the text inside this file (PDFs need GEMINI_API_KEY on the server). Add your skills below so the questions match your CV.</p>
                                    </div>
                                )}
                                <p className="text-xs font-bold text-slate-700">Skills found in your CV <span className="font-normal text-slate-500">(remove or add to correct them)</span></p>
                                <div className="flex flex-wrap gap-2">
                                    {cv.summary.skills.map((sk) => (
                                        <span key={sk} className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold px-3 py-1.5 rounded-full">
                                            {sk}
                                            <button onClick={() => updateSkills(cv.summary.skills.filter(x => x !== sk))} aria-label={`Remove ${sk}`}><X size={12} /></button>
                                        </span>
                                    ))}
                                </div>
                                <div className="flex gap-2 max-w-sm">
                                    <input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSkill()} placeholder="Add a skill" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                    <button onClick={addSkill} className="px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold flex items-center gap-1"><Plus size={14} /> Add</button>
                                </div>
                                <label className="inline-block text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
                                    Replace CV
                                    <input type="file" hidden accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp" onChange={(e) => handleCvFile(e.target.files?.[0])} />
                                </label>
                            </div>
                        )}
                        {uploadError && <p className="text-sm text-red-600 font-semibold">{uploadError}</p>}

                        <div>
                            <p className={`text-xs font-bold mb-2 ${subjectError ? "text-red-600" : "text-slate-700"}`}>
                                {subjectError ? "Please choose a subject to start" : "Choose a subject for the interview"}
                                {suggestedIds.size > 0 && <span className="font-normal text-blue-700"> · highlighted = suggested from your CV</span>}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {SUBJECTS.map((sub) => {
                                    const active = !customSubject.trim() && subject === sub.name;
                                    const suggested = suggestedIds.has(sub.name);
                                    return (
                                        <button
                                            key={sub.id}
                                            onClick={() => { setSubject(sub.name); setCustomSubject(""); setSubjectError(false); }}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                                active ? "bg-blue-600 text-white border-blue-600 shadow-md" :
                                                suggested ? "bg-blue-50 text-blue-800 border-blue-300 hover:border-blue-500" :
                                                "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                                            }`}
                                        >
                                            {sub.name}
                                        </button>
                                    );
                                })}
                            </div>
                            <input
                                value={customSubject}
                                onChange={(e) => { setCustomSubject(e.target.value); setSubjectError(false); }}
                                placeholder="Or type your own subject, e.g. Embedded Systems"
                                className="mt-3 w-full max-w-sm px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                </section>

                {/* Section 1: 3 Interview Rounds Selection */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center font-bold text-xs">2</span>
                            <h2 className="text-lg font-bold text-slate-900">Select Interview Round (3 Rounds)</h2>
                        </div>
                        <span className="text-xs text-slate-500 font-medium">Click Start on any card to begin timer</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Technical Round Card */}
                        <div 
                            className={`p-6 rounded-2xl border transition-all duration-300 relative flex flex-col justify-between ${
                                selectedCategory === "technical" 
                                    ? "bg-blue-50 border-blue-500 ring-2 ring-blue-500/20 shadow-md" 
                                    : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                            }`}
                        >
                            {selectedCategory === "technical" && (
                                <div className="absolute top-3.5 right-3.5 bg-blue-600 text-white rounded-full p-1 shadow-md">
                                    <Check size={12} />
                                </div>
                            )}
                            <div>
                                <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center mb-4 border border-blue-200">
                                    <Code size={24} />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">Technical Round</h3>
                                <p className="text-xs text-slate-600 leading-relaxed min-h-[2.5rem]">
                                    Coding, algorithms, system architecture, and technical principles.
                                </p>
                            </div>

                            <button
                                onClick={() => handleStartRound("technical")}
                                className={`w-full mt-6 py-3 px-4 rounded-xl font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 cursor-pointer ${
                                    selectedCategory === "technical" && isStarted
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                        : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20"
                                }`}
                            >
                                <Sparkles size={14} className="fill-current" />
                                <span>{selectedCategory === "technical" && isStarted ? "✓ Round Active" : "Start Technical Round"}</span>
                            </button>
                        </div>

                        {/* HR Round Card */}
                        <div 
                            className={`p-6 rounded-2xl border transition-all duration-300 relative flex flex-col justify-between ${
                                selectedCategory === "hr" 
                                    ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md" 
                                    : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                            }`}
                        >
                            {selectedCategory === "hr" && (
                                <div className="absolute top-3.5 right-3.5 bg-emerald-600 text-white rounded-full p-1 shadow-md">
                                    <Check size={12} />
                                </div>
                            )}
                            <div>
                                <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center mb-4 border border-emerald-200">
                                    <UserCheck size={24} />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">HR & Behavioral Round</h3>
                                <p className="text-xs text-slate-600 leading-relaxed min-h-[2.5rem]">
                                    Cultural alignment, communication, and STAR behavioral scenarios.
                                </p>
                            </div>

                            <button
                                onClick={() => handleStartRound("hr")}
                                className={`w-full mt-6 py-3 px-4 rounded-xl font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 cursor-pointer ${
                                    selectedCategory === "hr" && isStarted
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                        : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
                                }`}
                            >
                                <Sparkles size={14} className="fill-current" />
                                <span>{selectedCategory === "hr" && isStarted ? "✓ Round Active" : "Start HR Round"}</span>
                            </button>
                        </div>

                        {/* Managerial Round Card */}
                        <div 
                            className={`p-6 rounded-2xl border transition-all duration-300 relative flex flex-col justify-between ${
                                selectedCategory === "managerial" 
                                    ? "bg-purple-50 border-purple-500 ring-2 ring-purple-500/20 shadow-md" 
                                    : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                            }`}
                        >
                            {selectedCategory === "managerial" && (
                                <div className="absolute top-3.5 right-3.5 bg-purple-600 text-white rounded-full p-1 shadow-md">
                                    <Check size={12} />
                                </div>
                            )}
                            <div>
                                <div className="w-12 h-12 bg-purple-100 text-purple-700 rounded-xl flex items-center justify-center mb-4 border border-purple-200">
                                    <Briefcase size={24} />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">Managerial Round</h3>
                                <p className="text-xs text-slate-600 leading-relaxed min-h-[2.5rem]">
                                    Strategic decisions, project leadership, and team management.
                                </p>
                            </div>

                            <button
                                onClick={() => handleStartRound("managerial")}
                                className={`w-full mt-6 py-3 px-4 rounded-xl font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 cursor-pointer ${
                                    selectedCategory === "managerial" && isStarted
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                        : "bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/20"
                                }`}
                            >
                                <Sparkles size={14} className="fill-current" />
                                <span>{selectedCategory === "managerial" && isStarted ? "✓ Round Active" : "Start Managerial Round"}</span>
                            </button>
                        </div>
                    </div>
                </section>

                {/* Section 2: Mode Selector & Active Interview Room */}
                <section className="space-y-4 pt-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                            <Sparkles size={16} className="text-blue-600" />
                            <span>Choose mode: Text, Voice or Video</span>
                        </div>

                        {/* Mode Pills */}
                        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
                            <button
                                onClick={() => setMode("text")}
                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    mode === "text"
                                        ? "bg-blue-600 text-white shadow-md"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                <Keyboard size={14} />
                                Text Chat
                            </button>
                            <button
                                onClick={() => setMode("voice")}
                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    mode === "voice"
                                        ? "bg-emerald-600 text-white shadow-md"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                <Mic size={14} />
                                Voice Session
                            </button>
                            <button
                                onClick={() => setMode("video")}
                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    mode === "video"
                                        ? "bg-purple-600 text-white shadow-md"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                <Video size={14} />
                                Video AI Room
                            </button>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xl min-h-[500px]">
                        {mode === "text" && <InterviewChat interviewType={formattedType} autoStart={isStarted} key={`text-${selectedCategory}-${isStarted}`} />}
                        {mode === "voice" && <VoiceInterviewChat interviewType={formattedType} autoStart={isStarted} key={`voice-${selectedCategory}-${isStarted}`} />}
                        {mode === "video" && <VideoInterviewChat interviewType={formattedType} autoStart={isStarted} key={`video-${selectedCategory}-${isStarted}`} />}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default function InterviewSetupPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
            </div>
        }>
            <InterviewSetupContent />
        </Suspense>
    );
}
