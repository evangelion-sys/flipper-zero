# FLIPPER LAB — Maintenance & Release Checklist

## 1. Pre-Release Validation Suite

Run these checks before cutting any release tag:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

If Playwright browsers are installed (`npx playwright install chromium`), run E2E smoke tests against a live server on port `3000`:

```bash
npm run test:e2e
```

## 2. Dependency & Vulnerability Audit Notes

- `package.json` keeps `@google/genai` and `firebase-tools` aligned with `bun.lock` as unused template packages — **neither package is imported or executed** in FLIPPER LAB runtime code, so browser and Next.js runtime bundles do not include them. When updating dependencies cleanly on a network-connected workstation, remove unused template packages (`bun remove @google/genai firebase-tools`) and regenerate `bun.lock`, and monitor upstream `postcss` / `eslint` updates.
- Never add real secrets or `NEXT_PUBLIC_` private credentials.

## 3. Data & Storage Compatibility Rules

- Whenever modifying any persisted Zod schema (`AcademyProgressBundleSchema`, `ProtocolProgressBundleSchema`, `VirtualFsSnapshotSchema`, `PersistedDeviceSettingsBundleSchema`, `PlatformSnapshotSchema`, `FlipperLabBackupSchema`), increment schema/bundle version or supply a backward-compatible `migrate` function in `readVersionedPersistedJson`.
- Keep the `5 MB` backup import cap (`MAX_BACKUP_IMPORT_BYTES`) and `2 MB` snapshot import cap enforced to protect browser memory.
- Keep `25 MB` client upload validation in `DeviceModelSelector.tsx` for local `.glb`/`.gltf` inspection.

## 4. PWA Service Worker Cache Versioning

When modifying static routes or assets, bump `CACHE_NAME` inside `public/sw.js` (currently `'flipper-lab-v1'`) so returning clients cleanly prune stale caches on activation.
