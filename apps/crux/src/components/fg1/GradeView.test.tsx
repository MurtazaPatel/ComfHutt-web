import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import GradeView from "./GradeView";
import { makeGradePayload } from "./test-fixtures";
import "./test-setup";

describe("GradeView", () => {
  it("matches the lettered snapshot", () => {
    const { container } = render(
      <GradeView payload={makeGradePayload("lettered")} onSubmitNotify={vi.fn()} />,
    );
    expect(screen.getByTestId("grade-letter")).toHaveTextContent(/^A$/);
    expect(screen.queryByText(/Scorecard, \d+ of 7 checks/)).not.toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it("matches the scorecard snapshot without showing a letter", () => {
    const payload = makeGradePayload("scorecard");
    const { container } = render(<GradeView payload={payload} onSubmitNotify={vi.fn()} />);

    expect(screen.getByText("Scorecard, 4 of 7 checks")).toBeInTheDocument();
    expect(screen.queryByTestId("grade-letter")).not.toBeInTheDocument();
    expect(screen.queryByText("A", { selector: "p" })).not.toBeInTheDocument();
    expect(screen.queryByText("Grade unavailable")).not.toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it("lists a scored check that was not fully checked under what we couldn’t check", () => {
    const payload = makeGradePayload("lettered");
    const caution = "Not searched yet: District courts. A case there would not show here, so this is not a clean legal record.";
    payload.checks = payload.checks.map((check) => (check.check_id === "L" ? { ...check, reason: caution } : check));
    render(<GradeView payload={payload} onSubmitNotify={vi.fn()} />);
    expect(screen.getByText("Legal, scored but not fully checked:")).toBeInTheDocument();
    expect(screen.getByText(caution, { exact: false })).toBeInTheDocument(); // visible without opening the check
    expect(screen.queryByText("Delivery, scored but not fully checked:")).not.toBeInTheDocument();
  });

  it("says where we searched, not that the check is unfinished, when every open list was searched", () => {
    const payload = makeGradePayload("lettered");
    const reason = "Searched: Gujarat High Court published judgments. Not covered: District courts.";
    payload.checks = payload.checks.map((check) => (check.check_id === "L" ? { ...check, reason } : check));
    render(<GradeView payload={payload} onSubmitNotify={vi.fn()} />);
    expect(screen.getByText("Legal, where we searched:")).toBeInTheDocument();
    expect(screen.getByText(reason, { exact: false })).toBeInTheDocument(); // what is not covered stays in sight
    expect(screen.queryByText("Legal, scored but not fully checked:")).not.toBeInTheDocument();
  });

  it("keeps all seven checks collapsed in L, D, B, C, X, P, Z order", () => {
    const { container } = render(
      <GradeView payload={makeGradePayload("scorecard")} onSubmitNotify={vi.fn()} />,
    );
    const codes = Array.from(container.querySelectorAll("ol > li button > span.t-num.h-8")).map((node) => node.textContent);
    expect(codes).toEqual(["L", "D", "B", "C", "X", "P", "Z"]);
    expect(screen.queryByText("Why this result")).not.toBeInTheDocument();
  });

  it("expands a check, explains confidence and shows source credit, link and date", () => {
    const onCheckExpanded = vi.fn();
    render(
      <GradeView
        payload={makeGradePayload("lettered")}
        onSubmitNotify={vi.fn()}
        onCheckExpanded={onCheckExpanded}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /L Legal: Scored/ }));
    expect(onCheckExpanded).toHaveBeenCalledWith("L");
    expect(screen.getByText("Why this result")).toBeInTheDocument();
    expect(screen.getAllByText("Higher evidence confidence")).toHaveLength(2);
    expect(screen.getByText(/not a probability/)).toBeInTheDocument();
    expect(screen.getByText("Source: GujRERA public records", { selector: "li p" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /GujRERA public record/ })).toHaveAttribute(
      "href",
      "https://example.com/source-L",
    );
    expect(screen.getByText("Data as of 5 Dec 2026")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /L Legal: Scored/ }));
    expect(onCheckExpanded).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Why this result")).not.toBeInTheDocument();
  });

  it("renders complete facts, neighbourhood counts and explicit gaps without air-quality invention", () => {
    render(<GradeView payload={makeGradePayload("scorecard")} onSubmitNotify={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Property facts" })).toBeInTheDocument();
    expect(screen.getByText("₹4,250/sq ft carpet")).toBeInTheDocument();
    expect(screen.getByText("Average for unsold units, worked out from the filing of 15 Oct 2026")).toBeInTheDocument();
    expect(screen.getByText("24")).toBeInTheDocument();
    expect(screen.getByText("18 min")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What we couldn’t check yet and why" })).toBeInTheDocument();
    expect(screen.getByText(/The land fields are not in our records yet/)).toBeInTheDocument();
    expect(screen.queryByText(/air quality/i)).not.toBeInTheDocument();
    expect(screen.getByText(/^Records read 6 Dec 2026$/)).toBeInTheDocument();
    expect(screen.getByText(/^Graded on /)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "How CRUX grades" })).toHaveAttribute("href", "/methodology");
    expect(screen.getByRole("link", { name: "Read the disclaimer" })).toHaveAttribute("href", "/disclaimer");
  });
});
