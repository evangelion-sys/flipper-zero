export interface SyntheticWifiAp {
  id: string;
  ssid: string;
  bssid: string;
  band: '2.4 GHz' | '5 GHz';
  channel: number;
  security: 'WPA2-PSK (Lab)' | 'WPA3-SAE (Lab)' | 'Open (Guest Lab)';
  rssiDbm: number;
  beaconIntervalMs: number;
  channelWidthMhz: 20 | 40 | 80;
  educationalNote: string;
}

export interface WifiAssociationTimelineStep {
  step: number;
  phase: 'Probe' | 'Auth' | 'Assoc' | '4-Way Handshake' | 'Connected';
  detail: string;
}

export interface WifiLabSnapshot {
  accessPoints: SyntheticWifiAp[];
  selectedApId: string;
  connectedApId: string | null;
  associationTimeline: WifiAssociationTimelineStep[];
  interferenceScore: number;
  educationalBoundary: string;
}

const DEFAULT_APS: readonly SyntheticWifiAp[] = [
  {
    id: 'ap-lab-campus',
    ssid: 'FLIPPER-EDU-LAB',
    bssid: '02:aa:bb:10:01:01',
    band: '2.4 GHz',
    channel: 1,
    security: 'WPA2-PSK (Lab)',
    rssiDbm: -44,
    beaconIntervalMs: 100,
    channelWidthMhz: 20,
    educationalNote: 'Clean non-overlapping 2.4 GHz channel 1 teaching AP.',
  },
  {
    id: 'ap-lab-neighbor',
    ssid: 'OVERLAP-CH3-DEMO',
    bssid: '02:aa:bb:10:03:02',
    band: '2.4 GHz',
    channel: 3,
    security: 'WPA2-PSK (Lab)',
    rssiDbm: -59,
    beaconIntervalMs: 100,
    channelWidthMhz: 20,
    educationalNote: 'Demonstrates adjacent-channel overlap against channels 1 and 6.',
  },
  {
    id: 'ap-lab-5ghz',
    ssid: 'FLIPPER-5G-FAST',
    bssid: '02:aa:bb:50:36:01',
    band: '5 GHz',
    channel: 36,
    security: 'WPA3-SAE (Lab)',
    rssiDbm: -51,
    beaconIntervalMs: 100,
    channelWidthMhz: 80,
    educationalNote: '5 GHz UNII-1 wide 80 MHz synthetic teaching AP.',
  },
  {
    id: 'ap-lab-guest',
    ssid: 'GUEST-OPEN-SANDBOX',
    bssid: '02:aa:bb:24:11:09',
    band: '2.4 GHz',
    channel: 11,
    security: 'Open (Guest Lab)',
    rssiDbm: -66,
    beaconIntervalMs: 100,
    channelWidthMhz: 20,
    educationalNote: 'Illustrates unencrypted cleartext management & capture risks safely.',
  },
];

export class WifiLabEngine {
  private accessPoints: SyntheticWifiAp[] = [];
  private selectedApId = 'ap-lab-campus';
  private connectedApId: string | null = null;
  private timeline: WifiAssociationTimelineStep[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.accessPoints = DEFAULT_APS.map((a) => ({ ...a }));
    this.selectedApId = 'ap-lab-campus';
    this.connectedApId = null;
    this.timeline = [];
  }

  public selectAp(apId: string): void {
    if (this.accessPoints.some((a) => a.id === apId)) {
      this.selectedApId = apId;
    }
  }

  public configureAp(
    apId: string,
    patch: Partial<Pick<SyntheticWifiAp, 'ssid' | 'channel' | 'security'>>,
  ): { ok: boolean; ap?: SyntheticWifiAp; error?: string } {
    const ap = this.accessPoints.find((a) => a.id === apId);
    if (!ap) return { ok: false, error: 'AP not found.' };
    if (patch.ssid !== undefined) {
      const clean = patch.ssid.trim();
      if (!clean || clean.length > 32) {
        return { ok: false, error: 'SSID must be between 1 and 32 characters.' };
      }
      ap.ssid = clean;
    }
    if (patch.channel !== undefined) {
      ap.channel = patch.channel;
      ap.band = patch.channel > 14 ? '5 GHz' : '2.4 GHz';
    }
    if (patch.security !== undefined) {
      ap.security = patch.security;
    }
    return { ok: true, ap: { ...ap } };
  }

  public connectClient(apId: string): { ok: boolean; ap?: SyntheticWifiAp; error?: string } {
    const ap = this.accessPoints.find((a) => a.id === apId);
    if (!ap) return { ok: false, error: 'Selected AP not found.' };

    this.selectedApId = ap.id;
    this.connectedApId = ap.id;
    const isEncrypted = ap.security !== 'Open (Guest Lab)';
    this.timeline = [
      { step: 1, phase: 'Probe', detail: `802.11 Probe Request/Response with ${ap.ssid} (Ch ${ap.channel})` },
      { step: 2, phase: 'Auth', detail: `Open System 802.11 Authentication frame exchanged (${ap.bssid})` },
      { step: 3, phase: 'Assoc', detail: `Association accepted (AID 0x0001, ${ap.channelWidthMhz} MHz)` },
      isEncrypted
        ? { step: 4, phase: '4-Way Handshake', detail: `Simulated ${ap.security} key derivation (no real keys)` }
        : { step: 4, phase: '4-Way Handshake', detail: 'Skipped — Open SSID carries no link-layer encryption' },
      { step: 5, phase: 'Connected', detail: `Virtual wlan0 associated with ${ap.ssid} at ${ap.rssiDbm} dBm` },
    ];
    return { ok: true, ap: { ...ap } };
  }

  public disconnectClient(): void {
    this.connectedApId = null;
    this.timeline = [];
  }

  public computeInterferenceScore(): number {
    const selected = this.accessPoints.find((a) => a.id === this.selectedApId);
    if (!selected || selected.band === '5 GHz') return 12;

    let overlapCount = 0;
    for (const other of this.accessPoints) {
      if (other.id === selected.id || other.band !== '2.4 GHz') continue;
      if (Math.abs(other.channel - selected.channel) < 5) {
        overlapCount += 1;
      }
    }
    return Math.min(95, 18 + overlapCount * 32);
  }

  public getSnapshot(): WifiLabSnapshot {
    return {
      accessPoints: this.accessPoints.map((a) => ({ ...a })),
      selectedApId: this.selectedApId,
      connectedApId: this.connectedApId,
      associationTimeline: [...this.timeline],
      interferenceScore: this.computeInterferenceScore(),
      educationalBoundary:
        'Educational Isolation: Models synthetic 802.11 channels, beacons, and association handshakes only. Does NOT scan nearby Wi-Fi networks, capture live traffic, or perform deauthentication/cracking.',
    };
  }

  public importSnapshot(snapshot: Pick<WifiLabSnapshot, 'accessPoints' | 'selectedApId' | 'connectedApId' | 'associationTimeline'>): void {
    this.accessPoints = snapshot.accessPoints.map((a) => ({ ...a }));
    this.selectedApId = snapshot.selectedApId;
    this.connectedApId = snapshot.connectedApId;
    this.timeline = snapshot.associationTimeline.map((t) => ({ ...t }));
  }
}
