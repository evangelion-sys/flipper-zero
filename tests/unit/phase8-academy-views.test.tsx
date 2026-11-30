import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AcademyWorkspace } from '@/components/academy/AcademyWorkspace';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { resetSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { resetSharedVirtualOSKernelForTests } from '@/stores/useVirtualOSStore';

beforeEach(async () => {
  localStorage.clear();
  useAcademyStore.getState().resetAcademyProgress();
  resetSharedVirtualOSKernelForTests();
  await resetSharedSimulationEngine();
});

afterEach(async () => {
  cleanup();
  await resetSharedSimulationEngine();
  resetSharedVirtualOSKernelForTests();
});

describe('Phase 8 Academy React Views', () => {
  it('renders empty state initially, supports lesson completion via knowledge check, and unlocks achievement', () => {
    render(<AcademyWorkspace />);

    expect(screen.getByText('FLIPPER LAB Academy')).toBeTruthy();
    expect(screen.getByText('Curriculum Not Started')).toBeTruthy();

    // Open Learning Paths and Lesson A1
    fireEvent.click(screen.getByRole('button', { name: 'Start Path A Lesson 1' }));
    expect(
      screen.getByText('Microcontroller Cores, Memory & Peripheral Buses'),
    ).toBeTruthy();

    // Select correct option in knowledge check and complete lesson
    const radio = screen.getByLabelText(
      /Memory-mapped registers/i,
    ) as HTMLInputElement;
    fireEvent.click(radio);
    fireEvent.click(
      screen.getByRole('button', { name: /Verify Answer & Complete Lesson/i }),
    );

    expect(useAcademyStore.getState().progress.completedLessonIds).toContain('lesson-a1-mcu');

    // Switch to Progress & Achievements -> First Experiment unlocked!
    fireEvent.click(screen.getByRole('button', { name: 'Progress & Achievements' }));
    expect(screen.getByText('First Experiment')).toBeTruthy();
    expect(screen.getByText('1/8 unlocked', { exact: false })).toBeTruthy();
  });

  it('launches a live Sub-GHz mission workspace, modifies real module state, validates, and disposes cleanly', async () => {
    render(<AcademyWorkspace initialTab="missions" />);

    const launchBtns = screen.getAllByRole('button', { name: 'Start Mission' });
    expect(launchBtns.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(launchBtns[0]);

    expect(screen.getByText('Sub-GHz Waveform & Carrier Synthesis')).toBeTruthy();

    // Wait for async SimulationSession creation & initial FSK_2 setup
    await waitFor(() => {
      expect(
        (screen.getByLabelText('Sub-GHz Modulation') as HTMLSelectElement).value,
      ).toBe('FSK_2');
    });

    // Update frequency to 868.35 MHz, modulation to ASK_OOK, and Generate Signal
    fireEvent.change(screen.getByLabelText('Sub-GHz Carrier Frequency'), {
      target: { value: '868.35' },
    });
    await waitFor(() => {
      expect(
        (screen.getByLabelText('Sub-GHz Carrier Frequency') as HTMLSelectElement).value,
      ).toBe('868.35');
    });

    fireEvent.change(screen.getByLabelText('Sub-GHz Modulation'), {
      target: { value: 'ASK_OOK' },
    });
    await waitFor(() => {
      expect(
        (screen.getByLabelText('Sub-GHz Modulation') as HTMLSelectElement).value,
      ).toBe('ASK_OOK');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Generate Signal' }));
    await screen.findByText(/Generated:\s*1/);

    fireEvent.click(screen.getByRole('button', { name: 'Validate Mission' }));
    expect(screen.getByText(/Validation Result: PASSED/i)).toBeTruthy();

    expect(useAcademyStore.getState().progress.completedMissionIds).toContain(
      'mission-subghz-waveform',
    );
  });

  it('filters Knowledge Library articles, opens article detail, and saves bookmarks', () => {
    render(<AcademyWorkspace initialTab="library" />);

    fireEvent.change(screen.getByLabelText('Filter Library Category'), {
      target: { value: 'USB' },
    });
    expect(
      screen.getByText('USB Host Enumeration, Endpoints & Descriptor Hierarchy'),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Read Article' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark Article' }));
    expect(useAcademyStore.getState().progress.bookmarkedArticleIds).toContain(
      'kb-usb-enumeration-descriptors',
    );
  });

  it('supports RTL toggle and confirmation-guarded progress reset', () => {
    useAcademyStore.getState().completeLesson('lesson-a1-mcu', 'a');
    render(<AcademyWorkspace initialTab="progress" />);

    fireEvent.click(screen.getByRole('button', { name: 'RTL' }));
    expect(useAcademyStore.getState().progress.preferredDir).toBe('rtl');

    fireEvent.click(screen.getByRole('button', { name: 'Reset Local Progress' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Reset' }));
    expect(useAcademyStore.getState().progress.completedLessonIds).toEqual([]);
  });
});
