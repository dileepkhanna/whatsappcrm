// Adds `messaging_account_id` (the WABA ID) to every WhatsApp Cloud API send.
//
// A business phone number can be attached to more than one WhatsApp Business
// Account (e.g. the client's own WABA plus a partner/"Default AM PMA" account),
// and each account has its own template library. Without an explicit account,
// Meta may resolve the send against an account that doesn't have the template
// and answer 132001 ("Template name does not exist in the translation") even
// though the template is APPROVED on the WABA saved in meta_api.
//
// Instead of touching every call site, this module wraps node-fetch, global
// fetch and axios once at startup. For POST https://graph.facebook.com/<ver>/<phone_number_id>/messages
// with messaging_product "whatsapp", it looks up meta_api.waba_id for that
// phone number and adds it as messaging_account_id (unless already present).
// Any failure falls back to sending the original request unchanged.

const MESSAGES_URL =
  /^https:\/\/graph\.facebook\.com\/v[\d.]+\/(\d+)\/messages\/?(?:\?.*)?$/;
const CACHE_TTL_MS = 5 * 60 * 1000;
const wabaCache = new Map(); // "phone|token-hash" -> { wabaId, expires }

let query = null;
function getQuery() {
  if (!query) query = require("../database/dbpromise").query;
  return query;
}

function tokenKey(token) {
  if (!token) return "";
  return require("crypto").createHash("sha256").update(token).digest("hex").slice(0, 16);
}

// Pull the bearer token from fetch headers (plain object, array, or Headers) or axios headers.
function getBearerToken(headers) {
  if (!headers) return null;
  let value = null;
  if (typeof headers.get === "function") {
    value = headers.get("authorization") || headers.get("Authorization");
  } else if (Array.isArray(headers)) {
    const pair = headers.find(([k]) => String(k).toLowerCase() === "authorization");
    value = pair?.[1];
  } else {
    const key = Object.keys(headers).find((k) => k.toLowerCase() === "authorization");
    value = key ? headers[key] : null;
  }
  const m = /^Bearer\s+(.+)$/i.exec(String(value || "").trim());
  return m ? m[1].trim() : null;
}

// Multi-tenant lookup: several meta_api rows (users) can share a phone number.
// Prefer the row whose access_token matches the token used for this request,
// so each account gets its own saved WABA ID.
async function getWabaIdForPhone(phoneNumberId, accessToken = null) {
  const key = `${phoneNumberId}|${tokenKey(accessToken)}`;
  const cached = wabaCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.wabaId;

  const rows = await getQuery()(
    `SELECT waba_id FROM meta_api
     WHERE business_phone_number_id = ? AND waba_id IS NOT NULL AND waba_id <> ''
     ORDER BY (access_token = ?) DESC, id DESC
     LIMIT 1`,
    [phoneNumberId, accessToken || ""],
  );
  const wabaId = rows?.[0]?.waba_id ? String(rows[0].waba_id) : null;
  wabaCache.set(key, { wabaId, expires: Date.now() + CACHE_TTL_MS });
  return wabaId;
}

// Returns a new payload object with messaging_account_id, or null if unchanged.
async function withMessagingAccount(url, payload, accessToken = null) {
  const match = MESSAGES_URL.exec(url || "");
  if (!match) return null;
  if (!payload || typeof payload !== "object") return null;
  if (payload.messaging_product !== "whatsapp") return null;
  if (payload.messaging_account_id) return null;

  const wabaId = await getWabaIdForPhone(match[1], accessToken);
  if (!wabaId) return null;

  console.log(`🔗 messaging_account_id ${wabaId} added for phone ${match[1]}`);
  return { ...payload, messaging_account_id: wabaId };
}

function wrapFetch(originalFetch) {
  const wrapped = async function (input, init) {
    try {
      const url = typeof input === "string" ? input : input?.url || String(input);
      const method = String(init?.method || "GET").toUpperCase();
      if (method === "POST" && typeof init?.body === "string" && MESSAGES_URL.test(url)) {
        const token = getBearerToken(init.headers) || getBearerToken(input?.headers);
        const updated = await withMessagingAccount(url, JSON.parse(init.body), token);
        if (updated) init = { ...init, body: JSON.stringify(updated) };
      }
    } catch (err) {
      console.error("metaMessagingAccount (fetch):", err.message);
    }
    return originalFetch(input, init);
  };
  // Keep node-fetch's extra exports (Headers, Request, Response, FetchError, default...)
  Object.assign(wrapped, originalFetch);
  wrapped.default = wrapped;
  return wrapped;
}

function install() {
  // node-fetch v2 (most of the codebase uses `const fetch = require("node-fetch")`).
  // Must run before any module requires node-fetch.
  try {
    const nodeFetchPath = require.resolve("node-fetch");
    const nodeFetch = require("node-fetch");
    require.cache[nodeFetchPath].exports = wrapFetch(nodeFetch);
  } catch (err) {
    console.error("metaMessagingAccount: node-fetch not patched:", err.message);
  }

  // Node's built-in global fetch.
  if (typeof globalThis.fetch === "function") {
    globalThis.fetch = wrapFetch(globalThis.fetch.bind(globalThis));
  }

  // axios (default instance). Request interceptors run before transformRequest,
  // so config.data is still the plain object here.
  try {
    const axios = require("axios");
    axios.interceptors.request.use(async (config) => {
      try {
        const method = String(config.method || "get").toUpperCase();
        const url = config.baseURL && !/^https?:\/\//.test(config.url || "")
          ? config.baseURL.replace(/\/$/, "") + "/" + String(config.url || "").replace(/^\//, "")
          : config.url;
        if (method === "POST" && MESSAGES_URL.test(url || "")) {
          const payload = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
          const token = getBearerToken(config.headers) ||
            (config.params?.access_token ? String(config.params.access_token) : null);
          const updated = await withMessagingAccount(url, payload, token);
          if (updated) {
            config.data = typeof config.data === "string" ? JSON.stringify(updated) : updated;
          }
        }
      } catch (err) {
        console.error("metaMessagingAccount (axios):", err.message);
      }
      return config;
    });
  } catch (err) {
    console.error("metaMessagingAccount: axios not patched:", err.message);
  }
}

module.exports = { install, withMessagingAccount, getWabaIdForPhone };
