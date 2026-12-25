// mobile_app/lib/analyticsReport.ts
//
// Google analytics report. One report model is built from the analytics data
// and rendered as a printable page (PDF) or a Word document.

import { barChart, ChartImage, donutChart, lineChart } from "./reportCharts";

export interface ReportData {
  startDate: string;
  endDate: string;
  summary: {
    totalImpressions: number;
    totalCalls: number;
    totalWebsite: number;
    totalDirections: number;
    totalConversations: number;
    totalReviews: number;
    avgRating: number;
    replyRate: number;
    totalPosts: number;
  };
  charts: {
    impressionsByDay: { date: string; desktop: number; mobile: number }[];
    actionsByDay: {
      date: string;
      calls: number;
      website: number;
      directions: number;
    }[];
    impressionBreakdown: {
      desktopMaps: number;
      desktopSearch: number;
      mobileMaps: number;
      mobileSearch: number;
    };
    ratingDistribution: Record<number, number>;
  };
  recentReviews: {
    author: string;
    rating: number;
    comment: string;
    date: string;
    replied: boolean;
  }[];
}

export interface ReportModel {
  title: string;
  subtitle: string;
  highlights: string[];
  tables: { title: string; head: string[]; rows: string[][]; note?: string }[];
  charts: { title: string; image: ChartImage }[];
}

/* Everything a customer did from the profile */
export const totalInteractions = (s: ReportData["summary"]) =>
  s.totalCalls + s.totalWebsite + s.totalDirections + s.totalConversations;

const num = (n: number) => n.toLocaleString("en-IN");
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const share = (part: number, whole: number) =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%";

export function buildReport(
  data: ReportData,
  days: number,
  locationName: string,
): ReportModel {
  const s = data.summary;
  const { impressionsByDay, actionsByDay, impressionBreakdown: b, ratingDistribution } =
    data.charts;
  const views = s.totalImpressions;
  const interactions = totalInteractions(s);
  const desktop = b.desktopMaps + b.desktopSearch;
  const mobile = b.mobileMaps + b.mobileSearch;
  const search = b.desktopSearch + b.mobileSearch;
  const maps = b.desktopMaps + b.mobileMaps;
  const perDay = (n: number) =>
    impressionsByDay.length
      ? (n / impressionsByDay.length).toLocaleString("en-IN", {
          maximumFractionDigits: n < impressionsByDay.length * 10 ? 1 : 0,
        })
      : "0";
  const best = impressionsByDay.reduce<{ date: string; total: number } | null>(
    (top, d) => {
      const total = d.desktop + d.mobile;
      return total > (top?.total ?? 0) ? { date: d.date, total } : top;
    },
    null,
  );
  const sampled = Object.values(ratingDistribution).reduce((a, n) => a + n, 0);

  const highlights = [
    `The profile was viewed ${num(views)} times in the last ${days} days, about ${perDay(views)} per day.`,
    `Customers made ${num(interactions)} interactions: ${num(s.totalCalls)} calls, ${num(s.totalWebsite)} website clicks, ${num(s.totalDirections)} direction requests and ${num(s.totalConversations)} conversations.`,
  ];
  if (views) {
    highlights.push(
      `That is ${share(interactions, views)} interactions per profile view.`,
      `${share(mobile, views)} of views came from mobile and ${share(search, views)} came through Google Search.`,
    );
  }
  if (best) highlights.push(`The busiest day was ${date(best.date)} with ${num(best.total)} views.`);
  highlights.push(
    s.totalReviews
      ? `The profile has ${num(s.totalReviews)} reviews with an average rating of ${s.avgRating} out of 5. ${s.replyRate}% of the latest ${sampled} reviews have a reply.`
      : "The profile has no reviews yet.",
  );

  const tables: ReportModel["tables"] = [
    {
      title: "All Stats",
      head: ["Metric", "Total", "Daily average"],
      rows: [
        ["Profile views", num(views), perDay(views)],
        ["Views on desktop", num(desktop), perDay(desktop)],
        ["Views on mobile", num(mobile), perDay(mobile)],
        ["Views from Google Search", num(search), perDay(search)],
        ["Views from Google Maps", num(maps), perDay(maps)],
        ["Interactions", num(interactions), perDay(interactions)],
        ["Calls", num(s.totalCalls), perDay(s.totalCalls)],
        ["Website clicks", num(s.totalWebsite), perDay(s.totalWebsite)],
        ["Direction requests", num(s.totalDirections), perDay(s.totalDirections)],
        ["Conversations", num(s.totalConversations), perDay(s.totalConversations)],
        ["Total reviews (all time)", num(s.totalReviews), "-"],
        ["Average rating", `${s.avgRating} / 5`, "-"],
        ["Reply rate (latest reviews)", `${s.replyRate}%`, "-"],
        ["Posts", num(s.totalPosts), "-"],
      ],
    },
  ];
  if (data.recentReviews.length) {
    tables.push({
      title: "Recent Reviews",
      head: ["Reviewer", "Rating", "Date", "Replied", "Comment"],
      rows: data.recentReviews.map((r) => [
        r.author,
        `${r.rating}/5`,
        date(r.date),
        r.replied ? "Yes" : "No",
        r.comment || "(no comment)",
      ]),
    });
  }

  const labels = impressionsByDay.map((d) => day(d.date));
  const charts: ReportModel["charts"] = [
    {
      title: "Profile Views Over Time",
      image: lineChart(labels, [
        { name: "Desktop", color: "#3b82f6", values: impressionsByDay.map((d) => d.desktop) },
        { name: "Mobile", color: "#06b6d4", values: impressionsByDay.map((d) => d.mobile) },
      ]),
    },
    {
      title: "Interactions Over Time",
      image: lineChart(actionsByDay.map((d) => day(d.date)), [
        { name: "Calls", color: "#22c55e", values: actionsByDay.map((d) => d.calls) },
        { name: "Website", color: "#8b5cf6", values: actionsByDay.map((d) => d.website) },
        { name: "Directions", color: "#f97316", values: actionsByDay.map((d) => d.directions) },
      ]),
    },
    {
      title: "Where Customers Found You",
      image: donutChart([
        { label: "Desktop Maps", value: b.desktopMaps, color: "#3b82f6" },
        { label: "Desktop Search", value: b.desktopSearch, color: "#6366f1" },
        { label: "Mobile Maps", value: b.mobileMaps, color: "#06b6d4" },
        { label: "Mobile Search", value: b.mobileSearch, color: "#8b5cf6" },
      ]),
    },
    {
      title: "Interaction Breakdown",
      image: barChart([
        { label: "Calls", value: s.totalCalls, color: "#22c55e" },
        { label: "Website clicks", value: s.totalWebsite, color: "#8b5cf6" },
        { label: "Directions", value: s.totalDirections, color: "#f97316" },
        { label: "Conversations", value: s.totalConversations, color: "#06b6d4" },
      ]),
    },
  ];
  if (sampled) {
    charts.push({
      title: `Ratings of the Latest ${sampled} Reviews`,
      image: barChart(
        [5, 4, 3, 2, 1].map((n) => ({
          label: `${n} star`,
          value: ratingDistribution[n] ?? 0,
          color: "#f59e0b",
        })),
      ),
    });
  }

  return {
    title: "Google Business Report",
    subtitle: `${locationName} · ${date(data.startDate)} to ${date(data.endDate)} · Generated ${date(new Date().toISOString())}`,
    highlights,
    tables,
    charts,
  };
}

