import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PreviewPaused from "./PreviewPaused";
import WaitlistForm from "./WaitlistForm";
import "./test-setup";

describe("WaitlistForm", () => {
  it("requires consent before submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<WaitlistForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Your city"), " Pune ");
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("button", { name: "Grade my city" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/consent/i);
  });

  it("submits trimmed values, emits onVote and renders a sorted leaderboard", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onVote = vi.fn();
    render(
      <WaitlistForm
        onSubmit={onSubmit}
        onVote={onVote}
        leaderboard={[
          { city: "Pune", votes: 8 },
          { city: "Jaipur", votes: 12 },
        ]}
      />,
    );

    await user.type(screen.getByLabelText("Your city"), " Pune ");
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Grade my city" }));

    expect(onSubmit).toHaveBeenCalledWith({ city: "Pune", email: "person@example.com", consent: true });
    expect(onVote).toHaveBeenCalledWith("Pune");
    expect(screen.getByRole("status")).toHaveTextContent("your vote for Pune is saved");
    const cities = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(cities[0]).toContain("Jaipur");
    expect(cities[1]).toContain("Pune");
  });

  it("shows a friendly error and does not emit a vote on failure", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error("offline"));
    const onVote = vi.fn();
    render(<WaitlistForm onSubmit={onSubmit} onVote={onVote} />);

    await user.type(screen.getByLabelText("Your city"), "Pune");
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Grade my city" }));

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn’t save your city vote. Please try again.");
    expect(onVote).not.toHaveBeenCalled();
  });

  it("keeps the waitlist usable on PreviewPaused", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<PreviewPaused onSubmitWaitlist={onSubmit} />);

    expect(screen.getByRole("heading", { name: "Preview paused" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your city"), "Pune");
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Grade my city" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
