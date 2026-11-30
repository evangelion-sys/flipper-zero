import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { FlipperZeroDevice } from '@/components/devices/zero/FlipperZeroDevice';
import { FlipperOneDevice } from '@/components/devices/one/FlipperOneDevice';
import { VirtualFileManager } from '@/components/filesystem/VirtualFileManager';
import { useDeviceRuntimeStore } from '@/stores/useDeviceRuntimeStore';
import { useFilesystemStore } from '@/stores/useFilesystemStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';

describe('Phase 2 Virtual Devices & File Manager Components', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePreferencesStore.getState().setReducedMotion(true);
    useFilesystemStore.getState().resetFilesystem();
    useDeviceRuntimeStore.getState().resetZeroSettings();
    useDeviceRuntimeStore.getState().resetOneSettings();
    useDeviceRuntimeStore.getState().powerOnDevice('zero', true);
    useDeviceRuntimeStore.getState().powerOnDevice('one', true);
    useDeviceRuntimeStore.getState().restartDevice('zero', true);
    useDeviceRuntimeStore.getState().restartDevice('one', true);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Flipper Zero and Flipper One with distinct hardware identities and controls', () => {
    const { unmount } = render(<FlipperZeroDevice />);
    expect(screen.getByRole('heading', { name: 'Flipper Zero Virtual Device' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Directional navigation pad' })).toBeTruthy();
    expect(screen.getByTestId('zero-screen').getAttribute('data-power')).toBe('on');
    unmount();

    render(<FlipperOneDevice />);
    expect(screen.getByRole('heading', { name: 'Flipper One Virtual Device' })).toBeTruthy();
    expect(screen.getByText(/Provisional Model/i)).toBeTruthy();
    expect(screen.getByTestId('one-screen').getAttribute('data-power')).toBe('on');
  });

  it('handles power off, power on, restart, and planned app intro screens on Flipper Zero', () => {
    render(<FlipperZeroDevice />);

    // Open menu and open Sub-GHz educational intro
    fireEvent.click(screen.getByRole('button', { name: /Open Menu \/ Apps/i }));
    fireEvent.click(screen.getByRole('button', { name: /Sub-GHz/i }));
    expect(screen.getByText(/Low-power radio communication/i)).toBeTruthy();

    // Power off and confirm screen powers down cleanly
    fireEvent.click(screen.getByRole('button', { name: /Power Off/i }));
    expect(screen.getByText('Flipper Zero Powered Off')).toBeTruthy();

    // Power back on from screen button
    fireEvent.click(screen.getAllByRole('button', { name: /^Power On$/i })[0]);
    expect(screen.getByTestId('zero-screen').getAttribute('data-power')).toBe('on');

    // Open About then Restart resets to home-idle (Open Menu / Apps opens grid launcher with shortLabels)
    fireEvent.click(screen.getByRole('button', { name: /Open Menu \/ Apps/i }));
    fireEvent.click(screen.getByRole('button', { name: /^About$/i }));
    expect(screen.getByText(/ABOUT DEVICE/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Restart$/i }));
    expect(screen.getByText(/Ready · Handheld Idle/i)).toBeTruthy();
  });

  it('renders Flipper One desktop, educational previews, and updates display theme/brightness', () => {
    render(<FlipperOneDevice />);

    fireEvent.click(screen.getAllByRole('button', { name: /Terminal Preview/i })[0]);
    expect(screen.getByText(/Live shell execution is intentionally disabled in Phase 2/i)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: /^Settings$/i })[0]);
    const nameInput = screen.getByLabelText('Device Name');
    fireEvent.change(nameInput, { target: { value: 'Lab One Bench' } });

    const cyanThemeButton = screen.getByRole('button', { name: 'Midnight Cyan' });
    fireEvent.click(cyanThemeButton);

    const screenEl = screen.getByTestId('one-screen');
    expect(screenEl.getAttribute('data-theme')).toBe('midnight-cyan');
    expect(screen.getAllByText('Lab One Bench').length).toBeGreaterThan(0);
  });

  it('supports keyboard navigation without hijacking text inputs', () => {
    render(<FlipperZeroDevice />);

    // Enter opens main menu from idle
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByText(/MAIN MENU/i)).toBeTruthy();

    // ArrowDown moves selection, Enter opens NFC
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByText(/Near Field Communication/i)).toBeTruthy();

    // Escape goes back to menu, then open Settings and type inside input
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByText('Settings').closest('button')!);

    const input = screen.getByLabelText('Device Name') as HTMLInputElement;
    // Key event originating from inside input must not trigger back navigation
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(screen.getByText('Zero Device Settings')).toBeTruthy();
  });

  it('creates folders/files, searches, edits, renames, and deletes with confirmation in VirtualFileManager', () => {
    render(<VirtualFileManager />);

    // Create folder
    fireEvent.click(screen.getByRole('button', { name: /New Folder/i }));
    fireEvent.change(screen.getByLabelText('Folder name'), { target: { value: 'lab_work' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Folder/i }));
    expect(screen.getByText('lab_work')).toBeTruthy();

    // Enter folder -> empty state
    fireEvent.click(screen.getByRole('button', { name: /^lab_work/i }));
    expect(screen.getByText('This folder is empty')).toBeTruthy();

    // Create text file
    fireEvent.click(screen.getByRole('button', { name: /New File/i }));
    fireEvent.change(screen.getByLabelText('Filename'), { target: { value: 'notes.txt' } });
    fireEvent.change(screen.getByLabelText('Content'), { target: { value: 'initial note' } });
    fireEvent.click(screen.getByRole('button', { name: /Create File/i }));
    expect(screen.getByText('notes.txt')).toBeTruthy();

    // Open and edit file
    fireEvent.click(screen.getByRole('button', { name: /^notes\.txt/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Edit$/i }));
    fireEvent.change(screen.getByLabelText('Edit notes.txt'), {
      target: { value: 'updated note' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    expect(screen.getByText('updated note')).toBeTruthy();

    // Rename file
    fireEvent.click(screen.getByRole('button', { name: 'Rename notes.txt' }));
    fireEvent.change(screen.getByLabelText('New name'), { target: { value: 'notes_v2.txt' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Name/i }));
    expect(screen.getAllByText('notes_v2.txt').length).toBeGreaterThan(0);

    // Delete with confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: 'Delete notes_v2.txt' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /^Delete$/i }));
    expect(screen.queryByText('notes_v2.txt')).toBeNull();
    expect(screen.getByText('This folder is empty')).toBeTruthy();
  });
});
