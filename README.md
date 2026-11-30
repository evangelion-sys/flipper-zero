# FLIPPER LAB — HARDWARE. DECODED.

An independent, browser-isolated educational hardware, embedded systems, protocol, and defensive cybersecurity simulator built with Next.js 15, TypeScript, Tailwind CSS, Zustand, Zod, and Three.js.

> **Independence & Safety Notice:** FLIPPER LAB is an independent educational simulator and is not affiliated with, endorsed by, or sponsored by Flipper Devices Inc. Every radio signal, network topology, POSIX shell command, and circuit measurement runs purely inside sandboxed browser TypeScript models with zero real hardware transmission or external network scanning.

---

## Key Capabilities

- **Virtual Devices (`/devices`, `/devices/zero`, `/devices/one`)**: Interactive Flipper Zero and provisional Flipper One device interfaces, capability registries, power state machines, and persistent Virtual Filesystem (`localStorage`).
- **3D Hardware Studio (`/hardware-studio`)**: Dynamically loaded Three.js / React Three Fiber studio featuring exploded assembly inspection, layer toggles, camera presets, WebGL context-loss recovery, and size-guarded (`25 MB`) local GLB/GLTF mesh inspection.
- **Protocol Labs (`/protocol-lab/*`)**: Synthetic Sub-GHz RF, 13.56 MHz NFC, 125 kHz RFID, Infrared (IR), 1-Wire iButton, and Bluetooth LE educational laboratories.
- **Electronics Lab & Logic Analyzer (`/electronics-lab/*`)**: GPIO controls, UART/SPI/I²C serial framing, USB descriptors, interactive DC workbench circuits, and multi-channel deterministic waveform inspection.
- **Virtual OS & Network Studio (`/network-lab`)**: Flipper One-inspired virtual desktop, allowlisted Linux shell, service manager, IPv4/DHCP/DNS/firewall simulation, and synthetic packet traces.
- **Academy (`/academy`)**: Learning paths A–F, courses, Knowledge Library, assessments, and 24 interactive missions validated directly against simulator state.
- **Advanced Scenarios & Isolated Sandbox (`/scenarios`, `/sandbox`, `/experiments`, `/diagnostics`)**: Multi-system fault investigation scenarios (A–F), disposable sandboxes, IndexedDB snapshots, diff comparison, deterministic trace replay, Markdown/JSON report exports, and redacted Diagnostics Center.
- **Portability & PWA (`/settings`, `/manifest.webmanifest`)**: Schema-validated v1 JSON backup export/preview/restore, installable PWA manifest, and scoped offline static-shell support (`public/sw.js`).

---

## Local Setup & Commands

Requires **Node.js >= 20.11.0** (pinned in `.nvmrc` as `20.18.0`) and **Bun** or **npm**. No API keys, database, or external environment variables are needed to run the app.

```bash
# Install dependencies
bun install --frozen-lockfile

# Start development server on port 3000
npm run dev

# Verification checks
npm run typecheck
npm run lint
npm test

# Memory-bounded production build & start
npm run build
npm run start
```

See:
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for system modules and persistence schemas.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for Vercel & self-hosted standalone deployment instructions.
- [`docs/MAINTENANCE.md`](docs/MAINTENANCE.md) for release verification, dependency notes, and storage schema rules.
