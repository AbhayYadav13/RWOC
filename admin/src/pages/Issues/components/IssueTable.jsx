import React, { useMemo } from "react";
import { GitBranch, ExternalLink, Download, Upload, GitPullRequest, Edit, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import DataTable from "../../../components/common/DataTable";
import StatusBadge from "../../../components/common/StatusBadge";
import { useIssuesStore } from "../../../store/useIssuesStore";

const IssueTable = () => {
    const {
        issues,
        loading,
        filters,
        pagination,
        openModal,
        handleOpenFetchPRs
    } = useIssuesStore();

    // UI Helpers
    const getUnreviewedPRCount = (issue) =>
        (issue.assignedTeams || []).filter(t => t.status === "submitted").length;

    const getActiveAssigneeCount = (issue) =>
        (issue.assignedTeams || []).filter(
            (t) => !["withdrawn", "eliminated", "rejected"].includes(t.status),
        ).length;

    const getDifficultyColor = (difficulty) => {
        switch (difficulty) {
            case "easy": return "bg-green-500/20 text-green-400 border-green-500/30";
            case "medium": return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
            case "hard": return "bg-red-500/20 text-red-400 border-red-500/30";
            default: return "bg-gray-500/20 text-gray-400 border-gray-500/30";
        }
    };

    // Filter & Pagination Logic (Same as in parent for consistency)
    const filteredIssues = useMemo(() => {
        const issuesList = Array.isArray(issues) ? issues : [];
        const filtered = issuesList.filter((issue) => {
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

        return filtered.sort((a, b) => {
            const aHasPR = (a.assignedTeams || []).some(t => t.status === "submitted");
            const bHasPR = (b.assignedTeams || []).some(t => t.status === "submitted");
            if (aHasPR && !bHasPR) return -1;
            if (!aHasPR && bHasPR) return 1;
            return 0;
        });
    }, [issues, filters]);

    const paginatedIssues = useMemo(() => {
        const startIndex = (pagination.page - 1) * pagination.limit;
        return filteredIssues.slice(startIndex, startIndex + pagination.limit);
    }, [filteredIssues, pagination]);

    const columns = useMemo(() => [
        {
            key: "title",
            label: "Issue",
            sortable: true,
            render: (_, issue) => (
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[rgba(var(--accent-rgb),0.1)] flex items-center justify-center flex-shrink-0">
                        <GitBranch className="h-3.5 w-3.5 text-[rgb(var(--accent-rgb))]" />
                    </div>
                    <div className="min-w-0">
                        <p className="font-medium text-foreground truncate text-sm">
                            {issue.title}
                        </p>
                        {(issue.issueUrl || issue.github_url) && (
                            <a
                                href={issue.issueUrl || issue.github_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-muted-foreground hover:text-[rgb(var(--accent-rgb))] flex items-center gap-1"
                            >
                                <ExternalLink className="h-2.5 w-2.5" />
                                GitHub
                            </a>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: "difficulty",
            label: "Difficulty",
            sortable: true,
            width: "100px",
            render: (value) => (
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${getDifficultyColor(value)}`}>
                    {value?.charAt(0).toUpperCase() + value?.slice(1)}
                </span>
            ),
        },
        {
            key: "successPoints",
            label: "Pts",
            sortable: true,
            width: "60px",
            render: (value, issue) => (
                <span className="font-semibold text-foreground text-sm">
                    {value || issue.points || 0}
                </span>
            ),
        },
        {
            key: "status",
            label: "Status",
            sortable: true,
            width: "100px",
            render: (value) => <StatusBadge status={value} type="issue" />,
        },
        {
            key: "assignedTeams",
            label: "Assigned",
            sortable: true,
            width: "100px",
            render: (value, issue) => (
                <span className="text-muted-foreground text-xs">
                    {getActiveAssigneeCount(issue)} / {issue.maxAssignees || issue.max_submissions || 3}
                </span>
            ),
        },
        {
            key: "actions",
            label: "",
            render: (_, issue) => (
                <div className="flex items-center gap-1 justify-end">
                    {getUnreviewedPRCount(issue) > 0 && (
                        <div className="flex gap-1 mr-2 animate-pulse" title={`${getUnreviewedPRCount(issue)} unreviewed PRs`}>
                            {Array.from({ length: Math.min(getUnreviewedPRCount(issue), 3) }).map((_, i) => (
                                <span key={i} className="w-2 h-2 rounded-full bg-yellow-400 border border-yellow-600/20" />
                            ))}
                            {getUnreviewedPRCount(issue) > 3 && <span className="text-[10px] text-yellow-500 font-bold">+</span>}
                        </div>
                    )}

                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleOpenFetchPRs(issue)}
                        title="Fetch PRs"
                    >
                        <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => openModal("submitPR", issue)}
                        title="Submit PR"
                    >
                        <Upload className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => openModal("prReview", issue)}
                        title="Review PR"
                    >
                        <GitPullRequest className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => openModal("edit", issue)}
                        title="Edit"
                    >
                        <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        onClick={() => openModal("delete", issue)}
                        title="Delete"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
            ),
        },
    ], [handleOpenFetchPRs, openModal]);

    return (
        <DataTable
            columns={columns}
            data={paginatedIssues}
            loading={loading}
            rowKey="_id"
        />
    );
};

export default IssueTable;
