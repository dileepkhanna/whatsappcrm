#!/usr/bin/env node
/**
 * SPIKE (not shipped, not required by any production code path).
 * Spec: .kiro/specs/ai-voice-calling, task 1.
 *
 * Verifies the ElevenLabs audio pipeline for the AI voice calling feature:
 *   1. TTS  -> requests output_format=ulaw_8000 (what Twilio Media Streams needs)
 *   2. STT  -> sends 8 kHz audio (round trip of the TTS output, wrapped as WAV,
 *              plus optional user-supplied real phone recordings)
 *   3. Scores each STT result against the expected text (character similarity)
 *
 * Run (PowerShell):
 *   $env:ELEVEN_API_KEY = "<key>"
 *   $env:ELEVEN_VOICE_EN = "<english voice id>"     # optional, see below
 *   $env:ELEVEN_VOICE_TE = "<telugu voice id>"      # optional, see below
 *   node scripts/spikes/elevenlabs-audio-spike.js
 *
 * Optional env:
 *   ELEVEN_TTS_MODELS   comma list, default: eleven_v3,eleven_v4,eleven_v4_turbo,eleven_flash_v2_5,eleven_multilingual_v2
 *   ELEVEN_STT_MODELS   comma list, default: scribe_v3,scribe_v2
 *   SAMPLE_DIR          folder with real recordings: en-*.wav / te-*.wav (any WAV/MP3/M4A ElevenLabs accepts).
 *                       Optional expected text in a same-named .txt file for scoring.
 *
 * If a voice id is not given, the script lists the account's voices (names + ids only)
 * and uses the first one; set ELEVEN_VOICE_* to choose deliberately.
 *
 * Output: console table + scripts/spikes/out/ (audio files and results.json).
 * The API key is read from the environment only and is never printed or written.
 */
const fs = require("fs");
const path = require("path");

const KEY = process.env.ELEVEN_API_KEY || process.env.ELEVENLABS_API_KEY;
const BASE = "https://api.elevenlabs.io";
const OUT = path.join(__dirname, "out");

const TTS_MODELS = (process.env.ELEVEN_TTS_MODELS || "eleven_v3,eleven_v4,eleven_v4_turbo,eleven_flash_v2_5,eleven_multilingual_v2").split(",").map((s) => s.trim()).filter(Boolean);
const STT_MODELS = (process.env.ELEVEN_STT_MODELS || "scribe_v3,scribe_v2").split(",").map((s) => s.trim()).filter(Boolean);

const PHRASES = {
  en: [
    "Hello, this is an AI assistant calling on behalf of Sunrise Homes. Is this a good time to talk about your enquiry?",
    "My budget is around fifty lakhs and I would like to visit the site on Saturday morning.",
  ],
  te: [
    "నమస్కారం, నేను సన్‌రైజ్ హోమ్స్ తరపున కాల్ చేస్తున్న AI అసిస్టెంట్‌ని. మీ విచారణ గురించి మాట్లాడటానికి ఇది సరైన సమయమేనా?",
    "నా బడ్జెట్ సుమారు యాభై లక్షలు, శనివారం ఉదయం సైట్ చూడటానికి రావాలనుకుంటున్నాను.",
  ],
};

function die(msg) { console.error(msg); process.exit(1); }

if (!KEY) {
  die(
    "ELEVEN_API_KEY is not set. Nothing was verified.\n" +
    'PowerShell: $env:ELEVEN_API_KEY = "<key>"; node scripts/spikes/elevenlabs-audio-spike.js'
  );
}

const headers = { "xi-api-key": KEY };

