/**
 * Picks the phone provider (Twilio or Plivo) chosen in the admin settings.
 * Calls remember the provider they were placed with (vc_calls.provider), so
 * switching the setting never breaks calls that are already live.
 */
const twilioClient = require("./twilioClient.js");
const plivoClient = require("./plivoClient.js");
const store = require("./store.js");

const PROVIDERS = ["twilio", "plivo"];

function providerOf(settings) {
  return settings?.call_provider === "plivo" ? "plivo" : "twilio";
}

/** True when the selected provider has credentials and at least one number. */
function isConfigured(settings) {
  if (providerOf(settings) === "plivo") {
    return !!(settings.plivo_auth_id && settings.plivo_auth_token && settings.plivo_numbers?.length);
  }
  return !!(settings.twilio_account_sid && settings.twilio_auth_token && settings.twilio_numbers?.length);
}

/** Numbers of the selected provider that calls may be placed from. */
function poolOf(settings) {
  const list = providerOf(settings) === "plivo" ? settings.plivo_numbers : settings.twilio_numbers;
  return Array.isArray(list) ? list : [];
}

const digitsOnly = (n) => String(n || "").replace(/\D/g, "");

/**
 * The outbound number for a user: the one they (or the admin) saved, or null
 * when none is set (the shared pool is used). The phone provider itself refuses
 * numbers that do not belong to its account, so a wrong number shows up as a
 * clear call error instead of a spoofed caller ID.
 */
async function numberForUser(settings, uid) {
  const saved = await store.getUserNumber(uid);
  if (!saved) return null;
  // use the provider list's spelling when the number is in it
  return poolOf(settings).find((n) => digitsOnly(n) === digitsOnly(saved)) || saved;
}

/** @returns {Promise<{sid:string, from:string, provider:string}>} */
async function placeCall({ settings, to, callId, uid }) {
  const provider = providerOf(settings);
  const impl = provider === "plivo" ? plivoClient : twilioClient;
  const fromNumber = await numberForUser(settings, uid);
  const r = await impl.placeCall({ settings, to, callId, fromNumber });
  return { ...r, provider };
}

/** Hang up a live call using the provider it was placed with. */
async function hangup(settings, call) {
  const provider = PROVIDERS.includes(call?.provider) ? call.provider : providerOf(settings);
  if (provider === "plivo") return plivoClient.hangup(settings, call.twilio_sid);
  return twilioClient.hangup(settings, call.twilio_sid);
}

module.exports = { PROVIDERS, providerOf, isConfigured, poolOf, numberForUser, placeCall, hangup };
