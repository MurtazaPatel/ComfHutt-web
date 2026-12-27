import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { GradePayload } from "@/lib/fg1/types";
import GradeView from "./GradeView";
import GradingPanel from "./GradingPanel";
import { COLUMNS, FLOORS, LEAVE, letterWindows, planGrading } from "./grading-plan";
import { makeGradePayload, makeGradingSteps } from "./test-fixtures";
import { mockMatchMedia } from "./test-setup";

function calls() {
  return { onComplete: vi.fn(), onPlayingChange: vi.fn(), onAnimationCompleted: vi.fn(), onAnimationSkipped: vi.fn() };
}

/** The card as the chat uses it: the moment stands inside, and the result shows once it is over. */
function Card({ payload, on }: { payload: GradePayload; on: ReturnType<typeof calls> }) {
  const [arriving, setArriving] = useState(true);
  return (
    <GradeView
      payload={payload}
      onSubmitNotify={vi.fn()}
      arriving={arriving}
      moment={<GradingPanel payload={payload} {...on} onComplete={(done) => { setArriving(false); on.onComplete(done); }} />}
    />
  );
}

function play(payload = makeGradePayload()) {
  vi.useFakeTimers();
  const on = calls();
  return { payload, on, plan: planGrading(payload.grading_steps), ...render(<Card payload={payload} on={on} />) };
}
const moment = () => screen.queryByTestId("grading-moment");
const shown = () => moment()!.querySelector(".grade-finding")!.textContent;
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("GradingPanel", () => {
  it("shows each real step in its own time and place, and nothing else", () => {
    const { payload, plan } = play();
    let now = 0;
    payload.grading_steps.forEach((step, index) => {
      pass(Math.ceil(plan.lit[index]!.at) - now);
      now = Math.ceil(plan.lit[index]!.at);
      expect(shown()).toContain(step.finding);
      expect(moment()!.querySelector(".ask-sweep")).toHaveTextContent(step.label);
    });
  });

  it("offers no button to skip it and keeps the result out of reach until it is over", () => {
    const { plan } = play();
    pass(plan.doneAt - 10);
    expect(within(moment()!).queryByRole("button", { hidden: true })).toBeNull();
    expect(screen.queryByText(/skip/i)).toBeNull();
    expect(screen.getByTestId("grade-letter").closest("[inert]")).not.toBeNull();
    pass(20);
    expect(screen.getByTestId("grade-letter").closest("[inert]")).toBeNull();
  });

  it("tells everyone once when it has played, and clears up", () => {
    const { payload, on, plan } = play();
    expect(on.onPlayingChange).toHaveBeenLastCalledWith(true);
    pass(plan.doneAt - 10);
    expect(on.onComplete).not.toHaveBeenCalled();
    pass(20);
    expect(on.onComplete).toHaveBeenCalledExactlyOnceWith(payload);
    expect(on.onAnimationCompleted).toHaveBeenCalledExactlyOnceWith("10038");
    expect(on.onPlayingChange).toHaveBeenLastCalledWith(false);
    pass(LEAVE);
    expect(moment()).toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    pass(10_000);
    expect(on.onComplete).toHaveBeenCalledTimes(1);
    expect(on.onAnimationSkipped).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
    ["a tap", () => fireEvent.click(moment()!)],
    ["starting to write", () => fireEvent.input(screen.getByLabelText("box"), { target: { value: "P" } })],
  ])("finishes quietly on %s and counts as skipped", (_name, act_) => {
    const { on } = play();
    render(<input aria-label="box" />);
    pass(900);
    act_();
    act_();
    pass(10_000);
    expect(on.onComplete).toHaveBeenCalledTimes(1);
    expect(on.onAnimationSkipped).toHaveBeenCalledExactlyOnceWith("10038");
    expect(on.onAnimationCompleted).not.toHaveBeenCalled();
    expect(moment()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("goes on when another key is pressed", () => {
    const { on } = play();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(on.onComplete).not.toHaveBeenCalled();
  });

  it("plays in full every time, and keeps nothing about it on the device", () => {
    const first = play();
    pass(300);
    first.unmount();
    expect(first.on.onComplete).not.toHaveBeenCalled();
    expect(first.on.onPlayingChange).toHaveBeenLastCalledWith(false);
    expect(vi.getTimerCount()).toBe(0);
    window.localStorage.setItem("crux:fg1:grade-seen:10038", "1"); // left behind by the version that played once
    const second = play();
    pass(second.plan.doneAt - 10);
    expect(moment()).not.toBeNull();
    expect(second.on.onComplete).not.toHaveBeenCalled();
    pass(20);
    expect(second.on.onAnimationCompleted).toHaveBeenCalledTimes(1);
    expect(window.localStorage).toHaveLength(1);
  });

  it.each([
    ["less motion is wanted", () => { mockMatchMedia(true); return makeGradePayload(); }],
    ["nothing was recorded", () => ({ ...makeGradePayload(), grading_steps: [] })],
  ])("goes straight to the grade when %s, and claims no animation", (_name, make) => {
    const { on } = play(make());
    expect(moment()).toBeNull();
    expect(on.onComplete).toHaveBeenCalledTimes(1);
    expect(on.onPlayingChange).not.toHaveBeenCalled();
    expect(on.onAnimationCompleted).not.toHaveBeenCalled();
    expect(on.onAnimationSkipped).not.toHaveBeenCalled();
    expect(screen.getByTestId("grade-letter").closest("[inert]")).toBeNull();
  });

  it("marks a warning and a missing record in the building and in words", () => {
    const { plan } = play();
    const windows = [...moment()!.querySelectorAll("[data-status]")].map((part) => part.getAttribute("data-status"));
    expect(windows).toEqual(makeGradingSteps().map(({ status }) => status));
    pass(Math.ceil(plan.lit[5]!.at));
    expect(shown()).toContain("Warning");
    pass(Math.ceil(plan.lit[9]!.at) - Math.ceil(plan.lit[5]!.at));
    expect(shown()).toContain("Missing");
  });

  it("spells no letter for a scorecard", () => {
    play(makeGradePayload("scorecard"));
    expect(moment()!.querySelector(".grade-letter")).toBeNull();
  });
});

describe("the review afterwards", () => {
  it("is closed at first and then lists every step, whatever its status", () => {
    const payload = makeGradePayload();
    render(<GradeView payload={payload} onSubmitNotify={vi.fn()} />);
    const button = screen.getByRole("button", { name: "7 of 7 checks scored Review checks" });
    const list = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(list).not.toBeVisible();
    fireEvent.click(button);
    expect(button).toHaveAccessibleName("7 of 7 checks scored Hide checks");
    expect(within(list).getAllByRole("listitem")).toHaveLength(payload.grading_steps.length);
    expect(within(list).getByText("Land fields are not present in the stored filing.")).toBeVisible();
    expect(within(list).getByText("Warning")).toBeVisible();
  });
});

describe("planGrading", () => {
  it("fits any number of steps, in order, within about six seconds", () => {
    for (const count of [1, 3, 10, 14, 40]) {
      const steps = Array.from({ length: count }, (_, index) => makeGradingSteps(14)[index % 14]!);
      const plan = planGrading(steps.map((step) => ({ ...step })));
      expect(plan.lit).toHaveLength(count);
      plan.lit.forEach((part, index) => expect(part.at).toBeGreaterThan(plan.lit[index - 1]?.at ?? 0));
      expect(plan.doneAt).toBeLessThanOrEqual(6000);
    }
  });

  it("stays longer on what needs attention", () => {
    const { lit } = planGrading([
      { check_id: "C", label: "a", finding: "a", status: "ok" },
      { check_id: "D", label: "a", finding: "a", status: "missing" },
      { check_id: "L", label: "a", finding: "a", status: "ok" },
    ]);
    expect(lit[2]!.at - lit[1]!.at).toBeGreaterThan(lit[1]!.at - lit[0]!.at);
  });

  it("draws every grade the engine can give inside the building", () => {
    for (const grade of ["A+", "A", "B+", "B", "C+", "C", "D"]) {
      const letter = letterWindows(grade)!;
      expect(letter.rows).toHaveLength(FLOORS);
      letter.rows.flat().forEach((column) => expect(column).toBeLessThan(COLUMNS));
    }
    expect(letterWindows(null)).toBeNull();
    expect(letterWindows("NR")).toBeNull();
  });
});
