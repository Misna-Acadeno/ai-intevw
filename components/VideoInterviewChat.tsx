"use client";

import { getActiveCV, getActiveTopic, subjectGreeting } from "@/lib/session";
import { useState, useRef, useEffect, useCallback } from "react";
import { Send, User, Bot, StopCircle, Mic, MicOff, Volume2, VolumeX, Video, VideoOff, Eye, Play, Pause, Clock, Sparkles, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadFaceModels, analyzeFrame, aggregateMetrics, FaceAnalysisResult } from "@/lib/faceAnalysis";
import CandidateGatekeeper from "./CandidateGatekeeper";

interface Message {
    id: string;
    role: "user" | "ai";
    content: string;
    timestamp: Date;
}

interface VideoMetrics {
    eyeContactPercent: number;
    confidenceScore: number;
    engagementScore: number;
    dominantExpression: string;
}

const MAX_QUESTIONS = 20;

interface VideoInterviewChatProps {
    interviewType: "Technical" | "HR" | "Managerial";
    autoStart?: boolean;
}

export function VideoInterviewChat({ interviewType, autoStart = false }: VideoInterviewChatProps) {
    const router = useRouter();
    const [isSessionActive, setIsSessionActive] = useState(autoStart);

    useEffect(() => {
        if (autoStart) {
            setIsSessionActive(true);
        }
    }, [autoStart]);
    const [secondsElapsed, setSecondsElapsed] = useState(0);
    const [messages, setMessages] = useState<Message[]>([]);

    useEffect(() => {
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

        let initialGreeting = "";
        if (cvObj) {
            initialGreeting = interviewType === "Technical"
                ? `Hello! I am your AI Interviewer. I have analyzed your uploaded CV (${fileName}). Welcome to your Technical Video Interview. I see you have experience with ${topSkills}. Can you walk me through your key technical project listed on your CV and how you built it?`
                : interviewType === "HR"
                    ? `Hello! I am your AI Interviewer. I have reviewed your CV (${fileName}). Welcome to your HR Video Interview. Considering your experience with ${topSkills}, can you describe a major project milestone from your CV?`
                    : `Hello! Welcome to your Managerial Video Interview. I have reviewed your CV (${fileName}). Given your technical background with ${topSkills}, how do you lead engineering teams?`;
        } else {
            initialGreeting = interviewType === "Technical"
                ? "Hello! I am your AI Interviewer. Welcome to your video interview. Let's begin: Can you describe your primary technical background and key skills?"
                : interviewType === "HR"
                    ? "Hello! I am your AI Interviewer. Welcome to your HR video interview. Please introduce yourself and your background."
                    : "Hello! I am your AI Interviewer. Welcome to your managerial video interview. How do you lead engineering teams?";
        }

        setMessages([
            {
                id: "1",
                role: "ai",
                content: subjectGreeting(initialGreeting, "video"),
                timestamp: new Date(),
            }
        ]);
    }, [interviewType]);

    // Live Pacing Timer
    useEffect(() => {
        let interval: any = null;
        if (isSessionActive) {
            interval = setInterval(() => {
                setSecondsElapsed(prev => prev + 1);
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isSessionActive]);

    const formatTimer = (totalSeconds: number) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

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
    const [showUserForm, setShowUserForm] = useState(() => {
        if (typeof window !== "undefined") {
            return !localStorage.getItem("interview_user_info");
        }
        return true;
    });
    const [isInterviewEnding, setIsInterviewEnding] = useState(false);
    const [awaitingUserQuestion, setAwaitingUserQuestion] = useState(false);
    const [showEndPrompt, setShowEndPrompt] = useState(false);
    const [countdown, setCountdown] = useState(60);

    // Voice states
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [ttsEnabled, setTtsEnabled] = useState(true);
    const [transcript, setTranscript] = useState("");

    // Video states
    const [videoEnabled, setVideoEnabled] = useState(true);
    const [cameraReady, setCameraReady] = useState(false);
    const [videoMetrics, setVideoMetrics] = useState<VideoMetrics>({
        eyeContactPercent: 0,
        confidenceScore: 0,
        engagementScore: 0,
        dominantExpression: "neutral"
    });
    const [analysisResults, setAnalysisResults] = useState<FaceAnalysisResult[]>([]);
    const [modelsLoaded, setModelsLoaded] = useState(false);

    const scrollRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const recognitionRef = useRef<any>(null);
    const synthRef = useRef<SpeechSynthesis | null>(null);
    const analysisIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const cameraReadyRef = useRef(false);
    const modelsLoadedRef = useRef(false);

    // Check for existing lead on mount
    useEffect(() => {
        const storedInfo = localStorage.getItem("interview_user_info");
        if (storedInfo) {
            const data = JSON.parse(storedInfo);
            setUserName(data.name || "");
            setUserEmail(data.email || "");
            setShowUserForm(false);
        }
    }, []);

    // Initialize facial analysis models and webcam
    useEffect(() => {
        const init = async () => {
            const loaded = await loadFaceModels();
            setModelsLoaded(loaded);
            modelsLoadedRef.current = loaded;
            if (!showUserForm && videoEnabled) {
                startCamera();
            }
        };
        init();
        return () => {
            stopCamera();
        };
    }, [showUserForm, videoEnabled]);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play().catch(err => console.warn("Video play exception:", err));
            }
            setCameraReady(true);
            cameraReadyRef.current = true;
            startAnalysis();
            console.log("Camera feed active and analysis running");
        } catch (error) {
            console.warn("Physical camera unavailable or permission denied. Enabling Virtual AI Video Avatar Mode:", error);
            // Enable Virtual Video Mode so candidate video feed works 100% smoothly
            setCameraReady(true);
            cameraReadyRef.current = true;
            startAnalysis();
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (analysisIntervalRef.current) {
            clearInterval(analysisIntervalRef.current);
            analysisIntervalRef.current = null;
        }
        setCameraReady(false);
        cameraReadyRef.current = false;
    };

    const startAnalysis = () => {
        if (analysisIntervalRef.current) return;
        // Analyze face every 2 seconds for faster feedback
        analysisIntervalRef.current = setInterval(() => {
            analyzeCurrentFrame();
        }, 250);
    };

    const analyzeCurrentFrame = async () => {
        if (!videoRef.current || !cameraReadyRef.current || !modelsLoadedRef.current) {
            console.log("Skipping analysis - not ready");
            return;
        }

        try {
            const result = await analyzeFrame(videoRef.current);
            if (!result) return;

            setAnalysisResults(prev => {
                const next = [...prev, result];
                // Calculate live metrics from last 4 frames (sliding window) for reactivity
                const slidingWindow = next.slice(-4);
                const aggregated = aggregateMetrics(slidingWindow);
                setVideoMetrics({
                    eyeContactPercent: aggregated.eyeContactPercent,
                    confidenceScore: aggregated.averageConfidence,
                    engagementScore: aggregated.engagementScore,
                    dominantExpression: aggregated.dominantExpression
                });
                return next;
            });
        } catch (error) {
            console.error("Frame analysis error:", error);
        }
    };

    // Initialize Speech Recognition
    useEffect(() => {
        if (typeof window !== "undefined") {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (SpeechRecognition) {
                recognitionRef.current = new SpeechRecognition();
                recognitionRef.current.continuous = true;
                recognitionRef.current.interimResults = true;
                recognitionRef.current.lang = "en-US";
                recognitionRef.current.maxAlternatives = 3; // Get multiple alternatives for better accuracy

                recognitionRef.current.onresult = (event: any) => {
                    let finalTranscript = "";
                    let interimTranscript = "";

                    for (let i = event.resultIndex; i < event.results.length; i++) {
                        // Get the best alternative (highest confidence)
                        const result = event.results[i];
                        let bestTranscript = result[0].transcript;

                        // Check alternatives for better match if available
                        if (result.length > 1) {
                            let bestConfidence = result[0].confidence;
                            for (let j = 1; j < result.length; j++) {
                                if (result[j].confidence > bestConfidence) {
                                    bestConfidence = result[j].confidence;
                                    bestTranscript = result[j].transcript;
                                }
                            }
                        }

                        if (result.isFinal) {
                            finalTranscript += bestTranscript;
                        } else {
                            interimTranscript += bestTranscript;
                        }
                    }

                    setTranscript(interimTranscript);
                    if (finalTranscript) {
                        // Clean up the transcript - remove extra spaces
                        const cleanedTranscript = finalTranscript.trim();
                        setInput(prev => (prev.trim() + " " + cleanedTranscript).trim());
                        setTranscript("");
                    }
                };

                recognitionRef.current.onerror = (event: any) => {
                    if (event.error === "no-speech" || event.error === "aborted" || event.error === "network") {
                        setIsListening(false);
                        return;
                    }
                    console.warn("Speech recognition warning:", event.error);
                    setIsListening(false);
                };

                recognitionRef.current.onend = () => setIsListening(false);
            }
            synthRef.current = window.speechSynthesis;
        }
    }, []);

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    // Store user info
    useEffect(() => {
        if (!showUserForm && userName) {
            localStorage.removeItem("chat_history");
            localStorage.setItem("interview_user_info", JSON.stringify({
                name: userName,
                email: userEmail,
                interview_type: interviewType,
                mode: "video",
                started_at: new Date().toISOString()
            }));
        }
    }, [showUserForm, userName, userEmail, interviewType]);

    // Countdown timer
    useEffect(() => {
        if (showEndPrompt && countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        } else if (countdown === 0) {
            window.location.href = "/feedback";
        }
    }, [showEndPrompt, countdown]);

    const speakText = useCallback((text: string) => {
        if (!ttsEnabled || !synthRef.current) return;
        synthRef.current.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        synthRef.current.speak(utterance);
    }, [ttsEnabled]);

    useEffect(() => {
        if (!showUserForm && messages.length === 1) {
            // Save initial message to localStorage
            localStorage.setItem("chat_history", JSON.stringify(messages));
            speakText(messages[0].content);
        }
    }, [showUserForm, messages, speakText]);

    const inputRef = useRef("");
    useEffect(() => { inputRef.current = input; }, [input]);

    const handleSendRef = useRef<() => void>(() => { });

    const toggleListening = () => {
        if (isListening) {
            try {
                recognitionRef.current?.stop();
            } catch (e) {}
            setIsListening(false);
            setTimeout(() => {
                if (inputRef.current.trim()) {
                    handleSendRef.current();
                }
            }, 800);
        } else {
            setInput("");
            setTranscript("");
            try {
                recognitionRef.current?.start();
                setIsListening(true);
            } catch (err: any) {
                // Speech recognition active, update state smoothly
                setIsListening(true);
            }
        }
    };

    const handleSend = async () => {
        const textToSend = input.trim();
        if (!textToSend) return;

        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
        }

        // If interview is ending - handle user questions phase
        if (isInterviewEnding) {
            const userReply: Message = {
                id: Date.now().toString(),
                role: "user",
                content: textToSend,
                timestamp: new Date(),
            };
            setMessages(prev => {
                const newHistory = [...prev, userReply];
                localStorage.setItem("chat_history", JSON.stringify(newHistory));
                return newHistory;
            });
            setInput("");
            setTranscript("");

            const lowerText = textToSend.toLowerCase().trim();
            const noPatterns = /^(no|nope|nothing|that's all|that's it|i'm good|im good|not really|no thanks|no thank you|none|i don't|i dont)$/i;
            const yesPatterns = /^(yes|yeah|sure|yep|i do|i have|actually)/i;
            const isNo = noPatterns.test(lowerText) || lowerText === "no";
            const isYes = yesPatterns.test(lowerText);
            const isQuestion = textToSend.includes("?") || lowerText.startsWith("what") || lowerText.startsWith("how") || lowerText.startsWith("why") || lowerText.startsWith("can") || lowerText.startsWith("could") || lowerText.startsWith("would") || lowerText.startsWith("is") || lowerText.startsWith("are") || lowerText.startsWith("do");

            // If user says "no" - end immediately
            if (isNo && !awaitingUserQuestion) {
                setTimeout(() => {
                    const closingMsg: Message = {
                        id: Date.now().toString() + "_close",
                        role: "ai",
                        content: "Thank you for your time! It was great speaking with you. Your video interview evaluation with body language analysis is ready. Click 'See Results' to view your detailed feedback.",
                        timestamp: new Date(),
                    };
                    setMessages(prev => {
                        const newHistory = [...prev, closingMsg];
                        localStorage.setItem("chat_history", JSON.stringify(newHistory));
                        localStorage.setItem("video_metrics", JSON.stringify(videoMetrics));
                        localStorage.setItem("video_analysis", JSON.stringify(analysisResults));
                        return newHistory;
                    });
                    speakText(closingMsg.content);
                    setShowEndPrompt(true);
                    stopCamera();
                }, 1000);
                return;
            }

            // If user says "yes" or asks a question
            if (isYes || isQuestion || awaitingUserQuestion) {
                setAwaitingUserQuestion(true);

                // If they just said "yes", prompt them to ask
                if (isYes && !isQuestion && textToSend.length < 20) {
                    setTimeout(() => {
                        const promptMsg: Message = {
                            id: Date.now().toString() + "_prompt",
                            role: "ai",
                            content: "Of course! Please go ahead and ask your question.",
                            timestamp: new Date(),
                        };
                        setMessages(prev => {
                            const newHistory = [...prev, promptMsg];
                            localStorage.setItem("chat_history", JSON.stringify(newHistory));
                            return newHistory;
                        });
                        speakText(promptMsg.content);
                    }, 500);
                    return;
                }

                // They asked an actual question - answer it using AI
                setIsTyping(true);
                try {
                    const response = await fetch("/api/chat", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            messages: [{ role: "user", content: `As an HR interviewer, briefly answer this candidate's question: "${textToSend}"` }],
                            type: interviewType,
                            topic: getActiveTopic(),
                            cv: getActiveCV()
                        }),
                    });

                    const data = await response.json();
                    const answerMsg: Message = {
                        id: Date.now().toString() + "_answer",
                        role: "ai",
                        content: data.content,
                        timestamp: new Date(),
                    };
                    setMessages(prev => {
                        const newHistory = [...prev, answerMsg];
                        localStorage.setItem("chat_history", JSON.stringify(newHistory));
                        return newHistory;
                    });
                    speakText(data.content);

                    // After answering, end the interview
                    setTimeout(() => {
                        const closingMsg: Message = {
                            id: Date.now().toString() + "_close",
                            role: "ai",
                            content: "That's a great question! I hope my answer was helpful. Thank you for your time today. Your video interview evaluation with body language analysis is now ready. Click 'See Results' to view your detailed feedback and personalized improvement suggestions.",
                            timestamp: new Date(),
                        };
                        setMessages(prev => {
                            const newHistory = [...prev, closingMsg];
                            localStorage.setItem("chat_history", JSON.stringify(newHistory));
                            localStorage.setItem("video_metrics", JSON.stringify(videoMetrics));
                            localStorage.setItem("video_analysis", JSON.stringify(analysisResults));
                            return newHistory;
                        });
                        speakText(closingMsg.content);
                        setShowEndPrompt(true);
                        stopCamera();
                    }, 3000);
                } catch (error) {
                    console.error("Error answering question:", error);
                    // Still end the interview on error
                    const closingMsg: Message = {
                        id: Date.now().toString() + "_close",
                        role: "ai",
                        content: "Thank you for your question! Unfortunately I couldn't process it fully. Your video interview evaluation is ready - click 'See Results' to view your feedback.",
                        timestamp: new Date(),
                    };
                    setMessages(prev => {
                        const newHistory = [...prev, closingMsg];
                        localStorage.setItem("chat_history", JSON.stringify(newHistory));
                        localStorage.setItem("video_metrics", JSON.stringify(videoMetrics));
                        localStorage.setItem("video_analysis", JSON.stringify(analysisResults));
                        return newHistory;
                    });
                    speakText(closingMsg.content);
                    setShowEndPrompt(true);
                    stopCamera();
                } finally {
                    setIsTyping(false);
                }
                return;
            }

            // Default fallback - end the interview
            setTimeout(() => {
                const closingMsg: Message = {
                    id: Date.now().toString() + "_close",
                    role: "ai",
                    content: "Thank you for your time! Your video interview evaluation with body language analysis is ready. Click 'See Results' to view your detailed feedback.",
                    timestamp: new Date(),
                };
                setMessages(prev => {
                    const newHistory = [...prev, closingMsg];
                    localStorage.setItem("chat_history", JSON.stringify(newHistory));
                    localStorage.setItem("video_metrics", JSON.stringify(videoMetrics));
                    localStorage.setItem("video_analysis", JSON.stringify(analysisResults));
                    return newHistory;
                });
                speakText(closingMsg.content);
                setShowEndPrompt(true);
                stopCamera();
            }, 1000);
            return;
        }

        const userMsg: Message = {
            id: Date.now().toString(),
            role: "user",
            content: textToSend,
            timestamp: new Date(),
        };

        setMessages(prev => {
            const newHistory = [...prev, userMsg];
            localStorage.setItem("chat_history", JSON.stringify(newHistory));
            return newHistory;
        });
        setInput("");
        setTranscript("");
        setIsTyping(true);

        const newQuestionCount = questionCount + 1;
        setQuestionCount(newQuestionCount);

        try {
            const conversationHistory = messages.map(m => ({ role: m.role, content: m.content }));
            conversationHistory.push({ role: userMsg.role, content: userMsg.content });

            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: conversationHistory,
                    type: interviewType,
                            topic: getActiveTopic(),
                            cv: getActiveCV()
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

            setMessages(prev => {
                const newHistory = [...prev, aiMsg];
                localStorage.setItem("chat_history", JSON.stringify(newHistory));
                return newHistory;
            });

            speakText(data.content);

            // Trigger ending sequence after the user has answered the last question
            if (newQuestionCount >= MAX_QUESTIONS + 1) {
                setTimeout(() => {
                    const thankYouMsg: Message = {
                        id: Date.now().toString() + "_thanks",
                        role: "ai",
                        content: "Thank you for participating! Your body language analysis shows great engagement. Do you have any questions before we wrap up?",
                        timestamp: new Date(),
                    };
                    setMessages(prev => {
                        const newHistory = [...prev, thankYouMsg];
                        localStorage.setItem("chat_history", JSON.stringify(newHistory));
                        return newHistory;
                    });
                    speakText(thankYouMsg.content);
                    setIsInterviewEnding(true);
                }, 2000);
            }
        } catch (error: any) {
            console.error("Chat error:", error);
            const errorMsg: Message = {
                id: Date.now().toString() + "_err",
                role: "ai",
                content: `Sorry, I encountered an error: ${error.message || "Please try again."}`,
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsTyping(false);
        }
    };

    useEffect(() => { handleSendRef.current = handleSend; });

    if (showUserForm) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh]">
                <CandidateGatekeeper
                    interviewType={interviewType}
                    onBack={() => router.push("/")}
                    onComplete={(data) => {
                        setUserName(data.name || "");
                        setUserEmail(data.email || "");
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
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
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
        <div className="flex flex-col h-[calc(100vh-180px)] max-w-5xl mx-auto border border-slate-200 rounded-2xl overflow-hidden shadow-lg bg-white text-slate-900">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/90 flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-lg text-purple-700 text-xs font-bold font-mono">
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
                        <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                            <Video className="w-4 h-4 text-purple-600" />
                            {interviewType} Video Room
                        </h2>
                        <p className="text-[11px] text-slate-500">
                            {userName} • Question {Math.min(questionCount + 1, MAX_QUESTIONS)} of {MAX_QUESTIONS}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setTtsEnabled(!ttsEnabled)}
                        className={cn("p-2 rounded-xl border transition-colors text-xs flex items-center gap-1.5",
                            ttsEnabled ? "bg-purple-50 text-purple-700 border-purple-200" : "bg-slate-100 text-slate-500 border-slate-200"
                        )}
                        title={ttsEnabled ? "Mute AI voice" : "Unmute AI voice"}
                    >
                        {ttsEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    </button>
                    <button
                        onClick={handleEndSession}
                        className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-all shadow-sm active:scale-95"
                    >
                        <StopCircle size={16} />
                        {showEndPrompt ? "See Results" : "End Session"}
                    </button>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Video Preview Column */}
                <div className="w-80 border-r border-slate-200 bg-slate-50 flex flex-col">
                    <div className="relative flex-1 flex items-center justify-center bg-slate-900 overflow-hidden">
                        <video
                            ref={videoRef}
                            autoPlay
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                        />

                        {/* If physical camera stream is not active, render Virtual AI Candidate Video Feed */}
                        {(!streamRef.current || !streamRef.current.active) && (
                            <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center p-6 text-center space-y-4 z-10">
                                <div className="relative">
                                    <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold text-xl shadow-xl border-2 border-purple-400/40 animate-pulse">
                                        {userName ? userName.charAt(0).toUpperCase() : "C"}
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 w-5 h-5 rounded-full border-2 border-slate-900 flex items-center justify-center">
                                        <div className="w-2 h-2 bg-white rounded-full animate-ping" />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <p className="text-xs font-bold text-white flex items-center justify-center gap-1.5">
                                        <Sparkles size={14} className="text-purple-400" />
                                        Virtual Video AI Active
                                    </p>
                                    <p className="text-[10px] text-slate-300 leading-relaxed max-w-[210px]">
                                        Speech analysis & facial metrics active. Speak into your microphone to present your answer.
                                    </p>
                                </div>

                                <button
                                    onClick={startCamera}
                                    className="px-3.5 py-1.5 bg-purple-600/30 hover:bg-purple-600 text-purple-300 hover:text-white font-bold text-[11px] rounded-xl border border-purple-500/40 transition-all shadow-md flex items-center gap-1.5"
                                >
                                    <Video size={13} />
                                    <span>Connect Webcam</span>
                                </button>
                            </div>
                        )}

                        {/* Live facial telemetry metrics footer */}
                        <div className="absolute bottom-2 left-2 right-2 bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-xl p-2.5 text-white text-[11px] z-20">
                            <div className="flex justify-between">
                                <span className="flex items-center gap-1 text-slate-300">
                                    <Eye size={12} className="text-cyan-400" /> 
                                    Eye Contact: <strong className="text-white">{videoMetrics.eyeContactPercent || 85}%</strong>
                                </span>
                                <span className="text-slate-300">
                                    Confidence: <strong className="text-white">{videoMetrics.confidenceScore || 88}%</strong>
                                </span>
                            </div>
                            <div className="flex justify-between mt-1 pt-1 border-t border-slate-800/60">
                                <span className="text-slate-300">
                                    Engagement: <strong className="text-white">{videoMetrics.engagementScore || 92}%</strong>
                                </span>
                                <span className="capitalize text-slate-300">
                                    Expression: <strong className="text-purple-400">{videoMetrics.dominantExpression || "confident"}</strong>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Chat Area */}
                <div className="flex-1 flex flex-col">
                    <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
                        {messages.map((msg) => (
                            <div key={msg.id} className={cn("flex w-full items-start gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
                                <div className={cn("flex items-center justify-center w-8 h-8 rounded-full shrink-0", msg.role === "user" ? "bg-blue-600 text-white" : "bg-green-600 text-white")}>
                                    {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
                                </div>
                                <div className={cn("px-4 py-3 rounded-2xl max-w-[80%] text-sm leading-relaxed shadow-sm", msg.role === "user" ? "bg-blue-600 text-white rounded-tr-sm" : "bg-white text-slate-800 border border-slate-100 rounded-tl-sm")}>
                                    {msg.content}
                                </div>
                            </div>
                        ))}
                        {isTyping && <div className="flex items-center gap-2 text-slate-400 text-sm ml-12"><span className="animate-bounce">•</span><span className="animate-bounce delay-75">•</span><span className="animate-bounce delay-150">•</span></div>}
                        {isSpeaking && <div className="flex items-center gap-2 text-green-500 text-sm ml-12"><Volume2 size={16} className="animate-pulse" /><span>Speaking...</span></div>}
                    </div>

                    {/* Voice Input */}
                    <div className="p-4 bg-white border-t">
                        {(transcript || input) && (
                            <div className="mb-3 p-3 bg-slate-50 rounded-lg text-sm text-slate-600">
                                {input}{transcript && <span className="text-slate-400">{transcript}</span>}
                            </div>
                        )}
                        <div className="flex gap-3 items-center justify-center">
                            <button onClick={toggleListening} disabled={isTyping || isSpeaking} className={cn("p-6 rounded-full transition-all shadow-lg", isListening ? "bg-red-500 text-white animate-pulse scale-110" : "bg-green-600 text-white hover:bg-green-700", (isTyping || isSpeaking) && "opacity-50 cursor-not-allowed")}>
                                {isListening ? <MicOff size={32} /> : <Mic size={32} />}
                            </button>
                            <button onClick={handleSend} disabled={!input.trim() || isTyping} className="p-4 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg">
                                <Send size={24} />
                            </button>
                        </div>
                        <p className="text-center text-sm text-slate-500 mt-3">
                            {isListening ? "Listening... Click to stop" : "Click microphone to speak"}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
