# Smart Buwaba Jarvis

Windows desktop assistant and Vercel-hosted AI chat service.

## AI setup (Vercel)

In the Vercel project connected to this repository, add at least one server-side environment variable:

- `OPENAI_API_KEY` — OpenAI API key, or
- `GROQ_API_KEY` — Groq API key.

Optional model overrides:

- `OPENAI_MODEL` (default: `gpt-4o-mini`)
- `GROQ_MODEL` (default: `llama-3.3-70b-versatile`)

Redeploy after changing environment variables. Never put provider keys in `index.html`, desktop renderer code, or a public repository. The browser calls the server-side `/api/chat` route, which keeps provider keys on the server.

## Windows desktop build

Requires Node.js and npm.

```bash
npm install
npm start
npm run dist:win
```

To connect the installed desktop app to the deployed Vercel API, set the machine environment variable `JARVIS_API_URL` to the HTTPS base URL of the Vercel deployment, then restart Jarvis. Example: `https://your-project.vercel.app`.

## Current capabilities

- Voice input using browser speech recognition where supported by the installed browser/runtime.
- Speech output using installed Windows/browser voices.
- Website opening and Google search.
- Windows app launch for Microsoft Edge, Chrome, Notepad, Calculator, Paint, and File Explorer.
- Jarvis window minimize and maximize controls, by button or supported voice commands.
- Windows workstation lock and Jarvis window refresh.
- AI chat through OpenAI or Groq via the server-side API route.

Speech recognition language availability depends on Windows/browser support and may require internet. The Chichewa option is best-effort: if the installed speech service does not support `ny-MW`, use English recognition and speak naturally to the AI chat. The AI route requires a configured provider key and internet. The desktop app does not gain full offline AI merely by installing it.

## Safety and permissions

The assistant does not silently send messages, make purchases, delete files, or change security settings. Add such integrations only with explicit user confirmation and narrowly scoped permissions.
