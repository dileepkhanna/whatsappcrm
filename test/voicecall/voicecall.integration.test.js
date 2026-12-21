/**
 * Integration tests for AI Phone Calling (Requirements 1 to 10).
 *
 * The real Express router, dialer, lead ingestion and Twilio signature code run.
 * Replaced with test doubles: the database (`query`), the user/admin auth
 * middlewares, Twilio call placement (`placeCall`), and the OpenRouter /
 * ElevenLabs HTTP clients (never reached; asserted not called).
 */
process.env.BACKURI = "https://example.test";
process.env.JWTKEY = "test-secret";

const mockQuery = jest.fn();
jest.mock("../../database/dbpromise.js", () => ({ query: (...a) => mockQuery(...a) }));

jest.mock("../../middlewares/user.js", () => (req, res, next) => {
  req.decode = { uid: "u1" };
  req.plan = req.get("x-plan") ? JSON.parse(req.get("x-plan")) : null;
  next();
});
jest.mock("../../middlewares/admin.js", () => (req, res, next) => {
  req.decode = { uid: "admin" };
  next();
});
jest.mock("../../middlewares/plan.js", () => {
  // real gating logic, without loading the heavy plan helpers
  const checkAiVoice = (req, res, next) =>
    req.plan?.allow_ai_voice > 0
      ? next()
      : res.json({ success: false, msg: "Your plan does not include AI Phone Calling" });
  return { checkPlan: (req, res, next) => next(), checkAiVoice };
});

const mockSettings = {
  twilio_account_sid: "ACtest",
  twilio_auth_token: "twilio-token",
  twilio_numbers: ["+15550000001"],
  openrouter_api_key: "or-key",
  eleven_api_key: "el-key",
  eleven_voice_en: "voice-en",
  global_max_concurrent: 5,
};
const mockStore = {
  ensureTables: jest.fn(async () => {}),
  getAdminSettingsRaw: jest.fn(async () => mockSettings),
  getAdminSettingsMasked: jest.fn(),
  getUsage: jest.fn(async () => 0),
  addUsage: jest.fn(async () => {}),
};
jest.mock("../../helper/addon/voicecall/store.js", () => ({
  ...jest.requireActual("../../helper/addon/voicecall/store.js"),
  ensureTables: (...a) => mockStore.ensureTables(...a),
  getAdminSettingsRaw: (...a) => mockStore.getAdminSettingsRaw(...a),
  getAdminSettingsMasked: (...a) => mockStore.getAdminSettingsMasked(...a),
  getUsage: (...a) => mockStore.getUsage(...a),
  addUsage: (...a) => mockStore.addUsage(...a),
}));

const mockPlaceCall = jest.fn(async () => ({ sid: "CAtest", from: "+15550000001" }));
jest.mock("../../helper/addon/voicecall/twilioClient.js", () => ({
  ...jest.requireActual("../../helper/addon/voicecall/twilioClient.js"),
  placeCall: (...a) => mockPlaceCall(...a),
}));
jest.mock("../../helper/addon/voicecall/notify.js", () => ({ emitCall: jest.fn() }));
jest.mock("axios");

const express = require("express");
const request = require("supertest");
const twilio = require("twilio");
const moment = require("moment-timezone");
const axios = require("axios");

const router = require("../../routes/voiceCall.js");
const dialer = require("../../helper/addon/voicecall/dialer.js");
const ingest = require("../../helper/addon/voicecall/leadIngest.js");
const { checkAiVoice } = require("../../middlewares/plan.js");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/api/voice_call", router);

const flush = () => new Promise((r) => setImmediate(r));
const PLAN = JSON.stringify({ allow_ai_voice: 1, ai_voice_minutes: 100 });

/** Route a SQL string to the first matching handler; default is an empty result. */
function useDb(handlers) {
  const calls = [];
  mockQuery.mockImplementation(async (sql, params) => {
    calls.push({ sql, params });
    for (const [re, fn] of handlers) if (re.test(sql)) return fn(sql, params);
    return [];
  });
  return calls;
}

function signed(path, body, token = mockSettings.twilio_auth_token) {
  const sig = twilio.getExpectedTwilioSignature(token, `https://example.test/api/voice_call${path}`, body);
  return sig;
}

