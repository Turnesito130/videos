# Nucna Studio — Secure speech API

This Cloudflare Worker keeps provider API keys on the server. The browser sends only the selected provider, voice ID and text to this Worker.

## Deploy

1. Install Node.js and Wrangler, then sign in to Cloudflare:
   `npm install -g wrangler`
   `wrangler login`
2. From this folder, deploy:
   `wrangler deploy`
3. Add provider keys as encrypted Worker secrets (never commit them):
   `wrangler secret put DEEPGRAM_API_KEY`
   `wrangler secret put ELEVENLABS_API_KEY`
   `wrangler secret put MINIMAX_API_KEY`
   Configure only the providers you intend to use.
4. Set `ALLOWED_ORIGIN` in `wrangler.toml` to the exact origin serving Nucna Studio, then redeploy.
5. Copy the Worker URL (for example `https://nucna-studio-api.<account>.workers.dev`) into the editor's **URL del servidor seguro** field.

## Endpoint

- `POST /api/tts`
- JSON: `{ "provider": "deepgram", "voice": "aura-2-thalia-en", "text": "Hello world" }`
- Returns MP3 audio bytes.
- Supported Deepgram voices are allow-listed in `worker.js`. Add only documented voice IDs to that list.
- ElevenLabs accepts the account's own voice IDs when `ELEVENLABS_API_KEY` is configured.

## Security

- Keys are Cloudflare Worker secrets and never sent to the browser.
- The Worker checks the configured origin, limits text length, and allow-lists Deepgram voice IDs.
- Do not paste API keys into the editor, HTML, GitHub issues, commits, or project JSON.
- Provider usage may incur charges. Check your account limits and confirm usage before generating long scripts.
- GitHub Pages cannot run this Worker itself; it must be deployed separately.

## Current scope

This service provides secure text-to-speech and asynchronous MiniMax H3 video task creation/status lookup. The editor can request and preview individual scene clips; final multi-scene video assembly from those clips is not implemented yet.


## MiniMax / Hailuo video generation

The Worker also exposes an asynchronous MiniMax H3 video API:

- `POST /api/video` with JSON `{ "prompt": "...", "model": "MiniMax-H3", "duration": 5, "resolution": "768P", "ratio": "16:9", "generate_audio": true }` returns a `task_id`.
- `GET /api/video/{task_id}` returns the provider task status and, when ready, `video_url`.
- Configure the encrypted Worker secret `MINIMAX_API_KEY` with `wrangler secret put MINIMAX_API_KEY`.
- The provider task is asynchronous. Poll the status endpoint; do not submit the same prompt repeatedly while a task is running.
- Video generation is pay-as-you-go and may cost money. Check the MiniMax console pricing and balance before use.

Supported models, durations and resolution combinations are validated by the Worker. Text-to-video currently sends a prompt only; image/reference-to-video inputs are not yet exposed by this Worker.

**Public deployment warning:** CORS is not authentication; command-line clients can spoof an Origin header. Before sharing a public Worker, configure Cloudflare rate limiting and an abuse-control/authentication layer. Never expose provider keys in the browser or repository.
