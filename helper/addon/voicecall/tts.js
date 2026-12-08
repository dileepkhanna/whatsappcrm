/**
 * Text-to-speech. Two providers, chosen in the admin settings (voice_provider):
 *   - elevenlabs (default)
 *   - plivo (Koyal model, supports Telugu and Indian English)
 * Both return µ-law 8 kHz directly so the audio goes to the phone provider
 * without any conversion.
 */
const axios = require("axios");
const { describeError } = require("./stt.js");

function voiceFor(lang, settings) {
  if (settings.voice_provider === "plivo") {
    const v = lang === "te" ? settings.plivo_voice_te : settings.plivo_voice_en;
    return v || settings.plivo_voice_en || settings.plivo_voice_te || null;
  }
  const v = lang === "te" ? settings.eleven_voice_te : settings.eleven_voice_en;
  return v || settings.eleven_voice_en || settings.eleven_voice_te || null;
}

/** Plivo Koyal text-to-speech (batch). Each Plivo voice speaks one language. */
async function synthesizePlivo(text, lang, settings) {
  if (!settings.plivo_auth_id || !settings.plivo_auth_token) {
    throw new Error("Plivo credentials are not set in admin settings");
  }
  const voiceId = voiceFor(lang, settings);
  if (!voiceId) throw new Error(`No Plivo voice configured for "${lang}"`);
  try {
    const res = await axios.post(
      `https://api.plivo.com/v1/Account/${encodeURIComponent(settings.plivo_auth_id)}/TTS/`,
      {
        voice_id: voiceId,
        text,
        language: lang === "te" ? "te" : "en-IN",
        output_format: { container: "raw", encoding: "pcm_mulaw", sample_rate: 8000 },
      },
      {
        auth: { username: settings.plivo_auth_id, password: settings.plivo_auth_token },
        responseType: "arraybuffer",
        timeout: 20000,
      },
    );
    return Buffer.from(res.data);
  } catch (err) {
    let detail = err.message;
    if (err.response?.data) {
      try {
        const d = JSON.parse(Buffer.from(err.response.data).toString("utf8"));
        detail = `${err.response.status} ${d.message || d.error || d.code || ""}`.trim();
      } catch {
        detail = String(err.response.status);
      }
    }
    throw new Error(`Plivo TTS failed: ${detail}`);
  }
}

/**
 * @param {string} text
 * @param {"en"|"te"} lang
 * @param {object} settings admin settings (raw)
 * @returns {Promise<Buffer>} raw µ-law 8 kHz bytes
 */
async function synthesize(text, lang, settings) {
  if (settings.voice_provider === "plivo") return synthesizePlivo(text, lang, settings);
  if (!settings.eleven_api_key) throw new Error("ElevenLabs API key is not set");
  const voiceId = voiceFor(lang, settings);
  if (!voiceId) throw new Error(`No ElevenLabs voice configured for "${lang}"`);

  const model =
    (lang === "te" ? settings.eleven_tts_model_te : settings.eleven_tts_model_en) ||
    (lang === "te" ? "eleven_v3" : "eleven_flash_v2_5");
  const body = { text, model_id: model };
  // language_code is only accepted by the v2.5 (turbo/flash) family.
  if (/v2_5/.test(model)) body.language_code = lang;

  try {
    const res = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      body,
      {
        params: { output_format: "ulaw_8000" },
        headers: {
          "xi-api-key": settings.eleven_api_key,
          "Content-Type": "application/json",
          Accept: "application/octet-stream",
        },
        responseType: "arraybuffer",
        timeout: 20000,
      },
    );
    return Buffer.from(res.data);
  } catch (err) {
    // arraybuffer error bodies are Buffers; decode for a useful message
    if (err.response?.data && Buffer.isBuffer(err.response.data)) {
      try {
        err.response.data = JSON.parse(err.response.data.toString("utf8"));
      } catch {
        /* keep as is */
      }
    }
    throw new Error(`ElevenLabs TTS failed: ${describeError(err)}`);
  }
}

module.exports = { synthesize, voiceFor };
