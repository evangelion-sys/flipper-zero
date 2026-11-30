import type { DocArticle } from '@/core/docs/types';

export const ORIENTATION_AND_ARCH_DOCS: DocArticle[] = [
  {
    slug: 'getting-started',
    href: '/docs/getting-started',
    title: 'Getting Started',
    shortTitle: 'Getting Started',
    category: 'Orientation',
    description:
      'Launch the workspace, switch between Flipper Zero and Flipper One, explore the laboratories, run Academy missions, and export local backups.',
    keywords: ['quickstart', 'workspace', 'shortcuts', 'devices', 'backup', 'indexeddb'],
    sections: [
      {
        id: 'workspace-overview',
        heading: 'Navigating the Workspace',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'FLIPPER LAB operates entirely inside your browser without user accounts, external telemetry servers, or host-system access. After opening the workspace from /dashboard, select an active virtual device target in Virtual Devices (/devices), launch an engineering laboratory, or open the Academy (/academy).',
              'Use Ctrl+K (or Cmd+K on macOS) inside any workspace view to open Global Route & Capability Search. Breadcrumbs and the collapsible sidebar track your current laboratory route via config/navigation.ts.',
            ],
          },
        ],
      },
      {
        id: 'core-workflow',
        heading: 'Four-Step Laboratory Workflow',
        blocks: [
          {
            type: 'list',
            ordered: true,
            items: [
              {
                label: 'Select a device profile',
                text: 'Choose Flipper Zero (/devices/zero) for STM32WB55 microcontroller labs or Flipper One (/devices/one) for the provisional Linux SBC, Virtual OS shell, and network topology experiments.',
              },
              {
                label: 'Run deterministic labs',
                text: 'Interact with synthetic RF/contactless frames in /protocol-lab, wire DC circuits and serial buses in /electronics-lab, or inspect 3D mechanical models in /hardware-studio.',
              },
              {
                label: 'Complete Academy & Scenarios',
                text: 'Follow Learning Paths A–F in /academy, pass knowledge checks, validate 24 live-checked missions, or troubleshoot multi-system fault Scenarios A–F (/scenarios).',
              },
              {
                label: 'Checkpoint & back up state',
                text: 'Capture IndexedDB snapshots inside /sandbox or /experiments, and export a schemaVersion: 1 JSON backup bundle anytime under Settings -> Backup & Portability.',
              },
            ],
          },
        ],
      },
      {
        id: 'keyboard-and-portability',
        heading: 'Keyboard Shortcuts & Data Portability',
        blocks: [
          {
            type: 'table',
            headers: ['Area', 'Shortcut / Action', 'Behavior'],
            rows: [
              ['Global Workspace', 'Ctrl+K / Cmd+K', 'Opens quick route and capability search palette'],
              ['3D Hardware Studio', 'R', 'Resets Three.js orbit camera framing'],
              ['3D Hardware Studio', 'E', 'Toggles exploded mechanical subassembly view'],
              ['Persistence', 'Settings -> Backup JSON', 'Exports and imports schemaVersion: 1 workspace backups (5 MB max guard)'],
              ['Snapshots', 'Sandbox -> Capture', 'Stores deterministic PlatformSnapshot v1 artifacts in IndexedDB (2 MB import limit)'],
            ],
          },
          {
            type: 'callout',
            tone: 'safety',
            title: 'Browser-Isolated Storage Model',
            text: 'All progress, virtual filesystem files, and sandbox snapshots persist locally in browser localStorage and IndexedDB. Clearing browser site data erases local state unless you export a backup JSON first.',
          },
        ],
      },
    ],
    relatedRoutes: [
      { label: 'Launch Dashboard', href: '/dashboard' },
      { label: 'Virtual Devices', href: '/devices' },
      { label: 'Settings & Backup', href: '/settings' },
    ],
  },
  {
    slug: 'architecture',
    href: '/docs/architecture',
    title: 'System Architecture',
    shortTitle: 'Architecture',
    category: 'Platform Architecture',
    description:
      'Modular Next.js App Router organization, deterministic TypeScript simulation core, Zustand state stores, and strict domain boundaries.',
    keywords: ['nextjs', 'app router', 'zustand', 'folders', 'diagnostics', 'security'],
    sections: [
      {
        id: 'layered-structure',
        heading: 'Layered Application Structure',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'FLIPPER LAB separates pure simulation engineering logic from React presentation components. All timing engines, protocol decoders, bus evaluators, curriculum validators, and network packet engines live under core/ and depend only on deterministic TypeScript and Zod schemas.',
            ],
          },
          {
            type: 'table',
            headers: ['Directory', 'Responsibility', 'Key Modules'],
            rows: [
              ['app/', 'Next.js 15 App Router routes, metadata, sitemap, PWA manifest', 'app/layout.tsx, app/sitemap.ts, app/docs/, app/academy/'],
              ['components/', 'Domain UI shells, workspace navigation, Three.js studio, public site', 'components/public/, components/shell/, components/docs/'],
              ['config/', 'Design tokens, workspace routes, centralized public site identity', 'config/design-tokens.ts, config/navigation.ts, config/site.ts'],
              ['core/simulation/', 'Event-driven SimulationEngine, event bus, peripherals, 18 lab modules', 'SimulationEngine, SimulationSession, BaseSimulationModule'],
              ['core/devices/', 'Validated device profiles and capability definitions', 'FLIPPER_ZERO_PROFILE, FLIPPER_ONE_PROFILE, capabilityRegistry'],
              ['core/virtual-os/', 'Flipper One Virtual OS kernel, shell parser, NetworkEngine, WifiLabEngine', 'VirtualOSKernel, COMMAND_DEFINITIONS, NetworkEngine'],
              ['core/academy/ & core/scenarios/', 'Paths A–F, 24 missions, multi-system Scenarios A–F, FaultInjector', 'ScenarioOrchestrator, SandboxManager, FaultInjector'],
              ['stores/', 'Client-side Zustand bindings synchronized with core engines', 'useSimulationStore, useAcademyStore, useVirtualOSStore'],
            ],
          },
        ],
      },
      {
        id: 'state-and-persistence',
        heading: 'State Management & Persistence',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'Workspace UI modules subscribe to domain Zustand stores (stores/useSimulationStore.ts, stores/useDeviceStore.ts, stores/useFilesystemStore.ts, stores/useAcademyStore.ts, stores/useVirtualOSStore.ts) backed by versioned Zod-validated persistence adapters in core/storage/.',
              'Snapshots and multi-system checkpoints serialize via sharedSnapshotManager (core/snapshots/SnapshotManager.ts) using PlatformSnapshotSchema v1 with explicit byte limits and schema checks on import.',
            ],
          },
        ],
      },
      {
        id: 'diagnostics-and-headers',
        heading: 'Diagnostics & Security Hardening',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'Global runtime errors, module faults, and recovery actions route through sharedDiagnosticsService (core/diagnostics/DiagnosticsService.ts, APP_VERSION = 1.0.0) without exposing stack internals in user banners or calling external crash endpoints. HTTP security headers (CSP, X-Content-Type-Options, Referrer-Policy) are configured in next.config.ts.',
            ],
          },
        ],
      },
    ],
    relatedRoutes: [
      { label: 'Simulation Engine Docs', href: '/docs/simulation-engine' },
      { label: 'Diagnostics Center', href: '/diagnostics' },
    ],
  },
  {
    slug: 'simulation-engine',
    href: '/docs/simulation-engine',
    title: 'Simulation Engine',
    shortTitle: 'Simulation Engine',
    category: 'Platform Architecture',
    description:
      'Deterministic tick lifecycle, Zod-validated event bus, seeded PRNG, compatibility guards, and virtual peripheral model in core/simulation.',
    keywords: ['SimulationEngine', 'SimulationSession', 'SimulationEventBus', 'prng', 'peripherals', 'lifecycle'],
    sections: [
      {
        id: 'engine-and-sessions',
        heading: 'Engine Lifecycle & Sessions',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'The SimulationEngine (core/simulation/core/SimulationEngine.ts) manages registered devices, module factories, compatibility checks, session scheduling, typed telemetry, and snapshot subscriptions.',
              'Each active lab runs inside an isolated SimulationSession initialized with a deterministic numeric seed, speed multiplier (0.25x, 0.5x, 1x, 2x, 4x), and execution mode (interactive, scheduled, or step-replay).',
            ],
          },
          {
            type: 'code',
            caption: 'Creating and stepping a deterministic simulation session',
            language: 'typescript',
            code: `import { SimulationEngine } from '@/core/simulation';

const engine = new SimulationEngine();
engine.initialize();

const session = engine.createSession({
  deviceId: 'flipper-zero',
  moduleId: 'electronics-uart',
  seed: 9013,
  mode: 'interactive',
});

engine.startSession(session.id);
engine.triggerSessionAction(session.id, 'send-frame', { text: 'READY' });
engine.stepSession(session.id, 16);`,
          },
        ],
      },
      {
        id: 'event-bus-and-peripherals',
        heading: 'Event Bus & Virtual Peripherals',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'All engine and module telemetry flows through SimulationEventBus with Zod runtime payload schemas defined in SimulationEventPayloadSchemas (core/simulation/types.ts). React bindings use useSimulationStore with balanced retainSubscription() refcounting and listener ceiling warnings.',
              'Every session receives a device-scoped peripheral set constructed by createPeripheralSetForDevice(): VirtualDisplay, VirtualButtons, VirtualBattery, VirtualStorage, and VirtualGPIO.',
            ],
          },
          {
            type: 'table',
            headers: ['Peripheral Class', 'Role', 'Validation / Guard'],
            rows: [
              ['VirtualDisplay', 'Monochrome or virtual framebuffer state', 'Dimension and dirty-buffer tracking'],
              ['VirtualButtons', 'Up/Down/Left/Right/OK/Back button events', 'Typed press/release state transitions'],
              ['VirtualBattery', 'Synthetic charge, voltage curve, load draw', 'Clamped 0–100% range and discharge model'],
              ['VirtualStorage', 'Artifact persistence bridge to VFS', 'Quota check throwing STORAGE_LIMIT_EXCEEDED'],
              ['VirtualGPIO', 'Pin mode (input/output), pull state, HIGH/LOW level', 'Throws INVALID_GPIO_OPERATION on invalid drives'],
            ],
          },
        ],
      },
      {
        id: 'registered-modules-table',
        heading: 'Default Registered Simulation Modules (18)',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'registerDefaultSimulationModules(registry) populates 18 modules across device core, protocol labs, electronics instruments, and Virtual OS integration:',
            ],
          },
          {
            type: 'table',
            headers: ['Category', 'Module IDs'],
            rows: [
              ['Core Device', 'ButtonInteractionModule, BatterySimulationModule, GpioLogicModule, StorageOperationsModule, VirtualOSModule'],
              ['Protocol Labs', 'SubGhzLabModule, NfcLabModule, RfidLabModule, InfraredLabModule, IButtonLabModule, BleLabModule'],
              ['Electronics Labs', 'ElectronicsWorkbenchModule, GpioStudioModule, UartLabModule, SpiLabModule, I2cLabModule, UsbLabModule, LogicAnalyzerModule'],
            ],
          },
        ],
      },
    ],
    relatedRoutes: [
      { label: 'Simulation Runtime View', href: '/simulation' },
      { label: 'Module Development Reference', href: '/docs/module-development' },
    ],
  },
];
