import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ShareButtons from "./ShareButtons";
import "./test-setup";

function defineNavigatorValue(key: "share" | "clipboard", value: unknown) {
  Object.defineProperty(navigator, key, { configurable: true, value });
}

describe("ShareButtons", () => {
  it("uses the public project URL for WhatsApp and emits onShare", async () => {
    const user = userEvent.setup();
    const onShare = vi.fn();
    render(
      <ShareButtons
        projectId="10038"
        projectName="Example Residency"
        publicOrigin="https://crux.example"
        onShare={onShare}
      />,
    );

    const whatsapp = screen.getByRole("link", { name: "WhatsApp" });
    await waitFor(() =>
      expect(whatsapp).toHaveAttribute(
        "href",
        expect.stringContaining(encodeURIComponent("https://crux.example/p/10038")),
      ),
    );
    await user.click(whatsapp);
    expect(onShare).toHaveBeenCalledWith("whatsapp", "10038");
  });

  it("uses native mobile share when available", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    defineNavigatorValue("share", share);
    const onShare = vi.fn();
    const user = userEvent.setup();
    render(<ShareButtons projectId="10038" publicOrigin="https://crux.example" onShare={onShare} />);

    const button = await screen.findByRole("button", { name: "Share" });
    await user.click(button);
    expect(share).toHaveBeenCalledWith({
      title: "CRUX Preview",
      text: "See the CRUX Preview for this project",
      url: "https://crux.example/p/10038",
    });
    expect(onShare).toHaveBeenCalledWith("native", "10038");
  });

  it("falls back to copy-link when native share fails", async () => {
    defineNavigatorValue("share", vi.fn().mockRejectedValue(new Error("unavailable")));
    const writeText = vi.fn().mockResolvedValue(undefined);
    defineNavigatorValue("clipboard", { writeText });
    const onShare = vi.fn();
    const user = userEvent.setup();
    defineNavigatorValue("clipboard", { writeText });
    render(<ShareButtons projectId="10038" publicOrigin="https://crux.example" onShare={onShare} />);

    await user.click(await screen.findByRole("button", { name: "Share" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("https://crux.example/p/10038"));
    expect(onShare).toHaveBeenCalledWith("copy", "10038");
    expect(onShare).not.toHaveBeenCalledWith("native", "10038");
    expect(screen.getByRole("status")).toHaveTextContent("Link copied.");
  });

  it("keeps Share available as a copy fallback without native share", async () => {
    defineNavigatorValue("share", undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);
    defineNavigatorValue("clipboard", { writeText });
    const user = userEvent.setup();
    defineNavigatorValue("clipboard", { writeText });
    render(<ShareButtons projectId="10038" publicOrigin="https://crux.example" />);

    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("https://crux.example/p/10038"));
  });
});
