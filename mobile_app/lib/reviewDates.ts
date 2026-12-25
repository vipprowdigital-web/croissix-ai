// mobile_app/lib/reviewDates.ts
//
// Date filtering and month grouping for reviews, in the viewer's local time.

export type DatePreset = "all" | "7d" | "30d" | "month" | "custom";

export interface DateFilter {
  preset: DatePreset;
  month: string; // "YYYY-MM", used by "month"
  from: string; // "YYYY-MM-DD", used by "custom"
  to: string; // "YYYY-MM-DD", used by "custom"
}

export const monthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

export const monthLabel = (key: string) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

/** Inclusive start and end of the filter, in ms. Open ends are infinite. */
export function dateBounds(
  { preset, month, from, to }: DateFilter,
  now = new Date(),
): [number, number] {
  let start = -Infinity;
  let end = Infinity;

  if (preset === "7d" || preset === "30d") {
    const first = new Date(now);
    first.setHours(0, 0, 0, 0);
    first.setDate(first.getDate() - (preset === "7d" ? 6 : 29));
    start = first.getTime();
  } else if (preset === "month" && month) {
    const [y, m] = month.split("-").map(Number);
    start = new Date(y, m - 1, 1).getTime();
    end = new Date(y, m, 1).getTime() - 1;
  } else if (preset === "custom") {
    if (from) start = new Date(`${from}T00:00:00`).getTime();
    if (to) end = new Date(`${to}T23:59:59.999`).getTime();
  }
  return [start, end];
}

/** Groups an already sorted list by month, keeping the list's month order. */
export function groupByMonth<T extends { createdAt: string }>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = monthKey(new Date(item.createdAt));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }
  return Array.from(groups, ([key, list]) => ({ key, items: list }));
}
