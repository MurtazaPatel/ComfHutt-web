// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { Fg1Analytics } from "./analytics";

const clients: Fg1Analytics[] = [];
afterEach(() => {
  for (const client of clients.splice(0)) client.destroy();
  vi.restoreAllMocks();
});

describe("privacy-safe analytics", () => {
  it("whitelists fields, captures UTM once, and never sends query text or private metadata", async () => {
    window.history.replaceState({}, "", "/?utm_source=esummit&utm_medium=qr&email=private%40example.test");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 202 }));
    const analytics = new Fg1Analytics({
      enabled: true,
      endpoint: "https://api.example.test/api/cgm21/public/events",
      fetchFn: fetchMock,
      randomId: () => "tab_test_12345",
      now: () => Date.parse("2026-12-06T12:00:00.000Z"),
    });
    clients.push(analytics);
    const details = {
      query_len: 14,
      query: "private search text",
      email: "private@example.test",
      user_id: "private-user",
      ip: "192.0.2.1",
    };
    analytics.trackEvent("search", details);
    window.history.replaceState({}, "", "/?utm_source=changed_later");
    analytics.trackPageView({ project_id: "10038" });
    await analytics.flush();

    expect(fetchMock).toHaveBeenCalledOnce();
    const request = fetchMock.mock.calls[0]?.[1];
    expect(request?.keepalive).toBe(true);
    const events = JSON.parse(String(request?.body)) as Record<string, unknown>[];
    expect(events).toHaveLength(2);
    expect(Object.keys(events[0] ?? {}).sort()).toEqual(["event_id", "name", "query_len", "session_rand", "ts", "utm_source"]);
    expect(events[0]).toMatchObject({ name: "search", query_len: 14, session_rand: "tab_test_12345", utm_source: "esummit" });
    expect(events[1]).toMatchObject({ name: "page_view", project_id: "10038", utm_source: "esummit" });
    expect(String(request?.body)).not.toContain("private");
    expect(String(request?.body)).not.toContain("192.0.2.1");
    expect(window.sessionStorage.getItem("crux.fg1.session_rand")).toBe("tab_test_12345");
    expect(window.localStorage.length).toBe(0);
  });

  it("uses a JSON Blob with sendBeacon on pagehide and batches at most 50", async () => {
    const sendBeacon = vi.fn().mockReturnValue(true);
    Object.defineProperty(window.navigator, "sendBeacon", { configurable: true, value: sendBeacon });
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 202 }));
    const analytics = new Fg1Analytics({
      enabled: true,
      endpoint: "https://api.example.test/events",
      fetchFn: fetchMock,
      randomId: () => "tab_test_12345",
    });
    clients.push(analytics);
    for (let index = 0; index < 51; index += 1) analytics.trackPageView({ query_len: index });
    // The automatic 50-event flush uses fetch; isolate the explicit beacon path.
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }));
    await analytics.flush();
    fetchMock.mockClear();
    analytics.trackPageView();
    window.dispatchEvent(new PageTransitionEvent("pagehide"));
    await vi.waitFor(() => expect(sendBeacon).toHaveBeenCalled());
    const [, data] = sendBeacon.mock.calls.at(-1) as [string, Blob];
    expect(data.type).toBe("application/json");
    expect(JSON.parse(await data.text())).toHaveLength(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("gives each action its own number, and keeps it when the action is sent again", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValue(new Response(null, { status: 202 }));
    const analytics = new Fg1Analytics({ enabled: true, endpoint: "https://api.example.test/events", fetchFn: fetchMock });
    clients.push(analytics);
    analytics.trackEvent("question_asked", { project_id: "10038", tag: "medium" });
    analytics.trackEvent("compare_opened");
    await analytics.flush();
    await analytics.flush();
    const [first, second] = fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as { event_id: string; name: string }[]);
    expect(first).toHaveLength(2);
    expect(second).toEqual(first);
    expect(first![0]!.event_id).toMatch(/^[A-Za-z0-9_-]{16,40}$/);
    expect(first![0]!.event_id).not.toBe(first![1]!.event_id);
  });

  it("sends nothing from a browser our team marked, until the mark is taken away", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 202 }));
    const analytics = new Fg1Analytics({ enabled: true, endpoint: "https://api.example.test/events", fetchFn: fetchMock });
    clients.push(analytics);
    window.history.replaceState({}, "", "/?team=1");
    analytics.trackPageView();
    window.history.replaceState({}, "", "/ask");
    analytics.trackPageView();
    expect(analytics.pendingCount).toBe(0);
    window.history.replaceState({}, "", "/?team=0");
    analytics.trackPageView();
    expect(analytics.pendingCount).toBe(1);
    expect(window.localStorage.length).toBe(0);
  });

  it("stays disabled by default under test/fixture conditions", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const analytics = new Fg1Analytics({ fetchFn: fetchMock, endpoint: "https://api.example.test/events" });
    clients.push(analytics);
    analytics.trackPageView();
    await analytics.flush();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
