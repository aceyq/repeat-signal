import snapshot from "@/data/site-snapshot.json";
import type { CategoryStats, CategoryTrend, MonthlyTrend, Summary } from "@/lib/types";
import { FilterProvider } from "@/lib/filter-context";
import { ChapterNav } from "@/components/ui/chapter-nav";
import { CallChapter } from "@/components/sections/call-chapter";
import { ResponseChapter } from "@/components/sections/response-chapter";
import { PremiseSection } from "@/components/sections/premise-section";
import { StatsSection } from "@/components/sections/stats-section";
import { LimitsSection } from "@/components/sections/limits-section";
import MapSection from "@/components/sections/map-section-lazy";
import { TrendsSection } from "@/components/sections/trends-section";
import { CaseStudiesSection } from "@/components/sections/case-studies-section";
import { ExploreChapter } from "@/components/sections/explore-chapter";
import { ContinueSection } from "@/components/sections/continue-section";

// The data only changes when the pipeline is re-run, so the homepage reads a committed
// snapshot of it and loads right away, even while the free-tier backend is asleep. The
// map and filters still call the API. backend/tests/test_trends.py checks that this
// snapshot and the API agree.
const { summary, monthlyTrends, categoryTrends, categories } = snapshot as {
  summary: Summary;
  monthlyTrends: MonthlyTrend[];
  categoryTrends: CategoryTrend[];
  categories: CategoryStats[];
};

export default function Home() {
  return (
    <FilterProvider>
      <ChapterNav />
      <CallChapter />
      <ResponseChapter />
      <PremiseSection />
      <StatsSection summary={summary} />
      <LimitsSection />
      <MapSection />
      <TrendsSection
        monthlyTrends={monthlyTrends}
        categoryTrends={categoryTrends}
        cityTotals={summary.cities}
      />
      <CaseStudiesSection />
      <ExploreChapter categories={categories} />
      <ContinueSection />
    </FilterProvider>
  );
}
