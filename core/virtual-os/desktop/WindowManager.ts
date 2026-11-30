import type {
  VirtualOSAppId,
  VirtualOSWindowState,
  WindowManagerState,
} from '@/core/virtual-os/core/types';
import { getVirtualOSAppDefinition } from '@/core/virtual-os/applications/PackageRegistry';

export const MAX_OPEN_WINDOWS = 6;

export class WindowManager {
  private windows: VirtualOSWindowState[] = [];
  private activeWindowId: string | null = null;
  private nextZIndex = 10;
  private nextSequence = 1;

  public reset(): void {
    this.windows = [];
    this.activeWindowId = null;
    this.nextZIndex = 10;
    this.nextSequence = 1;
  }

  public getState(): WindowManagerState {
    return {
      windows: this.windows.map((w) => ({ ...w })),
      activeWindowId: this.activeWindowId,
      nextZIndex: this.nextZIndex,
      nextSequence: this.nextSequence,
    };
  }

  public openApp(appId: VirtualOSAppId): {
    ok: boolean;
    window?: VirtualOSWindowState;
    reused?: boolean;
    error?: string;
  } {
    const def = getVirtualOSAppDefinition(appId);
    if (!def.allowMultipleWindows) {
      const existing = this.windows.find((w) => w.appId === appId);
      if (existing) {
        existing.minimized = false;
        this.focusWindow(existing.windowId);
        return { ok: true, window: { ...existing }, reused: true };
      }
    }

    if (this.windows.length >= MAX_OPEN_WINDOWS) {
      return {
        ok: false,
        error: `Maximum of ${MAX_OPEN_WINDOWS} simultaneous desktop windows reached.`,
      };
    }

    const offset = (this.windows.length % 4) * 28;
    const windowId = `win-${appId}-${this.nextSequence}`;
    this.nextSequence += 1;
    this.nextZIndex += 1;

    const win: VirtualOSWindowState = {
      windowId,
      appId,
      title: def.name,
      x: 120 + offset,
      y: 26 + offset,
      width: def.defaultWidth,
      height: def.defaultHeight,
      zIndex: this.nextZIndex,
      minimized: false,
      maximized: false,
    };

    this.windows.push(win);
    this.activeWindowId = win.windowId;
    return { ok: true, window: { ...win }, reused: false };
  }

  public focusWindow(windowId: string): VirtualOSWindowState | null {
    const target = this.windows.find((w) => w.windowId === windowId);
    if (!target) return null;
    this.nextZIndex += 1;
    target.zIndex = this.nextZIndex;
    target.minimized = false;
    this.activeWindowId = target.windowId;
    return { ...target };
  }

  public minimizeWindow(windowId: string): void {
    const target = this.windows.find((w) => w.windowId === windowId);
    if (!target) return;
    target.minimized = true;
    if (this.activeWindowId === windowId) {
      const remaining = this.windows
        .filter((w) => !w.minimized && w.windowId !== windowId)
        .sort((a, b) => b.zIndex - a.zIndex);
      this.activeWindowId = remaining[0]?.windowId ?? null;
    }
  }

  public toggleMaximizeWindow(windowId: string): void {
    const target = this.windows.find((w) => w.windowId === windowId);
    if (!target) return;
    target.maximized = !target.maximized;
    target.minimized = false;
    this.focusWindow(windowId);
  }

  public restoreOrToggleWindow(windowId: string): void {
    const target = this.windows.find((w) => w.windowId === windowId);
    if (!target) return;
    if (target.minimized) {
      this.focusWindow(windowId);
      return;
    }
    if (this.activeWindowId === windowId) {
      this.minimizeWindow(windowId);
      return;
    }
    this.focusWindow(windowId);
  }

  public moveWindow(windowId: string, x: number, y: number): void {
    const target = this.windows.find((w) => w.windowId === windowId);
    if (!target || target.maximized) return;
    target.x = Math.max(0, Math.min(720, Math.round(x)));
    target.y = Math.max(0, Math.min(480, Math.round(y)));
  }

  public resizeWindow(windowId: string, width: number, height: number): void {
    const target = this.windows.find((w) => w.windowId === windowId);
    if (!target || target.maximized) return;
    target.width = Math.max(320, Math.min(920, Math.round(width)));
    target.height = Math.max(220, Math.min(560, Math.round(height)));
  }

  public closeWindow(windowId: string): VirtualOSWindowState | null {
    const target = this.windows.find((w) => w.windowId === windowId);
    if (!target) return null;
    this.windows = this.windows.filter((w) => w.windowId !== windowId);
    if (this.activeWindowId === windowId) {
      const top = [...this.windows]
        .filter((w) => !w.minimized)
        .sort((a, b) => b.zIndex - a.zIndex)[0];
      this.activeWindowId = top?.windowId ?? null;
    }
    return { ...target };
  }
}
