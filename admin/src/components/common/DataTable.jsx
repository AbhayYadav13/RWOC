import { ChevronDown, ChevronUp, ChevronsUpDown, Search } from "lucide-react";
import { useState } from "react";

/**
 * Reusable Data Table Component
 * Supports sorting, searching, and custom rendering
 */
const DataTable = ({
  columns,
  data,
  loading = false,
  searchable = false,
  searchPlaceholder = "Search...",
  emptyComponent,
  onRowClick,
  rowKey = "_id",
}) => {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [searchQuery, setSearchQuery] = useState("");

  // Handle sorting
  const handleSort = (key) => {
    if (!columns.find((col) => col.key === key)?.sortable) return;

    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Filter data by search query
  const filteredData =
    searchable && searchQuery
      ? data.filter((row) =>
        columns.some((col) => {
          const value = col.key.includes(".")
            ? col.key.split(".").reduce((obj, key) => obj?.[key], row)
            : row[col.key];
          return String(value || "")
            .toLowerCase()
            .includes(searchQuery.toLowerCase());
        }),
      )
      : data;

  // Sort filtered data
  const sortedData = sortConfig.key
    ? [...filteredData].sort((a, b) => {
      const aVal = sortConfig.key.includes(".")
        ? sortConfig.key.split(".").reduce((obj, key) => obj?.[key], a)
        : a[sortConfig.key];
      const bVal = sortConfig.key.includes(".")
        ? sortConfig.key.split(".").reduce((obj, key) => obj?.[key], b)
        : b[sortConfig.key];

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    })
    : filteredData;

  const getSortIcon = (key) => {
    if (sortConfig.key !== key)
      return <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />;
    return sortConfig.direction === "asc" ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    );
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      {searchable && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--accent-rgb))] focus:border-transparent"
          />
        </div>
      )}

      {/* Table */}
      <div className="table-premium overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className={col.sortable ? "cursor-pointer select-none" : ""}
                  style={{ width: col.width }}
                >
                  <div className="flex items-center gap-2">
                    {col.label}
                    {col.sortable && getSortIcon(col.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      <div className="h-4 bg-secondary rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : sortedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-8">
                  {emptyComponent || (
                    <p className="text-muted-foreground">No data available</p>
                  )}
                </td>
              </tr>
            ) : (
              sortedData.map((row) => (
                <tr
                  key={row[rowKey]}
                  onClick={() => onRowClick?.(row)}
                  className={onRowClick ? "cursor-pointer" : ""}
                >
                  {columns.map((col) => {
                    const value = col.key.includes(".")
                      ? col.key.split(".").reduce((obj, key) => obj?.[key], row)
                      : row[col.key];

                    return (
                      <td key={col.key}>
                        {col.render ? col.render(value, row) : value}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;
