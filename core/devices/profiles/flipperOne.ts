import { DeviceProfile, DeviceProfileSchema } from '@/types/device';

export const FLIPPER_ONE_PROFILE: DeviceProfile = DeviceProfileSchema.parse({
  id: 'flipper-one',
  slug: 'one',
  name: 'Flipper One',
  codeName: 'FO-LINUX',
  tagline: 'Handheld Linux Workbench & Modular Expansion Platform',
  formFactor: 'Handheld SBC & Modular Security Computer',
  summary:
    'Linux-capable handheld architecture designed around an application processor, sandboxed virtual networking, M.2 expansion, and auxiliary real-time hardware modules.',
  display: {
    type: 'Color Handheld Display (Provisional Educational Canvas)',
    resolution: 'Provisional (800 × 480 logical workspace model)',
    aspectNote: 'Display specs marked provisional pending finalized manufacturer documentation',
    certainty: 'provisional',
  },
  hardware: {
    processorSummary: 'ARM64 Application Processor + Auxiliary Coprocessor (Provisional)',
    architectureSummary: '64-bit Multi-Core SoC + Real-Time Peripheral Bridge (Provisional)',
    memorySummary: 'Provisional Virtual Memory Profile (Simulated Userland)',
    storageSummary: 'Virtual Root Filesystem Partition (Provisional)',
    connectivitySummary: 'Wi-Fi Education, Ethernet, Bluetooth, USB-C, M.2 Expansion Slot',
    certainty: 'provisional',
    referenceDisclosure:
      'Flipper One specifications are explicitly marked provisional where final manufacturer silicon, memory, and mechanical CAD details are unconfirmed or unimplemented.',
  },
  operatingEnvironment: {
    environmentName: 'Sandboxed Virtual Linux Environment (Future Phase)',
    executionModel: 'Controlled Command Interpreter & Virtual Process Model',
    filesystemModel: 'Browser-Isolated POSIX-Style Virtual RootFS',
    certainty: 'provisional',
    notes: 'Does not run the actual Flipper One OS or execute commands on the host computer.',
  },
  expansion: {
    supported: true,
    interfaces: ['M.2 Expansion Slot (Provisional)', 'External Hardware Modules', 'USB-C Gadget Net', 'Ethernet'],
    notes: 'M.2 and external hardware module geometry and bus lanes are provisional models.',
    certainty: 'provisional',
  },
  capabilityIds: [
    'linux-desktop',
    'terminal',
    'filesystem',
    'network-management',
    'wifi-edu',
    'ethernet',
    'bluetooth-dual',
    'system-monitoring',
    'm2-expansion',
    'hardware-modules',
  ],
  plannedModules: [
    { id: 'fo-mod-ui', title: 'Virtual Device Shell & Profile Console', capabilityId: 'linux-desktop', plannedPhase: 'phase-2', status: 'unimplemented' },
    { id: 'fo-mod-3d', title: 'Illustrative 3D Housing & M.2 Bay Viewer', capabilityId: 'm2-expansion', plannedPhase: 'phase-3', status: 'unimplemented' },
    { id: 'fo-mod-net', title: 'Controlled Terminal & Synthetic Network Lab', capabilityId: 'terminal', plannedPhase: 'future-phase', status: 'unimplemented' },
    { id: 'fo-mod-wifi', title: '802.11 & Ethernet Educational Analyzers', capabilityId: 'wifi-edu', plannedPhase: 'future-phase', status: 'unimplemented' },
  ],
});
