const SYSTEM_PROMPT = `You are Smart Buwaba Jarvis, a helpful voice assistant. Reply naturally and concisely in the language the user uses, especially Chichewa or English. Be honest about capabilities: never claim to have performed a computer action unless the desktop app confirms it. Do not request passwords, API keys, or other secrets in chat. For actions that send messages, spend money, delete files, or change security settings, ask for explicit confirmation and use approved app integrations only.`;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
  if (!message || message.length > 4000) {
    return res.status(400).json({ error: "Message must contain 1–4000 characters." });
  }

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.filter(x =>
      x && ["user", "assistant"].includes(x.role) &&
      typeof x.content === "string" && x.content.length <= 4000
    ).map(x => ({ role: x.role, content: x.content })),
    { role: "user", content: message }
  ];

  const providers = [];
  if (process.env.OPENAI_API_KEY) providers.push({
    name: "OpenAI",
    url: "https://api.openai.com/v1/chat/completions",
    key: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-4o-mini"
  });
  if (process.env.GROQ_API_KEY) providers.push({
    name: "Groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    key: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile"
  });

  if (!providers.length) {
    return res.status(503).json({
      error: "AI is not configured. Add OPENAI_API_KEY or GROQ_API_KEY in Vercel Environment Variables, then redeploy."
    });
  }

  let lastError = "AI provider unavailable";
  for (const provider of providers) {
    try {
      const response = await fetch(provider.url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${provider.key}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: provider.model,
          messages,
          temperature: 0.6,
          max_tokens: 700
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        lastError = data.error?.message || provider.name + " request failed";
        continue;
      }
      const answer = data.choices?.[0]?.message?.content?.trim();
      if (!answer) {
        lastError = provider.name + " returned an empty answer";
        continue;
      }
      return res.status(200).json({ reply: answer, provider: provider.name });
    } catch (error) {
      lastError = error.message || lastError;
    }
  }

  return res.status(502).json({ error: "AI service failed: " + lastError });
};
