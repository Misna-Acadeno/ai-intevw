"use client";

import dynamic from "next/dynamic";

const VideoInterviewChat = dynamic(
    () => import("@/components/VideoInterviewChat").then(mod => mod.VideoInterviewChat),
    { ssr: false }
);

export default function VideoInterviewPage() {
    return (
        <main className="min-h-screen bg-slate-100 p-4 md:p-8">
            <div className="max-w-5xl mx-auto space-y-6">
                <VideoInterviewChat interviewType="Technical" />
            </div>
        </main>
    );
}
