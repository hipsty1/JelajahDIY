import type { FacilityCategory } from "../types/facility";

export const facilityCategoryPresentation: Record<
  FacilityCategory,
  { label: string; color: string }
> = {
  health: { label: "Kesehatan", color: "#d96572" },
  transport: { label: "Transportasi", color: "#6269d9" },
  "public-space": { label: "Ruang publik", color: "#0c9d91" },
};

export const facilityCategoryColorMatchExpression = [
  "match",
  ["get", "category"],
  "health",
  facilityCategoryPresentation.health.color,
  "transport",
  facilityCategoryPresentation.transport.color,
  "public-space",
  facilityCategoryPresentation["public-space"].color,
  "#64748b",
] as const;

export function createCompositionGradient(
  items: readonly { category: FacilityCategory; count: number }[],
  total: number,
): string {
  if (total === 0) {
    return "#e8edf2";
  }

  let offset = 0;
  const stops = items.map((item) => {
    const start = offset;
    offset += (item.count / total) * 100;
    const color = facilityCategoryPresentation[item.category].color;
    return `${color} ${start}% ${offset}%`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}
