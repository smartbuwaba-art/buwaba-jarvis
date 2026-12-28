async function readAudio(req, limit = 4 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error("Audio file is too large. Please record a shorter message.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const requestCounts = new Map();

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const recent = requestCounts.get(ip);
  if (recent && now - recent.started < 60000 && recent.count >= 12) {
    return res.status(429).json({ error: "Mwayesa nthawi zambiri. Dikirani pang’ono musanayesenso." });
  }
  if (!recent || now - recent.started >= 60000) requestCounts.set(ip, { started: now, count: 1 });
  else recent.count += 1;

  const mime = String(req.headers["content-type"] || "").split(";")[0].toLowerCase();
  const allowed = ["audio/webm", "audio/mp4", "audio/ogg", "audio/wav", "audio/mpeg", "audio/mp3"];
  if (!allowed.includes(mime)) return res.status(415).json({ error: "Unsupported audio format." });

  let audio;
  try {
    audio = await readAudio(req);
  } catch (error) {
    return res.status(413).json({ error: error.message });
  }
  if (!audio.length) return res.status(400).json({ error: "No audio was recorded." });

  const providers = [];
  if (process.env.OPENAI_API_KEY) providers.push({
    name: "OpenAI",
    url: "https://api.openai.com/v1/audio/transcriptions",
    key: process.env.OPENAI_API_KEY,
    model: process.env.TRANSCRIPTION_MODEL || "gpt-4o-mini-transcribe"
  });
  if (process.env.GROQ_API_KEY) providers.push({
    name: "Groq",
    url: "https://api.groq.com/openai/v1/audio/transcriptions",
    key: process.env.GROQ_API_KEY,
    model: process.env.GROQ_TRANSCRIPTION_MODEL || "whisper-large-v3-turbo"
  });
  if (!providers.length) return res.status(503).json({ error: "Audio transcription is not configured. Add an AI provider key in Vercel." });

  let lastError = "Transcription provider unavailable";
  for (const provider of providers) {
    try {
      const form = new FormData();
      const ext = mime.includes("webm") ? "webm" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : mime.includes("mpeg") || mime.includes("mp3") ? "mp3" : "mp4";
      form.append("file", new Blob([audio], { type: mime }), "jarvis-recording." + ext);
      form.append("model", provider.model);
      form.append("response_format", "json");
      const response = await fetch(provider.url, {
        method: "POST",
        headers: { Authorization: "Bearer " + provider.key },
        body: form
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        lastError = data.error?.message || provider.name + " transcription failed";
        continue;
      }
      const transcript = String(data.text || "").trim();
      if (!transcript) return res.status(422).json({ error: "No speech was recognized. Please speak clearly and try again." });
      return res.status(200).json({ text: transcript, provider: provider.name });
    } catch (error) {
      lastError = error.message || lastError;
    }
  }
  return res.status(502).json({ error: "Transcription failed: " + lastError });
};

module.exports.config = { api: { bodyParser: false } };
