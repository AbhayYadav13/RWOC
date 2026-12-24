import React from "react";
import { Download, Search, Check, AlertCircle, Trash2, GitBranch, Github, Loader2 } from "lucide-react";
import Modal from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/button";
import { LoadingSpinner } from "../../../../components/common/LoadingState";
import { useIssuesStore } from "../../../../store/useIssuesStore";
import { useEvent } from "../../../../context/EventContext";

const BulkImportModal = () => {
    const { eventSlug } = useEvent();
    const {
        modals,
        closeModal,
        bulkData,
        updateBulkData,
        handleFetchGitHubIssues,
        handleFetchRepoIssues,
        handleBulkImport,
        isSubmitting
    } = useIssuesStore();

    const onBulkImport = async () => {
        const result = await handleBulkImport(eventSlug);
        if (result.success) {
            // Success handled in store
        }
    };

    return (
        <Modal
            isOpen={modals.bulkImport}
            onClose={() => closeModal("bulkImport")}
            title="Bulk Import Issues"
            size="xl"
        >
            <div className="space-y-6">
                <div className="flex bg-secondary/30 p-1 rounded-xl border border-border">
                    <button
                        onClick={() => updateBulkData({ mode: "urls" })}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${bulkData.mode === "urls" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                    >
                        <Search className="h-4 w-4" />
                        Specific URLs
                    </button>
                    <button
                        onClick={() => updateBulkData({ mode: "repo" })}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${bulkData.mode === "repo" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                    >
                        <GitBranch className="h-4 w-4" />
                        Repository Scan
                    </button>
                </div>

                {bulkData.mode === "urls" ? (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-foreground">GitHub Issue URLs (one per line)</label>
                            <textarea
                                value={bulkData.urls}
                                onChange={(e) => updateBulkData({ urls: e.target.value })}
                                placeholder="https://github.com/vknow360/Rwoc_Backend/issues/1"
                                rows={5}
                                className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)] resize-none font-mono text-xs"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-foreground">GitHub Repository URL</label>
                            <div className="relative">
                                <Github className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <input
                                    type="url"
                                    value={bulkData.repoUrl}
                                    onChange={(e) => updateBulkData({ repoUrl: e.target.value })}
                                    placeholder="https://github.com/vknow360/Rwoc_Backend"
                                    className="w-full pl-10 pr-4 py-2.5 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)]"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-foreground flex items-center justify-between">
                                Personal Access Token
                                <span className="text-[10px] text-muted-foreground font-normal">(Optional, for higher rate limits)</span>
                            </label>
                            <input
                                type="password"
                                value={bulkData.token}
                                onChange={(e) => updateBulkData({ token: e.target.value })}
                                placeholder="ghp_xxxxxxxxxxxx"
                                className="w-full px-4 py-2.5 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)]"
                            />
                        </div>
                    </div>
                )}

                <div className="p-4 bg-[rgba(var(--accent-rgb),0.05)] rounded-xl border border-[rgba(var(--accent-rgb),0.2)]">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Default Settings for Imported Issues</h4>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-foreground uppercase">Difficulty</label>
                            <select
                                value={bulkData.defaults.difficulty}
                                onChange={(e) => updateBulkData({ defaults: { ...bulkData.defaults, difficulty: e.target.value } })}
                                className="w-full px-3 py-1.5 bg-card border border-border rounded-lg text-xs"
                            >
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-foreground uppercase">Success Points</label>
                            <input
                                type="number"
                                value={bulkData.defaults.points}
                                onChange={(e) => updateBulkData({ defaults: { ...bulkData.defaults, points: parseInt(e.target.value) } })}
                                className="w-full px-3 py-1.5 bg-card border border-border rounded-lg text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-foreground uppercase">Max Assignees</label>
                            <input
                                type="number"
                                value={bulkData.defaults.max_submissions}
                                onChange={(e) => updateBulkData({ defaults: { ...bulkData.defaults, max_submissions: parseInt(e.target.value) } })}
                                className="w-full px-3 py-1.5 bg-card border border-border rounded-lg text-xs"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex justify-center border-t border-border pt-6">
                    <Button
                        onClick={bulkData.mode === "urls" ? handleFetchGitHubIssues : handleFetchRepoIssues}
                        disabled={bulkData.fetching || (bulkData.mode === "urls" ? !bulkData.urls : !bulkData.repoUrl)}
                        className="w-full max-w-xs"
                    >
                        {bulkData.fetching ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
                        {bulkData.fetching ? "Looking up GitHub..." : "Fetch Issues from GitHub"}
                    </Button>
                </div>

                {bulkData.issues.length > 0 && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                        <div className="flex items-center justify-between">
                            <h4 className="font-bold text-foreground">Detected Issues ({bulkData.issues.length})</h4>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => updateBulkData({ issues: bulkData.issues.map(i => ({ ...i, selected: true })) })}
                                    className="text-[10px] h-7 px-2"
                                >
                                    Select All
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => updateBulkData({ issues: bulkData.issues.map(i => ({ ...i, selected: false })) })}
                                    className="text-[10px] h-7 px-2"
                                >
                                    Deselect All
                                </Button>
                            </div>
                        </div>

                        <div className="max-h-[40vh] overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                            {bulkData.issues.map((issue, idx) => (
                                <div
                                    key={idx}
                                    className={`p-3 rounded-xl border transition-all ${issue.selected ? "bg-[rgba(var(--accent-rgb),0.05)] border-[rgb(var(--accent-rgb))]" : "bg-card/50 border-border"}`}
                                >
                                    <div className="flex items-start gap-3">
                                        <input
                                            type="checkbox"
                                            checked={issue.selected}
                                            onChange={(e) => {
                                                const newIssues = [...bulkData.issues];
                                                newIssues[idx].selected = e.target.checked;
                                                updateBulkData({ issues: newIssues });
                                            }}
                                            className="mt-1"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between">
                                                <p className="font-semibold text-sm text-foreground truncate">{issue.title}</p>
                                                {issue.error && <span className="text-[10px] text-red-500 font-medium">Failed to fetch details</span>}
                                            </div>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-[10px] text-muted-foreground truncate">{issue.url}</span>
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded border ${issue.difficulty === "easy" ? "border-green-500/30 text-green-500" : issue.difficulty === "hard" ? "border-red-500/30 text-red-500" : "border-yellow-500/30 text-yellow-500"}`}>
                                                    {issue.difficulty}
                                                </span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                const newIssues = bulkData.issues.filter((_, i) => i !== idx);
                                                updateBulkData({ issues: newIssues });
                                            }}
                                            className="p-1.5 hover:bg-red-500/20 text-muted-foreground hover:text-red-500 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-border">
                <p className="mr-auto self-center text-xs text-muted-foreground">
                    {bulkData.issues.filter((i) => i.selected && i.fetched).length} of{" "}
                    {bulkData.issues.filter((i) => i.fetched).length} issues selected
                </p>
                <Button variant="ghost" onClick={() => closeModal("bulkImport")}>
                    Cancel
                </Button>
                <Button
                    onClick={onBulkImport}
                    disabled={
                        isSubmitting ||
                        bulkData.issues.filter((i) => i.selected && i.fetched).length === 0
                    }
                >
                    {isSubmitting ? <LoadingSpinner size="sm" /> : <Download className="h-4 w-4 mr-2" />}
                    {isSubmitting
                        ? "Importing..."
                        : `Import ${bulkData.issues.filter((i) => i.selected && i.fetched).length} Issues`}
                </Button>
            </div>
        </Modal>
    );
};

export default BulkImportModal;
