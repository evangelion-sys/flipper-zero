'use client';

import { create } from 'zustand';
import { z } from 'zod';
import { readPersistedJson, writePersistedJson } from '@/core/storage/localPersistence';

const PREFERENCES_KEY = 'flipper_lab_workspace_prefs_v1';

export type UnitNotation = 'si-engineering' | 'compact';
export type GridDensity = 'comfortable' | 'dense';

const PersistedPreferencesSchema = z.object({
  unitNotation: z.enum(['si-engineering', 'compact']),
  gridDensity: z.enum(['comfortable', 'dense']),
  reducedMotion: z.boolean(),
  showProvisionalNotices: z.boolean(),
});

export interface PreferencesState {
  unitNotation: UnitNotation;
  gridDensity: GridDensity;
  reducedMotion: boolean;
  showProvisionalNotices: boolean;
  hydrated: boolean;
  hydratePreferences: () => void;
  setUnitNotation: (notation: UnitNotation) => void;
  setGridDensity: (density: GridDensity) => void;
  setReducedMotion: (reduced: boolean) => void;
  setShowProvisionalNotices: (show: boolean) => void;
  resetPreferences: () => void;
}

const DEFAULT_PREFERENCES = {
  unitNotation: 'si-engineering' as UnitNotation,
  gridDensity: 'comfortable' as GridDensity,
  reducedMotion: false,
  showProvisionalNotices: true,
};

function savePrefs(state: PreferencesState) {
  writePersistedJson(PREFERENCES_KEY, PersistedPreferencesSchema, {
    unitNotation: state.unitNotation,
    gridDensity: state.gridDensity,
    reducedMotion: state.reducedMotion,
    showProvisionalNotices: state.showProvisionalNotices,
  });
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  ...DEFAULT_PREFERENCES,
  hydrated: false,

  hydratePreferences: () => {
    const loaded = readPersistedJson(
      PREFERENCES_KEY,
      PersistedPreferencesSchema,
      DEFAULT_PREFERENCES,
    );
    set({ ...loaded, hydrated: true });
  },

  setUnitNotation: (unitNotation) => {
    set({ unitNotation });
    savePrefs(get());
  },

  setGridDensity: (gridDensity) => {
    set({ gridDensity });
    savePrefs(get());
  },

  setReducedMotion: (reducedMotion) => {
    set({ reducedMotion });
    savePrefs(get());
  },

  setShowProvisionalNotices: (showProvisionalNotices) => {
    set({ showProvisionalNotices });
    savePrefs(get());
  },

  resetPreferences: () => {
    set(DEFAULT_PREFERENCES);
    writePersistedJson(PREFERENCES_KEY, PersistedPreferencesSchema, DEFAULT_PREFERENCES);
  },
}));
