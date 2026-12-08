import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import FeedbackSheet from "./FeedbackSheet";
import "./test-setup";

describe("FeedbackSheet", () => {
  it("hides while grading", () => {
    render(<FeedbackSheet page="grade" isGrading onSubmit={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Feedback" })).not.toBeInTheDocument();
  });

  it("opens in one tap and sends a reaction in the second tap", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onOpen = vi.fn();
    const onSent = vi.fn();
    render(
      <FeedbackSheet page="grade" projectId="10038" onSubmit={onSubmit} onOpen={onOpen} onSent={onSent} />,
    );

    const trigger = screen.getByRole("button", { name: "Feedback" });
    await user.click(trigger);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Useful" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Useful" }));
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(onSubmit).toHaveBeenCalledWith({ page: "grade", project_id: "10038", reaction: "useful" });
    expect(onSent).toHaveBeenCalledWith("useful");
    expect(screen.getByRole("status")).toHaveTextContent("Your feedback is saved.");
  });

  it("limits detail to 500 characters", async () => {
    const user = userEvent.setup();
    render(<FeedbackSheet page="home" onSubmit={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Feedback" }));

    const textarea = screen.getByLabelText("Add detail (optional)");
    expect(textarea).toHaveAttribute("maxlength", "500");
    await user.click(textarea);
    await user.paste("x".repeat(520));
    expect(textarea).toHaveValue("x".repeat(500));
    expect(screen.getByText("500/500")).toBeInTheDocument();
  });

  it("requires consent only when an optional email is entered", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<FeedbackSheet page="home" onSubmit={onSubmit} />);
    await user.click(screen.getByRole("button", { name: "Feedback" }));
    await user.click(screen.getByRole("button", { name: "Confusing" }));

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Email (optional)"), "person@example.com");
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/consent/i);

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(onSubmit).toHaveBeenCalledWith({
      page: "home",
      reaction: "confusing",
      email: "person@example.com",
      consent: true,
    });
  });

  it("closes on Escape and restores focus to the pill", async () => {
    const user = userEvent.setup();
    render(<FeedbackSheet page="home" onSubmit={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: "Feedback" });
    await user.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("keeps the form available with a friendly error on failure", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error("offline"));
    render(<FeedbackSheet page="home" onSubmit={onSubmit} />);
    await user.click(screen.getByRole("button", { name: "Feedback" }));
    await user.click(screen.getByRole("button", { name: "Looks wrong" }));
    await user.click(screen.getByRole("button", { name: "Send feedback" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("We couldn’t send your feedback."));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