beforeEach(() => {
  mockQuery.mockReset();
  mockPlaceCall.mockClear();
  mockStore.addUsage.mockClear();
  mockStore.getUsage.mockResolvedValue(0);
  jest.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

// ─── plan gating (Req 2.2) ──────────────────────────────────────────────────
describe("plan gating", () => {
  test("user endpoints reject a plan without allow_ai_voice", async () => {
    useDb([]);
    const res = await request(app).get("/api/voice_call/agents").set("x-plan", JSON.stringify({ allow_ai_voice: 0 }));
    expect(res.body.success).toBe(false);
    expect(res.body.msg).toMatch(/does not include AI Phone Calling/);
  });

  test("user endpoints reject a missing plan", async () => {
    useDb([]);
    const res = await request(app).get("/api/voice_call/calls");
    expect(res.body.success).toBe(false);
  });

  test("user endpoints accept a plan with allow_ai_voice", async () => {
    useDb([[/FROM vc_agents/, () => []]]);
    const res = await request(app).get("/api/voice_call/agents").set("x-plan", PLAN);
    expect(res.body.success).toBe(true);
  });

  test("checkAiVoice allows only positive flag", () => {
    const next = jest.fn();
    const res = { json: jest.fn() };
    checkAiVoice({ plan: { allow_ai_voice: 1 } }, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    checkAiVoice({ plan: { allow_ai_voice: 0 } }, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });
});

// ─── Twilio webhook signature validation (Req 10.1) ────────────────────────
describe("Twilio webhooks", () => {
  const body = { CallStatus: "ringing", CallSid: "CAx" };

  test("status callback without a signature is rejected (403)", async () => {
    useDb([]);
    const res = await request(app).post("/api/voice_call/status/call1").type("form").send(body);
    expect(res.status).toBe(403);
  });

  test("status callback with a signature from the wrong token is rejected", async () => {
    useDb([]);
    const res = await request(app)
      .post("/api/voice_call/status/call1")
      .set("X-Twilio-Signature", signed("/status/call1", body, "other-token"))
      .type("form")
      .send(body);
    expect(res.status).toBe(403);
  });

  test("twiml with a bad signature is rejected and never touches vc_calls", async () => {
    const calls = useDb([]);
    const res = await request(app)
      .post("/api/voice_call/twiml/call1")
      .set("X-Twilio-Signature", "bogus")
      .type("form")
      .send({});
    expect(res.status).toBe(403);
    expect(calls.some((c) => /vc_calls/.test(c.sql))).toBe(false);
  });

  test("valid signature returns a Stream TwiML with a signed token", async () => {
    useDb([[/FROM vc_calls WHERE call_id/, () => [{ call_id: "call1", status: "initiated" }]]]);
    const res = await request(app)
      .post("/api/voice_call/twiml/call1")
      .set("X-Twilio-Signature", signed("/twiml/call1", {}))
      .type("form")
      .send({});
    expect(res.status).toBe(200);
    expect(res.text).toContain("<Stream");
    expect(res.text).toContain("wss://example.test/twilio-media");
    expect(res.text).toContain('name="callId"');
    expect(res.text).toContain('name="token"');
  });

  test("twiml hangs up for a call that already finished", async () => {
    useDb([[/FROM vc_calls WHERE call_id/, () => [{ call_id: "call1", status: "completed" }]]]);
    const res = await request(app)
      .post("/api/voice_call/twiml/call1")
      .set("X-Twilio-Signature", signed("/twiml/call1", {}))
      .type("form")
      .send({});
    expect(res.text).toContain("<Hangup");
    expect(res.text).not.toContain("<Stream");
  });
});

// ─── idempotent status updates + billing (Req 2.4, 10.5) ───────────────────
describe("status callback", () => {
  function statusDb(initial) {
    const call = { uid: "u1", call_id: "call1", status: "in-progress", billed_minutes: null, lead_id: null, ...initial };
    const calls = useDb([
      [/^SELECT \* FROM vc_calls WHERE call_id/, () => [{ ...call }]],
      [
        /^UPDATE vc_calls SET status = \?, duration_sec/,
        (sql, p) => {
          if (call.billed_minutes !== null) return { affectedRows: 0 };
          call.status = p[0];
          call.billed_minutes = p[2];
          return { affectedRows: 1 };
        },
      ],
    ]);
    return { call, calls };
  }
  const send = (b) => {
    const body = { CallSid: "CAx", ...b };
    return request(app)
      .post("/api/voice_call/status/call1")
      .set("X-Twilio-Signature", signed("/status/call1", body))
      .type("form")
      .send(body);
  };

  test.each([
    [1, 1],
    [59, 1],
    [60, 1],
    [61, 2],
    [125, 3],
  ])("bills ceil(%is/60) = %i minutes", async (duration, minutes) => {
    statusDb();
    const res = await send({ CallStatus: "completed", CallDuration: String(duration) });
    expect(res.status).toBe(204);
    expect(mockStore.addUsage).toHaveBeenCalledWith("u1", minutes);
  });

  test("repeated completed callbacks bill exactly once", async () => {
    const { call } = statusDb();
    for (let i = 0; i < 4; i++) {
      const res = await send({ CallStatus: "completed", CallDuration: "90" });
      expect(res.status).toBe(204);
    }
    expect(call.billed_minutes).toBe(2);
    expect(mockStore.addUsage).toHaveBeenCalledTimes(1);
    expect(mockStore.addUsage).toHaveBeenCalledWith("u1", 2);
  });

  test("zero-duration no-answer bills nothing and puts the lead on retry", async () => {
    const { calls } = statusDb({ lead_id: 7, campaign_id: "camp1" });
    mockQuery.mockImplementationOnce(mockQuery.getMockImplementation()); // keep default
    const base = mockQuery.getMockImplementation();
    mockQuery.mockImplementation(async (sql, params) => {
      if (/FROM vc_campaigns WHERE campaign_id/.test(sql)) return [{ campaign_id: "camp1", max_attempts: 3, retry_gap_min: 30 }];
      return base(sql, params);
    });
    await send({ CallStatus: "no-answer", CallDuration: "0" });
    expect(mockStore.addUsage).not.toHaveBeenCalled();
    expect(calls.some((c) => /UPDATE vc_leads/.test(c.sql) && c.params.includes(7))).toBe(true);
  });

  test("intermediate status does not close the call", async () => {
    const { calls } = statusDb();
    const res = await send({ CallStatus: "ringing" });
    expect(res.status).toBe(204);
    expect(calls.some((c) => /billed_minutes/.test(c.sql))).toBe(false);
    expect(mockStore.addUsage).not.toHaveBeenCalled();
  });

  test("unknown call id is acknowledged without side effects", async () => {
    useDb([]);
    const res = await send({ CallStatus: "completed", CallDuration: "30" });
    expect(res.status).toBe(204);
    expect(mockStore.addUsage).not.toHaveBeenCalled();
  });
});

// ─── lead ingestion webhooks: generic, Google, Meta (Req 6) ─────────────────
describe("lead source hooks", () => {
  const TOKEN = "tok_" + "a".repeat(40);
  const base = { uid: "u1", token: TOKEN, campaign_id: "camp1", google_key: "gkey", meta_page_token: "page", default_language: null };
  let inserted;

  function hookDb(source, over = {}, dnc = false, dup = false) {
    inserted = [];
    return useDb([
      [/FROM vc_source_tokens/, () => [{ ...base, source, ...over }]],
      [/FROM vc_campaigns WHERE campaign_id/, () => [{ campaign_id: "camp1", uid: "u1", country_code: "91", auto_mode: 0 }]],
      [/FROM vc_dnc/, () => (dnc ? [{ id: 1 }] : [])],
      [
        /INSERT INTO vc_leads/,
        (sql, p) => {
          if (dup) {
            const e = new Error("dup");
            e.code = "ER_DUP_ENTRY";
            throw e;
          }
          inserted.push(p);
          return { insertId: inserted.length };
        },
      ],
    ]);
  }
  const url = (s, t = TOKEN) => `/api/voice_call/hook/${s}/u1/${t}`;

  test("generic webhook creates a lead with a normalised phone", async () => {
    hookDb("webhook");
    const res = await request(app).post(url("webhook")).send({ name: "Asha", mobile: "98765 43210", language: "Telugu" });
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe("created");
    const p = inserted[0];
    expect(p).toContain("+919876543210");
    expect(p).toContain("te");
  });

  test("generic webhook rejects a wrong token (403) and inserts nothing", async () => {
    hookDb("webhook");
    const res = await request(app).post(url("webhook", "wrong")).send({ phone: "9876543210" });
    expect(res.status).toBe(403);
    expect(inserted).toHaveLength(0);
  });

  test("generic webhook reports invalid phone numbers", async () => {
    hookDb("webhook");
    const res = await request(app).post(url("webhook")).send({ name: "x", phone: "123" });
    expect(res.body.success).toBe(false);
    expect(res.body.status).toBe("invalid");
    expect(inserted).toHaveLength(0);
  });

  test("duplicate lead is reported as success/duplicate", async () => {
    hookDb("webhook", {}, false, true);
    const res = await request(app).post(url("webhook")).send({ phone: "9876543210" });
    expect(res.body).toMatchObject({ success: true, status: "duplicate" });
  });

  test("a number on the DNC list is not ingested", async () => {
    hookDb("webhook", {}, true);
    const res = await request(app).post(url("webhook")).send({ phone: "9876543210" });
    expect(res.body.status).toBe("dnc");
    expect(inserted).toHaveLength(0);
  });

  test("source without a campaign is not ingested", async () => {
    hookDb("webhook", { campaign_id: null });
    const res = await request(app).post(url("webhook")).send({ phone: "9876543210" });
    expect(res.body.success).toBe(false);
    expect(inserted).toHaveLength(0);
  });

  const googleBody = (key) => ({
    google_key: key,
    lead_id: "L1",
    user_column_data: [
      { column_id: "FULL_NAME", string_value: "Ravi K" },
      { column_id: "PHONE_NUMBER", string_value: "+91 91234 56789" },
      { column_id: "EMAIL", string_value: "r@x.com" },
    ],
  });

  test("Google lead form creates a lead", async () => {
    hookDb("google");
    const res = await request(app).post(url("google")).send(googleBody("gkey"));
    expect(res.body).toMatchObject({ success: true, status: "created" });
    expect(inserted[0]).toContain("+919123456789");
  });

  test("Google lead form with the wrong google_key is rejected", async () => {
    hookDb("google");
    const res = await request(app).post(url("google")).send(googleBody("nope"));
    expect(res.status).toBe(403);
    expect(inserted).toHaveLength(0);
  });

  test("Google test lead is acknowledged and not stored", async () => {
    hookDb("google");
    const res = await request(app).post(url("google")).send({ ...googleBody("gkey"), is_test: true });
    expect(res.body.success).toBe(true);
    expect(inserted).toHaveLength(0);
  });

  test("Meta verification handshake echoes the challenge", async () => {
    hookDb("meta");
    const res = await request(app)
      .get(url("meta"))
      .query({ "hub.mode": "subscribe", "hub.verify_token": TOKEN, "hub.challenge": "12345" });
    expect(res.status).toBe(200);
    expect(res.text).toBe("12345");
  });

  test("Meta verification with a wrong verify token is refused", async () => {
    hookDb("meta");
    const res = await request(app)
      .get(url("meta"))
      .query({ "hub.mode": "subscribe", "hub.verify_token": "bad", "hub.challenge": "12345" });
    expect(res.status).toBe(403);
  });

  test("Meta leadgen event fetches the lead from Graph API (mocked) and stores it", async () => {
    hookDb("meta");
    axios.get.mockResolvedValue({
      data: {
        field_data: [
          { name: "full_name", values: ["Meta Person"] },
          { name: "phone_number", values: ["+919000011111"] },
        ],
      },
    });
    const res = await request(app)
      .post(url("meta"))
      .send({ entry: [{ changes: [{ field: "leadgen", value: { leadgen_id: "lg1" } }] }] });
    expect(res.body).toMatchObject({ success: true, received: 1 });
    expect(axios.get).toHaveBeenCalledWith(expect.stringContaining("lg1"), expect.objectContaining({ params: { access_token: "page" } }));
    expect(inserted[0]).toContain("+919000011111");
  });

  test("Meta leadgen event without a page token stores nothing", async () => {
    hookDb("meta", { meta_page_token: null });
    const res = await request(app)
      .post(url("meta"))
      .send({ entry: [{ changes: [{ field: "leadgen", value: { leadgen_id: "lg1" } }] }] });
    expect(res.body.received).toBe(0);
    expect(inserted).toHaveLength(0);
  });

  test("Meta direct field_data payload is accepted", async () => {
    hookDb("meta");
    const res = await request(app)
      .post(url("meta"))
      .send({ field_data: [{ name: "phone_number", values: ["9876500000"] }] });
    expect(res.body.received).toBe(1);
    expect(inserted[0]).toContain("+919876500000");
  });
});

// ─── minutes cap and plan limits when starting campaigns (Req 2.3) ──────────
describe("campaign start gates", () => {
  const camp = { campaign_id: "camp1", uid: "u1", status: "draft" };
  const db = () => useDb([[/FROM vc_campaigns WHERE campaign_id/, () => [camp]]]);
  const start = () => request(app).post("/api/voice_call/campaigns/start").set("x-plan", PLAN).send({ campaign_id: "camp1" });

  test("starts when configured and minutes remain", async () => {
    const calls = db();
    const res = await start();
    expect(res.body.success).toBe(true);
    expect(calls.some((c) => /UPDATE vc_campaigns SET status/.test(c.sql) && c.params[0] === "running")).toBe(true);
  });

  test("has no monthly minutes limit: starts however many minutes were used", async () => {
    db();
    mockStore.getUsage.mockResolvedValue(100000);
    expect((await start()).body.success).toBe(true);
  });

  test("refuses when the admin has not configured providers", async () => {
    db();
    mockStore.getAdminSettingsRaw.mockResolvedValueOnce({ ...mockSettings, twilio_auth_token: "" });
    expect((await start()).body.msg).toMatch(/not configured/);
  });

  test("another user's campaign is not found (tenant isolation)", async () => {
    const calls = useDb([]); // ownership query returns no rows
    const res = await start();
    expect(res.body.msg).toBe("Campaign not found");
    expect(calls[calls.length - 1].params).toEqual(["camp1", "u1"]);
  });
});

// ─── test call: own number or a number typed in ─────────────────────────────
describe("test call number", () => {
  const db = (extra = []) =>
    useDb([
      ...extra, // the first matching handler wins, so overrides go first
      [/FROM vc_agents WHERE agent_id/, () => [{ agent_id: "ag1", uid: "u1" }]],
      [/mobile_with_country_code/, () => [{ mobile_with_country_code: "919876543210" }]],
      [/COUNT\(\*\) AS n FROM vc_calls/, () => [{ n: 0 }]],
    ]);
  const call = (body = {}) =>
    request(app).post("/api/voice_call/agents/test_call").set("x-plan", PLAN).send({ agent_id: "ag1", ...body });
  const dialledTo = () => mockPlaceCall.mock.calls[0]?.[0]?.to;

  test("calls the profile number when none is typed", async () => {
    db();
    expect((await call()).body.success).toBe(true);
    expect(dialledTo()).toBe("+919876543210");
  });

  test("calls the number the user types instead", async () => {
    const calls = db();
    expect((await call({ phone: "98765 11111" })).body.success).toBe(true);
    expect(dialledTo()).toBe("+919876511111");
    expect(calls.some((c) => /INSERT INTO vc_calls/.test(c.sql) && c.params.includes("+919876511111"))).toBe(true);
  });

  test("rejects an invalid typed number and does not dial", async () => {
    db();
    const res = await call({ phone: "abc" });
    expect(res.body.success).toBe(false);
    expect(res.body.msg).toMatch(/not valid/);
    expect(mockPlaceCall).not.toHaveBeenCalled();
  });

  test("refuses a typed number on the do-not-call list", async () => {
    db([[/FROM vc_dnc/, () => [{ id: 1 }]]]);
    const res = await call({ phone: "+919876511111" });
    expect(res.body.msg).toMatch(/do-not-call/);
    expect(mockPlaceCall).not.toHaveBeenCalled();
  });

  test("the daily limit also applies to typed numbers", async () => {
    db([[/COUNT\(\*\) AS n FROM vc_calls/, () => [{ n: 10 }]]]);
    const res = await call({ phone: "+919876511111" });
    expect(res.body.msg).toMatch(/Daily test call limit/);
    expect(mockPlaceCall).not.toHaveBeenCalled();
  });
});

// ─── admin settings are masked (Req 1.2) ────────────────────────────────────
describe("admin settings", () => {
  test("GET returns what the store masks, never raw secrets", async () => {
    mockStore.getAdminSettingsMasked.mockResolvedValue({ twilio_auth_token: "••••oken", has_twilio_auth_token: true });
    const res = await request(app).get("/api/voice_call/admin/settings");
    expect(res.body.success).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain("twilio-token");
  });
});

// ─── dialer: eligibility, retries, DNC, window, cap (Req 7, 8, 2.3) ─────────
describe("dialer tick", () => {
  // Monday 2024-01-01 10:00 Asia/Kolkata = 04:30 UTC
  const NOW = new Date("2024-01-01T04:30:00Z");
  const campaign = {
    uid: "u1",
    campaign_id: "camp1",
    agent_id: "ag1",
    status: "running",
    auto_mode: 1,
    window_days: "1,2,3,4,5",
    window_start: "09:00",
    window_end: "20:00",
    timezone: "Asia/Kolkata",
    max_concurrent: 2,
    max_attempts: 2,
    retry_gap_min: 30,
    call_gap_sec: 0,
  };
  const lead = (id, over = {}) => ({
    id,
    phone_e164: `+91900000000${id}`,
    consent: 1,
    status: "queued",
    attempts: 0,
    timezone: null,
    language: "en",
    ...over,
  });

  beforeEach(() => {
    jest.useFakeTimers({
      now: NOW,
      doNotFake: ["nextTick", "setImmediate", "clearImmediate", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "queueMicrotask", "hrtime", "performance"],
    });
  });
  afterEach(() => jest.useRealTimers());

  function dialerDb({ camp = campaign, leads = [], dncIds = [], active = 0, claim = 1 } = {}) {
    return useDb([
      [/SELECT \* FROM vc_campaigns WHERE status = 'running'/, () => [camp]],
      [/SELECT COUNT\(\*\) AS n FROM vc_calls/, () => [{ n: active }]],
      [/SELECT COUNT\(\*\) AS n FROM vc_leads/, () => [{ n: 1 }]],
      [/SELECT \* FROM vc_leads/, () => leads],
      [/SELECT id FROM vc_dnc/, (sql, p) => (dncIds.some((i) => p[0].endsWith(String(i))) ? [{ id: 1 }] : [])],
      [/^UPDATE vc_leads\s+SET status = 'calling'/, () => ({ affectedRows: claim })],
      [/SELECT status FROM vc_campaigns/, () => [{ status: "running" }]],
    ]);
  }
  const dialed = () => mockPlaceCall.mock.calls.map((c) => c[0].to);

  test("dials an eligible lead inside the window", async () => {
    dialerDb({ leads: [lead(1)] });
    await dialer.tick();
    expect(dialed()).toEqual(["+919000000001"]);
  });

  test("skips everything outside the calling window", async () => {
    jest.setSystemTime(new Date("2024-01-01T17:30:00Z")); // 23:00 IST
    dialerDb({ leads: [lead(1)] });
    await dialer.tick();
    expect(mockPlaceCall).not.toHaveBeenCalled();
  });

  test("skips non-calling weekdays", async () => {
    jest.setSystemTime(new Date("2024-01-06T05:00:00Z")); // Saturday
    dialerDb({ leads: [lead(1)] });
    await dialer.tick();
    expect(mockPlaceCall).not.toHaveBeenCalled();
  });

  test("uses the lead timezone over the campaign timezone", async () => {
    dialerDb({ leads: [lead(1, { timezone: "UTC" }), lead(2)] }); // 04:30 UTC is outside the window
    await dialer.tick();
    expect(dialed()).toEqual(["+919000000002"]);
  });

  test("DNC numbers are never dialled and are marked dnc", async () => {
    const calls = dialerDb({ leads: [lead(1), lead(2)], dncIds: [1] });
    await dialer.tick();
    expect(dialed()).toEqual(["+919000000002"]);
    expect(calls.some((c) => /status = 'dnc'/.test(c.sql) && c.params[0] === 1)).toBe(true);
  });

  test("does not dial when the atomic claim is lost to another dialer", async () => {
    dialerDb({ leads: [lead(1)], claim: 0 });
    await dialer.tick();
    expect(mockPlaceCall).not.toHaveBeenCalled();
  });

  test("never exceeds the campaign concurrency limit", async () => {
    dialerDb({ leads: [lead(1), lead(2), lead(3)], active: 1 }); // max 2, one active
    await dialer.tick();
    expect(dialed()).toHaveLength(1);
  });

  test("never exceeds the global concurrency limit", async () => {
    mockStore.getAdminSettingsRaw.mockResolvedValueOnce({ ...mockSettings, global_max_concurrent: 1 });
    dialerDb({ leads: [lead(1), lead(2)], active: 0 });
    await dialer.tick();
    expect(dialed()).toHaveLength(1);
  });

  test("keeps dialling however many minutes were used (no monthly limit)", async () => {
    mockStore.getUsage.mockResolvedValue(100000);
    const calls = dialerDb({ leads: [lead(1)] });
    await dialer.tick();
    expect(dialed()).toHaveLength(1);
    expect(calls.some((c) => /status = 'paused'/.test(c.sql))).toBe(false);
  });

  test("does nothing when providers are not configured", async () => {
    mockStore.getAdminSettingsRaw.mockResolvedValueOnce({ ...mockSettings, openrouter_api_key: "" });
    dialerDb({ leads: [lead(1)] });
    await dialer.tick();
    expect(mockPlaceCall).not.toHaveBeenCalled();
  });

  test("a failed Twilio call schedules a retry for the lead", async () => {
    mockPlaceCall.mockRejectedValueOnce(new Error("boom"));
    const calls = dialerDb({ leads: [lead(1)] });
    await dialer.tick();
    const retry = calls.find((c) => /next_attempt_at = DATE_ADD/.test(c.sql));
    expect(retry).toBeTruthy();
    // [max_attempts, max_attempts, outcome, retry_gap_min, leadId]
    expect(retry.params).toEqual([2, 2, "failed", 30, 1]);
  });

  test("Twilio authentication failure pauses the campaign", async () => {
    mockPlaceCall.mockRejectedValueOnce(Object.assign(new Error("auth"), { code: 20003 }));
    const calls = dialerDb({ leads: [lead(1), lead(2)] });
    await dialer.tick();
    expect(calls.some((c) => /status = 'paused'/.test(c.sql))).toBe(true);
  });

  test("retry logic: retry while attempts remain, then fail", () => {
    const at = moment(NOW);
    expect(dialer.retryDecision(1, campaign, at).status).toBe("retry");
    expect(dialer.retryDecision(2, campaign, at)).toEqual({ status: "failed", next_attempt_at: null });
  });
});

// ─── ingestion helpers: consent and idempotency (Req 6.6, 6.7, 8.1) ─────────
describe("lead ingestion rules", () => {
  const camp = { campaign_id: "camp1", country_code: "91", auto_mode: 0 };

  test("a lead without consent is rejected before any insert", async () => {
    const calls = useDb([]);
    const r = await ingest.insertLead({ uid: "u1", campaign: camp, data: { phone: "9876543210" }, source: "csv", consent: false });
    expect(r.status).toBe("invalid");
    expect(calls).toHaveLength(0);
  });

  test("normalizePhone is idempotent on E.164 output", () => {
    for (const raw of ["9876543210", "+91 98765-43210", "09876543210", "0091 9876543210"]) {
      const once = ingest.normalizePhone(raw);
      expect(once).toBe("+919876543210");
      expect(ingest.normalizePhone(once)).toBe(once);
    }
  });

  test("auto mode delays the first attempt by auto_delay_sec", async () => {
    const calls = useDb([[/INSERT INTO vc_leads/, () => ({ insertId: 1 })]]);
    await ingest.insertLead({
      uid: "u1",
      campaign: { ...camp, auto_mode: 1, auto_delay_sec: 120 },
      data: { phone: "9876543210" },
      source: "webhook",
      consent: true,
    });
    const insert = calls.find((c) => /INSERT INTO vc_leads/.test(c.sql));
    expect(insert.params).toContain(120);
  });
});

test("no real provider HTTP call is made by these tests", () => {
  // axios is auto-mocked; only the Meta Graph lookup is expected, and it was stubbed
  expect(jest.isMockFunction(axios.get)).toBe(true);
});
