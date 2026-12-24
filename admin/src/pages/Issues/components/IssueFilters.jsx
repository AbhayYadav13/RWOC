import React from "react";
import { Search } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { useIssuesStore } from "../../../store/useIssuesStore";

const IssueFilters = () => {
    const {
        filters,
        setFilter,
        pagination,
        setPage,
        issues
    } = useIssuesStore();

    // The component needs to know how many issues are filtered to show pagination
    // However, the filtering logic is currently in Issues.jsx memo.
    // I will move the filtering logic to a selector or just re-calculate it here 
    // if I want this component to be truly independent.
    // Better: The store should probably handle the filtered issues list or we pass it down.
    // For now, I'll assume we might need to pass filteredIssues length or handle it in the store.

    // Actually, I'll look at how Issues.jsx does it.
    // line 94: filteredIssues = useMemo(...)

    // To avoid duplication, I'll move filteredIssues calculation to the store 
    // or a shared hook. Let's check useIssuesStore.js if it can hold this.

    // For this split, I'll pass the necessary props from the parent for now, 
    // OR I can just recalculate it here as it's just a filter.

    const issuesList = Array.isArray(issues) ? issues : [];
    const filteredIssues = issuesList.filter((issue) => {
        const matchesSearch =
            issue.title?.toLowerCase().includes(filters.search.toLowerCase()) ||
            (issue.issueUrl || issue.github_url || "")
                ?.toLowerCase()
                .includes(filters.search.toLowerCase());
        const matchesStatus =
            filters.status === "all" || issue.status === filters.status;
        const matchesDifficulty =
            filters.difficulty === "all" || issue.difficulty === filters.difficulty;
        return matchesSearch && matchesStatus && matchesDifficulty;
    });

    const totalPages = Math.ceil(filteredIssues.length / pagination.limit);

    return (
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search issues..."
                        value={filters.search}
                        onChange={(e) => setFilter("search", e.target.value)}
                        className="w-full pl-9 pr-4 py-1.5 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[rgb(var(--accent-rgb))]"
                    />
                </div>
                <select
                    value={filters.status}
                    onChange={(e) => setFilter("status", e.target.value)}
                    className="px-3 py-1.5 bg-card border border-border rounded-lg text-xs text-foreground focus:outline-none"
                >
                    <option value="all">All Status</option>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Completed</option>
                </select>
            </div>

            {filteredIssues.length > pagination.limit && (
                <div className="flex items-center gap-4 bg-card/50 px-3 py-1.5 rounded-lg border border-border">
                    <p className="text-[10px] text-muted-foreground">
                        Showing {(pagination.page - 1) * pagination.limit + 1}-{Math.min(pagination.page * pagination.limit, filteredIssues.length)} of {filteredIssues.length}
                    </p>
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            disabled={pagination.page === 1}
                            onClick={() => setPage(pagination.page - 1)}
                        >
                            ←
                        </Button>
                        <span className="text-xs font-medium flex items-center px-2">{pagination.page} / {totalPages}</span>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            disabled={pagination.page === totalPages}
                            onClick={() => setPage(pagination.page + 1)}
                        >
                            →
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default IssueFilters;
