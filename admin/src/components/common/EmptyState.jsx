import {
  FileText,
  Users,
  FolderOpen,
  Search,
  AlertCircle,
  Calendar,
} from "lucide-react";

// Variant configurations
const variants = {
  events: {
    icon: Calendar,
    title: "No events yet",
    description: "Create your first event to get started.",
  },
  teams: {
    icon: Users,
    title: "No teams registered",
    description: "Teams will appear here once they register for this event.",
  },
  quizzes: {
    icon: FileText,
    title: "No quizzes yet",
    description: "Create your first quiz to get started with this event.",
  },
  issues: {
    icon: FolderOpen,
    title: "No issues created",
    description: "Create issues for Round 2 to enable team assignments.",
  },
  submissions: {
    icon: FileText,
    title: "No submissions yet",
    description:
      "Submissions will appear here once teams submit their documentation.",
  },
};

/**
 * Empty State Component
 * Displays when there's no data to show
 */
const EmptyState = ({
  variant,
  icon: IconProp,
  title: titleProp,
  description: descriptionProp,
  action,
  actionLabel,
}) => {
  // Get variant config or use props
  const variantConfig = variant ? variants[variant] : {};
  const Icon = IconProp || variantConfig.icon || FolderOpen;
  const title = titleProp || variantConfig.title || "No data found";
  const description =
    descriptionProp ||
    variantConfig.description ||
    "There are no items to display.";

  // Handle action - can be a function or an object with {label, onClick}
  const handleAction =
    typeof action === "function" ? action : action?.onClick || null;
  const buttonLabel =
    actionLabel ||
    (typeof action === "object" ? action?.label : null) ||
    "Take Action";

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="w-16 h-16 rounded-2xl bg-secondary/50 flex items-center justify-center mb-4">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
        {description}
      </p>
      {handleAction && (
        <button
          onClick={handleAction}
          className="px-4 py-2 bg-[rgb(var(--accent-rgb))] hover:bg-[rgb(var(--accent-rgb))]/90 text-white rounded-xl font-medium text-sm transition-colors"
        >
          {buttonLabel}
        </button>
      )}
    </div>
  );
};

// Pre-configured empty states for common use cases
export const EmptyTeams = ({ action }) => (
  <EmptyState
    icon={Users}
    title="No teams registered"
    description="Teams will appear here once they register for this event."
    action={action}
    actionLabel="Import Teams"
  />
);

export const EmptyQuizzes = ({ action }) => (
  <EmptyState
    icon={FileText}
    title="No quizzes yet"
    description="Create your first quiz to get started with this event."
    action={action}
    actionLabel="Create Quiz"
  />
);

export const EmptyIssues = ({ action }) => (
  <EmptyState
    icon={FolderOpen}
    title="No issues created"
    description="Create issues for Round 2 to enable team assignments."
    action={action}
    actionLabel="Create Issue"
  />
);

export const EmptySubmissions = () => (
  <EmptyState
    icon={FileText}
    title="No submissions yet"
    description="Submissions will appear here once teams submit their documentation."
  />
);

export const EmptySearch = ({ query }) => (
  <EmptyState
    icon={Search}
    title="No results found"
    description={`No items match "${query}". Try adjusting your search.`}
  />
);

export const ErrorState = ({ message, onRetry }) => (
  <EmptyState
    icon={AlertCircle}
    title="Something went wrong"
    description={message || "An error occurred while loading data."}
    action={onRetry}
    actionLabel="Try Again"
  />
);

export default EmptyState;
