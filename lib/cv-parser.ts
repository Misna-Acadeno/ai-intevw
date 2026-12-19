export interface CandidateCustomSection {
    id: string;
    title: string;
    content: string;
}

import { detectSkills } from "@/lib/subjects";

export interface CandidateCV {
    readStatus?: "ok" | "limited";
    fileName: string;
    fileSize: string;
    uploadDate: string;
    rawText: string;
    fileDataUrl?: string;
    customSections?: CandidateCustomSection[];
    summary: {
        skills: string[];
        experienceYears?: string;
        education?: string;
        roles?: string[];
    };
}

const CV_STORAGE_KEY = "candidate_student_cv";

export function getStoredCV(): CandidateCV | null {
    if (typeof window === "undefined") return null;
    try {
        const stored = localStorage.getItem(CV_STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    } catch (e) {
        console.error("Error reading CV from localStorage", e);
        return null;
    }
}

export function saveCV(cv: CandidateCV): void {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(cv));
    } catch (e) {
        console.error("Error saving CV to localStorage", e);
    }
}

export function removeStoredCV(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(CV_STORAGE_KEY);
}

export async function parseUploadedCVFile(file: File): Promise<CandidateCV> {
    let rawText = "";
    let detectedSkills: string[] = [];
    let education: string | undefined;
    let roles: string[] | undefined;
    let ok = false;

    // 1) Server reads txt / docx / pdf (PDF needs GEMINI_API_KEY)
    try {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/parse-cv", { method: "POST", body: form });
        const data = await res.json();
        rawText = data.text || "";
        detectedSkills = data.skills || [];
        education = data.education;
        roles = data.roles;
        ok = !!data.ok;
    } catch (e) {
        console.warn("CV parse API failed", e);
    }

    // 2) Local fallback for plain text
    if (!ok && /\.(txt|md)$/i.test(file.name)) {
        try {
            rawText = await file.text();
            detectedSkills = detectSkills(rawText);
            ok = rawText.trim().length > 20;
        } catch { }
    }

    let fileDataUrl = "";
    try {
        fileDataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve((reader.result as string) || "");
            reader.onerror = () => resolve("");
            reader.readAsDataURL(file);
        });
    } catch { fileDataUrl = ""; }

    const cvData: CandidateCV = {
        fileName: file.name,
        fileSize: (file.size / 1024).toFixed(1) + " KB",
        uploadDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        rawText: rawText.slice(0, 6000) || `Uploaded Resume File: ${file.name}`,
        fileDataUrl,
        readStatus: ok ? "ok" : "limited",
        summary: {
            skills: detectedSkills,
            education,
            roles: roles && roles.length ? roles : ["Candidate / Student"],
        },
    };

    saveCV(cvData);
    if (typeof window !== "undefined") {
        try { localStorage.setItem("active_interview_cv", JSON.stringify(cvData)); } catch { }
    }
    return cvData;
}
