# Lantern architecture

## Intent

Lantern is a local-first interface, not a hosted AI service. Its important boundary is simple: the LLM process and all conversation transport remain under the owner’s control. A Mac runs Ollama and the Lantern engine; a macOS UI or iPhone UI presents the same streaming chat interface.

```mermaid
flowchart LR
  subgraph Mac[Apple-silicon Mac]
    M[Electron + React\nTailwind desktop UI]
    P[Electron main process\nsecure preload bridge]
    E[Lantern Engine\nFastAPI · 127.0.0.1:8765]
    O[Ollama\n127.0.0.1:11434]
    D[(Local model files\nand chat-in-memory)]
    M -->|HTTP NDJSON| E
    P -->|starts/stops| E
    E -->|Ollama /api/chat| O
    O --- D
  end
  I[iOS Expo client] -->|trusted Wi-Fi\nHTTP NDJSON| E
```

## Components

| Component | Responsibility | Does not do |
| --- | --- | --- |
| React/Tailwind desktop renderer | Chat UI, model picker, streamed response state | Access the filesystem or Node APIs |
| Electron main + preload | Starts packaged engine, creates window, exposes a narrow bridge | Expose generic IPC or Node to web content |
| Python local engine | Validates input, lists installed models, maps Ollama JSONL to NDJSON | Persist messages, call a cloud provider, require an API token |
| Ollama | Loads the local model and performs inference | Know about UI clients |
| React Native iOS client | Presents a companion UI and points to an owner-selected Mac LAN address | Run an LLM on the phone in this version |

## Request lifecycle

1. The client calls `GET /v1/health`; the engine calls Ollama’s `/api/tags` endpoint and returns the installed model names.
2. The owner selects one of those local models and sends messages to `POST /v1/chat/stream`.
3. FastAPI validates bounded message input and forwards it to Ollama’s local `/api/chat` stream.
4. The engine converts each Ollama JSON line to a small newline-delimited JSON event: `token`, `done`, or `error`.
5. The UI appends `token` events to the active assistant message.

## Security boundaries

### Default Mac desktop mode

The engine listens only on `127.0.0.1`; it is unreachable from the network. Electron keeps `nodeIntegration: false`, enables `contextIsolation`, sandboxes renderers, and offers only a one-purpose preload method. The React renderer communicates with the engine through regular loopback HTTP.

### iPhone companion mode

For the iOS app, the owner must explicitly run the engine with `LANTERN_HOST=0.0.0.0` and provide their Mac’s private Wi-Fi address. There is deliberately no API key or account token. This is safe only on a trusted, private network with the Mac firewall constrained to the local subnet. A later production version should add mTLS or a device-pairing secret before supporting broader networks.

### Data retention

The current version keeps conversation state only in UI memory. Closing a conversation discards it. Ollama model files stay on disk wherever Ollama stores them. No telemetry, analytics SDK, chat database, remote logging, or background sync is included.

## API contract

### `GET /v1/health`

```json
{ "status": "ok", "ollama": true, "models": ["llama3.2:3b"] }
```

### `POST /v1/chat/stream`

```json
{
  "model": "llama3.2:3b",
  "messages": [{ "role": "user", "content": "Hello" }]
}
```

Response body: `application/x-ndjson`:

```text
{"type":"token","text":"Hi"}
{"type":"token","text":" there"}
{"type":"done"}
```

## Packaging strategy for M1

The `engine/scripts/build_macos.sh` script builds an arm64 Python engine folder with PyInstaller. `electron-builder` copies that folder into Electron’s `resources/engine/` location and builds an arm64 DMG. Build both artifacts on an Apple-silicon machine. The un-signed DMG is suitable for local testing; distribution outside your own Mac needs an Apple Developer signing/notarization step.

## Deliberate non-goals (v0.1)

- syncing or saving chat history;
- public network access;
- multi-user authentication;
- background model downloads;
- true on-device iPhone inference.

These omissions keep the privacy promise concrete, the installation understandable, and the reusable local setup free from metered cloud tokens.
