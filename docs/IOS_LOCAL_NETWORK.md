# Using Lantern from an iPhone

Lantern’s iOS app is a local companion to the Ollama-enabled Mac. It does not use a cloud account or an API token. The tradeoff is that your iPhone needs to reach your Mac while both are on the same private Wi-Fi network.

1. Install Ollama and an LLM on the Mac (`ollama pull llama3.2:3b`).
2. Run the engine on the LAN, not just loopback:

   ```bash
   cd engine
   LANTERN_HOST=0.0.0.0 .venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8765
   ```

3. On the Mac, run `ipconfig getifaddr en0` to find the Wi-Fi IPv4 address.
4. In the iPhone app’s settings, enter `http://YOUR_MAC_IP:8765`, then select **Check**.
5. Pick the first discovered model and send a message.

If it does not connect, check that both devices use the same SSID, macOS Firewall permits incoming local connections for the engine, and the address has not changed. Some guest networks deliberately block device-to-device traffic.

## Network safety

This version has no authentication by design: “no token” means no cloud credentials or local user account. Never port-forward port 8765, use a guest Wi-Fi, or expose the engine via a public IP. Use a VPN or a later version with explicit device pairing if you need access away from home.

The Expo iOS configuration includes the local network use description and allows local HTTP only so the app can call your Mac’s private IP. It should not be generalized to arbitrary internet HTTP.
