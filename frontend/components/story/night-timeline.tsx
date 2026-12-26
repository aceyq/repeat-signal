import { CALLS, clock, CUSTODY, gapText, KILLING, NIGHT, ROOMMATE, VISITS } from "@/lib/night";

const at = (minutes: number) => `${(100 * (minutes - NIGHT.from)) / (NIGHT.to - NIGHT.from)}%`;
const HOURS = Array.from({ length: 10 }, (_, i) => NIGHT.from + i * 60);

function Lane({ name, tall = false, extra = false, children }: { name: string; tall?: boolean; /** Left out on short phones, where the text covers it. */ extra?: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid border-t border-border md:grid-cols-[9.5rem_1fr] ${extra ? "short:hidden" : ""}`}>
      <p className="relative z-10 w-fit bg-background pr-1.5 pt-1.5 font-mono text-[0.72rem] leading-tight text-muted md:pt-2.5 md:text-[0.8rem]">{name}</p>
      <div className={`relative ${tall ? "h-[4.9rem] short:h-[4.2rem] md:h-[min(6.4rem,12vh)]" : "h-6 md:h-9"}`}>{children}</div>
    </div>
  );
}

/**
 * The night to scale. `now` is the moment the reader has reached; later marks aren't drawn.
 * `flag` marks the second call, `unlinked` shows the calls with nothing tying them together, and
 * `quiet` leaves only the first two calls.
 */
export function NightTimeline({ now, flag = false, unlinked = false, quiet = false }: { now: number; flag?: boolean; unlinked?: boolean; quiet?: boolean }) {
  const heard = CALLS.filter((c) => c <= now + 0.5).length;
  return (
    <div className={`night relative ${quiet ? "night-quiet" : ""}`} aria-hidden>
      <Lane name="Her calls to 911" tall>
        {CALLS.map((c, i) => {
          const on = i < heard;
          const next = CALLS[i + 1];
          const linked = !unlinked && next !== undefined && i + 1 < heard && next > c;
          const latest = i + 2 === heard || (heard === CALLS.length && i === 3);
          return (
            <div key={i} className="transition-opacity duration-700" style={{ opacity: quiet && i > 0 ? (i === 1 ? 1 : 0) : 1 }}>
              {linked && (
                <div
                  className="absolute top-5 h-3 border-x border-t border-signal transition-opacity duration-700 md:top-6"
                  style={{ left: at(c), width: `calc(${at(next)} - ${at(c)})`, opacity: quiet ? (i === 0 ? 1 : 0) : latest || next - c > 60 ? 1 : 0.45 }}
                >
                  <span hidden={flag} className={`absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 whitespace-nowrap font-mono text-[0.72rem] text-signal md:text-[0.8rem] ${latest || next - c > 60 || (quiet && i === 0) ? "" : "hidden"}`}>
                    {gapText(next - c)}
                  </span>
                </div>
              )}
              <span
                className="absolute bottom-0 w-[3px] origin-bottom transition-transform duration-300 md:w-1"
                style={{
                  left: `calc(${at(c)} + ${i === 5 ? 6 : 0}px)`,
                  height: "58%",
                  transform: `scaleY(${on ? 1 : 0})`,
                  background: unlinked ? "var(--faint)" : heard > 1 ? "var(--signal)" : "var(--foreground)",
                }}
              />
            </div>
          );
        })}
        {flag && !quiet && (
          <div className="absolute bottom-0 top-0 border-l border-dashed border-foreground" style={{ left: at(CALLS[1]) }}>
            <span className="absolute left-2 top-0 whitespace-nowrap bg-background px-1 font-mono text-[0.72rem] md:text-[0.8rem]">Flagged after two calls</span>
          </div>
        )}
      </Lane>
      <Lane name="A roommate's call" extra>
        <span className="absolute bottom-0 w-[3px] origin-bottom border border-foreground transition-transform duration-300 md:w-[5px]" style={{ left: at(ROOMMATE), height: "72%", transform: `scaleY(${ROOMMATE <= now ? 1 : 0})`, opacity: unlinked ? 0.4 : 1 }} />
      </Lane>
      <Lane name="Police at the door">
        {VISITS.map((v) => (
          <span
            key={v.at}
            className="absolute bottom-0 w-[7px] origin-bottom border border-foreground transition-transform duration-300 md:w-[10px]"
            style={{ left: at(v.at), height: "72%", background: v.about ? "transparent" : "var(--foreground)", transform: `scaleY(${v.at <= now ? 1 : 0})`, opacity: unlinked ? 0.4 : 1 }}
          />
        ))}
      </Lane>
      <Lane name="He is in a cell" extra>
        <span
          className="absolute bottom-1.5 h-2.5 bg-faint md:bottom-3 md:h-3"
          style={{ left: at(CUSTODY.from), width: `calc(${at(Math.min(CUSTODY.to, Math.max(CUSTODY.from, now)))} - ${at(CUSTODY.from)})`, opacity: unlinked ? 0.4 : 1 }}
        />
      </Lane>
      <div className="grid border-t border-foreground/60 md:grid-cols-[9.5rem_1fr]">
        <span />
        <div className="relative h-7 font-mono text-[0.72rem] text-muted md:text-[0.8rem]">
          {HOURS.map((h, i) => (
            <span key={h} className="absolute top-0 h-1.5 border-l border-foreground/60" style={{ left: at(h) }}>
              <span className={`absolute left-0 top-2 whitespace-nowrap ${i % 2 ? "hidden md:inline" : ""}`}>{clock(h)[0].replace(":00", "")}{i === 0 ? " p.m." : i === 4 ? " a.m." : ""}</span>
            </span>
          ))}
        </div>
      </div>
      {/* The moment being read */}
      <div className="pointer-events-none absolute inset-y-0 left-0 right-0 md:left-[9.5rem]">
        {now < KILLING && <span className="absolute top-0 bottom-7 w-px bg-foreground/70" style={{ left: at(now) }} />}
        {now >= KILLING && !unlinked && <span className="absolute top-0 bottom-7 w-px bg-foreground" style={{ left: at(KILLING) }} />}
        <span className="absolute bottom-7 right-0 top-0 bg-foreground/[0.035]" style={{ left: at(Math.min(now, NIGHT.to)) }} />
      </div>
    </div>
  );
}
