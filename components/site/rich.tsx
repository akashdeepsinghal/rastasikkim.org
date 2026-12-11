import { Fragment } from "react";

import { MaybeTbc, Tbc } from "@/components/site/fact";
import type { Copy } from "@/content/copy";
import { segmentText } from "@/lib/copy";

const TBC_MARKER = /(\[TBC:[^\]]*\])/;

/** Plain text, with any literal [TBC: ...] marker highlighted. */
function Text({ value }: { value: string }) {
  if (!value.includes("[TBC")) return <>{value}</>;
  return (
    <>
      {value
        .split(TBC_MARKER)
        .map((part, i) =>
          part.startsWith("[TBC") ? <Tbc key={i}>{part}</Tbc> : <Fragment key={i}>{part}</Fragment>,
        )}
    </>
  );
}

/** Renders copy with embedded facts; unconfirmed facts show as highlighted TBC markers. */
export function Rich({ copy }: { copy: Copy }) {
  if (typeof copy === "string") return <Text value={copy} />;
  return (
    <>
      {copy.map((segment, i) =>
        typeof segment === "string" ? (
          <Text key={i} value={segment} />
        ) : (
          <MaybeTbc key={i} value={segmentText(segment)} />
        ),
      )}
    </>
  );
}
