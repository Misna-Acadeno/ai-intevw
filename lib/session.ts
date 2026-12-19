/** Small helpers shared by the text / voice / video interview components. */

export function getActiveTopic(): string {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("active_interview_topic") || "";
}

export function getActiveCV(): any | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem("active_interview_cv") || localStorage.getItem("candidate_student_cv");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/**
 * If the student picked a subject, open the interview with a subject-specific
 * greeting. Otherwise keep the component's original greeting.
 */
export function subjectGreeting(original: string, mode: "text" | "voice" | "video"): string {
    const topic = getActiveTopic();
    if (!topic) return original;

    let name = "";
    try {
        name = JSON.parse(localStorage.getItem("interview_user_info") || "{}").name || "";
    } catch { }

    const cv = getActiveCV();
    const cvNote = cv?.fileName ? ` I've gone through your CV (${cv.fileName}) and will tailor the questions to it.` : "";
    const how =
        mode === "voice" ? "Speak your answers naturally." :
        mode === "video" ? "Look at the camera and answer like a real interview." :
        "Type your answers in as much detail as you can.";

    return `Hello${name ? " " + name : ""}! I'm your AI interviewer. Welcome to your ${topic} ${mode} interview.${cvNote} ${how} Let's begin: how would you describe your experience with ${topic}, and which project or situation best shows it?`;
}
