const twilioClient = require("./twilioClient.js");
const prompts = require("./prompts.js");

describe("stream token", () => {
  beforeAll(() => {
    process.env.JWTKEY = "test-secret";
  });

  test("sign/verify round trip", () => {
    const t = twilioClient.signStreamToken("call_1");
    expect(twilioClient.verifyStreamToken("call_1", t)).toBe(true);
  });

  test("rejects other call id, tampering and expiry", () => {
    const t = twilioClient.signStreamToken("call_1");
    expect(twilioClient.verifyStreamToken("call_2", t)).toBe(false);
    expect(twilioClient.verifyStreamToken("call_1", t.slice(0, -1) + "0")).toBe(false);
    expect(twilioClient.verifyStreamToken("call_1", twilioClient.signStreamToken("call_1", -5))).toBe(false);
    expect(twilioClient.verifyStreamToken("call_1", "")).toBe(false);
  });

  test("can be consumed only once", () => {
    const t = twilioClient.signStreamToken("call_9");
    expect(twilioClient.consumeStreamToken("call_9", t)).toBe(true);
    expect(twilioClient.consumeStreamToken("call_9", t)).toBe(false);
  });
});

describe("reply markers", () => {
  test("language switch marker is parsed and stripped", () => {
    const r = prompts.parseReply("సరే, తెలుగులో మాట్లాడదాం. [[LANG:te]]");
    expect(r.lang).toBe("te");
    expect(r.text).not.toMatch(/\[\[/);
  });

  test("end and dnc markers", () => {
    const r = prompts.parseReply("Okay, bye. [[DNC]] [[END]]");
    expect(r).toMatchObject({ end: true, dnc: true, lang: null, text: "Okay, bye." });
  });

  test("unsupported language is ignored", () => {
    expect(prompts.parseReply("hi [[LANG:fr]]").lang).toBeNull();
  });
});
