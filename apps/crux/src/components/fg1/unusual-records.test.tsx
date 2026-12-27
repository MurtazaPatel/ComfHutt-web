import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WordsContext } from "@/lib/ask/words";
import { en } from "@/lib/ask/words/en";
import { gu } from "@/lib/ask/words/gu";
import { createMockGradePayload } from "@/lib/fg1/factories";
import GradeView from "./GradeView";
import NotGradedView from "./NotGradedView";

/** Invented. Only the shape is like a real one: a registration that was altered, for shops and flats together. */
const CODE = "PR/GJ/AHMEDABAD/AHMEDABAD CITY/Ahmedabad Municipal Corporation/DEMO00000/A1M/121026/311228";
const base = createMockGradePayload();
const project = { ...base.project, project_type: "Mixed Development", rera_registration: CODE, name: `DEMO ${"Long Name ".repeat(12)}`.trim(), promoter_name: `DEMO ${"BUILDER ".repeat(12)}`.trim() };
const steps = [
  { check_id: "D" as const, label: "DEMO dates", finding: "DEMO 30 June 2028 first, then 31 December 2028", status: "warn" as const },
  { check_id: "Z" as const, label: "DEMO scheme", finding: "DEMO draft stage only", status: "missing" as const },
];

describe("records unlike the first ones", () => {
  it.each([["English", en, "Mixed Development"], ["Gujarati", gu, "રહેણાંક અને કોમર્શિયલ, બંને (Mixed Development)"]] as const)("shows shops with flats, whole names and the whole code, in %s", (_name, words, type) => {
    const { container } = render(<WordsContext value={words}><GradeView payload={{ ...base, project, grading_steps: steps }} onSubmitNotify={vi.fn()} /></WordsContext>);
    expect(screen.getByText(type)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(project.name);
    expect(container).toHaveTextContent(CODE);
    expect(container).toHaveTextContent(project.promoter_name);
    expect(container).toHaveTextContent("DEMO draft stage only");
  });

  it("shows no letter and no score for the whole when there is none", () => {
    const payload = createMockGradePayload({ project, public_status: "not_graded_yet", display_mode: "not_graded", grade_letter: null, not_graded_reason: "DEMO reason", overall: { ...base.overall, band: null, score: null } });
    const { container } = render(<WordsContext value={en}><NotGradedView payload={payload} onSubmitNotify={vi.fn()} /></WordsContext>);
    expect(screen.queryByTestId("grade-letter")).toBeNull();
    expect(container).toHaveTextContent(CODE);
    expect(container).toHaveTextContent("DEMO reason");
  });
});
