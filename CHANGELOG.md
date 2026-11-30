# Changelog

All notable changes to FLIPPER LAB are documented in this file.

## [1.0.0] — Release Preparation (Phase 10)

### Added
- **Versioned User Data Backup & Restore (`core/storage/backupManager.ts`, `SettingsView`)**: Full schema-validated JSON (`schemaVersion: 1`, `<= 5 MB` import limit) export covering Academy progress, protocol lab history, Virtual Filesystem, device/workspace preferences, and IndexedDB snapshots/reports, with pre-apply diff preview and atomic confirmation.
- **PWA & Offline Support (`app/manifest.ts`, `public/sw.js`, `app/offline/page.tsx`, `PWAInstallControls`)**: Installable web app manifest, custom SVG and PNG icon suite (`192x192`, `512x512`, maskable, `180x180` Apple touch icon, `32x32` favicon), `1200x630` OpenGraph card, scoped offline shell caching, and offline banner.
- **Public Presentation & SEO Routes**: Upgraded landing page (`/`), `/features`, `/about`, `/docs`, `/privacy`, `/terms`, `app/robots.ts`, `app/sitemap.ts`, and `next/font/google` font integration (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`).
- **Deployment & CI Engineering**: Added `vercel.json`, `.nvmrc`, `.github/workflows/ci.yml`, `README.md`, `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/MAINTENANCE.md`, and `RELEASE_NOTES.md`.
- **Global Error Monitoring & Quota Diagnostics**: Wired `window.error` and `unhandledrejection` capture into `DiagnosticsService` (`APP_VERSION = 1.0.0`) and added `QuotaExceededError` counters to persistence health checks.

### Changed & Hardened
- Updated `next.config.ts` with HTTP security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`), `poweredByHeader: false`, strict build ESLint enforcement (`ignoreDuringBuilds: false`), conditional standalone output, and single-worker low-RAM build optimizations.
- Added `25 MB` upload cap and `.glb`/`.gltf` extension guard to 3D Hardware Studio custom mesh inspection.
- Updated `DashboardView` and `SidebarNav` from early prototype phase labels to v1.0.0 release state and live IndexedDB/protocol history integration.
- Updated `.env.example` to accurately reflect that zero external API or database secrets are needed.
