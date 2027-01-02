
"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dqgwafdihafcttynfaea.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxZ3dhZmRpaGFmY3R0eW5mYWVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAwNjEwOTMsImV4cCI6MjEwNTYzNzA5M30._n-FGaXFyi3c1NxBDI0-DFfUA2nyqFhmELFc1LJat28";

// ---------- Theme tokens (validated status/categorical palette; dark steps are the same
// hues re-stepped for the dark surface, not a separate palette) ----------
type Theme = {
  pagePlane: string;
  surface: string;
  surfaceAlt: string;
  textPrimary: string;
  textSecondary: string;
  muted: string;
  gridline: string;
  baseline: string;
  border: string;
  series1: string;
  series2: string;
  good: string;
  warning: string;
  critical: string;
  successText: string;
  badgeGoodBg: string;
  badgeWarnBg: string;
  badgeCritBg: string;
};
const LIGHT: Theme = {
  pagePlane: "#f9f9f7",
  surface: "#ffffff",
  surfaceAlt: "#f4f1f8",
  textPrimary: "#0b0b0b",
  textSecondary: "#52514e",
  muted: "#898781",
  gridline: "#e1e0d9",
  baseline: "#c3c2b7",
  border: "rgba(11,11,11,0.10)",
  series1: "#2a78d6",
  series2: "#eb6834",
  good: "#0ca30c",
  warning: "#fab219",
  critical: "#d03b3b",
  successText: "#006300",
  badgeGoodBg: "rgba(12,163,12,0.12)",
  badgeWarnBg: "rgba(250,178,25,0.18)",
  badgeCritBg: "rgba(208,59,59,0.12)"
};
const DARK: Theme = {
  pagePlane: "#0d0d0d",
  surface: "#1a1a19",
  surfaceAlt: "#242321",
  textPrimary: "#ffffff",
  textSecondary: "#c3c2b7",
  muted: "#898781",
  gridline: "#2c2c2a",
  baseline: "#383835",
  border: "rgba(255,255,255,0.10)",
  series1: "#3987e5",
  series2: "#d95926",
  good: "#0ca30c",
  warning: "#fab219",
  critical: "#d03b3b",
  successText: "#0ca30c",
  badgeGoodBg: "rgba(12,163,12,0.22)",
  badgeWarnBg: "rgba(250,178,25,0.24)",
  badgeCritBg: "rgba(208,59,59,0.22)"
};

// ---------- FY27 reference constants that are NOT yet modeled in the Annual Plan tables
// (debt is a financing decision, not an operating assumption) ----------
const LOAN_PRINCIPAL_L = 35;
const LOAN_RATE_PCT = 10;
const CC_LIMIT_L = 125;
const CC_USED_L = 0;
const CC_RATE_PCT = 10;

const MONTH_NAMES = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
const RAMP_SHAPE = [80, 70, 60, 55, 50, 45, 45, 40, 40, 35, 30, 20];
const OPENING = 30;

const CHANNELS: { name: string; pct: number; kpi: string }[] = [
  { name: "Digital Performance", pct: 0.4, kpi: "Qualified Leads + Enrolments" },
  { name: "School/Local Outreach", pct: 0.2, kpi: "School visits / seminars" },
  { name: "Content + Social", pct: 0.1, kpi: "Qualified leads + content reach" },
  { name: "Scholarships/Events", pct: 0.1, kpi: "Conversions from events" },
  { name: "Referral/Alumni", pct: 0.05, kpi: "Parent/student referrals" },
  { name: "Branding/Outdoor", pct: 0.1, kpi: "Local awareness" },
  { name: "Contingency", pct: 0.05, kpi: "Reserve" }
];

const FUNNEL = [
  { stage: "Enquiries", target: 6000, conv: "Top of funnel", kpi: "Lead volume", owner: "Marketing" },
  { stage: "Counselled", target: 3600, conv: "60% of enquiries", kpi: "Counsellor conversion", owner: "Counselling" },
  { stage: "Demo attended", target: 1800, conv: "50% of counselled", kpi: "Demo show-rate", owner: "Academics" },
  { stage: "Applications", target: 1200, conv: "67% of demo", kpi: "Application rate", owner: "Admissions" },
  { stage: "Paid admissions", target: 600, conv: "50% of applications", kpi: "Admission conversion", owner: "Admissions" }
];

const CAPACITY: string[][] = [
  ["Batch size", "30–40 students/batch, target 35", "Avg 35 students/batch", "Avg > 38 for 2 consecutive months", "Avg < 20 for 2 consecutive months", "Academic Head", "Monthly"],
  ["Batch occupancy", "Filled seats ÷ batch capacity", "≥ 75% occupancy", "> 90% occupancy sustained", "< 50% occupancy sustained", "Academic Head", "Monthly"],
  ["Faculty utilisation", "Teaching hours used ÷ available hours", "≥ 75% utilisation", "> 85% utilisation sustained", "< 60% utilisation sustained", "Director", "Monthly"]
];

