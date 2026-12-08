import type { GradePayload } from "./types";

export interface FactRow {
  label: string;
  value: string;
  href?: string;
}

const NUMBER = new Intl.NumberFormat("en-IN");
const CURRENCY = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatDate(value: string | null | undefined): string {
  if (!value) return "Date not available";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const parsed = new Date(dateOnly ? `${value}T00:00:00.000Z` : value);
  if (!Number.isFinite(parsed.getTime())) return "Date not available";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "Asia/Kolkata",
  }).format(parsed);
}

export function formatRecordsChecked(value: string | null | undefined): string {
  return value && Number.isFinite(Date.parse(value))
    ? `Records last checked ${formatDate(value)}`
    : "Records last checked date not available";
}

export function formatMonthsToReraDate(months: number | null | undefined): string {
  if (months === null || months === undefined || !Number.isFinite(months)) return "Timing not on record";
  const rounded = Math.round(months);
  if (rounded === 0) return "RERA completion date is this month";
  const count = Math.abs(rounded);
  const unit = count === 1 ? "month" : "months";
  return rounded > 0 ? `${count} ${unit} left` : `${count} ${unit} past the RERA completion date`;
}

export function formatBookedShare(share: number | null | undefined): string {
  if (share === null || share === undefined || !Number.isFinite(share)) return "Not on record";
  const percent = Math.round(Math.min(1, Math.max(0, share)) * 100);
  return `${percent}% booked`;
}

export function formatCarpetArea(range: { min: number; max: number } | null | undefined): string {
  if (!range) return "Not on record";
  return range.min === range.max
    ? `${NUMBER.format(range.min)} sq ft carpet`
    : `${NUMBER.format(range.min)}–${NUMBER.format(range.max)} sq ft carpet`;
}

export function formatPrice(price: { per_sqft: number; as_of: string } | null | undefined): string {
  if (!price) return "No recent public price on record";
  return `${CURRENCY.format(price.per_sqft)}/sq ft, as of ${formatDate(price.as_of)}`;
}

function present(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === "" ? "Not on record" : String(value);
}

/** Property-facts panel values; missing source data remains visibly missing. */
export function getProjectFactRows(payload: GradePayload): FactRow[] {
  const { project, facts } = payload;
  const units = project.total_units === null ? null : NUMBER.format(project.total_units);
  const booked = facts?.booked_units === null || facts?.booked_units === undefined
    ? "Not on record"
    : `${NUMBER.format(facts.booked_units)} booked${facts.booked_share === null ? "" : ` (${formatBookedShare(facts.booked_share)})`}`;
  return [
    { label: "Project", value: present(project.name) },
    { label: "Builder", value: present(project.promoter_name) },
    { label: "Area", value: present(project.area) },
    { label: "District", value: present(project.district) },
    {
      label: "GujRERA registration",
      value: present(project.rera_registration),
      href: facts?.rera_source_url,
    },
    { label: "Project type", value: present(project.project_type) },
    { label: "Status", value: present(project.gujrera_status) },
    { label: "RERA completion", value: project.rera_completion_date ? formatDate(project.rera_completion_date) : "Not on record" },
    { label: "Timeline", value: formatMonthsToReraDate(facts?.months_to_rera_date) },
    { label: "Total units", value: present(units) },
    { label: "Booked units", value: booked },
    { label: "Carpet area", value: formatCarpetArea(facts?.unit_carpet_sqft) },
    { label: "Price", value: formatPrice(facts?.price) },
  ];
}
