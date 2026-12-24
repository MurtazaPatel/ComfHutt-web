import { webcrypto } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { accountSignature } from "./account-cookie";

const OWN = "__client_uat_abc12345";

describe("the cookie that says someone may be signed in", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is empty for someone signed out, however that is written", () => {
    for (const cookies of ["", "other=1", "__client_uat=0", `__client_uat=0; ${OWN}=0`, "__client_uat=", "x__client_uat=5"]) expect(accountSignature(cookies, OWN)).toBe("");
  });

  it("counts the site's own name and the plain one, and no other site's", () => {
    expect(accountSignature("__client_uat=5", OWN)).not.toBe("");
    expect(accountSignature(`__client_uat=0; ${OWN}=5`, OWN)).not.toBe("");
    expect(accountSignature("__client_uat=0; __client_uat_OTHER123=5", OWN)).toBe("");
  });

  it("takes any of them as maybe when the site's own name is not known", () => {
    expect(accountSignature("__client_uat_OTHER123=5", "")).not.toBe("");
  });

  it("changes when the account changes, and not with the order of the cookies", () => {
    expect(accountSignature(`${OWN}=5; __client_uat=5`, OWN)).toBe(accountSignature(`a=b; __client_uat=5; ${OWN}=5`, OWN));
    expect(accountSignature(`${OWN}=5`, OWN)).not.toBe(accountSignature(`${OWN}=6`, OWN));
  });

  it("gets its name the way the service makes it", async () => {
    const key = "pk_test_aW52ZW50ZWQuZXhhbXBsZSQ";
    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", key);
    vi.resetModules();
    const { default: config } = await import("../../../next.config");
    const digest = new Uint8Array(await webcrypto.subtle.digest("sha-1", new TextEncoder().encode(key)));
    const ending = btoa(String.fromCharCode(...digest)).replace(/\+/g, "-").replace(/\//g, "_").slice(0, 8);
    expect(config("phase-production-build").env?.NEXT_PUBLIC_ACCOUNT_COOKIE).toBe(`__client_uat_${ending}`);
  });
});
