export type SortDirection = "asc" | "desc";

export type TableViewOptions<T> = {
  readonly rows: readonly T[];
  readonly query: string;
  readonly matches: (row: T, normalizedQuery: string) => boolean;
  readonly sortBy: (row: T) => string | number;
  readonly direction: SortDirection;
  readonly page: number;
  readonly pageSize: number;
};

export type TableViewResult<T> = {
  readonly filteredCount: number;
  readonly totalPages: number;
  readonly page: number;
  readonly showSearch: boolean;
  readonly showPagination: boolean;
  readonly sortedRows: readonly T[];
  readonly pageRows: readonly T[];
};

export function computeTableView<T>(options: TableViewOptions<T>): TableViewResult<T> {
  const normalizedQuery = options.query.trim().toLowerCase();
  const showSearch = options.rows.length > options.pageSize || normalizedQuery !== "";

  const filtered =
    normalizedQuery === "" ? [...options.rows] : options.rows.filter((row) => options.matches(row, normalizedQuery));

  const mult = options.direction === "asc" ? 1 : -1;
  const sortedRows = [...filtered].sort((left, right) => {
    const a = options.sortBy(left);
    const b = options.sortBy(right);
    if (typeof a === "number" && typeof b === "number") return (a - b) * mult;
    return String(a).localeCompare(String(b), "ru") * mult;
  });

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / options.pageSize));
  const safePage = Math.min(Math.max(1, options.page), totalPages);
  const start = (safePage - 1) * options.pageSize;
  const pageRows = sortedRows.slice(start, start + options.pageSize);

  return {
    filteredCount: sortedRows.length,
    totalPages,
    page: safePage,
    showSearch,
    showPagination: totalPages > 1,
    sortedRows,
    pageRows,
  };
}
