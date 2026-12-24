import { ChevronRight, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Quiz2Admin from "../components/Quiz2Admin";
import { IconBox, OutlineButton } from "../components/ui/aceternity";

const LiveQuiz = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 sm:space-y-8 page-enter relative">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          <IconBox>
            <Zap className="h-5 w-5 sm:h-6 sm:w-6" />
          </IconBox>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">
              Live Quiz Management
            </h1>
            <p className="text-muted-foreground text-xs sm:text-sm mt-0.5">
              Create and control real-time quiz sessions
            </p>
          </div>
        </div>
        <OutlineButton onClick={() => navigate("/")} className="text-xs sm:text-sm">
          <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 rotate-180" />
          <span className="hidden sm:inline">Back to Dashboard</span>
          <span className="sm:hidden">← Back</span>
        </OutlineButton>
      </div>
      <Quiz2Admin />
    </div>
  );
};

export default LiveQuiz;
