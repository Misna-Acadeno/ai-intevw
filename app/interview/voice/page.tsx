"use client";

import dynamic from "next/dynamic";

const VoiceInterviewChat = dynamic(
    () => import("@/components/VoiceInterviewChat").then(mod => mod.VoiceInterviewChat),
    { ssr: false }
);

export default function VoiceInterviewPage() {
    return (
        <main className="min-h-screen bg-slate-100 p-4 md:p-8">
            <div className="max-w-5xl mx-auto space-y-6">
                <VoiceInterviewChat interviewType="Technical" />
            </div>
        </main>
    );
}
