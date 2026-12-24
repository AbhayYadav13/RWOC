// @ts-nocheck
"use client";

import { motion } from "framer-motion";
import { Award, Loader2, Medal, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Spotlight } from "../../../../components/ui/aceternity";
import { Card, CardContent } from "../../../../components/ui/card";
import { Button } from "../../../../components/ui/button";
import { issuesApi } from "../../../../lib/issues";
import { eventsApi } from "../../../../lib/events";

export default function LeaderboardPage({ params }) {
  const unwrappedParams = use(params);
  const { slug } = unwrappedParams;
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRound, setSelectedRound] = useState(1);
  const [currentRound, setCurrentRound] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const fetchEvent = async () => {
      try {
        const response = await eventsApi.getBySlug(slug);
        // Handle nested response: data.data or data.event or data directly
        const eventData = response.data?.data ?? response.data?.event ?? response.data;
        console.log("[Leaderboard] Event data:", eventData);

        if (isMounted && eventData) {
          const round = eventData.currentRound || 0;
          console.log("[Leaderboard] currentRound:", round);
          setCurrentRound(round);
          // Auto-select the latest available round on initial load
          if (round > 0) {
            setSelectedRound((prev) => (prev > round ? round : prev));
          }
        }
      } catch (error) {
        console.error("Failed to fetch event", error);
      }
    };
    fetchEvent();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const fetchLeaderboard = async (isBackground = false) => {
      try {
        const response = await issuesApi.getLeaderboard(slug, selectedRound);
        const data =
          response.data?.data ?? response.data?.teams ?? response.data ?? [];
        if (isMounted) {
          setLeaderboard(Array.isArray(data) ? data : []);
          setError(null);
        }
      } catch (err) {
        // Console log removed to reduce noise
        if (isMounted && !isBackground) {
          setError("Leaderboard not available yet");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchLeaderboard();

    // Only poll for Round 3 (Issues) as per requirement
    let intervalId;
    if (selectedRound === 3) {
      intervalId = setInterval(() => {
        fetchLeaderboard(true);
      }, 10000);
    }

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [slug, selectedRound]);

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-yellow-400" />;
      case 2:
        return <Medal className="w-6 h-6 text-neutral-300" />;
      case 3:
        return <Medal className="w-6 h-6 text-amber-600" />;
      default:
        return (
          <span className="w-6 h-6 flex items-center justify-center text-neutral-500 font-bold">
            {rank}
          </span>
        );
    }
  };

  const getRankBg = (rank) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-500/10 to-amber-500/5 border-yellow-500/20";
      case 2:
        return "bg-gradient-to-r from-neutral-400/10 to-neutral-500/5 border-neutral-400/20";
      case 3:
        return "bg-gradient-to-r from-amber-600/10 to-amber-700/5 border-amber-600/20";
      default:
        return "bg-neutral-900/50 border-neutral-800";
    }
  };

  return (
    <div className="relative min-h-screen">
      {/* Hero Section */}
      <section className="relative py-16 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-black" />
          <Spotlight
            className="-top-40 left-0 md:left-60 md:-top-20"
            fill="rgba(168, 85, 247, 0.05)"
          />
        </div>

        <div className="relative z-10 container max-w-4xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-900/80 border border-neutral-800 mb-6">
              <Trophy className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-neutral-300">
                Round {selectedRound} Leaderboard
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-4">
              Team Rankings
            </h1>
            <p className="text-lg text-neutral-400 max-w-xl mx-auto">
              See which teams are leading the competition based on issues
              resolved and points earned.
            </p>
          </motion.div>

          {/* Round Selector */}
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {/* Always show Round 1 */}
            <Button
              variant={selectedRound === 1 ? "default" : "outline"}
              onClick={() => setSelectedRound(1)}
              className={`min-w-[120px] ${selectedRound === 1 ? "bg-purple-600 hover:bg-purple-700" : ""}`}
            >
              <div className="flex flex-col items-center">
                <span>Round 1</span>
                <span className="text-xs opacity-70">Quiz</span>
              </div>
            </Button>

            {/* Show Round 2 if currentRound >= 2 */}
            {currentRound >= 2 && (
              <Button
                variant={selectedRound === 2 ? "default" : "outline"}
                onClick={() => setSelectedRound(2)}
                className={`min-w-[120px] ${selectedRound === 2 ? "bg-purple-600 hover:bg-purple-700" : ""}`}
              >
                <div className="flex flex-col items-center">
                  <span>Round 2</span>
                  <span className="text-xs opacity-70">Live Quiz</span>
                </div>
              </Button>
            )}

            {/* Show Round 3 if currentRound >= 3 */}
            {currentRound >= 3 && (
              <Button
                variant={selectedRound === 3 ? "default" : "outline"}
                onClick={() => setSelectedRound(3)}
                className={`min-w-[120px] ${selectedRound === 3 ? "bg-purple-600 hover:bg-purple-700" : ""}`}
              >
                <div className="flex flex-col items-center">
                  <span>Round 3</span>
                  <span className="text-xs opacity-70">Issues</span>
                </div>
              </Button>
            )}
          </div>

          {/* Current Round Indicator */}
          {currentRound > 0 && (
            <div className="text-center mb-6">
              <span className="text-sm text-neutral-500">
                Currently in Round {currentRound}
              </span>
            </div>
          )}

          {/* Leaderboard Table */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
            </div>
          ) : error ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <Trophy className="w-16 h-16 text-neutral-700 mx-auto mb-4" />
              <p className="text-neutral-500 text-lg">{error}</p>
              <p className="text-neutral-600 mt-2">
                Check back once the round starts
              </p>
            </motion.div>
          ) : leaderboard.length > 0 ? (
            <div className="space-y-3">
              {/* Header */}
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-sm font-medium text-neutral-500">
                <div className="col-span-1">#</div>
                <div className="col-span-6">Team</div>
                <div className="col-span-2 text-center">
                  {selectedRound >= 3 ? "Issues" : "Correct"}
                </div>
                <div className="col-span-3 text-right">Points</div>
              </div>

              {/* Rows */}
              {leaderboard.map((team, i) => {
                const rank = team.rank || i + 1;

                return (
                  <motion.div
                    key={team._id || team.teamId || i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card
                      className={`${getRankBg(rank)} transition-all hover:scale-[1.01]`}
                    >
                      <CardContent className="py-4 px-6">
                        <div className="grid grid-cols-12 gap-4 items-center">
                          {/* Rank */}
                          <div className="col-span-1">{getRankIcon(rank)}</div>

                          {/* Team Info */}
                          <div className="col-span-6">
                            <p className="font-semibold text-white">
                              {team.teamName || team.name}
                            </p>
                            <p className="text-sm text-neutral-500">
                              {team.collegeName || team.college}
                            </p>
                          </div>

                          {/* Stats Count */}
                          <div className="col-span-2 text-center">
                            <span className="flex items-center justify-center gap-1.5 text-neutral-400">
                              <Award className="w-4 h-4" />
                              {team.meta?.issues ??
                                team.meta?.correct ??
                                team.issuesResolved ??
                                0}
                            </span>
                          </div>

                          {/* Points */}
                          <div className="col-span-3 text-right">
                            <span
                              className={`text-xl font-bold ${rank === 1 ? "text-yellow-400" : rank === 2 ? "text-neutral-300" : rank === 3 ? "text-amber-600" : "text-white"}`}
                            >
                              {team.totalPoints || team.points || 0}
                            </span>
                            <span className="text-neutral-500 text-sm ml-1">
                              pts
                            </span>
                          </div>
                        </div>
                      </CardContent>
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
              <Users className="w-16 h-16 text-neutral-700 mx-auto mb-4" />
              <p className="text-neutral-500 text-lg">No rankings yet</p>
              <p className="text-neutral-600 mt-2">
                {selectedRound < 3
                  ? "Participate in the quiz to see your ranking"
                  : "Start solving issues to appear on the leaderboard"}
              </p>
              <Link
                href={
                  selectedRound < 3
                    ? `/events/${slug}/quizzes`
                    : `/events/${slug}/issues`
                }
              >
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="mt-6 px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium transition-colors"
                >
                  {selectedRound < 3 ? "Go to Quizzes" : "Browse Issues"}
                </motion.button>
              </Link>
            </motion.div>
          )}
        </div>
      </section >
    </div >
  );
}
