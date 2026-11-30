import { z } from 'zod';

export const UsbDeviceClassSchema = z.enum([
  'CDC_ACM',
  'HID_KEYBOARD_ISOLATED',
  'MSC_CONCEPTUAL',
  'HID_FIDO_EDU',
]);
export type UsbDeviceClass = z.infer<typeof UsbDeviceClassSchema>;

export interface UsbEndpointDescriptor {
  bEndpointAddress: string;
  direction: 'IN' | 'OUT';
  endpointNumber: number;
  transferType: 'Control' | 'Interrupt' | 'Bulk';
  wMaxPacketSize: number;
  bIntervalMs: number;
}

export interface UsbInterfaceDescriptor {
  bInterfaceNumber: number;
  bInterfaceClass: string;
  classLabel: string;
  bInterfaceSubClass: string;
  bInterfaceProtocol: string;
  endpoints: UsbEndpointDescriptor[];
}

export interface UsbDeviceProfile {
  id: string;
  name: string;
  deviceClass: UsbDeviceClass;
  vidHex: string;
  pidHex: string;
  manufacturer: string;
  product: string;
  usbVersion: string;
  maxPowerMa: number;
  summary: string;
  interfaces: UsbInterfaceDescriptor[];
  hidReportDescriptorHex?: string[];
  hidReportExplanation?: Array<{ bytes: string; meaning: string }>;
  synthetic: true;
  educationalOnly: true;
}

/**
 * Strictly fictional / reserved educational USB VIDs (0xCAFE, 0xFEED, 0x1209).
 * Never enumerates real USB hardware or injects HID events into the host OS.
 */
