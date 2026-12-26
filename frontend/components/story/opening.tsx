"use client";

import { Beat, Stage, StageControls } from "@/components/story/stage";
import { NightTimeline } from "@/components/story/night-timeline";
import { CALLS, clock, KILLING, REPORT_URL } from "@/lib/night";
import { useTween } from "@/lib/use-tween";

const MOMENTS = [CALLS[0], CALLS[1] + 5, CALLS[2] + 3, CALLS[3] + 10, CALLS[5] + 3, KILLING];
/** What the big clock settles on: the time of the call, while the timeline shows what followed it. */
const FACES = [CALLS[0], CALLS[1], CALLS[2], CALLS[3], CALLS[4], KILLING];
const STEPS = MOMENTS.length;

const line = "text-balance font-display text-[1.6rem] short:text-[1.45rem] leading-[1.2] sm:text-[2.1rem] lg:text-[min(2.55rem,4.7vh)] lg:leading-[1.16]";
const more = "mt-4 short:mt-3 max-w-xl text-[1.02rem] short:text-[0.98rem] short:leading-normal leading-relaxed text-muted sm:text-[1.1rem]";

export function Opening() {
  return (
    <Stage id="the-night" label="One night in San Francisco" steps={STEPS} scene={Night} />
  );
}

function Night({ step, go }: { step: number; go: (n: number) => void }) {
  const last = step === STEPS - 1;
  // Time runs between the calls. It doesn't count down to the killing.
  const now = useTween(MOMENTS[step], last ? 0 : 1000);
  const face = useTween(FACES[step], last ? 0 : 1000);
  const [time, half] = clock(face);

  return (
    <div className="mx-auto flex h-full max-w-[110rem] flex-col px-5 pb-5 pt-[4.5rem] sm:px-10 sm:pb-8 sm:pt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1 font-mono text-[0.78rem] leading-relaxed text-muted sm:text-[0.85rem]">
        <p>
          <span className="text-foreground">San Francisco.</span> Thursday, October 9, 2014
        </p>
        <p>
          From the{" "}
          <a className="text-link" href={REPORT_URL} target="_blank" rel="noreferrer">
            city&apos;s review<span className="hidden sm:inline"> of the case</span>
          </a>
          . No audio.
        </p>
      </div>

      <div className="mt-5 short:mt-3 grid min-h-0 flex-1 content-center gap-x-12 gap-y-3 sm:mt-0 lg:grid-cols-[minmax(0,9fr)_minmax(0,11fr)] lg:items-center">
        <p aria-hidden className={`font-display font-light leading-[0.8] tracking-[-0.045em] tabular-nums transition-opacity duration-500 ${last ? "opacity-45" : ""}`}>
          <span className="text-[min(5.2rem,9.5svh)] sm:text-[8.5rem] lg:text-[min(14.2vw,28vh,15.5rem)]">{time}</span>
          <span className="ml-2 align-top font-sans text-[0.95rem] font-normal tracking-normal text-muted sm:text-lg">{half}</span>
        </p>

        <div className="beats min-h-[14rem] short:min-h-[12.5rem] items-start sm:min-h-[16rem] lg:items-center">
          <Beat on={step === 0}>
            <h1 className={line}>A woman calls 911. She and her ex-boyfriend are fighting, and she has asked him to leave.</h1>
            <p className={more}>The call goes down as needing no police response.</p>
            <p className="mt-5 short:mt-3 text-[0.95rem] text-muted">This account of a real night includes domestic violence and a killing.</p>
          </Beat>
          <Beat on={step === 1}>
            <p className={line}>She calls again. He has been drinking all day, and he won&apos;t stop ringing the doorbell.</p>
            <p className={more}>Five minutes later a roommate calls too, and says he is trying to break in.</p>
          </Beat>
          <Beat on={step === 2}>
            <p className={line}>A third call. She is more afraid than before.</p>
            <p className={more}>Two officers arrive within minutes. They find no weapon and no damage to the door. He agrees to go, and they watch him walk away.</p>
          </Beat>
          <Beat on={step === 3}>
            <blockquote className="font-display text-[1.7rem] italic leading-[1.18] text-signal sm:text-[2.5rem] lg:text-[min(3.1rem,5.4vh,3.7vw)]">
              &ldquo;getting a little bit more, um, scared, because it&apos;s an escalating domestic violence situation.&rdquo;
            </blockquote>
            <p className={more}>Her words to 911 on the fourth call. The same officers come back, note that he seems more intoxicated, and arrest him for public intoxication.</p>
          </Beat>
          <Beat on={step === 4}>
            <p className={line}>He was let out at 3:41. She calls twice. He has phoned her, and he is coming back.</p>
            <p className={more}>
              Officers from another station arrive within three minutes. They have one text from an officer who had been there earlier:
              &ldquo;heads up – we&apos;ve been there before.&rdquo; He collects his things and leaves.
            </p>
          </Beat>
          <Beat on={step === 5}>
            <p className={line}>He came back and shot her, then himself. Both died.</p>
            <p className="mt-5 flex flex-wrap sm:gap-x-10 gap-x-6 gap-y-3 font-display text-[1.2rem] leading-tight sm:text-[1.7rem]">
              <span><b className="mr-2 text-[2.4rem] font-normal text-signal sm:text-[3.6rem]">6</b>calls from her</span>
              <span><b className="mr-2 text-[2.4rem] font-normal sm:text-[3.6rem]">3</b>visits by police</span>
            </p>
            <p className={more}>Every one of those calls was on record.</p>
          </Beat>
        </div>
      </div>

      <NightTimeline now={now} />
      <div className="mt-4 sm:mt-6">
        <StageControls
          step={step}
          steps={STEPS}
          go={go}
          labels={{ 0: "The next call", 1: "The next call", 2: "The next call", 3: "The next call", 4: "4:55 a.m.", 5: "What was kept" }}
          skip={{ href: "#question", label: "Skip intro" }}
        />
      </div>
    </div>
  );
}
