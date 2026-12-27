"use client";
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Filler, Legend,
  LinearScale, LineController, LineElement, PointElement, Tooltip, type ChartConfiguration,
} from "chart.js";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip);
Chart.defaults.font.family = "'Geist Variable', ui-sans-serif, system-ui";
Chart.defaults.color = "#5b6765";

const PINE = "#0b3832";
const PINE_MID = "#1d6b5c";
const SAFFRON = "#f7ae2a";
const GRID = "rgba(19,33,31,0.07)";
const tooltip = { backgroundColor: PINE, titleFont: { weight: 600 as const }, padding: 10, cornerRadius: 8, displayColors: false };

function ChartCanvas({ config, height = 260, label }: { config: ChartConfiguration; height?: number; label: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const inView = useInView(wrap, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const latest = useRef(config);
  latest.current = config;
  const dataKey = JSON.stringify([config.data.labels, config.data.datasets.map((d) => d.data)]);
  useEffect(() => {
    if (!inView || !canvas.current) return;
    const cfg = latest.current;
    if (reduce) cfg.options = { ...cfg.options, animation: false };
    const chart = new Chart(canvas.current, cfg);
    return () => chart.destroy();
  }, [inView, reduce, dataKey]);
  return (
    <div ref={wrap} style={{ height }} className="relative w-full">
      <canvas ref={canvas} role="img" aria-label={label} />
    </div>
  );
}

/** Bars grow one after another, then the average line draws itself across. */
export function ResolveTrend({ weeks }: { weeks: { label: string; avg: number; closed: number }[] }) {
  const config: ChartConfiguration = {
    type: "bar",
    data: {
      labels: weeks.map((w) => w.label),
      datasets: [
        {
          type: "line", label: "Avg days to resolve", data: weeks.map((w) => w.avg), yAxisID: "days",
          borderColor: SAFFRON, borderWidth: 3, tension: 0.4, pointRadius: 4, pointBackgroundColor: "#fff", pointBorderColor: SAFFRON, pointBorderWidth: 2,
          fill: true,
          backgroundColor: (ctx) => {
            const { chart } = ctx;
            if (!chart.chartArea) return "transparent";
            const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
            g.addColorStop(0, "rgba(247,174,42,0.28)");
            g.addColorStop(1, "rgba(247,174,42,0)");
            return g;
          },
          order: 0,
        },
        { type: "bar", label: "Requests closed", data: weeks.map((w) => w.closed), yAxisID: "count", backgroundColor: PINE, hoverBackgroundColor: PINE_MID, borderRadius: 6, maxBarThickness: 28, order: 1 },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      animation: { duration: 900, easing: "easeOutQuart", delay: (c) => (c.type === "data" ? c.dataIndex * 90 + (c.datasetIndex === 0 ? 600 : 0) : 0) },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 16 } }, tooltip },
      scales: {
        x: { grid: { display: false } },
        count: { position: "left", grid: { color: GRID }, border: { display: false }, ticks: { precision: 0 }, title: { display: true, text: "Closed" } },
        days: { position: "right", grid: { display: false }, border: { display: false }, min: 0, title: { display: true, text: "Days" } },
      },
    },
  };
  return <ChartCanvas config={config} height={290} label="Requests closed per week and average days to resolve" />;
}

export function StageBars({ stages }: { stages: { stage: string; count: number }[] }) {
  const config: ChartConfiguration = {
    type: "bar",
    data: {
      labels: stages.map((s) => s.stage),
      datasets: [{ data: stages.map((s) => s.count), backgroundColor: [ "#a9d0c6", PINE_MID, PINE, SAFFRON ], borderRadius: 8, barThickness: 22 }],
    },
    options: {
      indexAxis: "y", maintainAspectRatio: false,
      animation: { duration: 1000, easing: "easeOutBack", delay: (c) => c.dataIndex * 140 },
      plugins: { legend: { display: false }, tooltip },
      scales: { x: { grid: { color: GRID }, border: { display: false }, ticks: { precision: 0 } }, y: { grid: { display: false }, border: { display: false } } },
    },
  };
  return <ChartCanvas config={config} height={200} label="Open requests by stage" />;
}

export function MixDoughnut({ mix }: { mix: { label: string; value: number }[] }) {
  const config: ChartConfiguration<"doughnut"> = {
    type: "doughnut",
    data: {
      labels: mix.map((m) => m.label),
      datasets: [{ data: mix.map((m) => m.value), backgroundColor: [PINE, SAFFRON, PINE_MID, "#fbc44f", "#a9d0c6"], borderColor: "#fff", borderWidth: 3, hoverOffset: 10 }],
    },
    options: {
      maintainAspectRatio: false, cutout: "68%",
      animation: { animateRotate: true, animateScale: true, duration: 1400, easing: "easeOutQuart" },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 12 } }, tooltip },
    },
  };
  return <ChartCanvas config={config as unknown as ChartConfiguration} height={260} label="Requests by type this month" />;
}

const RULE_COLORS: Record<string, string> = { route: PINE_MID, remind: SAFFRON, escalate: "#c2412d", docs: "#fbc44f", birthday: "#a9d0c6", notify: PINE, onboarding: "#75b2a3", culture: "#ee9612" };

/** Automations per day, stacked by rule. */
export function ActivityChart({ perDay, rules }: { perDay: Record<string, string | number>[]; rules: { rule: string; label: string }[] }) {
  const config: ChartConfiguration = {
    type: "bar",
    data: {
      labels: perDay.map((d) => { const s = String(d.day); return `${Number(s.slice(8))} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(s.slice(5, 7)) - 1]}`; }),
      datasets: rules.map((r) => ({ label: r.label, data: perDay.map((d) => Number(d[r.rule] ?? 0)), backgroundColor: RULE_COLORS[r.rule] ?? PINE, borderRadius: 4, maxBarThickness: 34 })),
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      animation: { duration: 900, easing: "easeOutQuart", delay: (c) => (c.type === "data" ? c.dataIndex * 70 + c.datasetIndex * 40 : 0) },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 14 } }, tooltip },
      scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid: { color: GRID }, border: { display: false }, ticks: { precision: 0 } } },
    },
  };
  return <ChartCanvas config={config} height={240} label="Automations per day by rule" />;
}

/** Favourable score and participation by month. */
export function PulseTrend({ points }: { points: { label: string; overall: number; participation: number }[] }) {
  const config: ChartConfiguration = {
    type: "line",
    data: {
      labels: points.map((p) => p.label),
      datasets: [
        { label: "Favourable %", data: points.map((p) => p.overall), borderColor: PINE, backgroundColor: PINE, borderWidth: 3, tension: 0.35, pointRadius: 5, pointBackgroundColor: "#fff", pointBorderWidth: 2 },
        { label: "Took part %", data: points.map((p) => p.participation), borderColor: SAFFRON, backgroundColor: SAFFRON, borderWidth: 2, borderDash: [6, 5], tension: 0.35, pointRadius: 4, pointBackgroundColor: "#fff", pointBorderWidth: 2 },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      animation: { duration: 1400, easing: "easeOutQuart" },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 14 } }, tooltip },
      scales: { x: { grid: { display: false } }, y: { min: 0, max: 100, grid: { color: GRID }, border: { display: false }, ticks: { callback: (v) => `${v}%` } } },
    },
  };
  return <ChartCanvas config={config} height={220} label="Pulse score and participation by month" />;
}
