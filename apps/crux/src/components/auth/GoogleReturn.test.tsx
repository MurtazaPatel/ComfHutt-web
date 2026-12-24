import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GoogleReturn from "./GoogleReturn";

const callback = vi.fn();
const attempt = { status: "missing_requirements", missingFields: [] as string[], emailAddress: "demo.person@example.com", createdSessionId: null as string | null, update: vi.fn() };
const setActive = vi.fn(async () => {});
vi.mock("@clerk/nextjs", () => ({ AuthenticateWithRedirectCallback: (props: unknown) => { callback(props); return null; } }));
vi.mock("@clerk/nextjs/legacy", () => ({ useSignUp: () => ({ isLoaded: true, signUp: attempt, setActive }) }));

describe("coming back from Google", () => {
  const replace = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("location", { ...window.location, replace });
    Object.assign(attempt, { missingFields: [] });
    return () => { vi.unstubAllGlobals(); };
  });

  it("lets the service finish, for people with and without an account, and returns them to where they were", () => {
    render(<GoogleReturn search="return_to=%2Fp%2F17012" />);
    expect(callback).toHaveBeenCalledWith(expect.objectContaining({ signInFallbackRedirectUrl: "/p/17012", signUpFallbackRedirectUrl: "/p/17012", continueSignUpUrl: "/signin/google?step=finish&return_to=%2Fp%2F17012" }));
    expect(document.getElementById("clerk-captcha")).not.toBeNull();
  });

  it("never sends anyone to another site", () => {
    render(<GoogleReturn search="return_to=https%3A%2F%2Fexample.org" />);
    expect(callback).toHaveBeenLastCalledWith(expect.objectContaining({ signInFallbackRedirectUrl: "/dashboard", signUpFallbackRedirectUrl: "/dashboard" }));
  });

  it("fills in a user name when that is all that is missing", async () => {
    attempt.missingFields = ["username"];
    attempt.update.mockResolvedValue({ status: "complete", createdSessionId: "session_demo" });
    render(<GoogleReturn search="step=finish&return_to=%2Fask" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/ask"));
    expect(attempt.update).toHaveBeenCalledWith({ username: expect.stringMatching(/^demoperson_\w+$/) });
    expect(setActive).toHaveBeenCalledWith({ session: "session_demo" });
  });

  it("says so, with a way on, when the account cannot be finished", async () => {
    attempt.missingFields = ["phone_number"];
    render(<GoogleReturn search="step=finish&return_to=%2Fask" />);
    expect(await screen.findByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/signup?return_to=%2Fask");
    expect(replace).not.toHaveBeenCalled();
  });
});