const RISK_REGISTER: string[][] = [
  ["Enrolment shortfall", "Medium", "High — misses revenue & break-even targets", "Monthly admissions trailing the ramp plan for 2+ months", "Weekly funnel review; reallocate marketing spend to best-converting channels", "Director"],
  ["Faculty attrition (core subject)", "Medium", "High — batch disruption, parent complaints", "Resignation notice; sustained faculty dissatisfaction", "Retention conversations, backup/bench faculty for core subjects, timely hike reviews", "Director"],
  ["Fee collection delays/defaults", "Medium", "Medium — cash flow strain", "Collection efficiency drops below 90% for a month", "Structured installment plans, proactive follow-up before due dates, cap outstanding dues before re-enrolment", "Finance"],
  ["Marketing CAC overrun", "Medium", "Medium — erodes margin even if admissions hit target", "Blended CAC trending above ₹15,000", "Shift budget to channels at/below ₹12k CAC; pause underperforming channels", "Marketing"],
  ["Competitive pricing pressure", "Low", "Medium — forces scholarship/discount creep", "Scholarship/discount ratio trending above 15%", "Hold the 40% scholarship floor policy; compete on outcomes, not price", "Director"],
  ["NEET/JEE exam pattern or policy change", "Low", "Medium — curriculum/material rework needed", "Official notification from NTA/exam boards", "Academic team tracks notifications; build buffer into the content revision calendar", "Academic Head"],
  ["Facility/lease risk", "Low", "High — disrupts batches if space is lost", "Lease renewal approaching without confirmation", "Renew/renegotiate lease well ahead of expiry; keep a shortlist of backup premises", "Director"],
  ["Cash reserve shortfall", "Low", "High — can't cover a bad month without external funding", "Cash reserve falls below 3 months of opex", "Monthly cash reserve review; hold reserve as a standing board metric", "Director"],
  ["Debt servicing risk", "Low", "Medium — PNB term loan (₹35L) + CC (₹1.25Cr limit) interest at 10% adds fixed financing cost", "EBITDA margin compresses below ~35% for 2+ months", "Keep CC utilisation low, review PBT (not just EBITDA) monthly, refinance if rates move materially", "Director"]
];

const BENCHMARKS: string[][] = [
  ["Operating margin discipline", "EBITDA margin, tracked monthly, not just at year-end", "Hold a margin guardrail and review it as often as revenue, not just once a year", "Large listed/VC-backed coaching operators publish margin as a standing disclosure metric, not a once-a-year number"],
  ["Marketing efficiency / CAC", "Cost per paid admission, by channel", "Keep a ≤₹12,000 blended CAC guardrail; review by channel monthly", "Larger operators manage CAC at the channel level rather than a single blended guess"],
  ["Faculty cost ratio", "Faculty/people cost as % of revenue, tracked separately from general admin cost", "Watch the ratio in the Management Scorecard below", "Public disclosures separate faculty cost from general staff cost as its own lever"],
  ["Batch utilisation / capacity", "Occupancy % per batch, not just total enrolment", "Don't open or keep running a batch below the occupancy floor", "Industry commentary treats capacity utilisation as a margin lever in its own right, not just a by-product of enrolment"],
  ["Renewal / retention", "Repeat and renewal enrolments, named and tracked as their own KPI", "Report renewal rate quarterly once the data exists", "Large coaching chains name retention/renewal in public disclosures alongside new-student acquisition"]
];

type Assumptions = {
  fiscal_year: string;
  students: number;
  avg_fee: number;
  growth_rate: number;
  teaching_pct: number;
  marketing_pct: number;
  admin_pct: number;
  rent_monthly: number;
  other_fixed_monthly: number;
  tax_rate: number;
};
const DEFAULT_ASSUMPTIONS: Assumptions = {
  fiscal_year: "",
  students: 600,
  avg_fee: 110000,
  growth_rate: 16,
  teaching_pct: 20,
  marketing_pct: 8,
  admin_pct: 12,
  rent_monthly: 315000,
  other_fixed_monthly: 500000,
  tax_rate: 25
};

