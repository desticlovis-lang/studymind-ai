export const LEVELS = ["débutant", "intermédiaire", "avancé"] as const;
export type Level = (typeof LEVELS)[number];

export const initials = (name: string): string =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export const percent = (score: number, total: number): number =>
  total > 0 ? Math.round((100 * score) / total) : 0;

export const tone = (pct: number): "ok" | "warn" | "bad" => (pct >= 70 ? "ok" : pct >= 40 ? "warn" : "bad");

export const greeting = (hour: number): string => (hour < 5 || hour >= 18 ? "Bonsoir" : "Bonjour");

export const frDate = (iso: string): string => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};
