import { AdminSignIn, type BlockedAs } from "@/components/admin/sign-in-flow";
import { RastaLogo } from "@/components/site/wordmark";
import { factText } from "@/content/facts";
import { withoutYear } from "@/lib/format";

/**
 * The full-height screen for anyone who may not see admin pages yet: signed out
 * (email, then code) or signed in without a team role (the blocked step).
 */
export function SignInScreen({ blocked }: { blocked: BlockedAs | null }) {
  // A new key when who is signed in changes, so the flow starts on the right step.
  const key = blocked ? `blocked:${blocked.email ?? "anonymous"}` : "signed-out";
  return (
    <div className="flex min-h-dvh bg-paper">
      <main
        id="main"
        className="flex min-w-0 flex-[1_1_560px] flex-col px-[clamp(20px,6vw,88px)] py-10"
      >
        <div className="flex items-center gap-3">
          <RastaLogo className="h-8" eager />
          <span className="font-medium text-ink-soft">Admin</span>
        </div>
        <div className="flex flex-1 items-center py-12">
          <div className="w-full max-w-[400px]">
            <AdminSignIn key={key} blocked={blocked} />
          </div>
        </div>
        <p className="text-small text-ink-soft">Need access? Ask a RASTA lead to add your email.</p>
      </main>
      <RoadPanel />
    </div>
  );
}

/** The road from closing day to the cohort's start, on wide screens. Decoration only. */
function RoadPanel() {
  const stops = [
    {
      x: 368,
      y: 610,
      anchor: "end",
      date: factText("applicationDeadline"),
      what: "Applications close",
    },
    { x: 152, y: 400, anchor: "start", date: factText("resultsDate"), what: "Results go out" },
    { x: 358, y: 200, anchor: "end", date: factText("cohortStartDate"), what: "Cohort begins" },
  ] as const;
  const road = "M110 860 C110 700 425 750 425 615 S95 540 95 405 S415 330 415 205 S250 90 250 -60";
  return (
    <div
      aria-hidden
      className="relative hidden w-[520px] shrink-0 overflow-hidden bg-wine min-[960px]:block"
    >
      <svg
        viewBox="0 0 520 800"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <path
          d="M-20 470 L90 330 L150 395 L265 215 L350 325 L410 265 L560 440 L560 820 L-20 820 Z"
          fill="#521917"
        />
        <path
          d="M-20 640 L70 560 L160 610 L300 470 L420 570 L560 500 L560 820 L-20 820 Z"
          fill="#4a1513"
        />
        <path d={road} fill="none" stroke="#7d3a35" strokeWidth="46" />
        <path d={road} fill="none" stroke="#f1ece2" strokeWidth="3" strokeDasharray="16 18" />
        <g fill="#d99a2b" stroke="#5a1e1c" strokeWidth="5">
          <circle cx="425" cy="615" r="13" />
          <circle cx="95" cy="405" r="13" />
          <circle cx="415" cy="205" r="13" />
        </g>
        <g fill="#faf7f1">
          {stops.map((stop) => (
            <g key={stop.what}>
              <text
                x={stop.x}
                y={stop.y}
                textAnchor={stop.anchor}
                fontSize="26"
                fontWeight="500"
                style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}
              >
                {withoutYear(stop.date)}
              </text>
              <text
                x={stop.x}
                y={stop.y + 24}
                textAnchor={stop.anchor}
                fontSize="16"
                style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
              >
                {stop.what}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
