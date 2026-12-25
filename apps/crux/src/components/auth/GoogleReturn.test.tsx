import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GoogleReturn from "./GoogleReturn";
import SignInForm from "./SignInForm";
import SignUpForm from "./SignUpForm";
import { SignInPrompt } from "@/components/ask/SignInPrompt";
import { WordsContext } from "@/lib/ask/words";
import { en } from "@/lib/ask/words/en";

const callback = vi.fn();
const attempt = { status: "missing_requirements", missingFields: [] as string[], emailAddress: "demo.person@example.com", createdSessionId: null as string | null, update: vi.fn() };
const setActive = vi.fn(async () => {});
const toGoogle = vi.fn(async (options: { redirectUrl: string; redirectUrlComplete: string }) => { void options; });
const signIn = { authenticateWithRedirect: toGoogle };
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@clerk/nextjs", () => ({ AuthenticateWithRedirectCallback: (props: unknown) => { callback(props); return null; }, useAuth: () => ({ isSignedIn: false }) }));
vi.mock("@clerk/nextjs/legacy", () => ({ useSignUp: () => ({ isLoaded: true, signUp: attempt, setActive }), useSignIn: () => ({ isLoaded: true, signIn, setActive }) }));

const at = (address: string) => window.history.replaceState(null, "", address);
const taken = { errors: [{ code: "form_identifier_exists", meta: { paramName: "username" } }] };
const google = () => screen.getByRole("button", { name: "Continue with Google" });

beforeEach(() => {
  at("/signin");
  sessionStorage.clear();
  vi.clearAllMocks();
  attempt.update.mockReset();
  attempt.missingFields = [];
});

