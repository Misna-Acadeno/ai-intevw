"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
    FileText, ArrowLeft, Sparkles, CheckCircle2, Shield, Award, 
    Save, Download, Check, AlertCircle, RefreshCw, Eye, LayoutDashboard, History, Edit3, Plus, Trash2, Briefcase, Mail
} from "lucide-react";
import { getStoredCV, saveCV, CandidateCV, CandidateCustomSection } from "@/lib/cv-parser";

export interface EducationItem {
    id: string;
    institution: string;
    degree: string;
    years: string;
    details: string;
}

export interface ExperienceItem {
    id: string;
    company: string;
    role: string;
    duration: string;
    details: string;
}

export interface ProjectItem {
    id: string;
    title: string;
    technologies: string;
    details: string;
}

function toProperCase(str: string): string {
    if (!str) return str;
    const minorWords = new Set(["and", "or", "of", "in", "on", "at", "to", "for", "with", "a", "an", "the", "&"]);
    return str
        .trim()
        .split(/\s+/)
        .map((word, idx) => {
            if (!word) return word;
            const lower = word.toLowerCase();
            if (idx > 0 && minorWords.has(lower)) return lower;
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .join(" ");
}

export default function ResumePage() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<"view" | "build">("view");
    const [cv, setCv] = useState<CandidateCV | null>(null);
    const [savedNotice, setSavedNotice] = useState(false);

    // Resume Personal Contact Form State
    const [fullName, setFullName] = useState("Candidate Name");
    const [email, setEmail] = useState("candidate@platform.com");
    const [phone, setPhone] = useState("1234567890");
    const [jobTitle, setJobTitle] = useState("Professional Accountant");
    const [location, setLocation] = useState("123 Anywhere St., Any City");
    const [summary, setSummary] = useState(
        "Dedicated and details-oriented professional with a strong foundation in financial accounting, auditing, data analysis, and software systems. Proven track record of delivering accurate reports and solving complex technical challenges."
    );
    const [skills, setSkills] = useState(
        "Auditing, Financial Accounting, Financial Reporting, Python, Data Analytics, Excel, PowerBI, Team Leadership"
    );

    // Structured Education Entries
    const [educationList, setEducationList] = useState<EducationItem[]>([
        {
            id: "edu_1",
            institution: "Borcelle University",
            degree: "Bachelor of Science in Accounting & Finance",
            years: "2026 - 2030",
            details: "Graduated with Honors. Coursework: Advanced Financial Audit, Managerial Economics, Corporate Finance."
        }
    ]);

    // Structured Work Experience Entries
    const [experienceList, setExperienceList] = useState<ExperienceItem[]>([
        {
            id: "exp_1",
            company: "Salford & Co.",
            role: "Senior Accountant",
            duration: "2033 - 2035",
            details: "• Managed comprehensive financial auditing, tax reporting, and client ledger reconciliations.\n• Automated weekly revenue reporting pipelines, saving 12 hours of manual entry each month."
        },
        {
            id: "exp_2",
            company: "Salford & Co.",
            role: "Financial Accountant",
            duration: "2030 - 2033",
            details: "• Analyzed quarterly balance sheets and prepared executive compliance presentations."
        }
    ]);

    // Structured Key Projects Entries
    const [projectList, setProjectList] = useState<ProjectItem[]>([
        {
            id: "proj_1",
            title: "Financial Analytics Dashboard",
            technologies: "Excel & PowerBI",
            details: "• Developed interactive dashboards tracking revenue trends, cash flows, and operating expenses across 5 business units."
        }
    ]);

    // Dynamic Custom Sections State
    const [customSections, setCustomSections] = useState<CandidateCustomSection[]>([]);

    useEffect(() => {
        const activeCv = getStoredCV();

        if (typeof window !== "undefined") {
            const storedUser = localStorage.getItem("interview_user_info");
            if (storedUser) {
                try {
                    const u = JSON.parse(storedUser);
                    if (u.name) {
                        setFullName(toProperCase(u.name));
                    }
                    if (u.email) setEmail(u.email);
                    if (u.phone) {
                        const digits = u.phone.replace(/\D/g, '').slice(0, 10);
                        if (digits) setPhone(digits);
                    }
                } catch (e) {}
            }
        }

        if (activeCv) {
            setCv(activeCv);
            const validSkills = (activeCv.summary?.skills || []).filter((s: string) => 
                !["Technical Communication", "Problem Solving", "Software Development", "Technical"].includes(s)
            );
            
            if (activeCv.summary?.roles?.[0]) {
                setJobTitle(toProperCase(activeCv.summary.roles[0]));
            }
            
            if (validSkills.length > 0) {
                setSkills(validSkills.join(", "));
            }

            if (activeCv.customSections && Array.isArray(activeCv.customSections)) {
                setCustomSections(activeCv.customSections);
            }
        }
    }, []);

    // Calculate Dynamic ATS Compatibility Score
    const calculateATSScore = () => {
        let score = 50;
        if (fullName.trim().length > 3) score += 5;
        if (email.includes("@")) score += 5;
        if (phone.replace(/\D/g, '').length === 10) score += 10;
        if (jobTitle.trim().length > 3) score += 5;
        if (summary.trim().length > 50) score += 10;

        const skillCount = skills.split(",").filter(s => s.trim().length > 0).length;
        if (skillCount >= 6) score += 10;

        if (experienceList.length > 0) score += 5;
        if (educationList.length > 0) score += 5;
        if (customSections.length > 0) score += 4;

        return Math.min(score, 98);
    };

    const atsScore = calculateATSScore();

    // Handlers for Education
    const addEducation = () => {
        setEducationList(prev => [
            ...prev,
            { id: "edu_" + Date.now(), institution: "", degree: "", years: "", details: "" }
        ]);
    };
    const updateEducation = (id: string, field: keyof EducationItem, value: string) => {
        setEducationList(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
    };
    const removeEducation = (id: string) => {
        setEducationList(prev => prev.filter(item => item.id !== id));
    };

    // Handlers for Work Experience
    const addExperience = () => {
        setExperienceList(prev => [
            ...prev,
            { id: "exp_" + Date.now(), company: "", role: "", duration: "", details: "" }
        ]);
    };
    const updateExperience = (id: string, field: keyof ExperienceItem, value: string) => {
        setExperienceList(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
    };
    const removeExperience = (id: string) => {
        setExperienceList(prev => prev.filter(item => item.id !== id));
    };

    // Handlers for Projects
    const addProject = () => {
        setProjectList(prev => [
            ...prev,
            { id: "proj_" + Date.now(), title: "", technologies: "", details: "" }
        ]);
    };
    const updateProject = (id: string, field: keyof ProjectItem, value: string) => {
        setProjectList(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
    };
    const removeProject = (id: string) => {
        setProjectList(prev => prev.filter(item => item.id !== id));
    };

    // Handlers for Custom Sections
    const addCustomSection = () => {
        setCustomSections(prev => [
            ...prev,
            { id: "cs_" + Date.now(), title: "CERTIFICATIONS & AWARDS", content: "• Certified Public Accountant (CPA) - 2031\n• Advanced Data Analytics Certification - 2032" }
        ]);
    };
    const updateCustomSection = (id: string, field: 'title' | 'content', value: string) => {
        setCustomSections(prev => prev.map(sec => sec.id === id ? { ...sec, [field]: value } : sec));
    };
    const removeCustomSection = (id: string) => {
        setCustomSections(prev => prev.filter(sec => sec.id !== id));
    };

    const formattedExperienceText = experienceList
        .map(exp => `${exp.company} | ${exp.duration}\n${exp.role}\n${exp.details}`)
        .join("\n\n");

    const formattedEducationText = educationList
        .map(edu => `${edu.institution} | ${edu.years}\n${edu.degree}\n${edu.details}`)
        .join("\n\n");

    const formattedProjectsText = projectList
        .map(proj => `${proj.title} (${proj.technologies})\n${proj.details}`)
        .join("\n\n");

    const handleDownloadText = () => {
        let customText = "";
        customSections.forEach(sec => {
            customText += `\n\n${sec.title.toUpperCase()}:\n${"-".repeat(sec.title.length + 1)}\n${sec.content}`;
        });

        const rawResumeContent = `
====================================================
${fullName.toUpperCase()} - ${jobTitle.toUpperCase()}
====================================================
Email: ${email} | Phone: ${phone} | Location: ${location}

ABOUT ME:
---------
${summary}

EDUCATION:
----------
${formattedEducationText}

WORK EXPERIENCE:
----------------
${formattedExperienceText}

KEY PROJECTS:
-------------
${formattedProjectsText}

SKILLS:
-------
${skills}${customText}
        `.trim();

        const element = document.createElement("a");
        const file = new Blob([rawResumeContent], { type: "text/plain" });
        element.href = URL.createObjectURL(file);
        element.download = `${fullName.replace(/\s+/g, "_")}_Resume.txt`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    const handlePrintPDF = () => {
        window.print();
    };

    const handleSaveResume = () => {
        // Validate inputs before saving
        // Strictly require @gmail.com or domains ending in .in to prevent typos like @gmmail.com
        const emailRegex = /^[a-zA-Z0-9._%+-]+@(gmail\.com|[a-zA-Z0-9.-]+\.in)$/i;
        if (!emailRegex.test(email.trim())) {
            alert("Invalid email format! Please use a valid email (e.g. exactly @gmail.com or ending in .in)");
            return;
        }
        if (phone.replace(/\D/g, '').length !== 10) {
            alert("Phone number must be exactly 10 digits.");
            return;
        }

        // Auto-correct casing for proper names, titles, and institutions
        const cleanFullName = toProperCase(fullName);
        const cleanJobTitle = toProperCase(jobTitle);
        const cleanLocation = toProperCase(location);

        const cleanEduList = educationList.map(item => ({
            ...item,
            institution: toProperCase(item.institution),
            degree: toProperCase(item.degree)
        }));

        const cleanExpList = experienceList.map(item => ({
            ...item,
            company: toProperCase(item.company),
            role: toProperCase(item.role)
        }));

        const cleanProjList = projectList.map(item => ({
            ...item,
            title: toProperCase(item.title)
        }));

        const cleanCustomSections = customSections.map(item => ({
            ...item,
            title: item.title.toUpperCase()
        }));

        // Apply proper case back to state
        setFullName(cleanFullName);
        setJobTitle(cleanJobTitle);
        setLocation(cleanLocation);
        setEducationList(cleanEduList);
        setExperienceList(cleanExpList);
        setProjectList(cleanProjList);
        setCustomSections(cleanCustomSections);

        const skillArray = skills.split(",").map(s => s.trim()).filter(Boolean);
        const rawResumeContent = `
FULL NAME: ${cleanFullName}
TITLE: ${cleanJobTitle}
CONTACT: ${email} | ${phone} | ${cleanLocation}

SUMMARY:
${summary}

SKILLS:
${skills}

EXPERIENCE:
${cleanExpList.map(exp => `${exp.company} | ${exp.duration}\n${exp.role}\n${exp.details}`).join("\n\n")}

EDUCATION:
${cleanEduList.map(edu => `${edu.institution} | ${edu.years}\n${edu.degree}\n${edu.details}`).join("\n\n")}

PROJECTS:
${cleanProjList.map(proj => `${proj.title} (${proj.technologies})\n${proj.details}`).join("\n\n")}
        `.trim();

        const updatedCv: CandidateCV = {
            fileName: `${cleanFullName.replace(/\s+/g, "_")}_Resume.pdf`,
            fileSize: rawResumeContent.length + " bytes",
            uploadDate: new Date().toLocaleDateString(),
            rawText: rawResumeContent,
            customSections: cleanCustomSections,
            summary: {
                skills: skillArray,
                experienceYears: cleanExpList.length > 0 ? 2 : 0,
                education: cleanEduList.map(e => `${e.institution} - ${e.degree}`).join(", "),
                roles: [cleanJobTitle]
            }
        };

        saveCV(updatedCv);
        setCv(updatedCv);
        setSavedNotice(true);
        setActiveTab("view");
        setTimeout(() => setSavedNotice(false), 3000);
    };

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900 flex font-sans">
            {/* Left Sidebar Navigation */}
            <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col justify-between hidden md:flex shrink-0 print:hidden shadow-sm">
                <div className="space-y-8">
                    {/* Brand Logo */}
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-blue-600/30">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-bold text-lg text-slate-900 tracking-tight">AI Interview</span>
                    </div>

                    {/* Navigation Items */}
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
                            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all"
                        >
                            <Briefcase size={18} />
                            Interview Practice Area
                        </Link>
                        <Link
                            href="/history"
                            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all"
                        >
                            <History size={18} />
                            History
                        </Link>
                        <Link
                            href="/resume"
                            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold bg-blue-50 text-blue-700 border border-blue-200 shadow-xs transition-all"
                        >
                            <FileText size={18} />
                            Resume & ATS Builder
                        </Link>
                    </nav>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
                    <span className="text-[11px] text-slate-500 font-medium">Active Resume Status</span>
                    <p className="text-xs font-bold text-slate-900 truncate">{cv ? cv.fileName : `${fullName.replace(/\s+/g, "_")}_Resume.pdf`}</p>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full inline-block font-bold border border-emerald-300">
                        AI Tailoring Sync Active
                    </span>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
                {/* Header Bar */}
                <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-30 print:hidden shadow-xs">
                    <div className="flex items-center gap-3">
                        <Link href="/candidate/dashboard" className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors">
                            <ArrowLeft size={18} />
                        </Link>
                        <div>
                            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <FileText className="text-blue-600 w-5 h-5" />
                                Student Resume Builder Workspace
                            </h1>
                            <p className="text-[11px] text-slate-500">Structured sections for College, Years, Experience, Company & Custom Sections.</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleDownloadText}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                        >
                            <Download size={14} />
                            Download .TXT
                        </button>
                        <button
                            onClick={handlePrintPDF}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-md shadow-blue-600/20"
                        >
                            <FileText size={14} />
                            Save as PDF
                        </button>
                    </div>
                </header>

                <main className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
                    {savedNotice && (
                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-3 shadow-sm print:hidden">
                            <CheckCircle2 size={18} className="text-emerald-600" />
                            <span>Resume saved! Active profile synced for AI interviews.</span>
                        </div>
                    )}

                    {/* Sub-Tabs: View Resume vs Build / Edit Resume */}
                    <div className="flex items-center gap-3 bg-slate-200/80 p-1.5 rounded-2xl border border-slate-300 w-fit print:hidden">
                        <button
                            onClick={() => setActiveTab("view")}
                            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all ${
                                activeTab === "view"
                                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                                    : "text-slate-700 hover:text-slate-900 hover:bg-slate-300/50"
                            }`}
                        >
                            <Eye size={16} />
                            View Resume & ATS Analyzer
                        </button>
                        <button
                            onClick={() => setActiveTab("build")}
                            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all ${
                                activeTab === "build"
                                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                                    : "text-slate-700 hover:text-slate-900 hover:bg-slate-300/50"
                            }`}
                        >
                            <Edit3 size={16} />
                            Build / Edit Resume
                        </button>
                    </div>

                    {/* TAB 1: VIEW RESUME & ATS ANALYZER */}
                    {activeTab === "view" && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Document Preview Card (Formatted reference template) */}
                            <div className="lg:col-span-2 bg-white border border-slate-200 p-8 md:p-12 rounded-2xl space-y-6 shadow-xl print:shadow-none print:border-none print:p-0">
                                {cv?.fileDataUrl ? (
                                    <div className="space-y-4 print:hidden">
                                        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-purple-100 text-purple-700 rounded-xl flex items-center justify-center border border-purple-200">
                                                    <FileText size={20} />
                                                </div>
                                                <div>
                                                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                                                        {cv.fileName}
                                                        <CheckCircle2 size={14} className="text-emerald-600" />
                                                    </h2>
                                                    <p className="text-xs text-slate-500">
                                                        Uploaded {cv.uploadDate} • {cv.fileSize}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-bold border border-emerald-300">
                                                Active Profile
                                            </span>
                                        </div>

                                        <div className="w-full h-[600px] bg-slate-50 border border-slate-200 rounded-xl overflow-hidden shadow-inner relative">
                                            <iframe 
                                                src={cv.fileDataUrl} 
                                                className="w-full h-full border-0" 
                                                title={cv.fileName}
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div id="printable-resume-template" className="font-sans text-slate-900 space-y-6">
                                        {/* HEADER SECTION */}
                                        <div className="text-center space-y-1.5 pb-2">
                                            <h1 className="text-3xl sm:text-4xl font-black tracking-wider text-slate-900 uppercase">
                                                {fullName || "SEBASTIAN BENNETT"}
                                            </h1>
                                            <p className="text-base font-bold text-slate-700 tracking-medium">
                                                {jobTitle || "Professional Title"}
                                            </p>
                                            <div className="flex flex-wrap justify-center items-center gap-4 text-xs text-slate-600 font-semibold pt-1">
                                                {phone && <span>📞 +91 {phone}</span>}
                                                {email && <span>✉️ {email}</span>}
                                                {location && <span>📍 {location}</span>}
                                            </div>
                                        </div>

                                        <hr className="border-t-2 border-slate-900 my-4" />

                                        {/* ABOUT ME SECTION */}
                                        {summary && (
                                            <div className="space-y-2">
                                                <h2 className="text-sm font-extrabold tracking-widest text-slate-900 uppercase">
                                                    ABOUT ME
                                                </h2>
                                                <hr className="border-t border-slate-400 my-1" />
                                                <p className="text-xs text-slate-700 leading-relaxed text-justify font-normal">{summary}</p>
                                            </div>
                                        )}

                                        {/* EDUCATION SECTION */}
                                        {educationList.length > 0 && (
                                            <div className="space-y-3">
                                                <h2 className="text-sm font-extrabold tracking-widest text-slate-900 uppercase">
                                                    EDUCATION
                                                </h2>
                                                <hr className="border-t border-slate-400 my-1" />
                                                <div className="space-y-3">
                                                    {educationList.map((edu) => (
                                                        <div key={edu.id} className="space-y-0.5">
                                                            <div className="flex justify-between items-baseline font-bold text-xs text-slate-900">
                                                                <span>{edu.institution}{edu.degree ? ` | ${edu.degree}` : ''}</span>
                                                                <span className="text-slate-600 font-semibold">{edu.years}</span>
                                                            </div>
                                                            {edu.details && (
                                                                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{edu.details}</p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* WORK EXPERIENCE SECTION */}
                                        {experienceList.length > 0 && (
                                            <div className="space-y-3">
                                                <h2 className="text-sm font-extrabold tracking-widest text-slate-900 uppercase">
                                                    WORK EXPERIENCE
                                                </h2>
                                                <hr className="border-t border-slate-400 my-1" />
                                                <div className="space-y-3">
                                                    {experienceList.map((exp) => (
                                                        <div key={exp.id} className="space-y-0.5">
                                                            <div className="flex justify-between items-baseline font-bold text-xs text-slate-900">
                                                                <span>{exp.company}{exp.role ? ` — ${exp.role}` : ''}</span>
                                                                <span className="text-slate-600 font-semibold">{exp.duration}</span>
                                                            </div>
                                                            {exp.details && (
                                                                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{exp.details}</p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* KEY PROJECTS SECTION */}
                                        {projectList.length > 0 && (
                                            <div className="space-y-3">
                                                <h2 className="text-sm font-extrabold tracking-widest text-slate-900 uppercase">
                                                    KEY PROJECTS
                                                </h2>
                                                <hr className="border-t border-slate-400 my-1" />
                                                <div className="space-y-3">
                                                    {projectList.map((proj) => (
                                                        <div key={proj.id} className="space-y-0.5">
                                                            <div className="font-bold text-xs text-slate-900">
                                                                <span>{proj.title}</span>
                                                                {proj.technologies && <span className="font-semibold text-slate-600 text-[11px]"> ({proj.technologies})</span>}
                                                            </div>
                                                            {proj.details && (
                                                                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{proj.details}</p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* SKILLS SECTION */}
                                        {skills && (
                                            <div className="space-y-2">
                                                <h2 className="text-sm font-extrabold tracking-widest text-slate-900 uppercase">
                                                    SKILLS
                                                </h2>
                                                <hr className="border-t border-slate-400 my-1" />
                                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                                                    {skills.split(",").map((sk, idx) => (
                                                        <div key={idx} className="flex items-center gap-2 text-xs text-slate-800 font-medium">
                                                            <span className="w-1.5 h-1.5 bg-slate-900 rounded-full shrink-0" />
                                                            <span>{sk.trim()}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* DYNAMIC CUSTOM SECTIONS */}
                                        {customSections.map((sec) => (
                                            <div key={sec.id} className="space-y-2">
                                                <h2 className="text-sm font-extrabold tracking-widest text-slate-900 uppercase">
                                                    {sec.title || "CUSTOM SECTION"}
                                                </h2>
                                                <hr className="border-t border-slate-400 my-1" />
                                                <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                                                    {sec.content}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Right ATS Panel */}
                            <div className="space-y-6 print:hidden">
                                <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-6 text-center shadow-lg">
                                    <h3 className="text-xs font-bold text-slate-600 tracking-wider uppercase">Live ATS Score Gauge</h3>
                                    
                                    <div className="relative inline-flex items-center justify-center">
                                        <svg className="w-36 h-36 transform -rotate-90">
                                            <circle cx="72" cy="72" r="58" stroke="currentColor" strokeWidth="10" className="text-slate-100" fill="transparent" />
                                            <circle cx="72" cy="72" r="58" stroke="currentColor" strokeWidth="10" 
                                                strokeDasharray={364} 
                                                strokeDashoffset={364 - (364 * atsScore) / 100} 
                                                className="text-emerald-500 transition-all duration-700" 
                                                strokeLinecap="round" fill="transparent" 
                                            />
                                        </svg>
                                        <div className="absolute flex flex-col items-center">
                                            <span className="text-3xl font-extrabold text-slate-900">{atsScore}%</span>
                                            <span className="text-[10px] text-emerald-700 font-bold">ATS Optimized</span>
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                        Standard executive resume format ready for ATS scanners.
                                    </p>
                                </div>

                                <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 shadow-md">
                                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                                        <Sparkles size={14} className="text-amber-500" />
                                        ATS Format Validation
                                    </h4>
                                    <ul className="space-y-2 text-xs text-slate-600">
                                        <li className="flex items-start gap-2">
                                            <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                                            <span>Structured Education & Work entries.</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                                            <span>Uppercase ATS header keywords.</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                                            <span>Valid 10-digit phone contact formatting.</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: BUILD / EDIT RESUME FORM */}
                    {activeTab === "build" && (
                        <div className="space-y-6 max-w-4xl print:hidden">
                            {/* Personal Details */}
                            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-md">
                                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-3 flex items-center gap-2">
                                    <Edit3 size={16} className="text-blue-600" />
                                    Edit Personal & Contact Information
                                </h3>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                    <div className="space-y-1.5">
                                        <label className="text-slate-700 font-bold">Full Name</label>
                                        <input
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-slate-700 font-bold">Target Job Title</label>
                                        <input
                                            value={jobTitle}
                                            onChange={(e) => setJobTitle(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-slate-700 font-bold">Email Address</label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-slate-700 font-bold">Phone Number (10 Digits Only)</label>
                                        <input
                                            type="tel"
                                            maxLength={10}
                                            value={phone}
                                            onChange={(e) => {
                                                const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                                                setPhone(digits);
                                            }}
                                            placeholder="10-digit number (e.g. 9876543210)"
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                                        />
                                    </div>
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <label className="text-slate-700 font-bold">Location / Address</label>
                                        <input
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                            placeholder="123 Anywhere St., Any City"
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Summary */}
                            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 shadow-md">
                                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-3">About Me / Summary</h3>
                                <textarea
                                    value={summary}
                                    onChange={(e) => setSummary(e.target.value)}
                                    rows={3}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all resize-none"
                                />
                            </div>

                            {/* Technical Skills */}
                            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 shadow-md">
                                <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                                    <h3 className="text-sm font-bold text-slate-900">Skills</h3>
                                    <span className="text-[10px] text-slate-500 font-medium">Comma-separated keywords</span>
                                </div>
                                <input
                                    value={skills}
                                    onChange={(e) => setSkills(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                                />
                            </div>

                            {/* WORK EXPERIENCE (STRUCTURED BOXES FOR COMPANY NAME, ROLE, DURATION & DETAILS) */}
                            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-md">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">Work Experience</h3>
                                        <p className="text-[11px] text-slate-500">Add separate entries for company name, job role, duration, and key details.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addExperience}
                                        className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                    >
                                        <Plus size={14} />
                                        Add Experience
                                    </button>
                                </div>

                                {experienceList.length === 0 ? (
                                    <p className="text-xs text-slate-400 italic py-2 text-center">No experience entries added yet. Click "+ Add Experience" above to add one.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {experienceList.map((exp, idx) => (
                                            <div key={exp.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 relative">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-slate-700 uppercase">Experience #{idx + 1}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeExperience(exp.id)}
                                                        className="text-red-500 hover:text-red-700 p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Remove Experience Entry"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">Company Name</label>
                                                        <input
                                                            value={exp.company}
                                                            onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                                                            placeholder="e.g. Salford & Co."
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-bold focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">Role / Job Title</label>
                                                        <input
                                                            value={exp.role}
                                                            onChange={(e) => updateExperience(exp.id, 'role', e.target.value)}
                                                            placeholder="e.g. Senior Accountant"
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">Duration / Years</label>
                                                        <input
                                                            value={exp.duration}
                                                            onChange={(e) => updateExperience(exp.id, 'duration', e.target.value)}
                                                            placeholder="e.g. 2033 - 2035"
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1">
                                                    <label className="text-slate-600 font-bold text-[11px]">Responsibilities & Achievements</label>
                                                    <textarea
                                                        value={exp.details}
                                                        onChange={(e) => updateExperience(exp.id, 'details', e.target.value)}
                                                        placeholder="Enter bullet points or key details of your work responsibilities..."
                                                        rows={3}
                                                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 resize-none"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* EDUCATION (STRUCTURED BOXES FOR COLLEGE NAME, DEGREE, YEARS & DETAILS) */}
                            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-md">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">Education</h3>
                                        <p className="text-[11px] text-slate-500">Add separate entries for college/university name, degree, graduation years, and details.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addEducation}
                                        className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                    >
                                        <Plus size={14} />
                                        Add Education
                                    </button>
                                </div>

                                {educationList.length === 0 ? (
                                    <p className="text-xs text-slate-400 italic py-2 text-center">No education entries added yet. Click "+ Add Education" above to add one.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {educationList.map((edu, idx) => (
                                            <div key={edu.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 relative">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-slate-700 uppercase">Education #{idx + 1}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeEducation(edu.id)}
                                                        className="text-red-500 hover:text-red-700 p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Remove Education Entry"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">College / University Name</label>
                                                        <input
                                                            value={edu.institution}
                                                            onChange={(e) => updateEducation(edu.id, 'institution', e.target.value)}
                                                            placeholder="e.g. Borcelle University"
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-bold focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">Degree / Course</label>
                                                        <input
                                                            value={edu.degree}
                                                            onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                                                            placeholder="e.g. B.S. in Accounting & Finance"
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">Years / Duration</label>
                                                        <input
                                                            value={edu.years}
                                                            onChange={(e) => updateEducation(edu.id, 'years', e.target.value)}
                                                            placeholder="e.g. 2026 - 2030"
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1">
                                                    <label className="text-slate-600 font-bold text-[11px]">Coursework & Honors Details</label>
                                                    <textarea
                                                        value={edu.details}
                                                        onChange={(e) => updateEducation(edu.id, 'details', e.target.value)}
                                                        placeholder="Enter relevant coursework, GPA, honors, or academic achievements..."
                                                        rows={2}
                                                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 resize-none"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* KEY PROJECTS (STRUCTURED BOXES FOR TITLE, TECH STACK & DETAILS) */}
                            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-md">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">Key Projects</h3>
                                        <p className="text-[11px] text-slate-500">Add separate entries for project title, technology stack, and description.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addProject}
                                        className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                    >
                                        <Plus size={14} />
                                        Add Project
                                    </button>
                                </div>

                                {projectList.length === 0 ? (
                                    <p className="text-xs text-slate-400 italic py-2 text-center">No project entries added yet. Click "+ Add Project" above to add one.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {projectList.map((proj, idx) => (
                                            <div key={proj.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 relative">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-slate-700 uppercase">Project #{idx + 1}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeProject(proj.id)}
                                                        className="text-red-500 hover:text-red-700 p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Remove Project Entry"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">Project Title</label>
                                                        <input
                                                            value={proj.title}
                                                            onChange={(e) => updateProject(proj.id, 'title', e.target.value)}
                                                            placeholder="e.g. Financial Analytics Dashboard"
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-bold focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-slate-600 font-bold">Tech Stack / Tools</label>
                                                        <input
                                                            value={proj.technologies}
                                                            onChange={(e) => updateProject(proj.id, 'technologies', e.target.value)}
                                                            placeholder="e.g. Excel & PowerBI / Next.js, Python"
                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1">
                                                    <label className="text-slate-600 font-bold text-[11px]">Project Contributions & Description</label>
                                                    <textarea
                                                        value={proj.details}
                                                        onChange={(e) => updateProject(proj.id, 'details', e.target.value)}
                                                        placeholder="Enter project summary and key results..."
                                                        rows={2}
                                                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 resize-none"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* DYNAMIC CUSTOM SECTIONS (Bottom Section for Students to add any section) */}
                            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-md">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">Custom Resume Sections</h3>
                                        <p className="text-[11px] text-slate-500">Students can add extra custom sections if needed (e.g. Certifications, Languages, Volunteering).</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addCustomSection}
                                        className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                    >
                                        <Plus size={14} />
                                        Add Custom Section
                                    </button>
                                </div>

                                {customSections.length === 0 ? (
                                    <p className="text-xs text-slate-400 italic py-2 text-center">No custom sections added yet. Click "+ Add Custom Section" above to add any extra section.</p>
                                ) : (
                                    <div className="space-y-4 pt-2">
                                        {customSections.map((sec, idx) => (
                                            <div key={sec.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 relative">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-slate-500 uppercase">Custom Section #{idx + 1}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeCustomSection(sec.id)}
                                                        className="text-red-500 hover:text-red-700 p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Remove Section"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-[11px] text-slate-600 font-bold uppercase">Section Title</label>
                                                    <input
                                                        value={sec.title}
                                                        onChange={(e) => updateCustomSection(sec.id, 'title', e.target.value)}
                                                        placeholder="e.g. CERTIFICATIONS / LANGUAGES / VOLUNTEER WORK"
                                                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-600"
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-[11px] text-slate-600 font-bold uppercase">Section Content</label>
                                                    <textarea
                                                        value={sec.content}
                                                        onChange={(e) => updateCustomSection(sec.id, 'content', e.target.value)}
                                                        placeholder="Enter bullets or description text for this section..."
                                                        rows={3}
                                                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 resize-none"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* ATS Score Checker & Actions Panel */}
                            <div className="pt-4 space-y-6">
                                <div className="bg-white border border-slate-200 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
                                    {/* Score Gauge */}
                                    <div className="flex items-center gap-6">
                                        <div className="relative inline-flex items-center justify-center shrink-0">
                                            <svg className="w-20 h-20 transform -rotate-90">
                                                <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="6" className="text-slate-100" fill="transparent" />
                                                <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="6" 
                                                    strokeDasharray={200} 
                                                    strokeDashoffset={200 - (200 * atsScore) / 100} 
                                                    className="text-emerald-500 transition-all duration-700" 
                                                    strokeLinecap="round" fill="transparent" 
                                                />
                                            </svg>
                                            <div className="absolute flex flex-col items-center">
                                                <span className="text-lg font-extrabold text-slate-900">{atsScore}%</span>
                                                <span className="text-[8px] text-emerald-700 font-bold">ATS Score</span>
                                            </div>
                                        </div>

                                        <div>
                                            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                                                <Sparkles size={16} className="text-amber-500" />
                                                Live ATS Compatibility Rating
                                            </h4>
                                            <p className="text-xs text-slate-600 mt-1">
                                                Detected keywords: <span className="text-slate-900 font-bold">{skills.split(',').length} skills</span> found.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Download & Save Buttons */}
                                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
                                        <button
                                            onClick={handleDownloadText}
                                            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                                        >
                                            <Download size={14} />
                                            Download .TXT
                                        </button>
                                        <button
                                            onClick={handlePrintPDF}
                                            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
                                        >
                                            <FileText size={14} />
                                            Save as PDF
                                        </button>
                                        <button
                                            onClick={handleSaveResume}
                                            className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/20 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
                                        >
                                            <Save size={16} />
                                            Save & Sync CV
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
