import type { GradePayload } from "@/lib/fg1/types";

/** The little that is kept about a project. Grades are never kept: they are read again each time. */
export interface ProjectRef {
  id: string;
  name: string;
  builder: string | null;
  area: string | null;
}

export function refFrom(payload: GradePayload): ProjectRef {
  const { project } = payload;
  return { id: project.project_id, name: project.name, builder: project.promoter_name, area: project.area ?? project.district };
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : null);

/** Storage can hold anything, so nothing read back is trusted. */
export function parseRef(value: unknown): ProjectRef | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, name, builder, area } = value as Record<string, unknown>;
  if (typeof id !== "string" || !/^\d{1,10}$/.test(id)) return null;
  const label = text(name, 200)?.trim();
  return label ? { id, name: label, builder: text(builder, 200), area: text(area, 200) } : null;
}
