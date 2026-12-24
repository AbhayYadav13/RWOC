import React from "react";
import { GitBranch, CheckCircle2, Clock, Loader2, Trophy, Download, Plus } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { useIssuesStore } from "../../../store/useIssuesStore";
import { useEvent } from "../../../context/EventContext";

const IssueHeader = () => {
    const { selectedEvent, eventSlug } = useEvent();
    const {
        issues,
        loading,
        refreshing,
        fetchIssues,
        openModal
    } = useIssuesStore();

    const getUnreviewedPRCount = (issue) =>
        (issue.assignedTeams || []).filter(t => t.status === "submitted").length;

    const issuesList = Array.isArray(issues) ? issues : [];
    const openIssuesCount = issuesList.filter(i => i?.status === "open").length;
    const pendingPRsCount = issuesList.filter(i => getUnreviewedPRCount(i) > 0).length;

    const onOpenLeaderboard = async () => {
        await useIssuesStore.getState().fetchLeaderboard(eventSlug);
        openModal("leaderboard");
    };

    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-card/30 p-4 rounded-xl border border-border">
            <div>
                <div className="flex items-center gap-3">
                    <h1 className="text-xl font-bold text-foreground">Issues</h1>
                    {/* Inline Stats */}
                    <div className="hidden lg:flex items-center gap-3 bg-secondary/50 px-3 py-1 rounded-full text-[10px] font-medium border border-border">
                        <span className="flex items-center gap-1.5 border-r border-border pr-3">
                            <GitBranch className="h-3 w-3 text-blue-400" />
                            <span className="text-foreground">{issuesList.length}</span> Total
                        </span>
                        <span className="flex items-center gap-1.5 border-r border-border pr-3">
                            <CheckCircle2 className="h-3 w-3 text-green-400" />
                            <span className="text-foreground">{openIssuesCount}</span> Open
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3 text-yellow-400" />
                            <span className="text-foreground">{pendingPRsCount}</span> Pending PRs
                        </span>
                    </div>
                </div>
                <p className="text-muted-foreground text-xs mt-0.5">
                    Round 3 • {selectedEvent?.title}
                </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => fetchIssues(eventSlug, true)} className="h-9 px-3">
                    <Loader2 className={`h-3.5 w-3.5 mr-2 ${loading || refreshing ? "animate-spin" : ""}`} />
                    Refresh
                </Button>
                <Button variant="outline" size="sm" onClick={onOpenLeaderboard} className="h-9 px-3">
                    <Trophy className="h-3.5 w-3.5 mr-2 text-yellow-400" />
                    Leaderboard
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openModal("bulkImport")}
                    className="h-9 px-3"
                >
                    <Download className="h-3.5 w-3.5 mr-2" />
                    Bulk Import
                </Button>
                <Button size="sm" onClick={() => openModal("create")} className="h-9 px-3">
                    <Plus className="h-3.5 w-3.5 mr-2" />
                    Add Issue
                </Button>
            </div>
        </div>
    );
};

export default IssueHeader;
