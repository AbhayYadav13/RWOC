/**
 * Status Badge Component
 * Displays status indicators with appropriate colors
 */
const StatusBadge = ({ status, size = "sm" }) => {
  const statusConfig = {
    // Event statuses
    draft: { label: "Coming Soon", color: "bg-gray-500/20 text-gray-400" },
    published: { label: "Coming Soon", color: "bg-blue-500/20 text-blue-400" },
    registration: {
      label: "Registration Started",
      color: "bg-green-500/20 text-green-400",
    },
    ongoing: { label: "Ongoing", color: "bg-cyan-500/20 text-cyan-400" },
    completed: {
      label: "Event Completed",
      color: "bg-indigo-500/20 text-indigo-400",
    },

    // Quiz statuses
    active: { label: "Active", color: "bg-green-500/20 text-green-400" },
    live: { label: "Live", color: "bg-red-500/20 text-red-400", pulse: true },

    // Team/Admin statuses
    true: { label: "Active", color: "bg-green-500/20 text-green-400" },
    false: { label: "Inactive", color: "bg-gray-500/20 text-gray-400" },

    // Issue statuses
    open: { label: "Open", color: "bg-green-500/20 text-green-400" },
    assigned: { label: "Assigned", color: "bg-blue-500/20 text-blue-400" },
    in_progress: {
      label: "In Progress",
      color: "bg-yellow-500/20 text-yellow-400",
    },
    resolved: { label: "Resolved", color: "bg-purple-500/20 text-purple-400" },
    closed: { label: "Closed", color: "bg-gray-500/20 text-gray-400" },

    // Submission statuses
    pending: { label: "Pending", color: "bg-yellow-500/20 text-yellow-400" },
    reviewing: { label: "Reviewing", color: "bg-blue-500/20 text-blue-400" },
    approved: { label: "Approved", color: "bg-green-500/20 text-green-400" },
    rejected: { label: "Rejected", color: "bg-red-500/20 text-red-400" },

    // Assignment statuses
    working: { label: "Working", color: "bg-blue-500/20 text-blue-400" },
    submitted: {
      label: "Submitted",
      color: "bg-yellow-500/20 text-yellow-400",
    },
    withdrawn: { label: "Withdrawn", color: "bg-gray-500/20 text-gray-400" },

    // Roles
    super_admin: {
      label: "Super Admin",
      color: "bg-purple-500/20 text-purple-400",
    },
    admin: { label: "Admin", color: "bg-blue-500/20 text-blue-400" },

    // Difficulty
    low: { label: "Low", color: "bg-green-500/20 text-green-400" },
    moderate: { label: "Moderate", color: "bg-yellow-500/20 text-yellow-400" },
    high: { label: "High", color: "bg-red-500/20 text-red-400" },

    // Quiz modes
    static: { label: "Static", color: "bg-blue-500/20 text-blue-400" },
  };

  const config = statusConfig[status] ||
    statusConfig[String(status)] || {
    label: status,
    color: "bg-gray-500/20 text-gray-400",
  };

  const sizeClasses = {
    xs: "text-xs px-2 py-0.5",
    sm: "text-xs px-2.5 py-1",
    md: "text-sm px-3 py-1.5",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${config.color} ${sizeClasses[size]}`}
    >
      {config.pulse && (
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span>
        </span>
      )}
      {config.label}
    </span>
  );
};

export default StatusBadge;
