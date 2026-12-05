jest.mock("../../../database/dbpromise.js", () => ({ query: jest.fn() }));

const moment = require("moment-timezone");
const dialer = require("./dialer.js");

// Monday 2024-01-01 10:00 in Asia/Kolkata
const NOW = moment.tz("2024-01-01 10:00", "Asia/Kolkata");
const campaign = {
  window_days: "1,2,3,4,5",
  window_start: "09:00",
  window_end: "20:00",
  timezone: "Asia/Kolkata",
  max_attempts: 2,
  retry_gap_min: 60,
};
const lead = { consent: 1, status: "queued", attempts: 0, next_attempt_at: null, locked_until: null };

describe("isLeadEligible", () => {
  const ok = (l, c = campaign, o = {}) => dialer.isLeadEligible(l, c, { now: NOW, ...o });

  test("eligible lead", () => expect(ok(lead)).toBe(true));
  test("requires consent", () => expect(ok({ ...lead, consent: 0 })).toBe(false));
  test("skips DNC numbers", () => expect(ok(lead, campaign, { dnc: true })).toBe(false));
  test("skips when attempts used up", () => expect(ok({ ...lead, attempts: 2 })).toBe(false));
  test("skips leads not queued or retry", () => {
    expect(ok({ ...lead, status: "calling" })).toBe(false);
    expect(ok({ ...lead, status: "done" })).toBe(false);
    expect(ok({ ...lead, status: "retry" })).toBe(true);
  });
  test("respects next_attempt_at and locked_until", () => {
    expect(ok({ ...lead, next_attempt_at: NOW.clone().add(5, "m").toDate() })).toBe(false);
    expect(ok({ ...lead, next_attempt_at: NOW.clone().subtract(5, "m").toDate() })).toBe(true);
    expect(ok({ ...lead, locked_until: NOW.clone().add(5, "m").toDate() })).toBe(false);
    expect(ok({ ...lead, locked_until: NOW.clone().subtract(5, "m").toDate() })).toBe(true);
  });
  test("respects calling window hours and days", () => {
    const early = moment.tz("2024-01-01 08:59", "Asia/Kolkata");
    const late = moment.tz("2024-01-01 20:00", "Asia/Kolkata");
    const sunday = moment.tz("2024-01-07 10:00", "Asia/Kolkata");
    for (const t of [early, late, sunday]) expect(dialer.isLeadEligible(lead, campaign, { now: t })).toBe(false);
  });
  test("lead timezone overrides campaign timezone", () => {
    // 10:00 IST is 04:30 UTC, outside the window in UTC
    expect(ok({ ...lead, timezone: "UTC" })).toBe(false);
  });
});

describe("retryDecision", () => {
  test("retries after the gap while attempts remain", () => {
    const r = dialer.retryDecision(1, campaign, NOW);
    expect(r.status).toBe("retry");
    expect(r.next_attempt_at.getTime()).toBe(NOW.clone().add(60, "m").valueOf());
  });
  test("fails when attempts are used up", () => {
    expect(dialer.retryDecision(2, campaign, NOW)).toEqual({ status: "failed", next_attempt_at: null });
  });
});
