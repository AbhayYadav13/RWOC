"use client";

import { ElectricCard } from "@/components/ui/electric-card";

export default function ElectricTestPage() {
    return (
        <div className="min-h-screen bg-black flex items-center justify-center p-8">
            <ElectricCard className="w-96 h-64 bg-slate-900 border-none">
                <div className="p-6 h-full flex flex-col justify-center items-center text-center">
                    <h1 className="text-3xl font-bold text-white mb-2">Electric Card</h1>
                    <p className="text-cyan-400">Shocking your users, the right way.</p>
                </div>
            </ElectricCard>
        </div>
    );
}
