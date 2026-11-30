# FLIPPER LAB — System Architecture

## 1. Runtime & Directory Structure

FLIPPER LAB is a 100% browser-isolated **Next.js 15 App Router** application written in strict TypeScript. There is no server-side database, authentication backend, or external telemetry endpoint.

- **`app/`**: Next.js App Router pages, SEO endpoints (`robots.ts`, `sitemap.ts`, `manifest.ts`), public informational pages (`/`, `/features`, `/about`, `/docs`, `/privacy`, `/terms`, `/offline`), and laboratory workspace routes (`/dashboard`, `/devices`, `/hardware-studio`, `/protocol-lab`, `/electronics-lab`, `/network-lab`, `/academy`, `/scenarios`, `/sandbox`, `/experiments`, `/diagnostics`, `/simulation`, `/applications`, `/settings`).
- **`components/`**: Client UI workspaces organized by domain (`dashboard`, `devices`, `hardware-studio`, `protocol-labs`, `electronics`, `virtual-os`, `academy`, `phase9`, `public`, `shared`, `ui`). Heavy modules (Three.js 3D Studio, Virtual OS, Electronics Workbench, Scenarios, Sandbox, Experiments Hub) are wrapped with `next/dynamic(..., { ssr: false })` to isolate WebGL/client-only dependencies and shrink initial route bundles.
- **`core/`**: Pure TypeScript simulation engines, domain registries, and validation schemas:
  - `core/simulation/`: Deterministic tick/event simulation engine (`SimulationEngine`, `SimulationSession`, fault registry integration).
  - `core/devices/`: Flipper Zero (reference) and Flipper One (provisional) profiles + runtime settings schemas.
  - `core/protocol-labs/` & `core/electronics/`: Deterministic signal generators, protocol decoders, and challenge validators.
  - `core/virtual-os/`: In-browser POSIX virtual filesystem, allowlisted `CommandRegistry`, service manager, network topology simulator, and Wi-Fi handshake simulator.
  - `core/academy/`: Curriculum paths A–F, Knowledge Library, 24 live-validated missions, assessments, and progression evaluators.
  - `core/scenarios/`, `core/sandbox/`, `core/snapshots/`, `core/faults/`: Multi-system scenario orchestrator, disposable sandboxes, `PlatformSnapshot` (schema v1) capture/diff/replay, and fault injection library.
  - `core/storage/`: Zod-guarded `localPersistence.ts` (`localStorage` + memory fallback + quota tracking), `indexedDbStore.ts` (`idb` object stores `snapshots`, `reports`, `sandbox_records`), and `backupManager.ts` (versioned v1 export/preview/restore).
  - `core/diagnostics/`: `DiagnosticsService` (sanitized timeline + redacted error capture + global `window.error`/`unhandledrejection` listener installation).
- **`stores/`**: Zustand stores (`useDeviceStore`, `useDeviceRuntimeStore`, `useFilesystemStore`, `usePreferencesStore`, `useNavigationStore`, `useHardwareStudioStore`, `useProtocolProgressStore`, `useAcademyStore`).
- **`tests/`**: Vitest + Testing Library unit/component suites (`tests/unit/`) and Playwright specs (`tests/e2e/`).

## 2. Persistence & Schema Contracts

- **`localStorage` keys**:
  - `flipper_lab_academy_v1`
  - `flipper_lab_protocol_progress_v1`
  - `flipper_lab_vfs_v1`
  - `flipper_lab_device_settings_v1`
  - `flipper_lab_workspace_prefs_v1`
- **`IndexedDB` (`flipper-lab-db`, version `1`)**:
  - `snapshots` (max 60 records, `PlatformSnapshotSchema`)
  - `reports` (max 30 records, `InvestigationReportSchema`)
  - `sandbox_records` (`SandboxMetadataRecordSchema`)
- **Full User Backup (`schemaVersion: 1`)**: Exports and validates all local stores and IndexedDB records into a single JSON file (`<= 5 MB` import cap) with non-destructive preview before applying.
