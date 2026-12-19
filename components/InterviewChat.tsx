"use client";

import { getActiveCV, getActiveTopic, subjectGreeting } from "@/lib/session";
import { useState, useRef, useEffect } from "react";
import { Send, User, Bot, StopCircle, Loader2, Play, Pause, Clock, Sparkles, AlertCircle, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CandidateGatekeeper from "./CandidateGatekeeper";

interface Message {
    id: string;
    role: "user" | "ai";
    content: string;
    timestamp: Date;
}

const MAX_QUESTIONS = 20;

interface InterviewChatProps {
    interviewType: "Technical" | "HR" | "Managerial";
    autoStart?: boolean;
}

export function InterviewChat({ interviewType, autoStart = false }: InterviewChatProps) {
    const router = useRouter();
    const [isSessionActive, setIsSessionActive] = useState(autoStart);

    useEffect(() => {
        if (autoStart) {
            setIsSessionActive(true);
        }
    }, [autoStart]);
    const [secondsElapsed, setSecondsElapsed] = useState(0);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [questionCount, setQuestionCount] = useState(0);
    const [userName, setUserName] = useState(() => {
        if (typeof window !== "undefined") {
            const stored = localStorage.getItem("interview_user_info");
            if (stored) return JSON.parse(stored).name || "";
        }
        return "";
    });
    const [userEmail, setUserEmail] = useState(() => {
        if (typeof window !== "undefined") {
            const stored = localStorage.getItem("interview_user_info");
            if (stored) return JSON.parse(stored).email || "";
        }
        return "";
    });
    const [userPhone, setUserPhone] = useState(() => {
        if (typeof window !== "undefined") {
            const stored = localStorage.getItem("interview_user_info");
            if (stored) return JSON.parse(stored).phone || "";
        }
        return "";
    });
    const [showUserForm, setShowUserForm] = useState(() => {
        if (typeof window !== "undefined") {
            return !localStorage.getItem("interview_user_info");
        }
        return true;
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isInterviewEnding, setIsInterviewEnding] = useState(false);
    const [showEndPrompt, setShowEndPrompt] = useState(false);
    const [awaitingUserQuestion, setAwaitingUserQuestion] = useState(false);
    const [countdown, setCountdown] = useState(60);
    const scrollRef = useRef<HTMLDivElement>(null);

    const [messages, setMessages] = useState<Message[]>([]);

    useEffect(() => {
        let initialGreeting = "";
        let cvObj: any = null;
        if (typeof window !== "undefined") {
            const storedCv = localStorage.getItem("active_interview_cv") || localStorage.getItem("candidate_student_cv");
            if (storedCv) {
                try { cvObj = JSON.parse(storedCv); } catch (e) { }
            }
        }

        const rawSkills = (cvObj?.summary?.skills || []);
        const validSkills = rawSkills.filter((s: string) => 
            !["Technical Communication", "Problem Solving", "Software Development", "Technical"].includes(s)
        );
        const topSkills = validSkills.length > 0 ? validSkills.slice(0, 3).join(", ") : (rawSkills.slice(0, 3).join(", ") || "Software Engineering");
        const fileName = cvObj?.fileName || "your uploaded CV";

        if (cvObj) {
            if (interviewType === "Technical") {
                initialGreeting = `Hello! I am your AI Interviewer. I have analyzed your uploaded CV (${fileName}). Let's begin your Technical Interview: Based on your background in ${topSkills}, can you walk me through a key technical project listed on your CV, how you designed it, and the technical challenges you solved?`;
            } else if (interviewType === "HR") {
                initialGreeting = `Hello! I am your AI Interviewer. I have reviewed your CV (${fileName}). For our HR & Behavioral round: Considering your experience with ${topSkills}, can you describe a major project milestone from your CV and how you collaborated with your team?`;
            } else {
                initialGreeting = `Hello! Welcome to your Managerial interview. I have reviewed your CV (${fileName}). Given your technical background with ${topSkills}, how do you approach leading technical deliverables and guiding team sprint planning?`;
            }
        } else {
            initialGreeting = interviewType === "Technical"
                ? "Hello! I am your AI Interviewer. Welcome to your technical interview. Let's begin: Can you describe your primary technical stack and a recent project you built?"
                : interviewType === "HR"
                    ? "Hello! I am your AI Interviewer. Welcome to your HR interview. Let's start: Can you tell me about yourself and your professional background?"
                    : "Hello! I am your AI Interviewer. Welcome to your managerial interview. To start: How do you approach leading technical projects and managing sprint deliverables?";
        }

        setMessages([
            {
                id: "1",
                role: "ai",
                content: subjectGreeting(initialGreeting, "text"),
                timestamp: new Date(),
            }
        ]);
    }, [interviewType]);

    // Live Pacing Timer
    useEffect(() => {
        let interval: any = null;
        if (isSessionActive && !showEndPrompt) {
            interval = setInterval(() => {
                setSecondsElapsed(prev => prev + 1);
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isSessionActive, showEndPrompt]);

    const formatTimer = (totalSeconds: number) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        const storedInfo = localStorage.getItem("interview_user_info");
        if (storedInfo) {
            const data = JSON.parse(storedInfo);
            setUserName(data.name || "");
            setUserEmail(data.email || "");
            setUserPhone(data.phone || "");
            setShowUserForm(false);
        }
    }, []);

    const handleStartSession = () => {
        setIsSessionActive(true);
    };

    const handleTogglePause = () => {
        setIsSessionActive(prev => !prev);
    };

    const handleEndSession = () => {
        localStorage.setItem("active_session_duration", secondsElapsed.toString());
        router.push("/feedback");
    };

    const handleStartInterview = async () => {
        if (!userName.trim() || !userEmail.trim() || !userPhone.trim()) return;

        const baseUrl = process.env.NEXT_PUBLIC_ADMIN_API_URL || "http://localhost:5000";
        try {
            const response = await fetch(`${baseUrl}/candidates`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: userName,
                    email: userEmail,
                    phone: userPhone,
                    interviewType: interviewType
                }),
            });

            const result = await response.json();
            if (result.success) {
                // Store user info locally
                localStorage.setItem("interview_user_info", JSON.stringify({
                    name: userName,
                    email: userEmail,
                    phone: userPhone,
                    interview_type: interviewType,
                    started_at: new Date().toISOString()
                }));
                setShowUserForm(false);
            }
        } catch (error) {
            console.error("Failed to save candidate:", error);
            // Allow interview even if saving fails (UX priority)
            setShowUserForm(false);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Countdown timer for auto-close
    useEffect(() => {
        if (showEndPrompt && countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        } else if (countdown === 0) {
            window.location.href = "/feedback";
        }
    }, [showEndPrompt, countdown]);

    const handleSend = async () => {
        if (!input.trim()) return;

        // If interview is ending and user replies, show end prompt
        if (isInterviewEnding) {
            const lowerText = input.toLowerCase().trim();
            const noPatterns = /^(no|nope|nothing|that\'s all|that\'s it|i\'m good|im good|not really|no thanks|no thank you|none|i don\'t|i dont)$/i;
            const yesPatterns = /^(yes|yeah|sure|yep|i do|i have|actually)/i;
            const isNo = noPatterns.test(lowerText) || lowerText === "no";
            const isYes = yesPatterns.test(lowerText);
            const isQuestion = input.includes("?") || lowerText.startsWith("what") || lowerText.startsWith("how") || lowerText.startsWith("can you") || lowerText.startsWith("could you") || lowerText.startsWith("why");

            // If user says "no" - end immediately
            if (isNo && !awaitingUserQuestion) {
                const userReply: Message = {
                    id: Date.now().toString(),
                    role: "user",
                    content: input,
                    timestamp: new Date(),
                };
                setMessages((prev) => {
                    const newHistory = [...prev, userReply];
                    localStorage.setItem("chat_history", JSON.stringify(newHistory));
                    return newHistory;
                });
                setInput("");

                setTimeout(() => {
                    const closingMsg: Message = {
                        id: Date.now().toString() + "_close",
                        role: "ai",
                        content: "Thank you for your response! It was wonderful speaking with you. Your interview evaluation is ready. Click 'See Results' to view your detailed feedback.",
                        timestamp: new Date(),
                    };
                    setMessages((prev) => {
                        const newHistory = [...prev, closingMsg];
                        localStorage.setItem("chat_history", JSON.stringify(newHistory));
                        return newHistory;
                    });
                    setShowEndPrompt(true);
                }, 1000);
                return;
            }

            // Treat everything else as a question or final comment
            setAwaitingUserQuestion(true);
            const userReply: Message = {
                id: Date.now().toString(),
                role: "user",
                content: input,
                timestamp: new Date(),
            };
            setMessages((prev) => {
                const newHistory = [...prev, userReply];
                localStorage.setItem("chat_history", JSON.stringify(newHistory));
                return newHistory;
            });
            setInput("");

            setIsTyping(true);
            try {
                const conversationHistory = messages.map(m => ({ role: m.role, content: m.content }));
                conversationHistory.push({ role: "user", content: input });

                const activeCv = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("active_interview_cv") || localStorage.getItem("candidate_student_cv") || "null") : null;
                const activeTopic = typeof window !== "undefined" ? localStorage.getItem("active_interview_topic") || "" : "";

                const response = await fetch("/api/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        messages: conversationHistory,
                        type: interviewType,
                        topic: activeTopic,
                        cv: activeCv
                    }),
                });

                const data = await response.json();

                setTimeout(() => {
                    const aiMsg: Message = {
                        id: Date.now().toString() + "_answer",
                        role: "ai",
                        content: data.content + "\n\nThank you again for your time! Your evaluation is now ready.",
                        timestamp: new Date(),
                    };
                    setMessages((prev) => {
                        const newHistory = [...prev, aiMsg];
                        localStorage.setItem("chat_history", JSON.stringify(newHistory));
                        return newHistory;
                    });
                    setShowEndPrompt(true);
                    setIsTyping(false);
                }, 1000);
            } catch (err) {
                setIsTyping(false);
            }
            return;
        }


        const userMsg: Message = {
            id: Date.now().toString(),
            role: "user",
            content: input,
            timestamp: new Date(),
        };

        setMessages((prev) => {
            const newHistory = [...prev, userMsg];
            localStorage.setItem("chat_history", JSON.stringify(newHistory));
            return newHistory;
        });
        setInput("");
        setIsTyping(true);

        const newQuestionCount = questionCount + 1;
        setQuestionCount(newQuestionCount);

        try {
            const conversationHistory = messages.map(m => ({ role: m.role, content: m.content }));
            
            // If this is the final answer, instruct AI to wrap up
            let userContent = userMsg.content;
            if (newQuestionCount >= MAX_QUESTIONS) {
                userContent += "\n\n(System Note: This is my final answer. Please acknowledge it and end the interview gracefully. Do not ask any more questions.)";
            }
            conversationHistory.push({ role: userMsg.role, content: userContent });

            const activeCv = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("active_interview_cv") || localStorage.getItem("candidate_student_cv") || "null") : null;
            const activeTopic = typeof window !== "undefined" ? localStorage.getItem("active_interview_topic") || "" : "";

            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: conversationHistory,
                    type: interviewType,
                    topic: activeTopic,
                    cv: activeCv
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to fetch response");
            }

            const data = await response.json();

            const aiMsg: Message = {
                id: Date.now().toString() + "_ai",
                role: "ai",
                content: data.content,
                timestamp: new Date(),
            };

            setMessages((prev) => {
                const newHistory = [...prev, aiMsg];
                localStorage.setItem("chat_history", JSON.stringify(newHistory));
                return newHistory;
            });

            // Set ending state immediately after AI responds to final answer
            if (newQuestionCount >= MAX_QUESTIONS) {
                setIsInterviewEnding(true);
                setShowEndPrompt(true);
            }


        } catch (error: any) {
            console.error("Chat error:", error);
            const errorMsg: Message = {
                id: Date.now().toString() + "_err",
                role: "ai",
                content: `Sorry, I encountered an error: ${error.message || "Please try again."}`,
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMsg]);
        } finally {
            setIsTyping(false);
        }
    };

    // User details gatekeeper modal
    if (showUserForm) {
        return (
            <div className="min-h-[500px] flex items-center justify-center p-4">
                <CandidateGatekeeper 
                    onBack={() => router.push("/")}
                    onComplete={(data) => {
                        setUserName(data.name || "");
                        setUserEmail(data.email || "");
                        setUserPhone(data.phone || "");
                        setShowUserForm(false);
                    }}
                />
            </div>
        );
    }

    // Ready State (Before Start Session is clicked on upper round cards)
    if (!isSessionActive) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white border border-slate-200 shadow-sm rounded-2xl max-w-xl mx-auto text-center space-y-4 my-auto">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                    <Sparkles size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Select an Interview Round Above</h3>
                <p className="text-slate-600 text-xs leading-relaxed max-w-md">
                    Click <strong>"Start [Round] Round"</strong> on any of the 3 round selection cards above to launch your AI interviewer and start your timer.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[calc(100vh-180px)] max-w-4xl mx-auto border border-slate-200 rounded-2xl overflow-hidden shadow-lg bg-white text-slate-900">
            {/* Session Control Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/90 flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg text-blue-700 text-xs font-bold font-mono">
                        <Clock size={14} className="animate-pulse" />
                        <span>{formatTimer(secondsElapsed)}</span>
                    </div>

                    {!isSessionActive && (
                        <button
                            onClick={handleTogglePause}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border shadow-sm bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-500 shadow-emerald-600/30"
                        >
                            <Play size={14} className="fill-white" />
                            <span>Start Session</span>
                        </button>
                    )}

                    <div>
                        <h2 className="font-bold text-sm text-slate-900">{interviewType} Interview Room</h2>
                        <p className="text-[11px] text-slate-500">
                            {userName} • Question {Math.min(questionCount + 1, MAX_QUESTIONS)} of {MAX_QUESTIONS}
                        </p>
                    </div>
                </div>

                <button
                    onClick={handleEndSession}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-all shadow-sm active:scale-95"
                >
                    <StopCircle size={16} />
                    {showEndPrompt ? "See Results" : "End Session"}
                </button>
            </div>

            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/60"
            >
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={cn(
                            "flex w-full items-start gap-3",
                            msg.role === "user" ? "flex-row-reverse" : "flex-row"
                        )}
                    >
                        <div className={cn(
                            "flex items-center justify-center w-8 h-8 rounded-full shrink-0 shadow-sm",
                            msg.role === "user" ? "bg-blue-600 text-white" : "bg-emerald-600 text-white"
                        )}>
                            {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
                        </div>

                        <div className={cn(
                            "px-4 py-3 rounded-2xl max-w-[80%] text-sm leading-relaxed shadow-sm",
                            msg.role === "user"
                                ? "bg-blue-600 text-white rounded-tr-sm"
                                : "bg-white text-slate-800 border border-slate-200 rounded-tl-sm"
                        )}>
                            {msg.content}
                        </div>
                    </div>
                ))}

                {isTyping && (
                    <div className="flex items-center gap-2 text-slate-400 text-sm ml-12">
                        <span className="animate-bounce">•</span>
                        <span className="animate-bounce delay-75">•</span>
                        <span className="animate-bounce delay-150">•</span>
                    </div>
                )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200">
                <form
                    onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                    className="flex gap-2 items-center"
                >
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type your answer here..."
                        className="flex-1 px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm shadow-sm"
                        autoFocus
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || isTyping}
                        className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-blue-600/20"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </div>
    );
}
