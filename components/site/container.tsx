import { cn } from "@/lib/utils";

/** 1200px content width with 24px gutters (CLAUDE.md layout rules). */
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-content px-6", className)} {...props} />;
}