// ---------- audio helpers (G.711 mu-law decode, WAV wrap) ----------
function ulawToPcm16(buf) {
  const out = Buffer.alloc(buf.length * 2);
  for (let i = 0; i < buf.length; i++) {
    const u = ~buf[i] & 0xff;
    const sign = u & 0x80;
    const exp = (u >> 4) & 0x07;
    const mant = u & 0x0f;
    let s = ((mant << 3) + 0x84) << exp;
    s -= 0x84;
    out.writeInt16LE(sign ? -s : s, i * 2);
  }
  return out;
}
function wav8k(pcm) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(8000, 24); h.writeUInt32LE(16000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// ---------- scoring ----------
function norm(s) {
  return String(s || "").toLowerCase().normalize("NFC").replace(/[\p{P}\p{S}\s\u200c\u200d]+/gu, "");
}
function similarity(a, b) {
  a = norm(a); b = norm(b);
  if (!a.length && !b.length) return 1;
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}

// ---------- API calls ----------
async function listVoices() {
  const r = await fetch(`${BASE}/v1/voices`, { headers });
  if (!r.ok) throw new Error(`GET /v1/voices -> ${r.status} ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return (j.voices || []).map((v) => ({ id: v.voice_id, name: v.name, labels: v.labels || {} }));
}

async function tts(voiceId, modelId, text, lang) {
  const url = `${BASE}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=ulaw_8000`;
  const body = { text, model_id: modelId };
  // language_code is only accepted by some models; send it and retry without it on a 400/422.
  const t0 = Date.now();
  let r = await fetch(url, { method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify({ ...body, language_code: lang }) });
  if (r.status === 400 || r.status === 422) {
    r = await fetch(url, { method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) });
  }
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  const audio = Buffer.from(await r.arrayBuffer());
  return { audio, ms: Date.now() - t0 };
}

async function stt(modelId, wavBuf, lang, filename = "utterance.wav", mime = "audio/wav") {
  const fd = new FormData();
  fd.append("model_id", modelId);
  if (lang) fd.append("language_code", lang);
  fd.append("tag_audio_events", "false");
  fd.append("file", new Blob([wavBuf], { type: mime }), filename);
  const t0 = Date.now();
  const r = await fetch(`${BASE}/v1/speech-to-text`, { method: "POST", headers, body: fd });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  return { text: j.text || "", detected: j.language_code, prob: j.language_probability, ms: Date.now() - t0 };
}

// ---------- main ----------
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, ".gitignore"), "*\n");
  const results = { when: new Date().toISOString(), voices: {}, tts: [], stt: [], real: [] };

  let voices = [];
  try { voices = await listVoices(); } catch (e) { console.warn("Could not list voices:", e.message); }
  console.log(`Account voices (${voices.length}):`);
  voices.slice(0, 30).forEach((v) => console.log(`  ${v.id}  ${v.name}  ${JSON.stringify(v.labels)}`));

  const voiceFor = { en: process.env.ELEVEN_VOICE_EN || (voices[0] && voices[0].id), te: process.env.ELEVEN_VOICE_TE || (voices[0] && voices[0].id) };
  if (!voiceFor.en || !voiceFor.te) die("No voice id available. Set ELEVEN_VOICE_EN and ELEVEN_VOICE_TE.");
  results.voices = voiceFor;
  console.log("Using voices:", voiceFor);

  // 1+2+3: TTS (ulaw_8000) then STT round trip
  for (const lang of ["en", "te"]) {
    for (const model of TTS_MODELS) {
      for (let i = 0; i < PHRASES[lang].length; i++) {
        const text = PHRASES[lang][i];
        const row = { lang, ttsModel: model, phrase: i, voice: voiceFor[lang] };
        try {
          const { audio, ms } = await tts(voiceFor[lang], model, text, lang);
          row.ttsOk = true; row.ttsMs = ms; row.bytes = audio.length; row.seconds = +(audio.length / 8000).toFixed(2);
          const base = `${lang}-${model}-${i}`;
          fs.writeFileSync(path.join(OUT, `${base}.ulaw`), audio);
          const wav = wav8k(ulawToPcm16(audio));
          fs.writeFileSync(path.join(OUT, `${base}.wav`), wav);
          row.stt = [];
          for (const sm of STT_MODELS) {
            try {
              const s = await stt(sm, wav, lang);
              row.stt.push({ sttModel: sm, ok: true, ms: s.ms, score: +similarity(text, s.text).toFixed(3), text: s.text, detected: s.detected });
            } catch (e) { row.stt.push({ sttModel: sm, ok: false, error: e.message }); }
          }
        } catch (e) { row.ttsOk = false; row.error = e.message; }
        results.tts.push(row);
        const best = (row.stt || []).filter((x) => x.ok).map((x) => `${x.sttModel}=${x.score}`).join(" ");
        console.log(`[${lang}] tts=${model} #${i}: ${row.ttsOk ? `ok ${row.seconds}s in ${row.ttsMs}ms  stt: ${best || "n/a"}` : "FAIL " + row.error}`);
      }
    }
  }

  // Real recordings (optional)
  if (process.env.SAMPLE_DIR && fs.existsSync(process.env.SAMPLE_DIR)) {
    const mimes = { ".wav": "audio/wav", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg" };
    for (const f of fs.readdirSync(process.env.SAMPLE_DIR)) {
      const ext = path.extname(f).toLowerCase();
      const m = /^(en|te)-/i.exec(f);
      if (!mimes[ext] || !m) continue;
      const lang = m[1].toLowerCase();
      const txtFile = path.join(process.env.SAMPLE_DIR, f.slice(0, -ext.length) + ".txt");
      const expected = fs.existsSync(txtFile) ? fs.readFileSync(txtFile, "utf8") : null;
      const buf = fs.readFileSync(path.join(process.env.SAMPLE_DIR, f));
      for (const sm of STT_MODELS) {
        const row = { file: f, lang, sttModel: sm };
        try {
          const s = await stt(sm, buf, lang, f, mimes[ext]);
          Object.assign(row, { ok: true, ms: s.ms, text: s.text, detected: s.detected, score: expected ? +similarity(expected, s.text).toFixed(3) : null });
        } catch (e) { Object.assign(row, { ok: false, error: e.message }); }
        results.real.push(row);
        console.log(`[real ${lang}] ${f} stt=${sm}: ${row.ok ? `score=${row.score} text="${row.text.slice(0, 80)}"` : "FAIL " + row.error}`);
      }
    }
  } else {
    console.log("SAMPLE_DIR not set: real phone recordings were not tested (round-trip synthetic audio only).");
  }

  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  console.log(`\nWrote ${path.join(OUT, "results.json")}. Listen to the .wav files in that folder to judge Telugu voice quality by ear.`);
})().catch((e) => die("Spike failed: " + e.message));
