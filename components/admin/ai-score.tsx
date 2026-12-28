import { AI_ROUTES, routeOf, type AiConfidence } from "@/lib/admin/ai-score";
import type { AiDetail } from "@/lib/admin/ai-scores";
import type { AiHidden, ListAi } from "@/lib/admin/list";

const confidenceLabels: Record<AiConfidence, string> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

/** Short, for the list. */
export const hiddenLabels: Record<AiHidden, string> = {
  review: "After your review",
  "stepped-aside": "Hidden: you stepped aside",
};

/** Options for the list's "Next step" filter. */
export const routeOptions = AI_ROUTES.map((r) => [r.key, r.label] as [string, string]);

/** The AI Score in a table cell. */
export function AiCell({ ai }: { ai: ListAi | null }) {
  if (!ai) return <span className="text-ink-soft">None</span>;
  if ("hidden" in ai) return <span className="text-ink-soft">{hiddenLabels[ai.hidden]}</span>;
  return (
    <>
      <strong className="block text-[16px] font-semibold tabular-nums">
        {ai.score.toFixed(1)}
      </strong>
      <span className="mt-0.5 block">{routeOf(ai.route).label}</span>
      {ai.confidence === "low" ? (
        <span className="mt-0.5 block text-small text-ink-soft">Low confidence</span>
      ) : null}
    </>
  );
}

/** The same, as one line for phone cards. */
export function aiLine(ai: ListAi): string {
  if ("hidden" in ai) return `AI Score: ${hiddenLabels[ai.hidden].toLowerCase()}`;
  const low = ai.confidence === "low" ? ", low confidence" : "";
  return `AI Score ${ai.score.toFixed(1)}, ${routeOf(ai.route).label.toLowerCase()}${low}`;
}

/** The AI Score and its reasons on an application's page. Leads only. */
export function AiScorePanel({ ai }: { ai: AiDetail }) {
  return (
    <section
      aria-labelledby="ai-score"
      className="flex flex-col gap-4 rounded-xl border border-line bg-surface px-5 py-5 sm:px-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="ai-score" className="font-sans text-[18px] font-semibold">
          AI Score
        </h2>
        {ai.state === "scored" ? (
          <p className="text-ink-soft tabular-nums">
            <strong className="text-[22px] font-semibold text-ink">{ai.score.toFixed(1)}</strong>{" "}
            out of 100
          </p>
        ) : null}
      </div>
      {ai.state === "scored" ? (
        <Scored ai={ai} />
      ) : (
        <p className="text-ink-soft">
          {ai.state === "failed"
            ? "We could not load the AI Score. Reload the page to try again."
            : ai.state === "none"
              ? "This application has no AI Score yet."
              : ai.reason === "review"
                ? "Hidden until you submit your own review, so it can’t sway you."
                : "Hidden because you stepped aside from this application."}
        </p>
      )}
    </section>
  );
}

function Scored({ ai }: { ai: Extract<AiDetail, { state: "scored" }> }) {
  const route = routeOf(ai.route);
  const reasons = [
    ["Why this score", ai.why],
    ["Ask first", ai.ask],
    ["Check before accepting", ai.verify],
  ].filter((r): r is [string, string] => Boolean(r[1]));
  return (
    <>
      <p>
        <strong className="font-semibold">{route.label}.</strong> {route.next}
      </p>
      {ai.outdated ? (
        <p className="font-medium text-check">
          The answers changed after the AI read them, so its ratings may be out of date.
        </p>
      ) : null}
      <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[minmax(0,180px)_1fr] sm:gap-y-3">
        {reasons.map(([label, text]) => (
          <div key={label} className="contents">
            <dt className="text-small text-ink-soft sm:pt-0.5">{label}</dt>
            <dd className="mb-2 break-words sm:mb-0">{text}</dd>
          </div>
        ))}
      </dl>
      <details>
        <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-teal underline-offset-4 hover:underline">
          How the points add up
        </summary>
        <table className="mt-1 w-full max-w-[520px] border-collapse text-left">
          <thead>
            <tr className="text-small text-ink-soft">
              <th scope="col" className="py-2 pr-3 font-medium">
                Criterion
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                AI rating
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Points
              </th>
            </tr>
          </thead>
          <tbody>
            {ai.parts.map((part) => (
              <tr key={part.name} className="border-t border-line">
                <th scope="row" className="py-2 pr-3 font-normal">
                  {part.name}
                </th>
                <td className="py-2 pr-3 text-ink-soft tabular-nums">
                  {part.rating === null ? "From the form" : `${part.rating} of 4`}
                </td>
                <td className="py-2 text-right whitespace-nowrap tabular-nums">
                  {Number(part.points.toFixed(2))} of {part.of}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="text-small text-ink-soft">
        {confidenceLabels[ai.confidence]}. An AI read the answers on {ai.ratedAt}. It only suggests
        whom to call first: the team decides.
      </p>
    </>
  );
}
