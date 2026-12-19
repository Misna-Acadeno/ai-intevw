export type InterviewType = "Technical" | "HR" | "Managerial";

export interface Subject {
    id: string;
    name: string;
    group: string;
    type: InterviewType;
    /** Words in a CV that suggest this subject (matched case-insensitively). */
    keywords: string[];
}

export const SUBJECTS: Subject[] = [
    // Programming languages
    { id: "python", name: "Python", group: "Programming", type: "Technical", keywords: ["python", "django", "flask", "fastapi", "pandas", "numpy"] },
    { id: "java", name: "Java", group: "Programming", type: "Technical", keywords: ["java", "spring boot", "spring", "hibernate", "jsp", "servlet"] },
    { id: "cpp", name: "C / C++", group: "Programming", type: "Technical", keywords: ["c++", "c programming", "embedded c", "stl"] },
    { id: "csharp", name: "C# / .NET", group: "Programming", type: "Technical", keywords: ["c#", ".net", "asp.net", "dotnet"] },
    { id: "javascript", name: "JavaScript / TypeScript", group: "Programming", type: "Technical", keywords: ["javascript", "typescript", "es6", "ecmascript"] },
    // Web
    { id: "react", name: "React / Next.js", group: "Web Development", type: "Technical", keywords: ["react", "next.js", "nextjs", "redux", "jsx"] },
    { id: "node", name: "Node.js / Express", group: "Web Development", type: "Technical", keywords: ["node.js", "nodejs", "express", "nestjs", "rest api", "graphql"] },
    { id: "frontend", name: "HTML / CSS / Frontend", group: "Web Development", type: "Technical", keywords: ["html", "css", "tailwind", "bootstrap", "sass", "responsive"] },
    { id: "fullstack", name: "Full-Stack Web Development", group: "Web Development", type: "Technical", keywords: ["full stack", "full-stack", "mern", "mean", "web developer"] },
    // Data
    { id: "sql", name: "SQL & Databases (DBMS)", group: "Data", type: "Technical", keywords: ["sql", "mysql", "postgresql", "postgres", "mongodb", "oracle", "dbms", "database", "nosql", "redis"] },
    { id: "ml", name: "Machine Learning / AI", group: "Data", type: "Technical", keywords: ["machine learning", "deep learning", "tensorflow", "pytorch", "scikit", "nlp", "neural network", "computer vision", "llm", "ai/ml"] },
    { id: "datascience", name: "Data Science & Analytics", group: "Data", type: "Technical", keywords: ["data science", "data analysis", "data analytics", "power bi", "tableau", "excel", "statistics", "matplotlib"] },
    // Core CS
    { id: "dsa", name: "Data Structures & Algorithms", group: "Core CS", type: "Technical", keywords: ["data structures", "algorithms", "dsa", "leetcode", "competitive programming", "codeforces", "hackerrank"] },
    { id: "oop", name: "Object-Oriented Programming", group: "Core CS", type: "Technical", keywords: ["oop", "object oriented", "object-oriented", "design patterns", "solid"] },
    { id: "os", name: "Operating Systems", group: "Core CS", type: "Technical", keywords: ["operating system", "linux", "unix", "shell scripting", "process scheduling"] },
    { id: "networks", name: "Computer Networks", group: "Core CS", type: "Technical", keywords: ["computer networks", "networking", "tcp/ip", "ccna", "dns", "http"] },
    { id: "sysdesign", name: "Software Engineering & System Design", group: "Core CS", type: "Technical", keywords: ["system design", "microservices", "software engineering", "sdlc", "agile", "architecture"] },
    // Cloud / security / mobile
    { id: "cloud", name: "Cloud & DevOps", group: "Cloud & Others", type: "Technical", keywords: ["aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "jenkins", "terraform", "devops", "git"] },
    { id: "security", name: "Cybersecurity", group: "Cloud & Others", type: "Technical", keywords: ["cyber security", "cybersecurity", "penetration testing", "ethical hacking", "owasp", "cryptography"] },
    { id: "mobile", name: "Mobile App Development", group: "Cloud & Others", type: "Technical", keywords: ["android", "kotlin", "flutter", "react native", "swift", "ios"] },
    // Non-technical
    { id: "hr", name: "HR & Behavioral", group: "Soft Skills", type: "HR", keywords: ["communication", "teamwork", "team player", "volunteer", "internship"] },
    { id: "managerial", name: "Managerial & Leadership", group: "Soft Skills", type: "Managerial", keywords: ["leadership", "team lead", "project management", "management", "scrum master", "coordinator"] },
];

function escapeRegExp(s: string) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function keywordInText(text: string, keyword: string): boolean {
    const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(keyword.toLowerCase())}(?![a-z0-9])`, "i");
    return re.test(text);
}

/** Returns subjects ranked by how strongly the CV text / skills mention them. */
export function suggestSubjects(cvText: string, skills: string[] = []): Subject[] {
    const haystack = `${cvText}\n${skills.join("\n")}`.toLowerCase();
    return SUBJECTS
        .map((s) => ({ s, score: s.keywords.filter((k) => keywordInText(haystack, k)).length }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.s);
}

/** Skill chips detected from the CV (keywords that actually appear in it). */
const ACRONYMS = new Set(["sql", "nosql", "aws", "gcp", "css", "html", "dsa", "oop", "dns", "nlp", "llm", "ios", "sdlc", "ci/cd", "mern", "mean", "stl", "jsx", "jsp", "dbms", "tcp/ip", "owasp", "ccna", "ai/ml", "es6", "ecmascript", "rest api"]);

const SPECIAL: Record<string, string> = { "node.js": "Node.js", nodejs: "Node.js", "next.js": "Next.js", nextjs: "Next.js", mysql: "MySQL", postgresql: "PostgreSQL", mongodb: "MongoDB", leetcode: "LeetCode", fastapi: "FastAPI", graphql: "GraphQL", typescript: "TypeScript", javascript: "JavaScript", tensorflow: "TensorFlow", pytorch: "PyTorch", "power bi": "Power BI", "asp.net": "ASP.NET", ".net": ".NET", "c#": "C#", "c++": "C++" };

function prettySkill(k: string): string {
    if (SPECIAL[k]) return SPECIAL[k];
    if (ACRONYMS.has(k)) return k === "rest api" ? "REST API" : k.toUpperCase();
    return k.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function detectSkills(cvText: string): string[] {
    const haystack = cvText.toLowerCase();
    const found = new Set<string>();
    for (const s of SUBJECTS) {
        for (const k of s.keywords) {
            if (k.length >= 3 && keywordInText(haystack, k)) {
                found.add(prettySkill(k));
            }
        }
    }
    return Array.from(found).slice(0, 18);
}
