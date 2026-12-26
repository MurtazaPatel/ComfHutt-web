import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import OptionA from "./OptionA";
import OptionB from "./OptionB";
import OptionC from "./OptionC";
import OptionD from "./OptionD";
import { EXAMPLE } from "./shared";

describe("the example under the hero", () => {
  it.each([["A", OptionA], ["B", OptionB], ["C", OptionC], ["D", OptionD]])("%s says it is an example of an invented project, and leads to the box", (_, Option) => {
    render(<Option />);
    expect(screen.getByText("Example")).toBeInTheDocument();
    expect(screen.getByText(/Namuna Heights is invented/)).toBeInTheDocument();
    expect(screen.getByText(/Source: GujRERA filings, as of/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Check your project" })).toHaveAttribute("href", "#search");
  });

  it("keeps the number of flats in agreement with the floor list", async () => {
    render(<OptionB />);
    expect(screen.getAllByRole("radio")).toHaveLength(EXAMPLE.flats);
    expect(screen.getAllByRole("radio", { name: /waits/ })).toHaveLength(EXAMPLE.waitingFlats);
    expect(screen.getByText("B-704 has to wait.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "A-302" }));
    expect(screen.getByText("A-302 does not have to wait.")).toBeInTheDocument();
  });
});

describe("the choice", () => {
  it.each([["", false], ["E", false], ["A", true], ["D", true]])("set to %o: replaces the present card is %o", async (value, replaced) => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_HERO_EXAMPLE", value);
    const { HeroExample } = await import("./index");
    expect(HeroExample !== null).toBe(replaced);
    vi.unstubAllEnvs();
  });
});
