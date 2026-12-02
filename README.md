# Lantern — private local AI chat

Lantern is a reusable, no-account chat application for an Apple-silicon Mac and an iPhone on the same trusted network. It runs your chosen [Ollama](https://ollama.com) model locally on the Mac; no OpenAI/Anthropic-style API key, usage token, or cloud chat account is involved.

![Lantern app icon](assets/lantern-icon.png)

## What is included

- **macOS desktop app:** React + Tailwind CSS renderer in a secure Electron shell.
- **Local engine:** FastAPI/Python bridge that streams from the Ollama service already running on the Mac.
- **iOS companion:** Expo/React Native app that calls the Mac engine over trusted Wi-Fi.
- **Custom design system and documentation:** `docs/DESIGN.md` and `docs/ARCHITECTURE.md`.
- **Custom app icon:** generated source plus platform-ready PNG assets in `assets/`, `electron/`, and `apps/ios/assets/`.

> **Privacy model:** conversations and inference stay on your Mac. The iPhone client stays local too, but it needs the Mac engine to be reachable over your local network; it is not an on-device iPhone model runner.

## Quick start — macOS (Apple silicon)

### 1. Install Ollama and download a model

Install Ollama for macOS, then run:

```bash
ollama pull llama3.2:3b
ollama serve
```

`llama3.2:3b` is a sensible starter for an M1 Mac. Use another installed Ollama model if you prefer.

### 2. Install the local engine

```bash
cd engine
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cd ..
```

### 3. Run Lantern in development

```bash
npm install
npm run desktop:dev
```

The Electron main process starts the Python engine on `127.0.0.1:8765`. The UI will list models that Ollama has already installed.

## Build a distributable `.dmg` for M1 / arm64

First create the bundled engine from an Apple-silicon Mac:

```bash
chmod +x engine/scripts/build_macos.sh
./engine/scripts/build_macos.sh
npm run desktop:build
```

The DMG will be written under `release/`. Code signing and notarization need your own Apple Developer credentials and are intentionally not automated in this repository.

## Run the iOS companion

1. Start the engine so it accepts trusted local-network connections:

   ```bash
   cd engine
   LANTERN_HOST=0.0.0.0 .venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8765
   ```

2. Find the Mac’s Wi-Fi IP address, for example: `ipconfig getifaddr en0`.
3. Create `apps/ios/.env` with your address:

   ```dotenv
   EXPO_PUBLIC_LANTERN_ENGINE_URL=http://192.168.1.42:8765
   ```

4. Start the iOS app:

   ```bash
   npm run ios:install
   npm run ios:start
   ```

Open it with Expo Go or build it in Xcode/EAS. Enter the same URL on its Settings panel if you did not create the `.env` file.

**Only use this mode on a network you trust.** The engine has no login because it deliberately uses no tokens or accounts; do not port-forward `8765`, expose it to the public internet, or use it on untrusted shared Wi-Fi.

## Repository map

```text
.
├── apps/ios/          # Expo / React Native iPhone companion
├── assets/            # source and app-ready Lantern icon
├── docs/              # architecture, design, and local-network guidance
├── electron/          # secure desktop main + preload processes
├── engine/            # Python / FastAPI / Ollama local gateway
└── src/               # React + Tailwind macOS chat interface
```

## Quality checks

```bash
npm run build
python3 -m compileall engine/app engine/launcher.py
```

For full component, trust-boundary, and design details, read [the architecture guide](docs/ARCHITECTURE.md) and [the design guide](docs/DESIGN.md).

## License

MIT — see [LICENSE](LICENSE).