export const SYNTHETIC_USB_DEVICES: readonly UsbDeviceProfile[] = [
  {
    id: 'usb-cdc-serial',
    name: 'Virtual USB CDC-ACM Serial Bridge',
    deviceClass: 'CDC_ACM',
    vidHex: '0xCAFE',
    pidHex: '0x4001',
    manufacturer: 'Flipper Lab Synthetic',
    product: 'Edu Virtual COM Port',
    usbVersion: '2.0 Full-Speed (12 Mbps)',
    maxPowerMa: 100,
    summary:
      'Models Communication Device Class (0x02) with Interrupt IN notification endpoint and Bulk IN/OUT data pipes.',
    interfaces: [
      {
        bInterfaceNumber: 0,
        bInterfaceClass: '0x02',
        classLabel: 'CDC Communications Control',
        bInterfaceSubClass: '0x02 (ACM)',
        bInterfaceProtocol: '0x01 (AT Commands)',
        endpoints: [
          {
            bEndpointAddress: '0x82',
            direction: 'IN',
            endpointNumber: 2,
            transferType: 'Interrupt',
            wMaxPacketSize: 8,
            bIntervalMs: 16,
          },
        ],
      },
      {
        bInterfaceNumber: 1,
        bInterfaceClass: '0x0A',
        classLabel: 'CDC Data Interface',
        bInterfaceSubClass: '0x00',
        bInterfaceProtocol: '0x00',
        endpoints: [
          {
            bEndpointAddress: '0x81',
            direction: 'IN',
            endpointNumber: 1,
            transferType: 'Bulk',
            wMaxPacketSize: 64,
            bIntervalMs: 0,
          },
          {
            bEndpointAddress: '0x01',
            direction: 'OUT',
            endpointNumber: 1,
            transferType: 'Bulk',
            wMaxPacketSize: 64,
            bIntervalMs: 0,
          },
        ],
      },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'usb-hid-isolated',
    name: 'Isolated HID Keyboard Lab Model',
    deviceClass: 'HID_KEYBOARD_ISOLATED',
    vidHex: '0xFEED',
    pidHex: '0x0007',
    manufacturer: 'Flipper Lab Synthetic',
    product: 'Sandboxed HID Descriptor Study',
    usbVersion: '2.0 Full-Speed (12 Mbps)',
    maxPowerMa: 50,
    summary:
      'Teaches USB HID boot-keyboard descriptor parsing (Class 0x03) and 8-byte input report layout inside a browser sandbox.',
    interfaces: [
      {
        bInterfaceNumber: 0,
        bInterfaceClass: '0x03',
        classLabel: 'Human Interface Device (HID)',
        bInterfaceSubClass: '0x01 (Boot Interface)',
        bInterfaceProtocol: '0x01 (Keyboard)',
        endpoints: [
          {
            bEndpointAddress: '0x81',
            direction: 'IN',
            endpointNumber: 1,
            transferType: 'Interrupt',
            wMaxPacketSize: 8,
            bIntervalMs: 10,
          },
        ],
      },
    ],
    hidReportDescriptorHex: ['05 01', '09 06', 'A1 01', '05 07', '19 E0', '29 E7', '95 08', '81 02', '95 06', '75 08', '81 00', 'C0'],
    hidReportExplanation: [
      { bytes: '05 01 / 09 06', meaning: 'Usage Page (Generic Desktop), Usage (Keyboard)' },
      { bytes: 'A1 01', meaning: 'Collection (Application)' },
      { bytes: '05 07 / 19 E0 / 29 E7', meaning: 'Keyboard Modifier Bits (Left Ctrl .. Right GUI)' },
      { bytes: '95 08 / 81 02', meaning: '8 modifier bits, Data Variable Absolute' },
      { bytes: '95 06 / 75 08 / 81 00', meaning: '6 keycode bytes (up to 6 simultaneous HID usages)' },
      { bytes: 'C0', meaning: 'End Collection' },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'usb-msc-concept',
    name: 'Synthetic USB Mass Storage Model',
    deviceClass: 'MSC_CONCEPTUAL',
    vidHex: '0x1209',
    pidHex: '0x0001',
    manufacturer: 'Flipper Lab Synthetic',
    product: 'Conceptual Bulk-Only Storage',
    usbVersion: '2.0 High/Full-Speed Model',
    maxPowerMa: 200,
    summary:
      'Illustrates USB Mass Storage Class (0x08) Bulk-Only Transport (BOT) with Bulk IN and Bulk OUT endpoints.',
    interfaces: [
      {
        bInterfaceNumber: 0,
        bInterfaceClass: '0x08',
        classLabel: 'Mass Storage (MSC)',
        bInterfaceSubClass: '0x06 (SCSI Transparent)',
        bInterfaceProtocol: '0x50 (Bulk-Only Transport)',
        endpoints: [
          {
            bEndpointAddress: '0x83',
            direction: 'IN',
            endpointNumber: 3,
            transferType: 'Bulk',
            wMaxPacketSize: 64,
            bIntervalMs: 0,
          },
          {
            bEndpointAddress: '0x03',
            direction: 'OUT',
            endpointNumber: 3,
            transferType: 'Bulk',
            wMaxPacketSize: 64,
            bIntervalMs: 0,
          },
        ],
      },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'usb-fido-edu',
    name: 'Conceptual FIDO / U2F HID Token',
    deviceClass: 'HID_FIDO_EDU',
    vidHex: '0xCAFE',
    pidHex: '0xF1D0',
    manufacturer: 'Flipper Lab Synthetic',
    product: 'Educational FIDO HID Frame',
    usbVersion: '2.0 Full-Speed (12 Mbps)',
    maxPowerMa: 60,
    summary:
      'Demonstrates bidirectional HID Interrupt IN + OUT endpoints (64-byte packets) used by security keys.',
    interfaces: [
      {
        bInterfaceNumber: 0,
        bInterfaceClass: '0x03',
        classLabel: 'HID FIDO Alliance Usage (0xF1D0)',
        bInterfaceSubClass: '0x00 (No Boot)',
        bInterfaceProtocol: '0x00 (Vendor Report)',
        endpoints: [
          {
            bEndpointAddress: '0x81',
            direction: 'IN',
            endpointNumber: 1,
            transferType: 'Interrupt',
            wMaxPacketSize: 64,
            bIntervalMs: 5,
          },
          {
            bEndpointAddress: '0x01',
            direction: 'OUT',
            endpointNumber: 1,
            transferType: 'Interrupt',
            wMaxPacketSize: 64,
            bIntervalMs: 5,
          },
        ],
      },
    ],
    synthetic: true,
    educationalOnly: true,
  },
];

export type UsbEnumerationStage =
  | 'DETACHED'
  | 'ATTACHED'
  | 'RESET'
  | 'GET_DEVICE_DESC'
  | 'SET_ADDRESS'
  | 'GET_CONFIG_DESC'
  | 'CONFIGURED';

export const USB_ENUMERATION_STAGES: ReadonlyArray<{
  stage: UsbEnumerationStage;
  title: string;
  packetNote: string;
}> = [
  { stage: 'ATTACHED', title: '1. Physical Attach', packetNote: 'D+ pull-up signals Full-Speed device presence.' },
  { stage: 'RESET', title: '2. Bus Reset', packetNote: 'Host holds SE0 reset; device enters Default State (Addr 0).' },
  { stage: 'GET_DEVICE_DESC', title: '3. GET_DESCRIPTOR (Device)', packetNote: 'Control EP0 reads bDeviceClass, idVendor, idProduct, bMaxPacketSize0.' },
  { stage: 'SET_ADDRESS', title: '4. SET_ADDRESS', packetNote: 'Host assigns unique bus address (e.g., Addr 0x04).' },
  { stage: 'GET_CONFIG_DESC', title: '5. GET_DESCRIPTOR (Config/IF/EP)', packetNote: 'Host parses configuration, interface classes, and endpoint descriptors.' },
  { stage: 'CONFIGURED', title: '6. SET_CONFIGURATION (Configured)', packetNote: 'Class driver bound; Interrupt/Bulk endpoints active inside sandbox.' },
];

export interface SyntheticHidReport {
  modifierHex: string;
  modifierLabel: string;
  keycodeHex: string;
  keyLabel: string;
  reportBytesHex: string[];
  sandboxOnly: true;
}

export const SYNTHETIC_HID_KEY_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  usageHex: string;
}> = [
  { id: 'key-a', label: 'Key "A" (Usage 0x04)', usageHex: '0x04' },
  { id: 'key-l', label: 'Key "L" (Usage 0x0F)', usageHex: '0x0F' },
  { id: 'key-enter', label: 'Key "ENTER" (Usage 0x28)', usageHex: '0x28' },
  { id: 'key-space', label: 'Key "SPACE" (Usage 0x2C)', usageHex: '0x2C' },
];

export function buildSyntheticHidReport(
  modifierMask: number,
  usageHex: string,
): SyntheticHidReport {
  const safeMod = modifierMask & 0xff;
  const usageByte = Number.parseInt(usageHex.replace(/^0x/i, ''), 16) & 0xff;
  const modLabels: string[] = [];
  if (safeMod & 0x01) modLabels.push('L-Ctrl');
  if (safeMod & 0x02) modLabels.push('L-Shift');
  if (safeMod & 0x04) modLabels.push('L-Alt');
  if (safeMod & 0x08) modLabels.push('L-GUI');

  const modHex = safeMod.toString(16).toUpperCase().padStart(2, '0');
  const keyHex = usageByte.toString(16).toUpperCase().padStart(2, '0');
  const keyPreset = SYNTHETIC_HID_KEY_PRESETS.find(
    (p) => p.usageHex.toUpperCase() === `0X${keyHex}`,
  );

  return {
    modifierHex: `0x${modHex}`,
    modifierLabel: modLabels.length > 0 ? modLabels.join(' + ') : 'None',
    keycodeHex: `0x${keyHex}`,
    keyLabel: keyPreset?.label ?? `HID Usage 0x${keyHex}`,
    reportBytesHex: [modHex, '00', keyHex, '00', '00', '00', '00', '00'],
    sandboxOnly: true,
  };
}
