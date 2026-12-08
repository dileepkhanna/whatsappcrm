/**
 * Picks the phone provider (Twilio or Plivo) chosen in the admin settings.
 * Calls remember the provider they were placed with (vc_calls.provider), so
 * switching the setting never breaks calls that are already live.
 */
const twilioClient = require("./twilioClient.js");
const plivoClient = require("./plivoClient.js");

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

/** @returns {Promise<{sid:string, from:string, provider:string}>} */
async function placeCall({ settings, to, callId }) {
  const provider = providerOf(settings);
  const impl = provider === "plivo" ? plivoClient : twilioClient;
  const r = await impl.placeCall({ settings, to, callId });
  return { ...r, provider };
}

/** Hang up a live call using the provider it was placed with. */
async function hangup(settings, call) {
  const provider = PROVIDERS.includes(call?.provider) ? call.provider : providerOf(settings);
  if (provider === "plivo") return plivoClient.hangup(settings, call.twilio_sid);
  return twilioClient.hangup(settings, call.twilio_sid);
}

module.exports = { PROVIDERS, providerOf, isConfigured, placeCall, hangup };
