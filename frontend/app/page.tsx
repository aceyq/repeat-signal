import { ChapterNav } from "@/components/ui/chapter-nav";
import { CallChapter } from "@/components/sections/call-chapter";
import { ResponseChapter } from "@/components/sections/response-chapter";
import { PremiseSection } from "@/components/sections/premise-section";
import {
  CrowdChapter,
  DecisionChapter,
  DoubtChapter,
  RecordChapter,
  ShuffleChapter,
  SignalChapter,
} from "@/components/sections/investigation";
import { CaseStudiesSection } from "@/components/sections/case-studies-section";
import { ContinueSection } from "@/components/sections/continue-section";

export default function Home() {
  return (
    <>
      <ChapterNav />
      <CallChapter />
      <ResponseChapter />
      <PremiseSection />
      <RecordChapter />
      <CrowdChapter />
      <ShuffleChapter />
      <SignalChapter />
      <DoubtChapter />
      <DecisionChapter />
      <CaseStudiesSection />
      <ContinueSection />
    </>
  );
}
