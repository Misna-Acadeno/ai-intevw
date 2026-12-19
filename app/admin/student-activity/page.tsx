"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
    Users, Clock, FileText, CheckCircle2, ChevronRight,
    ArrowLeft, Search, Filter, Shield, Brain, Sparkles, MessageSquare, AlertCircle,
    Download, RefreshCw, LogOut, Video, Mic, LayoutDashboard
} from "lucide-react";

interface LogDetail {
    id: string;
    timestamp: string;
    date?: string;
    score?: number;
    type?: string;
    user_info?: {
        name: string;
        email: string;
        phone?: string;
        interview_type?: string;
        mode?: string;
    };
    session_telemetry?: {
        duration_seconds: number;
        formatted_duration: string;
        total_questions_answered: number;
        max_questions: number;
        mode: string;
    };
    evaluation?: {
        overall_score: number;
        general_feedback?: string;
        strengths?: string[];
        areas_for_improvement?: string[];
    };
    chat_history?: Array<{
        role: string;
        content: string;
    }>;
}

export default function AdminStudentActivityPage() {
    const router = useRouter();
    const [logs, setLogs] = useState<LogDetail[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [selectedLog, setSelectedLog] = useState<LogDetail | null>(null);
    const [fetchingDetail, setFetchingDetail] = useState(false);

    useEffect(() => {
        // Strict Admin Token Guard
        if (typeof window !== "undefined") {
            const token = localStorage.getItem("admin_token");
            if (!token) {
                router.replace("/admin/login");
                return;
            }
        }

        fetchLogs();
    }, []);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/interviews");
            if (res.ok) {
                const data = await res.json();
                const items: LogDetail[] = data.interviews || [];
                setLogs(items);
                if (items.length > 0) {
                    setSelectedLog(items[0]);
                }
            } else {
                // Fallback to /api/history
                const resHist = await fetch("/api/history");
                if (resHist.ok) {
                    const histData = await resHist.json();
                    setLogs(histData);
                }
            }
        } catch (err) {
            console.error("Error fetching logs:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectLog = async (item: LogDetail) => {
        setSelectedLog(item);
        if (!item.chat_history || item.chat_history.length === 0) {
            setFetchingDetail(true);
            try {
                const res = await fetch(`/api/history/${item.id}`);
                if (res.ok) {
                    const fullData = await res.json();
                    setSelectedLog(fullData);
                }
            } catch (err) {
                console.error("Failed to load full detail:", err);
            } finally {
                setFetchingDetail(false);
            }
        }
    };

    const filteredLogs = logs.filter(log => 
        log.user_info?.name?.toLowerCase().includes(search.toLowerCase()) ||
        log.user_info?.email?.toLowerCase().includes(search.toLowerCase()) ||
        log.user_info?.phone?.includes(search) ||
        (log.type || log.user_info?.interview_type || "Technical").toLowerCase().includes(search.toLowerCase())
    );

    const exportToCSV = () => {
        if (!logs.length) return;
        const headers = ["Student Name", "Email", "Phone", "Interview Type", "Mode", "Date", "Duration", "Questions Answered", "AI Score"];
        const rows = logs.map(l => [
            `"${l.user_info?.name || 'Candidate'}"`,
            `"${l.user_info?.email || 'N/A'}"`,
            `"${l.user_info?.phone || 'N/A'}"`,
            `"${l.type || l.user_info?.interview_type || 'Technical'}"`,
            `"${l.session_telemetry?.mode || l.user_info?.mode || 'Video/Voice'}"`,
            `"${l.date || l.timestamp || ''}"`,
            `"${l.session_telemetry?.formatted_duration || 'N/A'}"`,
            `"${l.session_telemetry?.total_questions_answered || 0}"`,
            `"${l.evaluation?.overall_score || l.score || 0}%"`
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Student_Interview_Telemetry_Report_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900 p-6 sm:p-10 font-sans">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Admin Header Navigation Bar */}
                <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <Link href="/admin" className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors">
                                <ArrowLeft size={18} />
                            </Link>
                            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                                <Shield className="text-blue-600 w-6 h-6" />
                                Student Video & Voice Interview Telemetry Oversight
                            </h1>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 pl-11 font-medium">
                            Admin Portal • Monitor student interview video sessions, questions asked, student replies, and evaluation scores.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={exportToCSV}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
                        >
                            <Download size={14} />
                            Export Telemetry CSV
                        </button>
                        <Link
                            href="/admin"
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                        >
                            <LayoutDashboard size={14} />
                            Admin Console
                        </Link>
                    </div>
                </div>

                {/* Main Content Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Log List Column */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                <Users size={16} className="text-blue-600" />
                                Student Sessions ({filteredLogs.length})
                            </h2>
                            <button onClick={fetchLogs} className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 transition-colors">
                                <RefreshCw size={14} className={loading ? "animate-spin text-blue-600" : ""} />
                            </button>
                        </div>

                        {/* Search Input Bar */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by student name, email, or phone..."
                                className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600/20"
                            />
                        </div>

                        {loading ? (
                            <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-slate-500 text-xs font-medium">
                                Loading student interview records...
                            </div>
                        ) : filteredLogs.length === 0 ? (
                            <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-slate-500 text-xs space-y-2">
                                <AlertCircle size={24} className="mx-auto text-slate-400" />
                                <p>No student interview activity logs found.</p>
                            </div>
                        ) : (
                            <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
                                {filteredLogs.map((item) => {
                                    const score = item.evaluation?.overall_score || item.score || 0;
                                    return (
                                        <div
                                            key={item.id}
                                            onClick={() => handleSelectLog(item)}
                                            className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                                                selectedLog?.id === item.id 
                                                    ? "bg-blue-50 border-blue-500 ring-2 ring-blue-500/20 shadow-sm" 
                                                    : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <h3 className="text-xs font-bold text-slate-900 line-clamp-1">{item.user_info?.name || "Candidate Student"}</h3>
                                                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                                                    score >= 80 ? "bg-emerald-100 text-emerald-800 border-emerald-200" :
                                                    score >= 60 ? "bg-amber-100 text-amber-800 border-amber-200" : "bg-red-100 text-red-800 border-red-200"
                                                }`}>
                                                    {score}% Score
                                                </span>
                                            </div>

                                            <div className="text-[11px] text-slate-500 font-medium space-y-0.5">
                                                <p className="truncate">{item.user_info?.email || "No email"}</p>
                                                {item.user_info?.phone && <p>📞 {item.user_info.phone}</p>}
                                            </div>

                                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-500 font-medium">
                                                <span className="flex items-center gap-1">
                                                    <Clock size={12} className="text-blue-600" />
                                                    {item.session_telemetry?.formatted_duration || "Completed"}
                                                </span>
                                                <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                                    {item.type || item.user_info?.interview_type || "Technical"}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Detailed Activity Inspector Column */}
                    <div className="lg:col-span-2">
                        {selectedLog ? (
                            <div className="bg-white border border-slate-200 p-6 md:p-8 rounded-2xl space-y-6 shadow-md">
                                {/* Selected Student Header */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-5 gap-3">
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900">{selectedLog.user_info?.name || "Student Activity Log"}</h2>
                                        <div className="flex items-center gap-3 text-xs text-slate-500 font-medium mt-1">
                                            <span>📧 {selectedLog.user_info?.email || "N/A"}</span>
                                            {selectedLog.user_info?.phone && <span>📞 {selectedLog.user_info.phone}</span>}
                                            <span>📅 {selectedLog.date || selectedLog.timestamp || "Recent"}</span>
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl text-right">
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">AI Evaluation Score</span>
                                        <span className="text-2xl font-black text-emerald-600">
                                            {selectedLog.evaluation?.overall_score || selectedLog.score || 0}%
                                        </span>
                                    </div>
                                </div>

                                {/* Telemetry Metrics Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-1">
                                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Interview Duration</span>
                                        <div className="flex items-center gap-2">
                                            <Clock size={16} className="text-blue-600" />
                                            <span className="text-base font-bold text-slate-900">
                                                {selectedLog.session_telemetry?.formatted_duration || "Completed"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-1">
                                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Questions Answered</span>
                                        <div className="flex items-center gap-2">
                                            <FileText size={16} className="text-blue-600" />
                                            <span className="text-base font-bold text-slate-900">
                                                {selectedLog.session_telemetry?.total_questions_answered || selectedLog.chat_history?.filter(c => c.role === 'user').length || 0} Questions
                                            </span>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-1">
                                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Interview Format</span>
                                        <div className="flex items-center gap-2">
                                            {selectedLog.session_telemetry?.mode === "video" ? (
                                                <Video size={16} className="text-blue-600" />
                                            ) : (
                                                <Mic size={16} className="text-blue-600" />
                                            )}
                                            <span className="text-base font-bold text-slate-900 capitalize">
                                                {selectedLog.session_telemetry?.mode || selectedLog.user_info?.mode || "Video / Voice"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* General Evaluation Feedback */}
                                {selectedLog.evaluation?.general_feedback && (
                                    <div className="bg-blue-50/60 border border-blue-200 p-5 rounded-xl space-y-2">
                                        <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-2">
                                            <Sparkles size={14} className="text-blue-600" />
                                            AI Evaluator Summary & Detailed Feedback
                                        </h4>
                                        <p className="text-xs text-slate-800 leading-relaxed font-medium">
                                            {selectedLog.evaluation.general_feedback}
                                        </p>
                                    </div>
                                )}

                                {/* Question & Answer Transcript Inspector */}
                                <div className="space-y-4">
                                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                                        <MessageSquare size={16} className="text-blue-600" />
                                        Complete Video / Voice Interview Transcript ({selectedLog.chat_history?.length || 0} Entries)
                                    </h4>

                                    {fetchingDetail ? (
                                        <div className="p-8 text-center text-slate-500 text-xs font-medium">
                                            Loading full transcript & video telemetry...
                                        </div>
                                    ) : selectedLog.chat_history && selectedLog.chat_history.length > 0 ? (
                                        <div className="space-y-3.5 max-h-96 overflow-y-auto pr-2">
                                            {selectedLog.chat_history.map((msg, idx) => (
                                                <div 
                                                    key={idx} 
                                                    className={`p-4 rounded-xl text-xs space-y-1 border ${
                                                        msg.role === "user" 
                                                            ? "bg-blue-50/80 border-blue-200 text-slate-900 ml-4 shadow-2xs" 
                                                            : "bg-slate-50 border-slate-200 text-slate-800 mr-4"
                                                    }`}
                                                >
                                                    <span className={`font-extrabold text-[10px] uppercase tracking-wider block ${
                                                        msg.role === "user" ? "text-blue-700" : "text-slate-500"
                                                    }`}>
                                                        {msg.role === "user" ? "💬 Student Answer / Reply" : "🤖 AI Interviewer Question Asked"}
                                                    </span>
                                                    <p className="leading-relaxed font-medium">{msg.content}</p>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-500 text-xs">
                                            No detailed chat transcript stored for this session.
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white border border-slate-200 p-12 rounded-2xl text-center text-slate-500 space-y-3 shadow-xs">
                                <FileText size={32} className="mx-auto text-slate-400" />
                                <p className="text-sm font-semibold text-slate-800">Select a student interview log from the list to view full telemetry, video details, questions, and replies.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
