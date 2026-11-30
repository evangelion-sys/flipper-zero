'use client';

import { create } from 'zustand';
import { z } from 'zod';
import {
  readPersistedJson,
  writePersistedJson,
} from '@/core/storage/localPersistence';
import { useFilesystemStore } from '@/stores/useFilesystemStore';
import {
  DEFAULT_VIRTUAL_OS_SETTINGS,
  VirtualOSKernel,
} from '@/core/virtual-os/core/VirtualOSKernel';
import {
  VirtualOSSettingsSchema,
  type VirtualOSAppId,
  type VirtualOSSettings,
  type VirtualServiceName,
  type VirtualUserName,
} from '@/core/virtual-os/core/types';
import {
  SavedNetworkTopologySchema,
  type DnsRecord,
  type NetworkNodeKind,
  type PingResult,
  type SampleTopologyId,
  type SavedNetworkTopology,
  type TracerouteResult,
  type VirtualFirewallRule,
  type VirtualRouteEntry,
} from '@/core/virtual-os/networking/NetworkTypes';
import type { SyntheticWifiAp } from '@/core/virtual-os/wireless/WifiLabEngine';

export const VIRTUAL_OS_STORAGE_KEY = 'flipper_lab_virtual_os_v1';

const VirtualOSPersistedSchema = z.object({
  version: z.literal(1),
  settings: VirtualOSSettingsSchema,
  savedTopologies: z.array(SavedNetworkTopologySchema),
});

type VirtualOSPersistedState = z.infer<typeof VirtualOSPersistedSchema>;

const DEFAULT_PERSISTED: VirtualOSPersistedState = {
  version: 1,
  settings: DEFAULT_VIRTUAL_OS_SETTINGS,
  savedTopologies: [],
};

let sharedKernel: VirtualOSKernel | null = null;

export function getSharedVirtualOSKernel(): VirtualOSKernel {
  if (!sharedKernel) {
    sharedKernel = new VirtualOSKernel({
      vfsBridge: {
        readNodes: () => useFilesystemStore.getState().nodes,
        writeNodes: (nodes) => {
          useFilesystemStore.getState().replaceNodes(nodes);
        },
      },
    });
  }
  return sharedKernel;
}

export function resetSharedVirtualOSKernelForTests(): void {
  sharedKernel = null;
}

export type VirtualOSWorkspaceTab =
  | 'desktop'
  | 'network-studio'
  | 'wireless'
  | 'academy';

export interface VirtualOSStoreState {
  revision: number;
  hydrated: boolean;
  workspaceTab: VirtualOSWorkspaceTab;
  launcherOpen: boolean;
  notificationsOpen: boolean;
  selectedNodeId: string;
  mobileActiveAppId: VirtualOSAppId;
  savedTopologies: SavedNetworkTopology[];

  hydrateVirtualOS: () => void;
  setWorkspaceTab: (tab: VirtualOSWorkspaceTab) => void;
  setLauncherOpen: (open: boolean) => void;
  setNotificationsOpen: (open: boolean) => void;
  setSelectedNodeId: (nodeId: string) => void;
  setMobileActiveAppId: (appId: VirtualOSAppId) => void;

  // Desktop & Window Manager
  openApp: (appId: VirtualOSAppId) => { ok: boolean; error?: string };
  closeWindow: (windowId: string) => void;
  focusWindow: (windowId: string) => void;
  minimizeWindow: (windowId: string) => void;
  toggleMaximizeWindow: (windowId: string) => void;
  restoreOrToggleWindow: (windowId: string) => void;
  moveWindow: (windowId: string, x: number, y: number) => void;
  resizeWindow: (windowId: string, width: number, height: number) => void;
  markNotificationsRead: () => void;

  // Terminal & Filesystem
  executeCommand: (raw: string) => void;
  writePosixFile: (path: string, content: string) => { ok: boolean; error?: string };
  createPosixDir: (path: string) => { ok: boolean; error?: string };
  deletePosixEntry: (path: string) => { ok: boolean; error?: string };
  chmodPosixEntry: (path: string, mode: string) => { ok: boolean; error?: string };
  setActiveUser: (user: VirtualUserName) => void;

