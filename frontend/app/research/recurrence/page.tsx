import type { Metadata } from "next";
import Link from "next/link";
import { Intro } from "@/components/intro/intro";
import { Back } from "@/components/story/back";
import { Deal } from "@/components/story/deal";
import { Doubt } from "@/components/story/doubt";
import { NextOne } from "@/components/story/next-one";
import { Predict } from "@/components/story/predict";
import { Use } from "@/components/story/use";
import { Where } from "@/components/story/where";

export const metadata: Metadata = {
  title: "Does one burglary make another more likely? | Repeat Signal",
  description:
    "Repeat Signal's first study: 969,671 reported incidents in Chicago, New York, and San Francisco, tested against chance.",
};

export default function RecurrencePage() {
  return (
    <div className="story dark">
      <header className="border-b border-border px-5 pb-10 pt-28 sm:px-10">
        <div className="mx-auto max-w-[96rem]">
          <p className="text-[1.05rem] text-signal sm:text-xl">The first study, completed in December 2026</p>
          <h1 className="mt-3 max-w-5xl text-balance font-display text-4xl leading-[1.05] sm:text-6xl">Does one burglary make another more likely?</h1>
          <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-muted sm:text-lg">
            Repeat Signal started here, with 969,671 reported incidents and a test against chance. It studies places, not people, which is why the project went on to{" "}
            <Link className="text-link text-foreground" href="/">a different question</Link>. The work stands, and it&apos;s all still here:{" "}
            <Link className="text-link" href="/summary">the one-minute version</Link>, <Link className="text-link" href="/method">the method</Link>, <Link className="text-link" href="/data">the data explorer</Link>, and{" "}
            <Link className="text-link" href="/oversight">the AI claim checker</Link>.
          </p>
        </div>
      </header>
      <Intro part="record" then="question" />
      <Predict />
      <Deal />
      <NextOne />
      <Where />
      <Doubt />
      <Use />
      <Back />
    </div>
  );
}