describe("coming back from Google", () => {
  const replace = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("location", { ...window.location, replace });
    return () => { vi.unstubAllGlobals(); };
  });

  it("lets the service finish, for people with and without an account, and returns them to where they were", () => {
    render(<GoogleReturn search="return_to=%2Fp%2F17012" />);
    expect(callback).toHaveBeenCalledWith(expect.objectContaining({ signInFallbackRedirectUrl: "/p/17012", signUpFallbackRedirectUrl: "/p/17012", continueSignUpUrl: "/signin/google?step=finish&return_to=%2Fp%2F17012" }));
  });

  it("never sends anyone to another site", () => {
    render(<GoogleReturn search="return_to=https%3A%2F%2Fexample.org" />);
    expect(callback).toHaveBeenLastCalledWith(expect.objectContaining({ signInFallbackRedirectUrl: "/dashboard", signUpFallbackRedirectUrl: "/dashboard" }));
  });

  it("keeps every way on inside this site, so nobody lands on a page of the service", () => {
    render(<GoogleReturn search="" />);
    const urls = Object.entries(callback.mock.lastCall![0] as Record<string, string>).filter(([key]) => key.endsWith("Url"));
    expect(urls.map(([key]) => key)).toEqual(expect.arrayContaining(["signInUrl", "signUpUrl", "continueSignUpUrl", "verifyEmailAddressUrl", "firstFactorUrl", "secondFactorUrl", "resetPasswordUrl"]));
    for (const [, url] of urls) expect(url).toMatch(/^\/[a-z]/);
  });

  it("fills in a user name when that is all that is missing", async () => {
    attempt.missingFields = ["username"];
    attempt.update.mockResolvedValue({ status: "complete", createdSessionId: "session_demo" });
    render(<GoogleReturn search="step=finish&return_to=%2Fask" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/ask"));
    expect(attempt.update).toHaveBeenCalledExactlyOnceWith({ username: expect.stringMatching(/^demoperson_\w+$/) });
    expect(setActive).toHaveBeenCalledWith({ session: "session_demo" });
  });

  it("tries another ending when the user name is taken", async () => {
    attempt.missingFields = ["username"];
    attempt.update.mockRejectedValueOnce(taken).mockRejectedValueOnce(taken).mockResolvedValue({ status: "complete", createdSessionId: "session_demo" });
    render(<GoogleReturn search="step=finish&return_to=%2Fask" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/ask"));
    expect(new Set(attempt.update.mock.calls.map(([{ username }]) => username)).size).toBe(3);
  });

  it.each([["is always taken", taken, 4], ["is refused for another reason", { errors: [{ code: "form_param_format_invalid", meta: { paramName: "username" } }] }, 1]])("stops, and says so, when the user name %s", async (_, error, times) => {
    attempt.missingFields = ["username"];
    attempt.update.mockRejectedValue(error);
    render(<GoogleReturn search="step=finish" />);
    expect(await screen.findByRole("heading", { name: "Your account is not ready yet" })).toBeInTheDocument();
    expect(attempt.update).toHaveBeenCalledTimes(times);
    expect(replace).not.toHaveBeenCalled();
  });

  it("says so, with a way on, when the account cannot be finished", async () => {
    attempt.missingFields = ["phone_number"];
    render(<GoogleReturn search="step=finish&return_to=%2Fask" />);
    expect(await screen.findByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/signup?return_to=%2Fask");
    expect(replace).not.toHaveBeenCalled();
  });

  it("asks someone whose address already has an email account to sign in with it, and keeps the way back", () => {
    const { unmount } = render(<GoogleReturn search="return_to=%2Fask" />);
    const { firstFactorUrl } = callback.mock.lastCall![0] as { firstFactorUrl: string };
    unmount();
    callback.mockClear();
    render(<GoogleReturn search={firstFactorUrl.split("?")[1]!} />);
    expect(screen.getByRole("heading", { name: "You already have an account" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/signin?return_to=%2Fask");
    expect(callback).not.toHaveBeenCalled();
    expect(attempt.update).not.toHaveBeenCalled();
  });
});

describe("the Google button", () => {
  it.each([["sign-in", SignInForm], ["sign-up", SignUpForm]])("is on the %s page, and leads back through our own page", async (_, Form) => {
    at("/signin?return_to=%2Fp%2F17012");
    render(<Form />);
    await userEvent.click(google());
    expect(toGoogle).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ strategy: "oauth_google", redirectUrl: `${window.location.origin}/signin/google?return_to=%2Fp%2F17012`, redirectUrlComplete: `${window.location.origin}/p/17012` }));
  });

  it("is in the small sign-in window of the chat, and goes on to Google from the sign-in page once", async () => {
    const { unmount } = render(<WordsContext value={en}><SignInPrompt pending={{ kind: "save", projects: [{ id: "1", name: "DEMO Heights" }] } as never} returnTo="/p/17012" onClose={() => {}} /></WordsContext>);
    const link = screen.getByRole("link", { name: "Continue with Google", hidden: true });
    expect(link).toHaveAttribute("href", "/signin?return_to=%2Fp%2F17012&google=start");
    at(link.getAttribute("href")!);
    unmount();
    const page = render(<SignInForm />);
    await waitFor(() => expect(toGoogle).toHaveBeenCalledTimes(1));
    expect(toGoogle.mock.lastCall![0]).toMatchObject({ redirectUrlComplete: `${window.location.origin}/p/17012` });
    // Back from Google opens this address again, and must not leave for Google a second time.
    expect(window.location.search).toBe("?return_to=%2Fp%2F17012");
    page.unmount();
    render(<SignInForm />);
    expect(toGoogle).toHaveBeenCalledTimes(1);
  });

  it("says that Google did not finish after a cancel, and works again", async () => {
    render(<GoogleReturn search="return_to=%2Fask" />);
    const { signInUrl } = callback.mock.lastCall![0] as { signInUrl: string };
    expect(signInUrl).toBe("/signin?return_to=%2Fask&google=stopped");
    at(signInUrl);
    sessionStorage.setItem("crux-signing-in", String(Date.now()));
    render(<SignInForm />);
    expect(screen.getByRole("alert")).toHaveTextContent("Google sign-in did not finish. Try again, or use your email.");
    await waitFor(() => expect(sessionStorage.getItem("crux-signing-in")).toBeNull());
    expect(toGoogle).not.toHaveBeenCalled();
    await userEvent.click(google());
    expect(toGoogle).toHaveBeenCalledTimes(1);
  });

  it("is ready again when Back shows the page as it was left", async () => {
    render(<SignInForm />);
    await userEvent.click(google());
    expect(google()).toBeDisabled();
    act(() => { window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })); });
    expect(google()).toBeEnabled();
  });

  it("says so when Google cannot be reached", async () => {
    toGoogle.mockRejectedValueOnce(new Error("DEMO"));
    render(<SignInForm />);
    await userEvent.click(google());
    expect(await screen.findByRole("alert")).toHaveTextContent("Google sign-in could not start.");
    expect(google()).toBeEnabled();
  });

  it.each([[undefined, true], ["true", true], ["", true], ["false", false]])("with the setting %j is on: %s", async (value, on) => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED", value);
    vi.resetModules();
    expect((await import("@/config/auth")).GOOGLE_SIGN_IN_ENABLED).toBe(on);
    vi.unstubAllEnvs();
  });
});