// ---------- Multi-year fiscal-year support: selectable FY (2026-27, 2027-28, ...), with
// projection (compounded on the latest saved year's own growth_rate assumption) for any
// year that doesn't have a saved Annual Plan row yet, and YoY growth comparison across years ----------
function fyStartYear(fy: string): number {
  const m = /^(\d{4})/.exec(fy);
  return m ? parseInt(m[1], 10) : new Date().getFullYear();
}
function fyLabel(startYear: number): string {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

type AssumpSource = "saved" | "projected" | "default";
type AssumptionsMeta = { source: AssumpSource; baseYear?: string };

function resolveAssumptionsForYear(fy: string, allRows: Assumptions[]): { data: Assumptions; meta: AssumptionsMeta } {
  const exact = allRows.find((a) => a.fiscal_year === fy);
  if (exact) return { data: exact, meta: { source: "saved" } };
  const sy = fyStartYear(fy);
  const priorCandidates = allRows
    .map((a) => ({ a, sy: fyStartYear(a.fiscal_year) }))
    .filter((x) => x.sy < sy)
    .sort((x, y) => y.sy - x.sy);
  if (priorCandidates.length > 0) {
    const { a: base, sy: baseSy } = priorCandidates[0];
    const yearsOut = sy - baseSy;
    const growthFactor = Math.pow(1 + (Number(base.growth_rate) || 0) / 100, yearsOut);
    return {
      data: { ...base, fiscal_year: fy, students: Math.max(0, Math.round(Number(base.students) * growthFactor)) },
      meta: { source: "projected", baseYear: base.fiscal_year }
    };
  }
  return { data: { ...DEFAULT_ASSUMPTIONS, fiscal_year: fy }, meta: { source: "default" } };
}

function yoyGrowth(curr: number, prev: number | null | undefined): number | null {
  if (prev == null || prev === 0) return null;
  return (curr - prev) / prev;
}

// Same Apr..Mar per-month amount columns as the Annual Plan page's roster (lib/aop-calc.ts
// STAFF_MONTH_COLUMNS) — duplicated here since this page is a standalone client component
// that talks to Supabase directly rather than importing shared calc helpers.
const STAFF_MONTH_COLS = ["amt_apr", "amt_may", "amt_jun", "amt_jul", "amt_aug", "amt_sep", "amt_oct", "amt_nov", "amt_dec", "amt_jan", "amt_feb", "amt_mar"] as const;
type StaffRow = {
  id: string;
  fiscal_year: string;
  name: string | null;
  role: string;
  department: string | null;
  headcount: number;
  amt_apr: number;
  amt_may: number;
  amt_jun: number;
  amt_jul: number;
  amt_aug: number;
  amt_sep: number;
  amt_oct: number;
  amt_nov: number;
  amt_dec: number;
  amt_jan: number;
  amt_feb: number;
  amt_mar: number;
  sort_order: number;
};
function staffRowAnnualCost(r: StaffRow): number {
  const monthlyTotal = STAFF_MONTH_COLS.reduce((s, col) => s + (Number((r as any)[col]) || 0), 0);
  return (Number(r.headcount) || 0) * monthlyTotal;
}
type ActualCostRow = {
  fiscal_year: string;
  month_index: number;
  teaching_cost: number;
  marketing_cost: number;
  admin_cost: number;
  rent: number;
  other_overheads: number;
};

function currentFiscalYear(d = new Date()): string {
  const y = d.getFullYear();
  const m = d.getMonth(); // 0 = Jan
  if (m >= 3) return `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
  return `${y - 1}-${String(y % 100).padStart(2, "0")}`;
}

function computePlan(a: Assumptions) {
  const revenueLakh = (a.students * a.avg_fee) / 100000;
  const teachingLakh = (revenueLakh * a.teaching_pct) / 100;
  const marketingLakh = (revenueLakh * a.marketing_pct) / 100;
  const adminLakh = (revenueLakh * a.admin_pct) / 100;
  const rentAnnualLakh = (a.rent_monthly * 12) / 100000;
  const otherFixedAnnualLakh = (a.other_fixed_monthly * 12) / 100000;
  const totalOperatingCost = teachingLakh + marketingLakh + adminLakh + rentAnnualLakh + otherFixedAnnualLakh;
  const ebitda = revenueLakh - totalOperatingCost;
  const ebitdaMargin = revenueLakh > 0 ? ebitda / revenueLakh : 0;
  const blendedArpu = a.avg_fee;
  const contributionMarginPct = 1 - (a.teaching_pct + a.marketing_pct + a.admin_pct) / 100;
  const fixedForBreakevenLakh = rentAnnualLakh + otherFixedAnnualLakh;
  const breakevenRevenueLakh = contributionMarginPct > 0 ? fixedForBreakevenLakh / contributionMarginPct : null;
  const breakevenStudents = breakevenRevenueLakh != null ? Math.ceil((breakevenRevenueLakh * 100000) / a.avg_fee) : null;
  const termLoanInterest = (LOAN_PRINCIPAL_L * LOAN_RATE_PCT) / 100;
  const ccInterest = (CC_USED_L * CC_RATE_PCT) / 100;
  const financeCost = termLoanInterest + ccInterest;
  const pbt = ebitda - financeCost;
  const taxAmount = pbt > 0 ? (pbt * a.tax_rate) / 100 : 0;
  const profitAfterTax = pbt - taxAmount;
  return {
    totalStudents: a.students,
    revenueLakh,
    teachingLakh,
    marketingLakh,
    adminLakh,
    rentAnnualLakh,
    otherFixedAnnualLakh,
    totalOperatingCost,
    ebitda,
    ebitdaMargin,
    blendedArpu,
    contributionMarginPct,
    fixedForBreakevenLakh,
    breakevenStudents,
    termLoanInterest,
    ccInterest,
    financeCost,
    pbt,
    taxAmount,
    profitAfterTax
  };
}
type Plan = ReturnType<typeof computePlan>;

type MonthRow = { name: string; add: number; cum: number; revenue: number; teaching: number; marketing: number; admin: number; fixed: number; surplus: number };
function computeMonthly(plan: Plan, a: Assumptions): MonthRow[] {
  const newTotal = Math.max(0, a.students - OPENING);
  const shapeTotal = RAMP_SHAPE.reduce((s, v) => s + v, 0);
  const monthlyNew = RAMP_SHAPE.map((v) => Math.round((v / shapeTotal) * newTotal));
  let cum = OPENING;
  const teachingMonthly = plan.teachingLakh / 12;
  const marketingMonthly = plan.marketingLakh / 12;
  const adminMonthly = plan.adminLakh / 12;
  const fixedMonthly = (plan.rentAnnualLakh + plan.otherFixedAnnualLakh) / 12;
  return MONTH_NAMES.map((name, i) => {
    const prevCum = cum;
    const add = monthlyNew[i];
    cum = prevCum + add;
    const avgCum = (prevCum + cum) / 2;
    const revenue = (avgCum * plan.blendedArpu) / 12 / 100000;
    const surplus = revenue - teachingMonthly - marketingMonthly - adminMonthly - fixedMonthly;
    return { name, add, cum, revenue, teaching: teachingMonthly, marketing: marketingMonthly, admin: adminMonthly, fixed: fixedMonthly, surplus };
  });
}

function fyMonthProgress(fy: string) {
  const sy = fyStartYear(fy);
  const fyStart = new Date(sy, 3, 1);
  const fyEnd = new Date(sy + 1, 3, 1);
  const today = new Date();
  if (today < fyStart) return 0;
  if (today >= fyEnd) return 12;
  const monthsElapsed = (today.getFullYear() - fyStart.getFullYear()) * 12 + (today.getMonth() - fyStart.getMonth());
  const daysInCurMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const fracInMonth = (today.getDate() - 1) / daysInCurMonth;
  return monthsElapsed + fracInMonth;
}

function computeExpectedToDate(monthlyRows: MonthRow[], p: number) {
  if (p >= 12) {
    return { students: monthlyRows[11].cum, revenueLakh: monthlyRows.reduce((s, r) => s + r.revenue, 0) };
  }
  const floorIdx = Math.max(0, Math.min(11, Math.floor(p)));
  const frac = Math.max(0, Math.min(1, p - floorIdx));
  const monthStartCum = floorIdx === 0 ? OPENING : monthlyRows[floorIdx - 1].cum;
  const monthEndCum = monthlyRows[floorIdx].cum;
  const cumStudents = monthStartCum + frac * (monthEndCum - monthStartCum);
  let cumRevenue = 0;
  for (let i = 0; i < floorIdx; i++) cumRevenue += monthlyRows[i].revenue;
  cumRevenue += frac * monthlyRows[floorIdx].revenue;
  return { students: cumStudents, revenueLakh: cumRevenue };
}

function mapProgramName(batchKey: string, batchLabel: string | null, batchGroup: string | null) {
  const lbl = (batchLabel || "").toLowerCase();
  if (batchGroup === "Foundation") {
    if (lbl.includes("8")) return "Class 8";
    if (lbl.includes("9")) return "Class 9";
    if (lbl.includes("10")) return "Class 10";
    return "Foundation (other)";
  }
  if (batchGroup === "NEET") {
    if (lbl.includes("repeat")) return "NEET Repeater";
    if (lbl.includes("11")) return "11th NEET";
    if (lbl.includes("12")) return "12th NEET";
    return "NEET (other)";
  }
  if (batchGroup === "JEE") {
    if (lbl.includes("repeat")) return "JEE Repeater";
    if (lbl.includes("11")) return "11th JEE";
    if (lbl.includes("12")) return "12th JEE";
    return "JEE (other)";
  }
  return batchGroup || "Other";
}

function computeActualMonthlySeries(rows: AdmissionRow[], fy: string) {
  const sy = fyStartYear(fy);
  const cumStudents = new Array(12).fill(0);
  const cumRevenue = new Array(12).fill(0);
  rows.forEach((r) => {
    if (!r.admission_date) return;
    const d = new Date(r.admission_date);
    const idx = (d.getFullYear() - sy) * 12 + (d.getMonth() - 3);
    if (idx < 0 || idx > 11) return;
    for (let i = idx; i < 12; i++) {
      cumStudents[i] += 1;
      cumRevenue[i] += (Number(r.net_excl_gst) || 0) / 100000;
    }
  });
  const todayIdx = Math.max(0, Math.min(11, Math.floor(fyMonthProgress(fy))));
  const students: (number | null)[] = [];
  const revenue: (number | null)[] = [];
  for (let i = 0; i < 12; i++) {
    if (i <= todayIdx) {
      students.push(cumStudents[i]);
      revenue.push(cumRevenue[i]);
    } else {
      students.push(null);
      revenue.push(null);
    }
  }
  return { students, revenue };
}

function fmtINR(n: number) {
  if (n == null || isNaN(n)) return "₹0";
  return "₹" + Math.round(n).toLocaleString("en-IN");
}
function fmtLakh(n: number, dp?: number) {
  if (n == null || isNaN(n)) return "—";
  return n.toLocaleString("en-IN", { minimumFractionDigits: dp ?? 2, maximumFractionDigits: dp ?? 2 });
}
function fmtPct(n: number | null, dp?: number) {
  if (n == null || isNaN(n)) return "—";
  return (n * 100).toFixed(dp ?? 1) + "%";
}

type RagCls = "good" | "warning" | "critical";
type Rag = { cls: RagCls; label: string };
function ragHigherBetter(value: number | null, goodMin: number, warnMin: number): Rag {
  if (value == null || isNaN(value)) return { cls: "warning", label: "No data yet" };
  if (value >= goodMin) return { cls: "good", label: "On track" };
  if (value >= warnMin) return { cls: "warning", label: "Watch" };
  return { cls: "critical", label: "Behind" };
}
function ragLowerBetter(value: number | null, goodMax: number, warnMax: number): Rag {
  if (value == null || isNaN(value)) return { cls: "warning", label: "No data yet" };
  if (value <= goodMax) return { cls: "good", label: "On track" };
  if (value <= warnMax) return { cls: "warning", label: "Watch" };
  return { cls: "critical", label: "Above target" };
}
function ragColor(t: Theme, cls: RagCls) {
  return cls === "good" ? t.good : cls === "warning" ? t.warning : t.critical;
}

type AdmissionRow = {
  batch_key: string;
  batch_label: string | null;
  batch_group: string | null;
  admission_date: string | null;
  gross_fee: number;
  scholarship_amount: number;
  net_excl_gst: number;
  gst_amount: number;
  actual_payable: number;
  total_paid: number;
};
type ActualAgg = { students: number; gross: number; scholarship: number; netExclGst: number; gstAmount: number; actualPayable: number; collected: number };
function emptyAgg(): ActualAgg {
  return { students: 0, gross: 0, scholarship: 0, netExclGst: 0, gstAmount: 0, actualPayable: 0, collected: 0 };
}

// One fiscal year's plan vs actual, for the Year-over-Year Growth comparison. Actuals are
// counted only up to `asOfProgCap` months into the fiscal year (the real-world "today" point
// in the CURRENT fiscal year) so a completed historical year is compared like-for-like
// against a still-in-progress current year, not full-year-vs-partial-year.
function computeYearSummary(fy: string, allAssumptionsRows: Assumptions[], allAdmissions: AdmissionRow[], asOfProgCap: number) {
  const { data: a, meta } = resolveAssumptionsForYear(fy, allAssumptionsRows);
  const plan = computePlan(a);
  const monthlyRows = computeMonthly(plan, a);
  const naturalProg = fyMonthProgress(fy);
  const ytdProg = Math.max(0, Math.min(naturalProg, asOfProgCap));
  const ytdMonthIdx = Math.floor(ytdProg);
  const ytdPlan = computeExpectedToDate(monthlyRows, ytdProg);
  const sy = fyStartYear(fy);
  let students = 0;
  let netExclGst = 0;
  allAdmissions.forEach((r) => {
    if (!r.admission_date) return;
    const d = new Date(r.admission_date);
    const idx = (d.getFullYear() - sy) * 12 + (d.getMonth() - 3);
    if (idx < 0 || idx > ytdMonthIdx) return;
    students += 1;
    netExclGst += Number(r.net_excl_gst) || 0;
  });
  return {
    fy,
    meta,
    growthTarget: Number(a.growth_rate) || 0,
    planStudents: plan.totalStudents,
    planRevenueLakh: plan.revenueLakh,
    ytdPlanRevenueLakh: ytdPlan.revenueLakh,
    ytdActualStudents: students,
    ytdActualRevenueLakh: netExclGst / 100000
  };
}

export default function AopActualsPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "error" | "ready">("loading");
  const [allAdmissions, setAllAdmissions] = useState<AdmissionRow[]>([]);
  const [allAssumptionsRows, setAllAssumptionsRows] = useState<Assumptions[]>([]);
  const [allStaffRows, setAllStaffRows] = useState<StaffRow[]>([]);
  const [allActualCostRows, setAllActualCostRows] = useState<ActualCostRow[]>([]);
  const [asOf, setAsOf] = useState("");
  const [dark, setDark] = useState(false);
  const [selectedFY, setSelectedFY] = useState(currentFiscalYear());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    setSaveStatus("idle");
  }, [selectedFY]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("scubus-aop-theme");
      if (saved === "dark") setDark(true);
      else if (saved === "light") setDark(false);
      else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) setDark(true);
    } catch {
      /* ignore */
    }
  }, []);
  function toggleDark() {
    setDark((d) => {
      try {
        window.localStorage.setItem("scubus-aop-theme", !d ? "dark" : "light");
      } catch {
        /* ignore */
      }
      return !d;
    });
  }
  const T = dark ? DARK : LIGHT;

  useEffect(() => {
    const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    (async () => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) {
        setStatus("denied");
        return;
      }
      const { data: profile, error: profileErr } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (profileErr || !profile || profile.role !== "owner") {
        setStatus("denied");
        return;
      }
      // Fetch every fiscal year at once (small, owner-only planning tables) so switching the
      // year selector is instant and the Year-over-Year comparison can span all years in memory.
      const [admRes, assumpRes, staffRes, costsRes] = await Promise.all([
        supabase
          .from("admissions_computed")
          .select("batch_key,batch_label,batch_group,admission_date,gross_fee,scholarship_amount,net_excl_gst,gst_amount,actual_payable,total_paid")
          .eq("status", "active"),
        supabase.from("aop_assumptions").select("*"),
        supabase
          .from("aop_staff")
          .select("id,fiscal_year,name,role,department,headcount,amt_apr,amt_may,amt_jun,amt_jul,amt_aug,amt_sep,amt_oct,amt_nov,amt_dec,amt_jan,amt_feb,amt_mar,sort_order")
          .order("sort_order"),
        supabase.from("aop_actual_costs").select("fiscal_year,month_index,teaching_cost,marketing_cost,admin_cost,rent,other_overheads")
      ]);
      if (admRes.error) {
        setStatus("error");
        return;
      }
      setAllAdmissions((admRes.data || []) as AdmissionRow[]);
      if (!assumpRes.error) setAllAssumptionsRows(((assumpRes.data || []) as any[]).map((r) => ({ ...DEFAULT_ASSUMPTIONS, ...r })));
      if (!staffRes.error) setAllStaffRows((staffRes.data || []) as StaffRow[]);
      if (!costsRes.error) setAllActualCostRows((costsRes.data || []) as ActualCostRow[]);
      setAsOf(new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }));
      setStatus("ready");
    })();
  }, []);

  async function saveProjectedAsPlan() {
    setSaveStatus("saving");
    const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { fiscal_year, ...rest } = resolveAssumptionsForYear(selectedFY, allAssumptionsRows).data;
    const { error } = await supabase.from("aop_assumptions").insert({ fiscal_year: selectedFY, ...rest });
    if (error) {
      setSaveStatus("error");
      return;
    }
    setAllAssumptionsRows((prev) => [...prev, { ...rest, fiscal_year: selectedFY }]);
    setSaveStatus("saved");
  }

  const FY_OPTIONS = useMemo(() => {
    const nowSy = fyStartYear(currentFiscalYear());
    const set = new Set<string>();
    for (let y = nowSy - 1; y <= nowSy + 4; y++) set.add(fyLabel(y));
    allAssumptionsRows.forEach((a) => set.add(a.fiscal_year));
    return Array.from(set).sort();
  }, [allAssumptionsRows]);

  const { data: assumptions, meta: assumptionsMeta } = useMemo(
    () => resolveAssumptionsForYear(selectedFY, allAssumptionsRows),
    [selectedFY, allAssumptionsRows]
  );
  const staff = useMemo(() => allStaffRows.filter((s) => s.fiscal_year === selectedFY), [allStaffRows, selectedFY]);
  const actualCosts = useMemo(() => allActualCostRows.filter((c) => c.fiscal_year === selectedFY), [allActualCostRows, selectedFY]);
  const rows = useMemo(() => {
    const sy = fyStartYear(selectedFY);
    return allAdmissions.filter((r) => {
      if (!r.admission_date) return false;
      const d = new Date(r.admission_date);
      const idx = (d.getFullYear() - sy) * 12 + (d.getMonth() - 3);
      return idx >= 0 && idx <= 11;
    });
  }, [allAdmissions, selectedFY]);

  const plan = useMemo(() => computePlan(assumptions), [assumptions]);
  const monthlyRows = useMemo(() => computeMonthly(plan, assumptions), [plan, assumptions]);
  const fyProg = useMemo(() => fyMonthProgress(selectedFY), [selectedFY]);
  const exp = useMemo(() => computeExpectedToDate(monthlyRows, fyProg), [monthlyRows, fyProg]);
  const actualSeries = useMemo(() => computeActualMonthlySeries(rows, selectedFY), [rows, selectedFY]);

  const act = useMemo(() => {
    const totals = emptyAgg();
    const byProgram: Record<string, ActualAgg> = {};
    rows.forEach((r) => {
      totals.students += 1;
      totals.gross += Number(r.gross_fee) || 0;
      totals.scholarship += Number(r.scholarship_amount) || 0;
      totals.netExclGst += Number(r.net_excl_gst) || 0;
      totals.gstAmount += Number(r.gst_amount) || 0;
      totals.actualPayable += Number(r.actual_payable) || 0;
      totals.collected += Number(r.total_paid) || 0;
      const pname = mapProgramName(r.batch_key, r.batch_label, r.batch_group);
      if (!byProgram[pname]) byProgram[pname] = emptyAgg();
      const bp = byProgram[pname];
      bp.students += 1;
      bp.gross += Number(r.gross_fee) || 0;
      bp.scholarship += Number(r.scholarship_amount) || 0;
      bp.netExclGst += Number(r.net_excl_gst) || 0;
      bp.gstAmount += Number(r.gst_amount) || 0;
      bp.actualPayable += Number(r.actual_payable) || 0;
      bp.collected += Number(r.total_paid) || 0;
    });
    const collectionEff = totals.actualPayable > 0 ? totals.collected / totals.actualPayable : null;
    const discountPct = totals.gross > 0 ? totals.scholarship / totals.gross : null;
    const arpu = totals.students > 0 ? totals.netExclGst / totals.students : null;
    return { totals, byProgram, collectionEff, discountPct, arpu };
  }, [rows]);

  // ---- Plan-to-date vs Actual-to-date P&L ----
  const costsBasis = useMemo(() => {
    const monthIdx = Math.max(0, Math.min(11, Math.floor(fyProg)));
    const toDate = actualCosts.filter((c) => c.month_index <= monthIdx);
    if (toDate.length > 0) {
      const sum = toDate.reduce(
        (s, c) => ({
          teaching: s.teaching + (Number(c.teaching_cost) || 0),
          marketing: s.marketing + (Number(c.marketing_cost) || 0),
          admin: s.admin + (Number(c.admin_cost) || 0),
          rent: s.rent + (Number(c.rent) || 0),
          other: s.other + (Number(c.other_overheads) || 0)
        }),
        { teaching: 0, marketing: 0, admin: 0, rent: 0, other: 0 }
      );
      return {
        source: "live" as const,
        teachingLakh: sum.teaching / 100000,
        marketingLakh: sum.marketing / 100000,
        adminLakh: sum.admin / 100000,
        fixedLakh: (sum.rent + sum.other) / 100000
      };
    }
    const frac = fyProg / 12;
    return {
      source: "estimated" as const,
      teachingLakh: plan.teachingLakh * frac,
      marketingLakh: plan.marketingLakh * frac,
      adminLakh: plan.adminLakh * frac,
      fixedLakh: (plan.rentAnnualLakh + plan.otherFixedAnnualLakh) * frac
    };
  }, [actualCosts, fyProg, plan]);

  const planToDate = useMemo(() => {
    const frac = fyProg / 12;
    const revenueLakh = exp.revenueLakh;
    const opex = plan.teachingLakh * frac + plan.marketingLakh * frac + plan.adminLakh * frac + (plan.rentAnnualLakh + plan.otherFixedAnnualLakh) * frac;
    const ebitda = revenueLakh - opex;
    const financeCost = plan.financeCost * frac;
    const pbt = ebitda - financeCost;
    const taxAmount = pbt > 0 ? (pbt * assumptions.tax_rate) / 100 : 0;
    const pat = pbt - taxAmount;
    return { revenueLakh, opex, ebitda, financeCost, pbt, taxAmount, pat };
  }, [fyProg, exp, plan, assumptions.tax_rate]);

  const actualToDate = useMemo(() => {
    const revenueLakh = act.totals.netExclGst / 100000;
    const opex = costsBasis.teachingLakh + costsBasis.marketingLakh + costsBasis.adminLakh + costsBasis.fixedLakh;
    const ebitda = revenueLakh - opex;
    const financeCost = plan.financeCost * (fyProg / 12);
    const pbt = ebitda - financeCost;
    const taxAmount = pbt > 0 ? (pbt * assumptions.tax_rate) / 100 : 0;
    const pat = pbt - taxAmount;
    return { revenueLakh, opex, ebitda, financeCost, pbt, taxAmount, pat };
  }, [act, costsBasis, plan.financeCost, fyProg, assumptions.tax_rate]);

  const studentsRatio = exp.students > 0 ? act.totals.students / exp.students : null;
  const revenueRatio = planToDate.revenueLakh > 0 ? actualToDate.revenueLakh / planToDate.revenueLakh : null;
  const ebitdaRatio = planToDate.ebitda > 0 ? actualToDate.ebitda / planToDate.ebitda : null;
  const pbtRatio = planToDate.pbt > 0 ? actualToDate.pbt / planToDate.pbt : null;
  const patRatio = planToDate.pat > 0 ? actualToDate.pat / planToDate.pat : null;
  const arpuRatio = act.arpu != null && plan.blendedArpu > 0 ? act.arpu / plan.blendedArpu : null;
  const studentsRag = ragHigherBetter(studentsRatio, 0.95, 0.75);
  const revenueRag = ragHigherBetter(revenueRatio, 0.95, 0.75);
  const ebitdaRag = ragHigherBetter(ebitdaRatio, 0.9, 0.7);
  const pbtRag = ragHigherBetter(pbtRatio, 0.9, 0.7);
  const patRag = ragHigherBetter(patRatio, 0.9, 0.7);

  // ---- Year-over-Year Growth (spans all fiscal years, not just the selected one) ----
  const currentRealProg = useMemo(() => fyMonthProgress(currentFiscalYear()), []);
  const YOY_YEARS = useMemo(() => {
    const nowSy = fyStartYear(currentFiscalYear());
    const set = new Set<string>();
    for (let y = nowSy - 2; y <= nowSy + 3; y++) set.add(fyLabel(y));
    allAssumptionsRows.forEach((a) => set.add(a.fiscal_year));
    return Array.from(set).sort();
  }, [allAssumptionsRows]);
  const yearSummaries = useMemo(
    () => YOY_YEARS.map((fy) => computeYearSummary(fy, allAssumptionsRows, allAdmissions, currentRealProg)),
    [YOY_YEARS, allAssumptionsRows, allAdmissions, currentRealProg]
  );

  if (status === "loading") {
    return <div style={{ padding: 40, fontFamily: "system-ui, sans-serif" }}>Loading live admissions data…</div>;
  }
  if (status === "denied") {
    return (
      <div style={{ padding: 40, maxWidth: 520, fontFamily: "system-ui, sans-serif" }}>
        <h1 style={{ fontSize: 18 }}>Restricted</h1>
        <p style={{ color: "#666", fontSize: 14, lineHeight: 1.6 }}>
          This page is visible to Director/Owner accounts only. If you believe this is wrong, ask the Director to check
          your account&rsquo;s role in the Fee Portal.
        </p>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div style={{ padding: 40, fontFamily: "system-ui, sans-serif" }}>
        Could not load live admissions data right now &mdash; try refreshing the page.
      </div>
    );
  }

  const expStudentsSeries = monthlyRows.map((r) => r.cum);
  let cumRev = 0;
  const expRevSeries = monthlyRows.map((r) => {
    cumRev += r.revenue;
    return cumRev;
  });

  const maxN = Math.max(700, Math.ceil((plan.totalStudents + 100) / 50) * 50);
  const beXs: number[] = [];
  const beYs: number[] = [];
  for (let n = 0; n <= maxN; n += 50) {
    beXs.push(n);
    beYs.push(n * (plan.blendedArpu / 100000) * plan.contributionMarginPct - plan.fixedForBreakevenLakh);
  }

  const scoreRows: { label: string; target: string; kpi: string; actual: string; rag: Rag; owner: string; freq: string }[] = [
    { label: "Enrolment", target: `${plan.totalStudents} students by Mar`, kpi: "Cumulative paid admissions vs plan-to-date", actual: `${act.totals.students} / ${fmtLakh(exp.students, 0)} expected`, rag: studentsRag, owner: "Director", freq: "Weekly" },
    { label: "Revenue (excl. GST)", target: `${fmtLakh(plan.revenueLakh, 0)} L run-rate`, kpi: "Cumulative revenue vs plan-to-date", actual: `${fmtLakh(actualToDate.revenueLakh, 2)} / ${fmtLakh(planToDate.revenueLakh, 2)} L expected`, rag: revenueRag, owner: "Director", freq: "Weekly" },
    { label: "EBITDA", target: `${fmtLakh(plan.ebitda, 0)} L run-rate`, kpi: "Actual-to-date vs plan-to-date EBITDA", actual: `${fmtLakh(actualToDate.ebitda, 2)} / ${fmtLakh(planToDate.ebitda, 2)} L`, rag: ebitdaRag, owner: "Director", freq: "Monthly" },
    { label: "PBT", target: `${fmtLakh(plan.pbt, 0)} L run-rate`, kpi: "Actual-to-date vs plan-to-date PBT", actual: `${fmtLakh(actualToDate.pbt, 2)} / ${fmtLakh(planToDate.pbt, 2)} L`, rag: pbtRag, owner: "Director", freq: "Monthly" },
    { label: "PAT", target: `${fmtLakh(plan.profitAfterTax, 0)} L run-rate`, kpi: "Actual-to-date vs plan-to-date PAT", actual: `${fmtLakh(actualToDate.pat, 2)} / ${fmtLakh(planToDate.pat, 2)} L`, rag: patRag, owner: "Director", freq: "Monthly" },
    { label: "Blended ARPU", target: fmtINR(plan.blendedArpu), kpi: "Actual revenue excl. GST ÷ actual students", actual: act.arpu != null ? fmtINR(act.arpu) : "—", rag: ragHigherBetter(arpuRatio, 0.95, 0.85), owner: "Director", freq: "Monthly" },
    { label: "Break-even", target: "Admissions needed to cover fixed cost", kpi: "Students × contribution margin = fixed cost", actual: plan.breakevenStudents != null ? `${plan.breakevenStudents} students` : "—", rag: ragHigherBetter(plan.breakevenStudents != null ? plan.totalStudents / plan.breakevenStudents : null, 1, 0.85), owner: "Director", freq: "Monthly" },
    { label: "Fee collection", target: "≥95% green / 90–94% amber / <90% red", kpi: "Collected ÷ Billed", actual: act.collectionEff != null ? fmtPct(act.collectionEff) : "—", rag: ragHigherBetter(act.collectionEff, 0.95, 0.9), owner: "Finance", freq: "Weekly" },
    { label: "Scholarship / discount", target: "≤10% green / 10–15% amber / >15% red", kpi: "Scholarship ÷ Gross fee", actual: act.discountPct != null ? fmtPct(act.discountPct) : "—", rag: ragLowerBetter(act.discountPct, 0.1, 0.15), owner: "Director", freq: "Monthly" },
    { label: "Teaching cost", target: `${assumptions.teaching_pct}% of revenue (per Annual Plan)`, kpi: "Set by the Annual Plan assumptions", actual: "Per Plan", rag: { cls: "good", label: "Per Plan" }, owner: "Director", freq: "Monthly" },
    { label: "Marketing cost", target:
