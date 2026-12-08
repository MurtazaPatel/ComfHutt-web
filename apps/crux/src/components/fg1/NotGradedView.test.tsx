import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import NotGradedView from "./NotGradedView";
import { makeGradePayload } from "./test-fixtures";
import "./test-setup";

describe("NotGradedView", () => {
  it("matches the not-graded snapshot with identity, reason and no grade", () => {
    const { container } = render(
      <NotGradedView payload={makeGradePayload("not_graded")} onSubmitNotify={vi.fn()} />,
    );

    expect(screen.getByRole("heading", { name: "Not graded yet" })).toBeInTheDocument();
    expect(screen.getByText(/Delivery and location records/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Example Residency" })).toBeInTheDocument();
    expect(screen.queryByText("A", { selector: "p" })).not.toBeInTheDocument();
    expect(screen.queryByText(/82\/100/)).not.toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it("requires consent and saves a notify request with the project id", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onNotify = vi.fn();
    render(
      <NotGradedView payload={makeGradePayload("not_graded")} onSubmitNotify={onSubmit} onNotify={onNotify} />,
    );

    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("button", { name: "Save notify request" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/consent/i);

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Save notify request" }));
    expect(onSubmit).toHaveBeenCalledWith({
      email: "person@example.com",
      consent: true,
      project_id: "10038",
    });
    expect(onNotify).toHaveBeenCalledWith("10038");
    expect(screen.getByRole("status")).toHaveTextContent("your notify request is saved");
  });

  it("shows a friendly notify error without claiming an email was sent", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error("offline"));
    render(<NotGradedView payload={makeGradePayload("not_graded")} onSubmitNotify={onSubmit} />);

    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Save notify request" }));

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn’t save your request. Please try again.");
    expect(screen.queryByText(/email (was|has been) sent/i)).not.toBeInTheDocument();
  });
});
