LUCKY DRAW - no login needed for guests
1. Install Node.js (nodejs.org) on the laptop that will run the event.
2. Connect the laptop and guests' phones to the SAME Wi-Fi (or use a phone hotspot).
3. In this folder run:   node server.js
4. Open the "Host page" link it prints (on your laptop / projector). A QR code appears.
5. Guests scan the QR, type their name, tap Join. Press SPIN on the host page.
Notes: the host page needs internet once to load the QR library. Keep the key in the host link private.
For guests on different networks, host this folder on any Node host (Render, Railway, a VPS)
and set PUBLIC_URL=https://your-site.com and optionally HOST_KEY=yourSecret.
