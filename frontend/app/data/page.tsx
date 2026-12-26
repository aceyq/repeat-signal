import type { Metadata } from "next";
import snapshot from "@/data/site-snapshot.json";
import { FilterProvider } from "@/lib/filter-context";
import MapSection from "@/components/sections/map-section-lazy";
import { TrendsSection } from "@/components/sections/trends-section";
import { ExploreChapter } from "@/components/sections/explore-chapter";
import type { CategoryStats, CategoryTrend, MonthlyTrend, Summary } from "@/lib/types";

export const metadata: Metadata = {
  title: "Explore the data | Repeat Signal",
  description: "Every category of report in Chicago, New York, and San Francisco, by neighborhood and month.",
};

// Totals only change when the pipeline runs, so they come from a committed snapshot and
// show at once. The map and lookup still call the API, which may need a moment to wake.
const { summary, monthlyTrends, categoryTrends, categories } = snapshot as {
  summary: Summary;
  monthlyTrends: MonthlyTrend[];
  categoryTrends: CategoryTrend[];
  categories: CategoryStats[];
};

export default function DataPage() {
  return (
    <FilterProvider>
      <section className="mx-auto max-w-3xl px-6 py-20 sm:py-28">
        <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">The full record</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          Everything the three cities published, in all 21 categories. These are counts of rows in the
          source files. They show where reports are written, which depends on how many people pass through
          and how each city files things. They don&apos;t show where people are safe.
        </p>
      </section>
      <MapSection />
      <TrendsSection monthlyTrends={monthlyTrends} categoryTrends={categoryTrends} cityTotals={summary.cities} />
      <ExploreChapter categories={categories} />
    </FilterProvider>
  );
}