/* ── PDF (browser print) ──────────────────────────────────── */

const esc = (v: string) =>
  v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function reportHtml(report: ReportModel) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${esc(report.title)}</title>
<style>body{font-family:Arial,sans-serif;max-width:800px;margin:0 auto;padding:32px;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:24px 0 10px;border-bottom:2px solid #e2e8f0;padding-bottom:6px}p.sub{color:#64748b;font-size:13px;margin:0}li{font-size:13px;line-height:1.6}figure{margin:0;break-inside:avoid}img{width:100%}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#f1f5f9;text-align:left}th,td{padding:7px 10px;border-bottom:1px solid #e2e8f0;vertical-align:top}tr{break-inside:avoid}@media print{body{padding:0}}</style></head>
<body><h1>${esc(report.title)}</h1><p class="sub">${esc(report.subtitle)}</p>
<h2>Summary</h2><ul>${report.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
${report.tables
  .map(
    (t) =>
      `<h2>${esc(t.title)}</h2><table><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${t.rows
        .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
        .join("")}</table>`,
  )
  .join("")}
${report.charts
  .map((c) => `<figure><h2>${esc(c.title)}</h2><img src="${c.image.dataUrl}" alt="${esc(c.title)}"/></figure>`)
  .join("")}
</body></html>`;
}

export function openPdfReport(report: ReportModel) {
  const w = window.open("", "_blank");
  if (!w) {
    alert("Allow pop-ups for this site to open the PDF report.");
    return;
  }
  w.document.write(reportHtml(report));
  w.document.close();
  setTimeout(() => w.print(), 500);
}

/* ── Word ─────────────────────────────────────────────────── */

export async function reportDocx(report: ReportModel): Promise<Blob> {
  // Loaded only when a Word report is requested
  const {
    Document, HeadingLevel, ImageRun, Packer, Paragraph, Table, TableCell,
    TableRow, TextRun, WidthType,
  } = await import("docx");

  const heading = (value: string) =>
    new Paragraph({ text: value, heading: HeadingLevel.HEADING_1, keepNext: true });

  const table = ({ head, rows }: ReportModel["tables"][number]) => {
    // A4 text width is about 9000 twips. A long comment column gets more room.
    const widths =
      head.length === 5 ? [1900, 800, 1400, 900, 4000] : [4400, 2300, 2300];
    const row = (cells: string[], header = false) =>
      new TableRow({
        tableHeader: header,
        cantSplit: true,
        children: cells.map(
          (value, i) =>
            new TableCell({
              width: { size: widths[i], type: WidthType.DXA },
              shading: header ? { fill: "F1F5F9" } : undefined,
              margins: { top: 60, bottom: 60, left: 100, right: 100 },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: value, bold: header, size: 18 })],
                }),
              ],
            }),
        ),
      });
    return new Table({
      columnWidths: widths,
      rows: [row(head, true), ...rows.map((r) => row(r))],
    });
  };

  const png = (dataUrl: string) =>
    Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));

  const doc = new Document({
    styles: { default: { document: { run: { font: "Calibri" } } } },
    sections: [
      {
        children: [
          new Paragraph({ text: report.title, heading: HeadingLevel.TITLE }),
          new Paragraph({ text: report.subtitle }),
          heading("Summary"),
          ...report.highlights.map(
            (h) => new Paragraph({ text: h, bullet: { level: 0 } }),
          ),
          ...report.tables.flatMap((t) => [heading(t.title), table(t)]),
          ...report.charts.flatMap(({ title, image }) => [
            heading(title),
            new Paragraph({
              children: [
                new ImageRun({
                  type: "png",
                  data: png(image.dataUrl),
                  // 600 px wide fits an A4 page with default margins
                  transformation: {
                    width: 600,
                    height: Math.round((600 * image.height) / image.width),
                  },
                  altText: { name: title, title, description: title },
                }),
              ],
            }),
          ]),
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function downloadWordReport(report: ReportModel, fileName: string) {
  const url = URL.createObjectURL(await reportDocx(report));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