  // Processes, Services, Packages, Telemetry, Settings
  stopProcess: (pid: number) => { ok: boolean; error?: string };
  controlService: (
    name: VirtualServiceName,
    action: 'start' | 'stop' | 'restart',
  ) => { ok: boolean; error?: string };
  installPackage: (name: string) => { ok: boolean; message: string };
  removePackage: (name: string) => { ok: boolean; message: string };
  updatePackageIndex: () => void;
  sampleTelemetry: () => void;
  updateSettings: (patch: Partial<VirtualOSSettings>) => void;

  // Network Studio & Packets
  loadSampleTopology: (id: SampleTopologyId) => void;
  addNetworkNode: (kind: NetworkNodeKind, label?: string) => void;
  removeNetworkNode: (nodeId: string) => { ok: boolean; error?: string };
  moveNetworkNode: (nodeId: string, x: number, y: number) => void;
  connectNetworkNodes: (
    nodeAId: string,
    ifaceAName: string,
    nodeBId: string,
    ifaceBName: string,
  ) => { ok: boolean; error?: string };
  disconnectNetworkLink: (linkId: string) => void;
  configureNetworkInterface: (
    nodeId: string,
    ifaceName: string,
    patch: { ipCidr?: string; gateway?: string; up?: boolean; dhcpEnabled?: boolean },
  ) => { ok: boolean; error?: string };
  addNetworkRoute: (
    nodeId: string,
    route: Omit<VirtualRouteEntry, 'id'>,
  ) => { ok: boolean; error?: string };
  removeNetworkRoute: (nodeId: string, routeId: string) => void;
  addFirewallRule: (
    nodeId: string,
    rule: Omit<VirtualFirewallRule, 'id'>,
  ) => { ok: boolean; error?: string };
  toggleFirewallRule: (nodeId: string, ruleId: string) => void;
  removeFirewallRule: (nodeId: string, ruleId: string) => void;
  addDnsRecord: (
    nodeId: string,
    record: Omit<DnsRecord, 'id'>,
  ) => { ok: boolean; error?: string };
  removeDnsRecord: (nodeId: string, recordId: string) => void;
  requestDhcpLease: (
    nodeId: string,
    ifaceName: string,
  ) => { ok: boolean; assignedIp?: string; error?: string };
  resolveDnsQuery: (
    hostname: string,
    recordType?: 'A' | 'AAAA',
  ) => { ok: boolean; value?: string; error?: string };
  runPing: (target: string) => PingResult;
  runTraceroute: (target: string) => TracerouteResult;
  sendProbe: (
    srcNodeId: string,
    dstNodeId: string,
    protocol: 'TCP' | 'UDP' | 'IPv6',
  ) => { ok: boolean; message: string };
  clearPackets: () => void;
  saveCustomTopology: (name: string) => void;
  loadSavedTopology: (id: string) => void;
  deleteSavedTopology: (id: string) => void;

  // Wi-Fi Lab
  selectWifiAp: (apId: string) => void;
  connectWifiAp: (apId: string) => { ok: boolean; error?: string };
  disconnectWifi: () => void;
  configureWifiAp: (
    apId: string,
    patch: Partial<Pick<SyntheticWifiAp, 'ssid' | 'channel' | 'security'>>,
  ) => { ok: boolean; error?: string };

  resetVirtualOS: () => void;
}

function persistState(kernel: VirtualOSKernel, savedTopologies: SavedNetworkTopology[]): void {
  writePersistedJson(VIRTUAL_OS_STORAGE_KEY, VirtualOSPersistedSchema, {
    version: 1,
    settings: kernel.getSettings(),
    savedTopologies,
  });
}

