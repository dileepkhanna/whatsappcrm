/**
 * Plivo helpers for AI Phone Calling. Credentials always come from the admin
 * settings (vc_admin_settings), never from users. Uses the Plivo REST API
 * directly over HTTPS (no SDK needed).
 */
const crypto = require("crypto");
const axios = require("axios");
const { publicBase } = require("./twilioClient.js");

const API = "https://api.plivo.com/v1/Account";

function getAuth(settings) {
  if (!settings.plivo_auth_id || !settings.plivo_auth_token) {
    throw new Error("Plivo credentials are not set in admin settings");
  }
  return { username: settings.plivo_auth_id, password: settings.plivo_auth_token };
}

let rr = 0;
/** Round-robin over the configured Plivo outbound numbers. */
function pickFromNumber(settings) {
  const nums = Array.isArray(settings.plivo_numbers) ? settings.plivo_numbers : [];
  if (!nums.length) throw new Error("No Plivo outbound number is set in admin settings");
  return nums[rr++ % nums.length];
}

/** Plivo wants numbers without the leading "+". */
const digits = (n) => String(n || "").replace(/[^\d]/g, "");

function describe(err) {
  const d = err.response?.data;
  return d?.error || d?.message || err.message;
}

/** Turn an axios error into one carrying a numeric `status` (401 = bad credentials). */
function wrap(err) {
  const e = new Error(`Plivo error: ${describe(err)}`);
  e.status = err.response?.status;
  return e;
}

async function placeCall({ settings, to, callId, fromNumber }) {
  const auth = getAuth(settings);
  const from = fromNumber || pickFromNumber(settings);
  const base = publicBase();
  try {
    const res = await axios.post(
      `${API}/${encodeURIComponent(auth.username)}/Call/`,
      {
        from: digits(from),
        to: digits(to),
        answer_url: `${base}/api/voice_call/plivo/answer/${callId}`,
        answer_method: "POST",
        hangup_url: `${base}/api/voice_call/plivo/hangup/${callId}`,
        hangup_method: "POST",
        ring_timeout: 30,
      },
      { auth, timeout: 15000 },
    );
    const uuid = res.data?.request_uuid;
    if (!uuid) throw new Error("Plivo did not return a request id");
    return { sid: String(uuid), from };
  } catch (err) {
    if (err.response) throw wrap(err);
    throw err;
  }
}

/** Hang up a live call by its CallUUID (a 404 means it already ended). */
async function hangup(settings, callUuid) {
  if (!callUuid) return;
  try {
    await axios.delete(
      `${API}/${encodeURIComponent(settings.plivo_auth_id)}/Call/${encodeURIComponent(callUuid)}/`,
      { auth: getAuth(settings), timeout: 10000 },
    );
  } catch (err) {
    if (err.response?.status !== 404) throw err.response ? wrap(err) : err;
  }
}

/** Account check used by the admin "Test connection" button. */
async function account(settings) {
  const auth = getAuth(settings);
  try {
    const res = await axios.get(`${API}/${encodeURIComponent(auth.username)}/`, { auth, timeout: 10000 });
    return res.data;
  } catch (err) {
    throw err.response ? wrap(err) : err;
  }
}

function sortedParamString(params) {
  return Object.keys(params)
    .sort()
    .map((k) => {
      const v = params[k];
      return Array.isArray(v) ? [...v].sort().map((x) => k + x).join("") : k + v;
    })
    .join("");
}

/** Signature Plivo sends in X-Plivo-Signature-V3 (HMAC-SHA256, base64). */
function computeSignature(authToken, url, params, nonce) {
  const p = params || {};
  const noPost = Object.keys(p).length === 0;
  // webhook URLs we give Plivo have no query string, so the URL is used as is
  const base = noPost ? url : `${url}?${sortedParamString(p)}`;
  return crypto.createHmac("sha256", authToken).update(`${base}.${nonce}`).digest("base64");
}

/** Validate X-Plivo-Signature-V3 on an incoming webhook request. */
function validateRequest(req, authToken) {
  const header = req.headers["x-plivo-signature-v3"];
  const nonce = req.headers["x-plivo-signature-v3-nonce"];
  if (!header || !nonce || !authToken) return false;
  const url = `${publicBase()}${String(req.originalUrl).split("?")[0]}`;
  const expected = Buffer.from(computeSignature(authToken, url, req.body || {}, nonce));
  return String(header)
    .split(",")
    .some((s) => {
      const got = Buffer.from(s.trim());
      return got.length === expected.length && crypto.timingSafeEqual(got, expected);
    });
}

module.exports = {
  pickFromNumber,
  placeCall,
  hangup,
  account,
  validateRequest,
  computeSignature,
};
