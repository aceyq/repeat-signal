import { Reveal } from "@/components/ui/reveal";
import { ChapterIntro } from "@/components/ui/chapter-intro";
import { CaseStudyCard } from "@/components/cards/case-study-card";
import { UnansweredQuestion } from "@/components/sections/investigation";
import { CASE_STUDIES } from "@/lib/case-studies";

export function CaseStudiesSection() {
  return (
    <section id="chapter-9" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-32">
      <ChapterIntro>
        <Reveal>
          <p className="text-sm uppercase tracking-[0.3em] text-muted">Chapter 09 &middot; The Stories</p>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="mt-4 max-w-xl text-balance font-display text-3xl font-medium tracking-tight sm:text-4xl">
            The question that started this still has no number
          </h2>
        </Reveal>
      </ChapterIntro>
      <UnansweredQuestion />

      <div className="mt-12 grid grid-cols-1 items-start gap-6">
        {CASE_STUDIES.map((caseStudy, i) => (
          <CaseStudyCard key={caseStudy.city} caseStudy={caseStudy} delay={0.1 * i} />
        ))}
      </div>

      <Reveal delay={0.4}>
        <p className="mt-10 max-w-2xl text-sm text-muted">
          None of this implies any of the incidents in this project&apos;s dataset involve the
          people named above. These cases come from published reporting and government reports,
          linked at their source. No one was identified from the open incident data. See{" "}
          <a
            href="https://github.com/aceyq/repeat-signal/blob/main/docs/ETHICS.md"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-border underline-offset-4 hover:text-accent"
          >
            docs/ETHICS.md
          </a>{" "}
          for the full policy.
        </p>
      </Reveal>
    </section>
  );
}