export const useVirtualOSStore = create<VirtualOSStoreState>((set, get) => {
  const bump = () => set((s) => ({ revision: s.revision + 1 }));

  return {
    revision: 0,
    hydrated: false,
    workspaceTab: 'desktop',
    launcherOpen: false,
    notificationsOpen: false,
    selectedNodeId: 'node-flipper-one',
    mobileActiveAppId: 'terminal',
    savedTopologies: [],

    hydrateVirtualOS: () => {
      useFilesystemStore.getState().hydrateFromStorage();
      const loaded = readPersistedJson(
        VIRTUAL_OS_STORAGE_KEY,
        VirtualOSPersistedSchema,
        DEFAULT_PERSISTED,
      );
      const kernel = getSharedVirtualOSKernel();
      kernel.updateSettings(loaded.settings);
      if (kernel.windows.getState().windows.length === 0) {
        kernel.openApp('terminal');
      }
      set({
        hydrated: true,
        savedTopologies: loaded.savedTopologies,
        revision: get().revision + 1,
      });
    },

    setWorkspaceTab: (workspaceTab) => set({ workspaceTab }),
    setLauncherOpen: (launcherOpen) => set({ launcherOpen }),
    setNotificationsOpen: (notificationsOpen) => set({ notificationsOpen }),
    setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
    setMobileActiveAppId: (mobileActiveAppId) => set({ mobileActiveAppId }),

    openApp: (appId) => {
      const res = getSharedVirtualOSKernel().openApp(appId);
      set({ launcherOpen: false, mobileActiveAppId: appId });
      bump();
      return { ok: res.ok, error: res.error };
    },
    closeWindow: (windowId) => {
      getSharedVirtualOSKernel().closeWindow(windowId);
      bump();
    },
    focusWindow: (windowId) => {
      getSharedVirtualOSKernel().focusWindow(windowId);
      bump();
    },
    minimizeWindow: (windowId) => {
      getSharedVirtualOSKernel().windows.minimizeWindow(windowId);
      bump();
    },
    toggleMaximizeWindow: (windowId) => {
      getSharedVirtualOSKernel().windows.toggleMaximizeWindow(windowId);
      bump();
    },
    restoreOrToggleWindow: (windowId) => {
      getSharedVirtualOSKernel().windows.restoreOrToggleWindow(windowId);
      bump();
    },
    moveWindow: (windowId, x, y) => {
      getSharedVirtualOSKernel().windows.moveWindow(windowId, x, y);
      bump();
    },
    resizeWindow: (windowId, width, height) => {
      getSharedVirtualOSKernel().windows.resizeWindow(windowId, width, height);
      bump();
    },
    markNotificationsRead: () => {
      getSharedVirtualOSKernel().markNotificationsRead();
      bump();
    },

    executeCommand: (raw) => {
      getSharedVirtualOSKernel().executeShellCommand(raw);
      bump();
    },
    writePosixFile: (path, content) => {
      const k = getSharedVirtualOSKernel();
      const res = k.fs.writeFile(path, content, k.getActiveUser(), false);
      if (res.ok) k.notifyFileChange(path, 'updated');
      bump();
      return { ok: res.ok, error: res.error };
    },
    createPosixDir: (path) => {
      const k = getSharedVirtualOSKernel();
      const res = k.fs.createDirectory(path, k.getActiveUser());
      if (res.ok) k.notifyFileChange(path, 'created');
      bump();
      return { ok: res.ok, error: res.error };
    },
    deletePosixEntry: (path) => {
      const k = getSharedVirtualOSKernel();
      const res = k.fs.deleteEntry(path, k.getActiveUser());
      if (res.ok) k.notifyFileChange(path, 'deleted');
      bump();
      return { ok: res.ok, error: res.error };
    },
    chmodPosixEntry: (path, mode) => {
      const k = getSharedVirtualOSKernel();
      const res = k.fs.chmod(path, mode, k.getActiveUser());
      if (res.ok) k.notifyFileChange(path, 'chmod');
      bump();
      return { ok: res.ok, error: res.error };
    },
    setActiveUser: (user) => {
      getSharedVirtualOSKernel().setActiveUser(user);
      bump();
    },

    stopProcess: (pid) => {
      const res = getSharedVirtualOSKernel().stopProcess(pid);
      bump();
      return { ok: res.ok, error: res.error };
    },
    controlService: (name, action) => {
      const res = getSharedVirtualOSKernel().controlService(name, action);
      bump();
      return { ok: res.ok, error: res.error };
    },
    installPackage: (name) => {
      const res = getSharedVirtualOSKernel().packages.installPackage(name);
      bump();
      return { ok: res.ok, message: res.message };
    },
    removePackage: (name) => {
      const res = getSharedVirtualOSKernel().packages.removePackage(name);
      bump();
      return { ok: res.ok, message: res.message };
    },
    updatePackageIndex: () => {
      getSharedVirtualOSKernel().pushNotification(
        'APT Catalog Refreshed',
        'Synchronized synthetic FlipperLab-SimOS repository index.',
        'info',
      );
      bump();
    },
    sampleTelemetry: () => {
      getSharedVirtualOSKernel().sampleTelemetry();
      bump();
    },
    updateSettings: (patch) => {
      const k = getSharedVirtualOSKernel();
      k.updateSettings(patch);
      persistState(k, get().savedTopologies);
      bump();
    },

    loadSampleTopology: (id) => {
      getSharedVirtualOSKernel().loadTopology(id);
      set({ selectedNodeId: 'node-flipper-one' });
      bump();
    },
    addNetworkNode: (kind, label) => {
      const node = getSharedVirtualOSKernel().network.addNode(kind, label);
      set({ selectedNodeId: node.id });
      bump();
    },
    removeNetworkNode: (nodeId) => {
      const res = getSharedVirtualOSKernel().network.removeNode(nodeId);
      if (get().selectedNodeId === nodeId) {
        set({ selectedNodeId: 'node-flipper-one' });
      }
      bump();
      return res;
    },
    moveNetworkNode: (nodeId, x, y) => {
      getSharedVirtualOSKernel().network.moveNode(nodeId, x, y);
      bump();
    },
    connectNetworkNodes: (a, ia, b, ib) => {
      const res = getSharedVirtualOSKernel().network.connectNodes(a, ia, b, ib);
      bump();
      return { ok: res.ok, error: res.error };
    },
    disconnectNetworkLink: (linkId) => {
      getSharedVirtualOSKernel().network.disconnectLink(linkId);
      bump();
    },
    configureNetworkInterface: (nodeId, ifaceName, patch) => {
      const k = getSharedVirtualOSKernel();
      const res = k.network.configureInterface(nodeId, ifaceName, patch);
      if (res.ok && res.interface) {
        k.emitKernelEvent('net:interface-changed', {
          sessionId: 'virtual-os',
          deviceId: 'flipper-one',
          nodeId,
          interfaceName: ifaceName,
          ipCidr: `${res.interface.ipAddress}/${res.interface.prefixLength}`,
          up: res.interface.up,
        });
      }
      bump();
      return { ok: res.ok, error: res.error };
    },
    addNetworkRoute: (nodeId, route) => {
      const res = getSharedVirtualOSKernel().network.addRoute(nodeId, route);
      bump();
      return { ok: res.ok, error: res.error };
    },
    removeNetworkRoute: (nodeId, routeId) => {
      getSharedVirtualOSKernel().network.removeRoute(nodeId, routeId);
      bump();
    },
    addFirewallRule: (nodeId, rule) => {
      const res = getSharedVirtualOSKernel().network.addFirewallRule(nodeId, rule);
      bump();
      return { ok: res.ok, error: res.error };
    },
    toggleFirewallRule: (nodeId, ruleId) => {
      getSharedVirtualOSKernel().network.toggleFirewallRule(nodeId, ruleId);
      bump();
    },
    removeFirewallRule: (nodeId, ruleId) => {
      getSharedVirtualOSKernel().network.removeFirewallRule(nodeId, ruleId);
      bump();
    },
    addDnsRecord: (nodeId, record) => {
      const res = getSharedVirtualOSKernel().network.addDnsRecord(nodeId, record);
      bump();
      return { ok: res.ok, error: res.error };
    },
    removeDnsRecord: (nodeId, recordId) => {
      getSharedVirtualOSKernel().network.removeDnsRecord(nodeId, recordId);
      bump();
    },
    requestDhcpLease: (nodeId, ifaceName) => {
      const k = getSharedVirtualOSKernel();
      const res = k.network.requestDhcpLease(nodeId, ifaceName);
      if (res.ok && res.assignedIp) {
        k.emitKernelEvent('net:interface-changed', {
          sessionId: 'virtual-os',
          deviceId: 'flipper-one',
          nodeId,
          interfaceName: ifaceName,
          ipCidr: res.assignedIp,
          up: true,
        });
      }
      bump();
      return { ok: res.ok, assignedIp: res.assignedIp, error: res.error };
    },
    resolveDnsQuery: (hostname, recordType) => {
      const res = getSharedVirtualOSKernel().network.resolveDns(hostname, recordType);
      bump();
      return { ok: res.ok, value: res.value, error: res.error };
    },
    runPing: (target) => {
      const k = getSharedVirtualOSKernel();
      const res = k.network.ping('node-flipper-one', target, 3);
      const pkt = k.network.listPackets()[0];
      if (pkt) {
        k.emitKernelEvent('net:packet-generated', {
          sessionId: 'virtual-os',
          deviceId: 'flipper-one',
          packetId: pkt.id,
          protocol: pkt.protocol,
          srcIp: pkt.srcIp,
          dstIp: pkt.dstIp,
          synthetic: true,
        });
        k.emitKernelEvent('net:packet-delivered', {
          sessionId: 'virtual-os',
          deviceId: 'flipper-one',
          packetId: pkt.id,
          protocol: pkt.protocol,
          status: pkt.deliveryStatus,
          latencyMs: res.avgLatencyMs ?? 0,
        });
      }
      bump();
      return res;
    },
    runTraceroute: (target) => {
      const res = getSharedVirtualOSKernel().network.traceroute('node-flipper-one', target);
      bump();
      return res;
    },
    sendProbe: (srcNodeId, dstNodeId, protocol) => {
      const k = getSharedVirtualOSKernel();
      const res = k.network.sendSyntheticProbe(srcNodeId, dstNodeId, protocol);
      k.emitKernelEvent('net:packet-generated', {
        sessionId: 'virtual-os',
        deviceId: 'flipper-one',
        packetId: res.packet.id,
        protocol: res.packet.protocol,
        srcIp: res.packet.srcIp,
        dstIp: res.packet.dstIp,
        synthetic: true,
      });
      k.emitKernelEvent('net:packet-delivered', {
        sessionId: 'virtual-os',
        deviceId: 'flipper-one',
        packetId: res.packet.id,
        protocol: res.packet.protocol,
        status: res.packet.deliveryStatus,
        latencyMs: 2,
      });
      bump();
      return { ok: res.ok, message: res.message };
    },
    clearPackets: () => {
      getSharedVirtualOSKernel().network.clearPackets();
      bump();
    },
    saveCustomTopology: (name) => {
      const k = getSharedVirtualOSKernel();
      const exported = k.network.exportTopology(name);
      const next = [exported, ...get().savedTopologies].slice(0, 12);
      persistState(k, next);
      set({ savedTopologies: next });
    },
    loadSavedTopology: (id) => {
      const found = get().savedTopologies.find((t) => t.id === id);
      if (!found) return;
      getSharedVirtualOSKernel().network.importTopology(found);
      set({ selectedNodeId: 'node-flipper-one' });
      bump();
    },
    deleteSavedTopology: (id) => {
      const k = getSharedVirtualOSKernel();
      const next = get().savedTopologies.filter((t) => t.id !== id);
      persistState(k, next);
      set({ savedTopologies: next });
    },

    selectWifiAp: (apId) => {
      getSharedVirtualOSKernel().wifi.selectAp(apId);
      bump();
    },
    connectWifiAp: (apId) => {
      const k = getSharedVirtualOSKernel();
      const res = k.wifi.connectClient(apId);
      if (res.ok && res.ap) {
        k.emitKernelEvent('net:connection-changed', {
          sessionId: 'virtual-os',
          deviceId: 'flipper-one',
          kind: 'wifi',
          summary: `Connected wlan0 to ${res.ap.ssid} (Ch ${res.ap.channel})`,
          connected: true,
        });
      }
      bump();
      return { ok: res.ok, error: res.error };
    },
    disconnectWifi: () => {
      const k = getSharedVirtualOSKernel();
      k.wifi.disconnectClient();
      k.emitKernelEvent('net:connection-changed', {
        sessionId: 'virtual-os',
        deviceId: 'flipper-one',
        kind: 'wifi',
        summary: 'Disconnected wlan0',
        connected: false,
      });
      bump();
    },
    configureWifiAp: (apId, patch) => {
      const res = getSharedVirtualOSKernel().wifi.configureAp(apId, patch);
      bump();
      return { ok: res.ok, error: res.error };
    },

    resetVirtualOS: () => {
      const k = getSharedVirtualOSKernel();
      k.resetAll();
      k.updateSettings(DEFAULT_VIRTUAL_OS_SETTINGS);
      k.openApp('terminal');
      persistState(k, get().savedTopologies);
      set({ selectedNodeId: 'node-flipper-one' });
      bump();
    },
  };
});
