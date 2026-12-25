import { afterEach, describe, expect, it, vi } from "vitest";
import { clean, cleanUrl, mayWatch } from "./rules";

const here = window.location.origin;
const event = (name: string, properties: Record<string, unknown> = {}) => ({ event: name, properties });

describe("behaviour rules", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is off unless both settings are given", async () => {
    for (const [flag, key, on] of [[undefined, undefined, false], ["1", undefined, false], [undefined, "phc_x", false], ["0", "phc_x", false], ["1", "", false], ["1", "phc_x", true]] as const) {
      vi.stubEnv("NEXT_PUBLIC_CRUX_BEHAVIOUR", flag);
      vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", key);
      vi.resetModules();
      expect((await import("./rules")).BEHAVIOUR_ENABLED, `${flag} ${key}`).toBe(on);
    }
  });

  it.each(["/", "/ask", "/p/17012", "/methodology"])("may watch %s", (path) => expect(mayWatch(path)).toBe(true));
  it.each(["/signin", "/signup", "/signin/google", "/forgot-password", "/onboarding", "/dashboard", "/dashboard/settings", "/ask/settings", "/ask/saved",
    "/ask/checklist", "/ask/compare", "/ask/reports", "/ask/chats/x", "/score", "/card/x", "/p/17012/x", "/p/abc", "/contact/x"])("may not watch %s", (path) => expect(mayWatch(path)).toBe(false));

  it("cleans addresses", () => {
    expect(cleanUrl(`${here}/ask?q=a@b.com#secret`)).toBe(`${here}/ask`);
    expect(cleanUrl("/p/17012?utm_source=x")).toBe(`${here}/p/17012`);
    expect(cleanUrl(`${here.replace("//", "//ravi:pass@")}/ask`)).toBe(`${here}/ask`);
    expect(cleanUrl(`${here}/ask/chats/abc?q=1`)).toBe(`${here}/other`);
    expect(cleanUrl("https://ravi:pass@www.google.com/search?q=flat#x")).toBe("https://www.google.com");
    expect(cleanUrl("javascript:alert('a@b.com')")).toBe("");
  });

  it("sends only the named events, and none from a private page", () => {
    for (const name of ["$identify", "$set", "$exception", "$create_alias", "$groupidentify", "signed_in"]) expect(clean(event(name), "/"), name).toBeNull();
    for (const name of ["$pageview", "$pageleave", "$autocapture", "$rageclick", "$$heatmap", "$snapshot"]) {
      expect(clean(event(name), "/"), name).not.toBeNull();
      expect(clean(event(name), "/ask/settings"), name).toBeNull();
    }
    expect(clean(null, "/")).toBeNull();
  });

  it("lets no personal thing out", () => {
    const person = { email: "ravi@example.com", id: "user_2abcClerkId" };
    const stuffed = {
      ...event("$pageview", {
        token: "phc_x", distinct_id: "random-1", $browser: "Chrome",
        $current_url: `${here}/ask?email=ravi@example.com&utm_source=UTMVAL&gclid=GCLIDVAL`,
        $referrer: "https://mail.example.org/u?to=ravi@example.com", $pathname: "/ask/chats/user_2abcClerkId", $prev_pageview_pathname: "/card/ravi@example.com",
        $user_id: person.id, email: person.email, $set: person, $set_once: person, $initial_current_url: `${here}/?gclid=GCLIDVAL`,
        utm_source: "UTMVAL", utm_campaign: "UTMVAL", gclid: "GCLIDVAL", title: "TITLEVAL", $title: "TITLEVAL",
        $heatmap_data: { [`${here}/ask?q=ravi@example.com&gclid=GCLIDVAL`]: [{ x: 1, y: 2 }], [`${here}/ask/chats/user_2abcClerkId`]: [{ x: 3, y: 4 }] },
      }),
      $set: person, $set_once: person,
    };
    const sent = clean(stuffed, "/ask")!;
    const json = JSON.stringify(sent);
    for (const secret of ["ravi", "user_2abc", "UTMVAL", "GCLIDVAL", "TITLEVAL", "utm_", "gclid", "title", "$set", "?"]) expect(json, secret).not.toContain(secret);
    expect(sent.properties).toEqual({
      token: "phc_x", distinct_id: "random-1", $browser: "Chrome", $current_url: `${here}/ask`, $referrer: "https://mail.example.org",
      $pathname: "/other", $prev_pageview_pathname: "/other", $heatmap_data: { [`${here}/ask`]: [{ x: 1, y: 2 }] },
    });
  });

  it("keeps $direct and only allowed heatmap pages", () => {
    const points = { [`${here}/p/17012?x=1#y`]: [1], [`${here}/dashboard`]: [2], [`${here}/signin?next=/`]: [3] };
    expect(clean(event("$$heatmap", { $referrer: "$direct", $heatmap_data: points }), "/")!.properties).toEqual({ $referrer: "$direct", $heatmap_data: { [`${here}/p/17012`]: [1] } });
  });
});
