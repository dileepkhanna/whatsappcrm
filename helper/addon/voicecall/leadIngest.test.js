jest.mock("../../../database/dbpromise.js", () => ({ query: jest.fn() }));

const ingest = require("./leadIngest.js");
const store = require("./store.js");
const { query } = require("../../../database/dbpromise.js");

describe("normalizePhone", () => {
  test("handles common formats", () => {
    expect(ingest.normalizePhone("98765 43210", "91")).toBe("+919876543210");
    expect(ingest.normalizePhone("09876543210", "91")).toBe("+919876543210");
    expect(ingest.normalizePhone("+1 (415) 555-2671")).toBe("+14155552671");
    expect(ingest.normalizePhone("00447911123456")).toBe("+447911123456");
    expect(ingest.normalizePhone("919876543210", "91")).toBe("+919876543210");
  });
  test("rejects invalid input", () => {
    for (const v of [null, "", "abc", "12345", "+0123456789"]) {
      expect(ingest.normalizePhone(v)).toBeNull();
    }
  });
  test("is idempotent", () => {
    const once = ingest.normalizePhone("98765 43210");
    expect(ingest.normalizePhone(once)).toBe(once);
  });
});

describe("payload mapping", () => {
  test("generic flat payload with alias keys", () => {
    const d = ingest.mapFlat({ Full_Name: "Ravi", Mobile: "9876543210", "E-Mail": "r@x.com", Lang: "Telugu" });
    expect(d).toMatchObject({ name: "Ravi", phone: "9876543210", email: "r@x.com", language: "te" });
  });
  test("Meta field_data", () => {
    const d = ingest.mapMetaFieldData([
      { name: "full_name", values: ["Sita"] },
      { name: "phone_number", values: ["+919876543210"] },
      { name: "email", values: ["s@x.com"] },
    ]);
    expect(d).toMatchObject({ name: "Sita", phone: "+919876543210", email: "s@x.com" });
  });
  test("Google user_column_data", () => {
    const d = ingest.mapGoogle({
      lead_id: "L1",
      user_column_data: [
        { column_id: "FIRST_NAME", string_value: "Anil" },
        { column_id: "LAST_NAME", string_value: "Rao" },
        { column_id: "PHONE_NUMBER", string_value: "9876543210" },
      ],
    });
    expect(d).toMatchObject({ name: "Anil Rao", phone: "9876543210" });
    expect(d.extra.lead_id).toBe("L1");
  });
  test("normalizeLanguage", () => {
    expect(ingest.normalizeLanguage("te-IN")).toBe("te");
    expect(ingest.normalizeLanguage("English")).toBe("en");
    expect(ingest.normalizeLanguage("fr")).toBeNull();
  });
});

describe("insertLead", () => {
  const campaign = { campaign_id: "camp_1", country_code: "91", auto_mode: 0 };
  beforeEach(() => query.mockReset());

  test("rejects invalid phone and missing consent without touching the DB", async () => {
    expect((await ingest.insertLead({ uid: "u", campaign, source: "csv", consent: true, data: { phone: "x" } })).status).toBe("invalid");
    expect((await ingest.insertLead({ uid: "u", campaign, source: "csv", consent: false, data: { phone: "9876543210" } })).status).toBe("invalid");
    expect(query).not.toHaveBeenCalled();
  });
  test("skips numbers on DNC list", async () => {
    query.mockResolvedValueOnce([{ id: 1 }]);
    const r = await ingest.insertLead({ uid: "u", campaign, source: "csv", consent: true, data: { phone: "9876543210" } });
    expect(r.status).toBe("dnc");
  });
  test("DNC lookup covers the user list and the global list", async () => {
    query.mockResolvedValueOnce([]);
    expect(await ingest.isDnc("u", "+919876543210")).toBe(false);
    expect(query.mock.calls[0][1]).toEqual(["+919876543210", "u", store.GLOBAL_DNC_UID]);
    query.mockResolvedValueOnce([{ id: 2 }]);
    expect(await ingest.isDnc("u", "+919876543210")).toBe(true);
  });
  test("creates, then reports duplicate on unique key violation", async () => {
    query.mockResolvedValueOnce([]).mockResolvedValueOnce({ insertId: 5 });
    const ok = await ingest.insertLead({ uid: "u", campaign, source: "webhook", consent: true, data: { phone: "9876543210" } });
    expect(ok).toMatchObject({ status: "created", lead: { id: 5, phone_e164: "+919876543210" } });
    query.mockResolvedValueOnce([]).mockRejectedValueOnce(Object.assign(new Error("dup"), { code: "ER_DUP_ENTRY" }));
    const dup = await ingest.insertLead({ uid: "u", campaign, source: "webhook", consent: true, data: { phone: "9876543210" } });
    expect(dup.status).toBe("duplicate");
  });
});

describe("source tokens", () => {
  test("32 random bytes as hex, unique", () => {
    const a = store.newToken();
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(store.newToken()).not.toBe(a);
  });
});
