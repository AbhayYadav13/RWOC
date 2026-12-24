import React from "react";
import { ExternalLink, Clock, GitPullRequest, ArrowLeft, Check, AlertCircle } from "lucide-react";
import Modal from "../../../../components/common/Modal";
import StatusBadge from "../../../../components/common/StatusBadge";
import { Button } from "../../../../components/ui/button";
import { LoadingSpinner } from "../../../../components/common/LoadingState";
import { useIssuesStore } from "../../../../store/useIssuesStore";
import { useEvent } from "../../../../context/EventContext";

const PRReviewModal = () => {
    const { eventSlug } = useEvent();
    const {
        modals,
        closeModal,
        selectedIssue,
        prReviewData,
        updatePRReviewData,
        handlePRReview,
        isSubmitting
    } = useIssuesStore();

    const onReviewPR = async (e) => {
        e.preventDefault();
        const result = await handlePRReview(eventSlug);
        if (result.success) {
            // Toast is handled in parent wrapper or we can useToast here
        }
    };

    const setPRReviewData = updatePRReviewData;

    return (
        <Modal
            isOpen={modals.prReview}
            onClose={() => closeModal("prReview")}
            title="Review Pull Request"
            size="lg"
        >
            <form onSubmit={onReviewPR} className="space-y-4">
                <div className="p-4 bg-secondary/50 rounded-xl border border-border">
                    <p className="font-medium text-foreground">
                        {selectedIssue?.title}
                    </p>
                    <a
                        href={selectedIssue?.issueUrl || selectedIssue?.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-muted-foreground hover:text-[rgb(var(--accent-rgb))] flex items-center gap-1 mt-1"
                    >
                        <ExternalLink className="h-3 w-3" />
                        View Issue
                    </a>
                </div>

                {!prReviewData.teamId ? (
                    <div className="space-y-3">
                        <label className="text-sm font-medium text-foreground block">
                            Select a Submission to Review
                        </label>
                        {(selectedIssue?.assignedTeams?.filter(t => ["submitted", "approved", "rejected"].includes(t.status)) || []).length === 0 ? (
                            <div className="p-8 text-center bg-secondary/30 rounded-xl border border-dashed border-border">
                                <Clock className="h-10 w-10 mx-auto text-muted-foreground opacity-50 mb-2" />
                                <p className="text-muted-foreground">No submissions found for this issue</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {(Array.isArray(selectedIssue?.assignedTeams) ? selectedIssue.assignedTeams : [])
                                    .filter(t => ["submitted", "approved", "rejected"].includes(t.status))
                                    .sort((a, b) => new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0))
                                    .map((team) => (
                                        <button
                                            key={team.teamId}
                                            type="button"
                                            onClick={() => {
                                                if (team.status === "submitted") {
                                                    setPRReviewData({
                                                        teamId: team.teamId,
                                                        teamName: team.teamName || team.name || "Unknown Team",
                                                        pr_url: team.prUrl || "",
                                                        points: selectedIssue.successPoints || 1
                                                    });
                                                }
                                            }}
                                            disabled={team.status !== "submitted"}
                                            className={`w-full flex items-center justify-between p-4 bg-card border border-border rounded-xl transition-all group ${team.status === "submitted"
                                                ? "hover:border-[rgb(var(--accent-rgb))] hover:bg-[rgba(var(--accent-rgb),0.05)] cursor-pointer"
                                                : "opacity-80 cursor-default"
                                                }`}
                                        >
                                            <div className="text-left flex items-center gap-4">
                                                <div className="flex flex-col">
                                                    <p className={`font-medium text-foreground ${team.status === "submitted" ? "group-hover:text-[rgb(var(--accent-rgb))]" : ""}`}>
                                                        {team.teamName || team.name || "Unknown Team"}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {team.status === "submitted" ? "Submitted" : team.status === "approved" ? "Approved" : "Rejected"} {team.submittedAt ? new Date(team.submittedAt).toLocaleString() : "Recently"}
                                                    </p>
                                                </div>
                                                <StatusBadge status={team.status} />
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {team.pointsAwarded !== undefined && (
                                                    <span className="text-sm font-bold text-[rgb(var(--accent-rgb))]">
                                                        {team.pointsAwarded > 0 ? `+${team.pointsAwarded}` : team.pointsAwarded} pts
                                                    </span>
                                                )}
                                                {team.status === "submitted" && (
                                                    <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-[rgb(var(--accent-rgb))]" />
                                                )}
                                            </div>
                                        </button>
                                    ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => setPRReviewData({ teamId: "", teamName: "", pr_url: "" })}
                                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <ArrowLeft className="h-3 w-3" />
                                Back to teams
                            </button>
                            <StatusBadge status="submitted" />
                        </div>

                        <div className="flex flex-col gap-1">
                            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Reviewing Team</h4>
                            <p className="text-xl font-bold text-foreground">{prReviewData.teamName}</p>
                        </div>

                        <div className="p-4 bg-[rgba(var(--accent-rgb),0.05)] rounded-xl border border-[rgba(var(--accent-rgb),0.2)]">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-xs font-medium text-muted-foreground mb-1">Pull Request URL</p>
                                    <a
                                        href={prReviewData.pr_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-sm font-medium text-[rgb(var(--accent-rgb))] hover:underline flex items-center gap-1.5"
                                    >
                                        {prReviewData.pr_url}
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                </div>
                                <div className="h-10 w-10 rounded-full bg-[rgba(var(--accent-rgb),0.1)] flex items-center justify-center">
                                    <GitPullRequest className="h-5 w-5 text-[rgb(var(--accent-rgb))]" />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">
                                    Result
                                </label>
                                <select
                                    value={prReviewData.status}
                                    onChange={(e) => setPRReviewData({ status: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)]"
                                >
                                    <option value="pending">Choose status...</option>
                                    <option value="approved">Approve & Award Points</option>
                                    <option value="rejected">Reject Submission</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">
                                    Points to Award
                                </label>
                                <input
                                    type="number"
                                    value={prReviewData.points}
                                    onChange={(e) => setPRReviewData({ points: parseInt(e.target.value) })}
                                    className="w-full px-4 py-2.5 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)]"
                                />
                                <p className="text-[10px] text-muted-foreground">
                                    Recommended: {selectedIssue?.successPoints || 1} pts
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-foreground">
                                Review Feedback
                            </label>
                            <textarea
                                value={prReviewData.feedback}
                                onChange={(e) => setPRReviewData({ feedback: e.target.value })}
                                placeholder="Well done! The code looks clean and matches requirements."
                                rows={3}
                                className="w-full px-4 py-2.5 bg-secondary/50 border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)] resize-none"
                            />
                        </div>

                        {prReviewData.status === "rejected" && (
                            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex gap-3">
                                <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
                                <p className="text-xs text-red-400 leading-relaxed">
                                    Rejecting this submission will notify the team and allow others to work on this issue.
                                    Points will not be awarded.
                                </p>
                            </div>
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => closeModal("prReview")}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !prReviewData.teamId || prReviewData.status === "pending"}
                        className={prReviewData.status === "approved" ? "bg-green-600 hover:bg-green-700 text-white" : ""}
                    >
                        {isSubmitting ? <LoadingSpinner size="sm" /> : prReviewData.status === "approved" ? <Check className="mr-2 h-4 w-4" /> : null}
                        {isSubmitting ? "Submitting..." : prReviewData.status === "approved" ? "Approve PR" : "Submit Review"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

export default PRReviewModal;
