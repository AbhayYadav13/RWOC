// @ts-nocheck
"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Award,
  ExternalLink,
  Github,
  Loader2,
  Tag,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Spotlight } from "../../../../components/ui/aceternity";
import { Button } from "../../../../components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../../../components/ui/card";
import { eventsApi } from "../../../../lib/events";
import { issuesApi } from "../../../../lib/issues";

const difficultyConfig = {
  low: {
    label: "Low",
    color: "bg-green-600",
    textColor: "text-green-400",
    points: "+10",
  },
  moderate: {
    label: "Moderate",
    color: "bg-yellow-600",
    textColor: "text-yellow-400",
    points: "+25",
  },
  high: {
    label: "High",
    color: "bg-red-600",
    textColor: "text-red-400",
    points: "+50",
  },
};

const statusConfig = {
  open: { label: "Open", color: "bg-green-600" },
  assigned: { label: "Assigned", color: "bg-blue-600" },
  in_progress: { label: "In Progress", color: "bg-yellow-600" },
  resolved: { label: "Resolved", color: "bg-purple-600" },
  closed: { label: "Closed", color: "bg-neutral-600" },
};

export default function IssuesPage({ params }) {
  const unwrappedParams = use(params);
  const { slug } = unwrappedParams;
  const [issues, setIssues] = useState([]);
  const [eventData, setEventData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState(null);
  const [isQualifiedForR2, setIsQualifiedForR2] = useState<boolean | null>(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("teamToken");
    if (!token) {
      router.replace(`/events/${slug}/login`);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch event and issues in parallel
        const [eventRes, issuesRes] = await Promise.all([
          eventsApi.getBySlug(slug),
          issuesApi.getAll(slug),
        ]);

        const event = eventRes.data?.data ?? eventRes.data;
        setEventData(event);

        const issuesList =
          issuesRes.data?.data ?? issuesRes.data?.issues ?? issuesRes.data ?? [];
        setIssues(Array.isArray(issuesList) ? issuesList : []);
      } catch (err: any) {
        console.error("Failed to fetch data:", err);
        if (err.response?.status === 403) {
          setIsQualifiedForR2(false);
        } else if (err.response?.status === 401) {
          localStorage.removeItem("teamToken");
          router.replace(`/events/${slug}/login`);
        } else {
          setError(err.message || "Failed to fetch data");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug, router]);

  // Helper to get current round name
  const currentRound = eventData?.rounds?.find(
    (r) => r.roundNumber === eventData?.currentRound
  );
  const roundName = currentRound?.name || `Round ${eventData?.currentRound || 2}`;

  // Show loading while checking qualification status
  if (loading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center">
        <div className="absolute inset-0 bg-black" />
        <Loader2 className="w-8 h-8 animate-spin text-green-400 relative z-10" />
      </div>
    );
  }

  if (isQualifiedForR2 === false) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-red-900/50 bg-neutral-900/50 backdrop-blur-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-white">
              Access Locked
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-neutral-400">
              {roundName} is only available to teams who have
              qualified from previous rounds.
            </p>
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-sm text-neutral-500">
              Current Status:{" "}
              <span className="text-red-400 font-bold uppercase tracking-wider">
                Not Qualified
              </span>
            </div>
          </CardContent>
          <CardFooter>
            <Link href={`/events/${slug}/dashboard`} className="w-full">
              <Button variant="outline" className="w-full">
                Back to Dashboard
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const difficultyFilters = [
    { value: "all", label: "All" },
    { value: "low", label: "Low" },
    { value: "moderate", label: "Moderate" },
    { value: "high", label: "High" },
  ];

  const statusFilters = [
    { value: "all", label: "All Issues" },
    { value: "available", label: "Available" },
    { value: "in_progress", label: "In Progress" },
    { value: "resolved", label: "Resolved" },
  ];

  // Helper to check if issue has active assignees
  const getActiveCount = (issue: any) => {
    return (issue.assignedTeams || []).filter(
      (t: any) => ['pending', 'working', 'submitted'].includes(t.status)
    ).length;
  };

  // Filter logic: status first, then difficulty
  const filteredIssues = issues.filter((issue: any) => {
    // Status filter
    if (statusFilter !== "all") {
      const activeCount = getActiveCount(issue);
      if (statusFilter === "available") {
        // No active assignees and not resolved
        if (activeCount > 0 || issue.status === "resolved") return false;
      } else if (statusFilter === "in_progress") {
        // Has at least one active assignee but not resolved
        if (activeCount === 0 || issue.status === "resolved") return false;
      } else if (statusFilter === "resolved") {
        if (issue.status !== "resolved") return false;
      }
    }
    // Difficulty filter
    if (difficultyFilter !== "all" && issue.difficulty !== difficultyFilter) {
      return false;
    }
    return true;
  });

  // Count issues per status for badges
  const availableCount = issues.filter((i: any) => getActiveCount(i) === 0 && i.status !== "resolved").length;
  const inProgressCount = issues.filter((i: any) => getActiveCount(i) > 0 && i.status !== "resolved").length;
  const resolvedCount = issues.filter((i: any) => i.status === "resolved").length;

  return (
    <div className="relative min-h-screen">
      {/* Hero Section */}
      <section className="relative py-16 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-black" />
          <Spotlight
            className="-top-40 left-0 md:left-60 md:-top-20"
            fill="rgba(34, 197, 94, 0.05)"
          />
        </div>

        <div className="relative z-10 container max-w-6xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-900/80 border border-neutral-800 mb-6">
              <Github className="w-4 h-4 text-green-400" />
              <span className="text-sm text-neutral-300">{roundName}</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-4">
              Available Issues
            </h1>
            <p className="text-lg text-neutral-400 max-w-2xl">
              Choose issues to work on and earn points for your team. Request
              assignment, submit PRs, and climb the leaderboard!
            </p>
          </motion.div>

          {/* Status Filter Tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            {statusFilters.map((f) => {
              const count = f.value === "all" ? issues.length
                : f.value === "available" ? availableCount
                  : f.value === "in_progress" ? inProgressCount
                    : resolvedCount;
              return (
                <button
                  key={f.value}
                  onClick={() => setStatusFilter(f.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${statusFilter === f.value
                      ? "bg-green-600 text-white"
                      : "bg-neutral-900 text-neutral-400 hover:bg-neutral-800 hover:text-white border border-neutral-800"
                    }`}
                >
                  {f.label}
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${statusFilter === f.value ? "bg-green-500/30" : "bg-neutral-800"
                    }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Difficulty Filter Pills */}
          <div className="flex flex-wrap gap-2 mb-8">
            <span className="text-neutral-500 text-sm mr-2 self-center">Difficulty:</span>
            {difficultyFilters.map((f) => (
              <button
                key={f.value}
                onClick={() => setDifficultyFilter(f.value)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${difficultyFilter === f.value
                    ? "bg-neutral-700 text-white"
                    : "bg-neutral-900/50 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 border border-neutral-800/50"
                  }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Issues Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-green-400" />
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
              <p className="text-neutral-400">{error}</p>
            </div>
          ) : filteredIssues.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredIssues.map((issue, i) => {
                const diffConfig =
                  difficultyConfig[issue.difficulty] || difficultyConfig.low;
                const statConfig =
                  statusConfig[issue.status] || statusConfig.open;
                const approvedCount = issue.assignedTeams?.filter((t: any) => t.status === 'approved').length ?? 0;
                const rejectedCount = issue.assignedTeams?.filter((t: any) => t.status === 'rejected').length ?? 0;
                const workingCount = issue.assignedTeams?.filter(
                  (t: any) => ['pending', 'working', 'submitted'].includes(t.status)
                ).length ?? 0;
                const assignedCount = workingCount;
                const maxAssignees = issue.maxAssignees || 3;
                const waitingCount = issue.waitingCount ?? 0;

                return (
                  <motion.div
                    key={issue._id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card
                      className={`group hover:border-green-500/30 transition-all duration-300 h-full flex flex-col ${issue.isAssigned
                        ? "border-green-500/50 bg-green-950/10"
                        : ""
                        } ${issue.isWaiting
                          ? "border-yellow-500/50 bg-yellow-950/10"
                          : ""
                        }`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <CardTitle className="text-lg group-hover:text-green-400 transition-colors line-clamp-2">
                              {issue.title}
                            </CardTitle>
                            {/* Team assignment status badge */}
                            {issue.isAssigned && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 mt-2 rounded-full text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                                ✓ You are assigned
                              </span>
                            )}
                            {issue.isWaiting && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 mt-2 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                                ⏳ In waiting queue
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 items-end">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium text-white ${diffConfig.color}`}
                            >
                              {diffConfig.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium text-white ${statConfig.color}`}
                            >
                              {statConfig.label}
                            </span>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="flex-1 pt-0 space-y-4">
                        {issue.description && (
                          <p className="text-sm text-neutral-400 line-clamp-2">
                            {issue.description}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {issue.labels?.map((label, j) => (
                            <span
                              key={j}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-800/50 text-xs text-neutral-400"
                            >
                              <Tag className="w-3 h-3" />
                              {label}
                            </span>
                          ))}
                        </div>

                        <div className="flex flex-col gap-2 pt-2 border-t border-neutral-800/50">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-3 text-neutral-500">
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {assignedCount}/{maxAssignees} working
                              </span>
                              <span className="flex items-center gap-1">
                                <Award className="w-3 h-3" />
                                <span className={diffConfig.textColor}>
                                  {issue.successPoints || diffConfig.points} pts
                                </span>
                              </span>
                            </div>
                            {waitingCount > 0 && (
                              <span className="text-yellow-500 text-[10px]">
                                {waitingCount} waiting
                              </span>
                            )}
                          </div>
                          <div className="flex gap-2 text-[10px] text-neutral-500">
                            {approvedCount > 0 && (
                              <span className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                {approvedCount} approved
                              </span>
                            )}
                            {rejectedCount > 0 && (
                              <span className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                {rejectedCount} rejected
                              </span>
                            )}
                          </div>
                        </div>
                        {issue.repository && (
                          <span className="text-neutral-500 text-xs truncate max-w-[120px]">
                            {issue.repository}
                          </span>
                        )}
                      </CardContent>

                      <CardFooter className="pt-3 flex gap-2">
                        <Link
                          href={`/events/${slug}/issues/${issue._id}`}
                          className="flex-1"
                        >
                          <Button
                            variant="default"
                            className="w-full"
                            size="sm"
                          >
                            View Details
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        </Link>
                        {issue.issueUrl && (
                          <a
                            href={issue.issueUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="outline" size="sm">
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </a>
                        )}
                      </CardFooter>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <Github className="w-16 h-16 text-neutral-700 mx-auto mb-4" />
              <p className="text-neutral-500 text-lg mb-2">No issues available</p>
              <p className="text-neutral-600">Check back later for new issues</p>
            </motion.div>
          )}
        </div>
      </section >
    </div >
  );
}
