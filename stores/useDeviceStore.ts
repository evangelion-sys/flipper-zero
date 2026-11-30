'use client';

import { create } from 'zustand';
import { DeviceId } from '@/types/device';

export interface DeviceStoreState {
  selectedDeviceId: DeviceId;
  inspectedCapabilityId: string | null;
  setSelectedDeviceId: (id: DeviceId) => void;
  setInspectedCapabilityId: (id: string | null) => void;
}

export const useDeviceStore = create<DeviceStoreState>((set) => ({
  selectedDeviceId: 'flipper-zero',
  inspectedCapabilityId: null,
  setSelectedDeviceId: (selectedDeviceId) =>
    set({
      selectedDeviceId,
      inspectedCapabilityId: null,
    }),
  setInspectedCapabilityId: (inspectedCapabilityId) => set({ inspectedCapabilityId }),
}));
