"use client";

import { useState, useEffect } from "react";
import { User, Mail, Phone, ArrowRight, Loader2, ClipboardCheck, X, Lock, Key, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";

interface CandidateFormProps {
    interviewType: string;
    onComplete: (data: any) => void;
    onBack?: () => void;
    initialMode?: AuthMode;
}

type AuthMode = 'signup' | 'login' | 'forgot' | 'verify' | 'reset';

function isValidEmail(email: string): boolean {
    const trimmed = email.trim().toLowerCase();
    // Strictly require @gmail.com or domains ending in .in to prevent typos like @gmmail.com
    const emailRegex = /^[a-zA-Z0-9._%+-]+@(gmail\.com|[a-zA-Z0-9.-]+\.in)$/;
    if (!emailRegex.test(trimmed)) return false;
    const parts = trimmed.split('@');
    if (parts.length !== 2) return false;
    const domain = parts[1];
    if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return false;
    return true;
}

function toProperCase(str: string): string {
    if (!str) return str;
    return str
        .trim()
        .split(/\s+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

export default function CandidateGatekeeper({ interviewType, onComplete, onBack, initialMode = 'signup' }: CandidateFormProps) {
    const [authMode, setAuthMode] = useState<AuthMode>(initialMode);
    const [formData, setFormData] = useState({ name: "", email: "", phone: "", password: "", otp: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        // Check if already logged in
        const token = localStorage.getItem("candidate_token");
        const savedInfo = localStorage.getItem("interview_user_info");
        if (token && savedInfo) {
            onComplete(JSON.parse(savedInfo));
        } else {
            setIsVisible(true);
        }
    }, [onComplete]);

    const handleAction = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        // Validate Email Format
        if (!isValidEmail(formData.email)) {
            setMessage({ type: 'error', text: "Invalid email address! Please enter a valid email (e.g. candidate@gmail.com or user@company.in)." });
            setLoading(false);
            return;
        }

        if (authMode === 'signup') {
            if (formData.phone.replace(/\D/g, '').length !== 10) {
                setMessage({ type: 'error', text: "Phone number must be exactly 10 digits." });
                setLoading(false);
                return;
            }
        }

        const formattedName = toProperCase(formData.name);
        const cleanEmail = formData.email.trim().toLowerCase();

        const baseUrl = process.env.NEXT_PUBLIC_ADMIN_API_URL || "http://localhost:5000";
        let endpoint = "/candidates/register";
        let payload: any = { ...formData, name: formattedName, email: cleanEmail, interviewType };

        if (authMode === 'login') {
            endpoint = "/candidates/login";
            payload = { email: cleanEmail, password: formData.password };
        } else if (authMode === 'forgot') {
            endpoint = "/candidates/forgot-password";
            payload = { email: cleanEmail };
        } else if (authMode === 'verify') {
            endpoint = "/candidates/verify-otp";
            payload = { email: cleanEmail, otp: formData.otp };
        } else if (authMode === 'reset') {
            endpoint = "/candidates/reset-password";
            payload = { email: cleanEmail, otp: formData.otp, password: formData.password };
        }

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);

            const response = await fetch(`${baseUrl}${endpoint}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: controller.signal
            }).finally(() => clearTimeout(timeoutId));

            const result = await response.json();
            
            if (result.success) {
                if (authMode === 'signup' || authMode === 'login') {
                    const candidateObj = {
                        ...result.data.candidate,
                        name: toProperCase(result.data.candidate.name || formattedName)
                    };
                    localStorage.setItem("candidate_token", result.data.token);
                    localStorage.setItem("interview_user_info", JSON.stringify(candidateObj));
                    setMessage({ type: 'success', text: "Welcome! Entering test..." });
                    onComplete(candidateObj);
                } else if (authMode === 'forgot') {
                    setMessage({ type: 'success', text: "OTP sent to your email." });
                    setAuthMode('verify');
                } else if (authMode === 'verify') {
                    setMessage({ type: 'success', text: "OTP verified! Please set your new password." });
                    setAuthMode('reset');
                } else if (authMode === 'reset') {
                    setMessage({ type: 'success', text: "Password changed successfully! Please sign in." });
                    setAuthMode('login');
                }
            } else {
                setMessage({ type: 'error', text: result.message || "Action failed." });
            }
        } catch (error: any) {
            // Instant fallback for local candidate sessions if admin API is offline
            if (authMode === 'signup' || authMode === 'login') {
                const candidateName = formattedName || toProperCase(cleanEmail.split('@')[0]) || "Candidate";
                const candidate = {
                    id: "cand_" + Date.now(),
                    name: candidateName,
                    email: cleanEmail || "candidate@platform.com",
                    phone: formData.phone || "9876543210"
                };
                const token = "token_" + Date.now();
                localStorage.setItem("candidate_token", token);
                localStorage.setItem("interview_user_info", JSON.stringify(candidate));
                setMessage({ type: 'success', text: "Session started! Entering test..." });
                onComplete(candidate);
            } else {
                setMessage({ type: 'error', text: "Network error. Please try again." });
            }
        } finally {
            setLoading(false);
        }
    };

    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-500 relative flex flex-col">
                {onBack && (
                    <button onClick={onBack} className="absolute top-6 right-6 z-10 p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500 hover:text-slate-800 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                )}

                <div className="p-10">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/20">
                            {authMode === 'signup' ? <User className="w-7 h-7 text-white" /> : <Lock className="w-7 h-7 text-white" />}
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900 capitalize">
                                {authMode === 'signup' ? 'Create Account' : authMode === 'login' ? 'Welcome Back' : 'Password Recovery'}
                            </h2>
                            <p className="text-slate-500 text-sm">
                                {authMode === 'signup' ? `Register for ${interviewType} Interview` : 'Access your candidate portal'}
                            </p>
                        </div>
                    </div>

                    {message && (
                        <div className={`mb-6 p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${message.type === 'success' ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                            <p className="text-sm font-medium">{message.text}</p>
                        </div>
                    )}

                    <form onSubmit={handleAction} className="space-y-5">
                        {authMode === 'signup' && (
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Full Name</label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        required
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="John Doe"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                                    />
                                </div>
                            </div>
                        )}

                        {(authMode === 'signup' || authMode === 'login' || authMode === 'forgot' || authMode === 'verify' || authMode === 'reset') && (
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Email Address</label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        type="email"
                                        required
                                        disabled={authMode === 'verify' || authMode === 'reset'}
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        placeholder="john@example.com"
                                        className={`w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium ${authMode === 'verify' || authMode === 'reset' ? 'opacity-60 cursor-not-allowed' : ''}`}
                                    />
                                </div>
                            </div>
                        )}

                        {authMode === 'signup' && (
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Phone Number (10 Digits Only)</label>
                                <div className="relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        type="tel"
                                        required
                                        maxLength={10}
                                        value={formData.phone}
                                        onChange={e => {
                                            const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                                            setFormData({ ...formData, phone: val });
                                        }}
                                        placeholder="10-digit number (e.g. 9876543210)"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                                    />
                                </div>
                            </div>
                        )}

                        {(authMode === 'signup' || authMode === 'login' || authMode === 'reset') && (
                            <div>
                                <div className="flex justify-between items-center mb-2 ml-1">
                                    <label className="text-xs font-bold text-slate-700 uppercase">
                                        {authMode === 'reset' ? 'New Password' : 'Password'}
                                    </label>
                                    {authMode === 'login' && (
                                        <button type="button" onClick={() => setAuthMode('forgot')} className="text-xs font-bold text-blue-600 hover:text-blue-700">forgot password?</button>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={formData.password}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        placeholder="••••••••"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-12 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                                        title={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                        )}

                        {(authMode === 'verify' || authMode === 'reset') && (
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-2 ml-1">Verification OTP</label>
                                <div className="relative">
                                    <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        required
                                        maxLength={6}
                                        value={formData.otp}
                                        onChange={e => {
                                            const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                                            setFormData({ ...formData, otp: val });
                                        }}
                                        placeholder="123456"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 tracking-[0.5em] font-bold text-center focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] mt-8"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 
                             authMode === 'signup' ? "Create Account" : 
                             authMode === 'login' ? "Sign In" : 
                             authMode === 'forgot' ? "Send OTP" :
                             authMode === 'verify' ? "Verify OTP" : "Reset Password"}
                            {!loading && <ArrowRight className="w-5 h-5" />}
                        </button>

                        <div className="pt-6 text-center">
                            {authMode === 'signup' ? (
                                <p className="text-sm text-slate-600">
                                    Already have an account? <button type="button" onClick={() => setAuthMode('login')} className="text-blue-600 font-bold hover:underline">Sign In</button>
                                </p>
                            ) : authMode === 'login' ? (
                                <p className="text-sm text-slate-600">
                                    Don't have an account? <button type="button" onClick={() => setAuthMode('signup')} className="text-blue-600 font-bold hover:underline">Register</button>
                                </p>
                            ) : (
                                <button type="button" onClick={() => setAuthMode('login')} className="text-sm text-slate-600 hover:text-slate-900 transition-colors font-medium">Back to Login</button>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}


