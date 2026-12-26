import type {
  AggregateRow,
  CategoryStats,
  CategoryTrend,
  City,
  CityStats,
  MonthlyTrend,
  NeighborhoodDetail,
  NeighborhoodSummary,
  Summary,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiFetch<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const url = new URL(path, API_BASE_URL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new ApiError(response.status, `${response.status} ${response.statusText} for ${url}`);
  }
  return response.json() as Promise<T>;
}

type AggregateFilters = {
  city?: City;
  category?: string;
  neighborhood_id?: string;
  start_date?: string;
  end_date?: string;
};

const PAGE_SIZE = 20000; // the API's maximum per request

export const api = {
  /** Every matching row. One city can have more rows than the API returns at once, and
   * stopping at the first page made the totals too low (Chicago showed 384,297 of 474,941). */
  getAllAggregates: async (filters?: AggregateFilters): Promise<AggregateRow[]> => {
    const rows: AggregateRow[] = [];
    for (;;) {
      const page = await apiFetch<AggregateRow[]>("/api/aggregates", { ...filters, limit: PAGE_SIZE, offset: rows.length });
      rows.push(...page);
      if (page.length < PAGE_SIZE) return rows;
    }
  },
  getSummary: () => apiFetch<Summary>("/api/summary"),
  getCities: () => apiFetch<CityStats[]>("/api/cities"),
  getCategories: () => apiFetch<CategoryStats[]>("/api/categories"),
  getNeighborhoods: (city?: City) =>
    apiFetch<NeighborhoodSummary[]>("/api/neighborhoods", { city }),
  getNeighborhood: (id: string) => apiFetch<NeighborhoodDetail>(`/api/neighborhoods/${id}`),
  getMonthlyTrends: (filters?: { city?: City; category?: string }) =>
    apiFetch<MonthlyTrend[]>("/api/trends/monthly", filters),
  getCategoryTrends: (city?: City) => apiFetch<CategoryTrend[]>("/api/trends/categories", { city }),
};
