import {
  Activity,
  BarChart,
  ChevronRight,
  Clock,
  Radio,
  TrendingUp,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import {
  IconBox,
  OutlineButton,
  PrimaryButton,
  TextAccent,
} from "../components/ui/aceternity";
import { BackgroundGradient } from "../components/ui/background-gradient";
import { LampContainer } from "../components/ui/lamp";

const Dashboard = () => {
  return (
    <div className="space-y-8 page-enter relative">
      {/* Lamp Effect Header */}
      <LampContainer className="bg-transparent min-h-[300px] sm:min-h-[350px] -mt-6 -mx-4 sm:-mt-8 sm:-mx-6 lg:-mx-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="text-center px-4"
        >
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-foreground">
            Welcome back, <TextAccent bold>Admin</TextAccent>
          </h1>
          <p className="text-muted-foreground mt-2 sm:mt-3 text-sm sm:text-base lg:text-lg">
            Manage your quizzes and participants
          </p>
          <div className="flex items-center justify-center gap-2 sm:gap-3 mt-4 sm:mt-6 px-3 sm:px-5 py-2 sm:py-3 bg-secondary/30 rounded-xl sm:rounded-2xl border border-border inline-flex">
            <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
            <span className="text-xs sm:text-sm text-muted-foreground">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        </motion.div>
      </LampContainer>

      {/* Cards Grid with BackgroundGradient */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 relative z-10 -mt-16 sm:-mt-20 lg:-mt-24 px-4 sm:px-0">
        {/* Live Quiz Card */}
        <BackgroundGradient containerClassName="h-full">
          <Link
            to="/live-quiz"
            className="bg-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 h-full cursor-pointer group border border-border hover:border-transparent transition-colors block"
          >
            <div className="flex flex-col h-full">
              <div className="flex items-start justify-between mb-6">
                <IconBox className="transition-transform duration-300 group-hover:scale-110">
                  <Radio className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7" />
                </IconBox>
                <span className="badge badge-live">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  LIVE
                </span>
              </div>

              <div className="flex-1">
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground mb-2">
                  Live Quiz
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Create and manage live quizzes with real-time participant
                  tracking and instant leaderboards.
                </p>
              </div>

              <div className="mt-4 sm:mt-6 lg:mt-8">
                <PrimaryButton className="w-full text-xs sm:text-sm group-hover:-translate-y-0.5 transition-transform">
                  <span>Manage Live Quizzes</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </PrimaryButton>
              </div>
            </div>
          </Link>
        </BackgroundGradient>

        {/* Static Quiz Card */}
        <BackgroundGradient containerClassName="h-full">
          <Link
            to="/quizzes"
            className="bg-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 h-full cursor-pointer group border border-border hover:border-transparent transition-colors block"
          >
            <div className="flex flex-col h-full">
              <div className="flex items-start justify-between mb-6">
                <IconBox className="transition-transform duration-300 group-hover:scale-110">
                  <BarChart className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7" />
                </IconBox>
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Activity className="h-4 w-4" />
                </div>
              </div>

              <div className="flex-1">
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground mb-2">
                  Static Quizzes
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Traditional quizzes that teams can take at their own pace with automatic scoring.
                </p>
              </div>

              <div className="mt-4 sm:mt-6 lg:mt-8">
                <OutlineButton className="w-full text-xs sm:text-sm group-hover:-translate-y-0.5 transition-transform">
                  <span>Manage Quizzes</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </OutlineButton>
              </div>
            </div>
          </Link>
        </BackgroundGradient>

        {/* Teams Card */}
        <BackgroundGradient containerClassName="h-full">
          <Link
            to="/teams"
            className="bg-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 h-full cursor-pointer group border border-border hover:border-transparent transition-colors block"
          >
            <div className="flex flex-col h-full">
              <div className="flex items-start justify-between mb-6">
                <IconBox className="transition-transform duration-300 group-hover:scale-110">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7" />
                </IconBox>
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <TrendingUp className="h-4 w-4" />
                  <span>View All</span>
                </div>
              </div>

              <div className="flex-1">
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground mb-2">
                  Teams
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  View and manage all registered teams, members, and contact information.
                </p>
              </div>

              <div className="mt-4 sm:mt-6 lg:mt-8">
                <OutlineButton className="w-full text-xs sm:text-sm group-hover:-translate-y-0.5 transition-transform">
                  <span>View Teams</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </OutlineButton>
              </div>
            </div>
          </Link>
        </BackgroundGradient>
      </div>
    </div>
  );
};

export default Dashboard;
