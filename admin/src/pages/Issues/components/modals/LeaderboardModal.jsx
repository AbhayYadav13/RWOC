import React from "react";
import { Trophy, Info } from "lucide-react";
import Modal from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/button";
import { useIssuesStore } from "../../../../store/useIssuesStore";

const LeaderboardModal = () => {
    const {
        modals,
        closeModal,
        leaderboard
    } = useIssuesStore();

    return (
        <Modal
            isOpen={modals.leaderboard}
            onClose={() => closeModal("leaderboard")}
            title="Event Leaderboard"
            size="lg"
        >
            <div className="space-y-4">
                {(leaderboard || []).length === 0 ? (
                    <div className="p-12 text-center bg-secondary/30 rounded-2xl border border-dashed border-border">
                        <Trophy className="h-12 w-12 mx-auto text-muted-foreground opacity-20 mb-3" />
                        <p className="text-muted-foreground font-medium">No leaderboard data available yet</p>
                        <p className="text-xs text-muted-foreground/60 mt-1">Teams will appear here once points are awarded</p>
                    </div>
                ) : (
                    <div className="space-y-2 border border-border rounded-xl overflow-hidden shadow-sm">
                        <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-secondary/50 border-b border-border text-[10px] uppercase tracking-wider font-bold text-muted-foreground">
                            <div className="col-span-1">#</div>
                            <div className="col-span-8">Team</div>
                            <div className="col-span-3 text-right">Points</div>
                        </div>
                        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
                            {(leaderboard || []).map((entry, idx) => (
                                <div key={entry.teamId || idx} className={`grid grid-cols-12 gap-4 px-4 py-4 items-center border-b border-border/50 last:border-0 hover:bg-secondary/20 transition-colors ${idx < 3 ? "bg-[rgb(var(--accent-rgb),0.02)]" : ""}`}>
                                    <div className="col-span-1">
                                        {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : <span className="text-xs font-mono text-muted-foreground ml-1">{idx + 1}</span>}
                                    </div>
                                    <div className="col-span-8 flex flex-col min-w-0">
                                        <span className="font-bold text-foreground text-sm truncate">{entry.teamName}</span>
                                        <span className="text-[10px] text-muted-foreground font-mono">ID: {entry.teamId}</span>
                                    </div>
                                    <div className="col-span-3 text-right">
                                        <span className="font-black text-foreground">{entry.points}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-lg flex gap-3">
                    <Info className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-blue-400/80 leading-relaxed italic">
                        Leaderboard updates in real-time as admins approve PRs and award points.
                        Ties are resolved based on the time of the last successful submission.
                    </p>
                </div>

                <div className="flex justify-end pt-2">
                    <Button variant="ghost" onClick={() => closeModal("leaderboard")}>
                        Close
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

export default LeaderboardModal;
