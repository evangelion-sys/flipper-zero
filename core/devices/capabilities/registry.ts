import {
  CapabilityCategory,
  CapabilityDescriptor,
  CapabilityDescriptorSchema,
} from '@/types/device';

const CAPABILITY_DEFINITIONS: CapabilityDescriptor[] = [
  {
    id: 'nfc',
    name: 'NFC (13.56 MHz)',
    category: 'contactless',
    summary: 'Synthetic ISO 14443A/B and NDEF contactless frame inspection.',
    targetRoute: '/protocol-lab',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Operates strictly on synthetic tag fixtures; no physical card cloning.',
  },
  {
    id: 'rfid-125khz',
    name: '125 kHz RFID',
    category: 'contactless',
    summary: 'Low-frequency ASK/FSK/PSK modulation and synthetic proximity frame timing.',
    targetRoute: '/protocol-lab',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Isolated synthetic targets only; no real access-control replay.',
  },
  {
    id: 'subghz',
    name: 'Sub-GHz Radio',
    category: 'rf',
    summary: 'Synthetic ISM-band waveform visualization and modulation education.',
    targetRoute: '/protocol-lab',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Zero physical RF transmission; purely synthetic signal modeling.',
  },
  {
    id: 'infrared',
    name: 'Infrared (38 kHz)',
    category: 'rf',
    summary: 'Optical pulse-distance encoding and protocol timing diagrams.',
    targetRoute: '/protocol-lab',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Virtual receiver targets only.',
  },
  {
    id: 'ble',
    name: 'Bluetooth LE',
    category: 'rf',
    summary: 'Virtual GATT service table and advertising PDU education.',
    targetRoute: '/protocol-lab',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Simulated local BLE peripherals only.',
  },
  {
    id: 'ibutton',
    name: 'iButton (1-Wire)',
    category: 'wired',
    summary: 'Single-wire reset/presence timing and 64-bit ROM CRC8 verification.',
    targetRoute: '/protocol-lab',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Synthetic Dallas/Cyfral/Metakom virtual keys only.',
  },
  {
    id: 'gpio',
    name: 'GPIO Header',
    category: 'wired',
    summary: 'Configurable digital I/O, UART, SPI, and I2C educational pin bench.',
    targetRoute: '/electronics-lab',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Virtual circuit model with modeled current and voltage limits.',
  },
  {
    id: 'usb',
    name: 'USB Device Sandbox',
    category: 'wired',
    summary: 'Virtual USB descriptor inspection and isolated HID defense exercises.',
    targetRoute: '/devices/zero',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Never injects keystrokes or descriptors into the host OS.',
  },
  {
    id: 'u2f-edu',
    name: 'U2F / FIDO2 Education',
    category: 'system',
    summary: 'Educational challenge-response signing demonstration using ephemeral test keys.',
    targetRoute: '/academy',
    certainty: 'verified-reference',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Ephemeral educational keys only; never handles user credentials.',
  },
  {
    id: 'applications',
    name: 'Virtual Applications',
    category: 'system',
    summary: 'Sandboxed educational applet and utility manifest.',
    targetRoute: '/applications',
    certainty: 'verified-reference',
    phaseAvailability: 'phase-2',
    safetyBoundary: 'Runs inside controlled browser application boundaries.',
  },
  {
    id: 'archive',
    name: 'Virtual Archive',
    category: 'system',
    summary: 'Schema-validated local browser storage for synthetic captures.',
    targetRoute: '/experiments',
    certainty: 'verified-reference',
    phaseAvailability: 'phase-2',
    safetyBoundary: 'Zod-validated IndexedDB artifacts with strict size caps.',
  },
  {
    id: 'linux-desktop',
    name: 'Virtual Linux Desktop',
    category: 'compute',
    summary: 'Controlled handheld window environment for educational security tools.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Browser-simulated environment; does not run real Flipper One OS.',
  },
  {
    id: 'terminal',
    name: 'Controlled Terminal',
    category: 'compute',
    summary: 'Allowlisted POSIX-style command interpreter operating on virtual state.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Never executes arbitrary commands on the user computer.',
  },
  {
    id: 'filesystem',
    name: 'Virtual Filesystem',
    category: 'compute',
    summary: 'Isolated hierarchical POSIX-like filesystem for inspection exercises.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Virtual browser storage only with strict node quotas.',
  },
  {
    id: 'network-management',
    name: 'Synthetic Network Stack',
    category: 'system',
    summary: 'Virtual interface routing, subnetting, and packet visualization.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Isolated synthetic topology; no live network scanning.',
  },
  {
    id: 'wifi-edu',
    name: 'Wi-Fi Education',
    category: 'rf',
    summary: '802.11 management frame theory, channel analysis, and WPA3 defense.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Virtual beacon fixtures only; no live wireless capture or injection.',
  },
  {
    id: 'ethernet',
    name: 'Ethernet Education',
    category: 'wired',
    summary: 'Synthetic Ethernet II framing, VLAN tagging, and link negotiation.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Synthetic virtual link frames only.',
  },
  {
    id: 'bluetooth-dual',
    name: 'Bluetooth Dual-Mode',
    category: 'rf',
    summary: 'Virtual HCI event stream and pairing state machine exploration.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Virtual HCI device list only.',
  },
  {
    id: 'system-monitoring',
    name: 'System Monitoring',
    category: 'system',
    summary: 'Simulated task scheduler and resource utilization concepts.',
    targetRoute: '/network-lab',
    certainty: 'provisional',
    phaseAvailability: 'future-phase',
    safetyBoundary: 'Models virtual laboratory tasks only.',
  },
  {
    id: 'm2-expansion',
    name: 'M.2 Expansion Bay',
    category: 'expansion',
    summary: 'Modular internal expansion slot modeling PCIe/USB/SDIO cards.',
    targetRoute: '/hardware-studio',
    certainty: 'provisional',
    phaseAvailability: 'phase-3',
    safetyBoundary: 'Illustrative expansion architecture pending final hardware specs.',
  },
  {
    id: 'hardware-modules',
    name: 'Hardware Modules',
    category: 'expansion',
    summary: 'Attachable virtual hardware modules and external bus bridges.',
    targetRoute: '/hardware-studio',
    certainty: 'provisional',
    phaseAvailability: 'phase-3',
    safetyBoundary: 'Virtual module descriptors only.',
  },
];

export class CapabilityRegistry {
  private readonly capabilities = new Map<string, CapabilityDescriptor>();

  constructor(initialItems: CapabilityDescriptor[]) {
    for (const item of initialItems) {
      const parsed = CapabilityDescriptorSchema.parse(item);
      this.capabilities.set(parsed.id, parsed);
    }
  }

  public register(descriptor: CapabilityDescriptor): void {
    const parsed = CapabilityDescriptorSchema.parse(descriptor);
    this.capabilities.set(parsed.id, parsed);
  }

  public get(id: string): CapabilityDescriptor | undefined {
    return this.capabilities.get(id);
  }

  public listAll(): CapabilityDescriptor[] {
    return Array.from(this.capabilities.values());
  }

  public listByIds(ids: string[]): CapabilityDescriptor[] {
    return ids
      .map((id) => this.capabilities.get(id))
      .filter((item): item is CapabilityDescriptor => item !== undefined);
  }

  public listByCategory(category: CapabilityCategory): CapabilityDescriptor[] {
    return this.listAll().filter((item) => item.category === category);
  }
}

export const capabilityRegistry = new CapabilityRegistry(CAPABILITY_DEFINITIONS);
