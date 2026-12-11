// The local-enterprise framework names (CLAUDE.md, plan section I). Confirmed at
// kickoff; content/facts.ts states them on pages, and the application forms use
// them as options. Client-safe: no server-only imports.

export const DESKS = [
  "Legal and compliance",
  "Marketing and content",
  "Mentorship and market connect",
  "Technology",
  "Finance",
  "Soft skills",
  "HR and interns",
] as const;

export const TRACKS = [
  "Market and sales",
  "Operations",
  "Finance and compliance",
  "People and owner capacity",
  "Funding readiness",
] as const;

export const STAGES = [
  "Identified",
  "Trained",
  "Formalised",
  "Ready to sell",
  "Selling",
  "Growth ready",
] as const;
