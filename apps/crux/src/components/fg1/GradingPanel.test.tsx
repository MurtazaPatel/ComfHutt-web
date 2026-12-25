import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { GradePayload } from "@/lib/fg1/types";
import GradingPanel from "./GradingPanel";
import { makeGradePayload } from "./test-fixtures";
import { mockMatchMedia } from "./test-setup";

const scoredHeading = (p: GradePayload) =>
  `${p.checks.filter((check) => check.state === "scored").length} of 7 checks scored`;

describe("GradingPanel", () => {
  it("reveals only payload steps one at a time at the clamped interval", () => {
    vi.useFakeTimers();
    const payload = makeGradePayload();
    render(<GradingPanel payload={payload} onComplete={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Grading…" })).toBeInTheDocument();
    expect(screen.queryByText(payload.grading_steps[0].label)).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(599));
    expect(screen.queryByText(payload.grading_steps[0].label)).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText(payload.grading_steps[0].label)).toBeInTheDocument();
    expect(screen.queryByText(payload.grading_steps[1].label)).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByText(payload.grading_steps[1].label)).toBeInTheDocument();
    expect(screen.queryByText(payload.grading_steps[2].label)).not.toBeInTheDocument();
    expect(screen.queryByText("Invented live crawl step")).not.toBeInTheDocument();
  });

  it("supports expandable findings and finishes with a collapsed, reopenable summary", () => {
    vi.useFakeTimers();
    const payload = makeGradePayload();
    const onComplete = vi.fn();
    const onAnimationCompleted = vi.fn();
    const onPlayingChange = vi.fn();
    render(
      <GradingPanel
        payload={payload}
        onComplete={onComplete}
        onAnimationCompleted={onAnimationCompleted}
        onPlayingChange={onPlayingChange}
      />,
    );

    act(() => vi.advanceTimersByTime(600));
    fireEvent.click(screen.getByRole("button", { name: /Reading GujRERA records/ }));
    expect(screen.getByText(/Reading GujRERA records: finding/)).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(5400));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(payload);
    expect(onAnimationCompleted).toHaveBeenCalledWith("10038");
    expect(onPlayingChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("heading", { name: scoredHeading(payload) })).toBeInTheDocument();
    expect(screen.queryByText(payload.grading_steps[0].label)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Review checks/ }));
    expect(screen.getByText(payload.grading_steps[0].label)).toBeInTheDocument();
    expect(screen.getByText(payload.grading_steps[9].label)).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows Skip after two seconds and cancels all remaining timers", () => {
    vi.useFakeTimers();
    const payload = makeGradePayload();
    const onComplete = vi.fn();
    const onAnimationCompleted = vi.fn();
    const onAnimationSkipped = vi.fn();
    render(
      <GradingPanel
        payload={payload}
        onComplete={onComplete}
        onAnimationCompleted={onAnimationCompleted}
        onAnimationSkipped={onAnimationSkipped}
      />,
    );

    act(() => vi.advanceTimersByTime(1999));
    expect(screen.queryByRole("button", { name: /Skip animation/ })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    fireEvent.click(screen.getByRole("button", { name: /Skip animation/ }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onAnimationSkipped).toHaveBeenCalledWith("10038");
    expect(onAnimationCompleted).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: scoredHeading(payload) })).toBeInTheDocument();
    expect(window.localStorage.getItem("crux:fg1:grade-seen:10038")).toBe("1");

    act(() => vi.advanceTimersByTime(10000));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows every real step immediately with reduced motion", () => {
    mockMatchMedia(true);
    const payload = makeGradePayload();
    const onComplete = vi.fn();
    render(<GradingPanel payload={payload} onComplete={onComplete} />);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByText(payload.grading_steps[0].label)).toBeInTheDocument();
    expect(screen.getByText(payload.grading_steps[9].label)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Skip animation/ })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: scoredHeading(payload) })).toBeInTheDocument();
  });

  it("replays a remembered project in about 1.2 seconds", () => {
    vi.useFakeTimers();
    window.localStorage.setItem("crux:fg1:grade-seen:10038", "1");
    const payload = makeGradePayload();
    const onComplete = vi.fn();
    render(<GradingPanel payload={payload} onComplete={onComplete} />);

    act(() => vi.advanceTimersByTime(1100));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(100));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses the scorecard summary and cleans up on unmount", () => {
    vi.useFakeTimers();
    const payload = makeGradePayload("scorecard");
    const onComplete = vi.fn();
    const { unmount } = render(<GradingPanel payload={payload} onComplete={onComplete} />);

    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByRole("heading", { name: scoredHeading(payload) })).toBeInTheDocument();
    unmount();
    act(() => vi.advanceTimersByTime(10000));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
