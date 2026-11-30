import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  SimulationError,
  type SimulationContext,
  type SimulationModuleDescriptor,
} from '@/core/simulation/types';
import type {
  CircuitEvaluationResult,
  DigitalIcKind,
  LogicGateKind,
  StarterCircuitId,
  WorkbenchComponent,
  WorkbenchComponentType,
  WorkbenchWire,
} from '@/core/electronics/types';
import {
  createStarterCircuit,
  evaluateWorkbenchCircuit,
  getComponentCatalogItem,
} from '@/core/electronics/workbenchSolver';

export interface ElectronicsWorkbenchState extends Record<string, unknown> {
  presetId: StarterCircuitId | 'custom';
  circuitTitle: string;
  components: WorkbenchComponent[];
  wires: WorkbenchWire[];
  selectedComponentId: string | null;
  evaluation: CircuitEvaluationResult;
  evalCount: number;
}

export class ElectronicsWorkbenchModule extends BaseSimulationModule<ElectronicsWorkbenchState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'electronics-workbench',
    name: 'Electronics Workbench Circuit Module',
    version: '1.0.0',
    description:
      'Interactive educational DC & digital circuit sandbox with 12 virtual components, starter circuits, and VirtualGPIO PA7 bridge.',
    supportedDevices: ['flipper-zero', 'flipper-one'],
    requiredCapabilities: [],
    requiredPeripherals: ['display', 'gpio'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private presetId: StarterCircuitId | 'custom' = 'led-basic';
  private circuitTitle = 'Starter 1: Basic Current-Limited LED Circuit';
  private components: WorkbenchComponent[] = [];
  private wires: WorkbenchWire[] = [];
  private selectedComponentId: string | null = null;
  private evaluation: CircuitEvaluationResult = evaluateWorkbenchCircuit([], []);
  private evalCount = 0;
  private idSeq = 0;

  protected onInitialize(context: SimulationContext): void {
    this.idSeq = 0;
    this.evalCount = 0;
    this.applyPreset('led-basic', context, false);
  }

  protected onStart(context: SimulationContext): void {
    this.runEvaluation(context, true);
  }

  protected onStop(_context: SimulationContext): void {
    // Interactive module: no background interval required
  }

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'load-starter') {
      const presetId = (payload?.presetId as StarterCircuitId) ?? 'led-basic';
      this.applyPreset(presetId, this.context, true);
      return;
    }

    if (action === 'select-component') {
      this.selectedComponentId =
        typeof payload?.id === 'string' ? payload.id : null;
      return;
    }

    if (action === 'add-component') {
      const compType = payload?.type as WorkbenchComponentType;
      const cat = getComponentCatalogItem(compType);
      this.idSeq += 1;
      const newComp: WorkbenchComponent = {
        id: `${compType}-${this.idSeq}`,
        type: compType,
        label:
          typeof payload?.label === 'string' && payload.label.trim()
            ? payload.label.trim()
            : `${cat.name.split(' ')[0]} #${this.idSeq}`,
        x: typeof payload?.x === 'number' ? Math.max(16, Math.min(540, payload.x)) : 120 + (this.idSeq % 4) * 75,
        y: typeof payload?.y === 'number' ? Math.max(16, Math.min(260, payload.y)) : 75 + (this.idSeq % 3) * 70,
        rotation: 0,
        ...cat.defaults,
        ...(typeof payload?.gpioPinId === 'string' ? { gpioPinId: payload.gpioPinId } : {}),
      };
      this.components = [...this.components, newComp];
      this.selectedComponentId = newComp.id;
      this.presetId = 'custom';
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'move-component') {
      const id = String(payload?.id ?? '');
      const x = typeof payload?.x === 'number' ? Math.max(12, Math.min(560, Math.round(payload.x))) : 100;
      const y = typeof payload?.y === 'number' ? Math.max(12, Math.min(280, Math.round(payload.y))) : 100;
      this.components = this.components.map((c) => (c.id === id ? { ...c, x, y } : c));
      return;
    }

    if (action === 'rotate-component') {
      const id = String(payload?.id ?? '');
      this.components = this.components.map((c) =>
        c.id === id ? { ...c, rotation: (((c.rotation + 90) % 360) as 0 | 90 | 180 | 270) } : c,
      );
      return;
    }

    if (action === 'toggle-component') {
      const id = String(payload?.id ?? '');
      this.components = this.components.map((c) => {
        if (c.id !== id) return c;
        if (c.type === 'push-button') {
          const nextPressed = typeof payload?.pressed === 'boolean' ? payload.pressed : !c.pressed;
          return { ...c, pressed: nextPressed };
        }
        if (c.type === 'switch') {
          const nextClosed = typeof payload?.closed === 'boolean' ? payload.closed : !c.closed;
          return { ...c, closed: nextClosed };
        }
        return c;
      });
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'update-component') {
      const id = String(payload?.id ?? '');
      this.components = this.components.map((c) => {
        if (c.id !== id) return c;
        return {
          ...c,
          ...(typeof payload?.label === 'string' ? { label: payload.label } : {}),
          ...(typeof payload?.resistanceOhms === 'number'
            ? { resistanceOhms: Math.max(10, Math.min(100000, payload.resistanceOhms)) }
            : {}),
          ...(typeof payload?.potPercent === 'number'
            ? { potPercent: Math.max(1, Math.min(100, payload.potPercent)) }
            : {}),
          ...(typeof payload?.capacitanceUf === 'number'
            ? { capacitanceUf: Math.max(1, Math.min(1000, payload.capacitanceUf)) }
            : {}),
          ...(typeof payload?.voltageVolts === 'number'
            ? { voltageVolts: payload.voltageVolts === 5 ? 5 : 3.3 }
            : {}),
          ...(typeof payload?.gateKind === 'string'
            ? { gateKind: payload.gateKind as LogicGateKind }
            : {}),
          ...(typeof payload?.icKind === 'string'
            ? { icKind: payload.icKind as DigitalIcKind }
            : {}),
          ...(payload?.ledColor === 'emerald' || payload?.ledColor === 'amber' || payload?.ledColor === 'red'
            ? { ledColor: payload.ledColor }
            : {}),
          ...(payload?.gpioPinId === null
            ? { gpioPinId: undefined }
            : typeof payload?.gpioPinId === 'string'
              ? { gpioPinId: payload.gpioPinId || undefined }
              : {}),
        };
      });
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'delete-component') {
      const id = String(payload?.id ?? '');
      this.components = this.components.filter((c) => c.id !== id);
      this.wires = this.wires.filter((w) => w.fromComponentId !== id && w.toComponentId !== id);
      if (this.selectedComponentId === id) {
        this.selectedComponentId = this.components[0]?.id ?? null;
      }
      this.presetId = 'custom';
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'connect-wire') {
      const fromComponentId = String(payload?.fromComponentId ?? '');
      const fromPinId = String(payload?.fromPinId ?? '');
      const toComponentId = String(payload?.toComponentId ?? '');
      const toPinId = String(payload?.toPinId ?? '');
      if (!fromComponentId || !fromPinId || !toComponentId || !toPinId) {
        throw new SimulationError(
          'INVALID_PERIPHERAL_INPUT',
          'Both source and target component pins are required to connect a wire.',
        );
      }
      if (fromComponentId === toComponentId && fromPinId === toPinId) {
        throw new SimulationError(
          'INVALID_PERIPHERAL_INPUT',
          'Cannot connect a component pin directly to itself.',
        );
      }
      const duplicate = this.wires.some(
        (w) =>
          (w.fromComponentId === fromComponentId &&
            w.fromPinId === fromPinId &&
            w.toComponentId === toComponentId &&
            w.toPinId === toPinId) ||
          (w.fromComponentId === toComponentId &&
            w.fromPinId === toPinId &&
            w.toComponentId === fromComponentId &&
            w.toPinId === fromPinId),
      );
      if (!duplicate) {
        this.idSeq += 1;
        this.wires = [
          ...this.wires,
          {
            id: `wire-${this.idSeq}`,
            fromComponentId,
            fromPinId,
            toComponentId,
            toPinId,
            color: typeof payload?.color === 'string' ? payload.color : '#38bdf8',
          },
        ];
      }
      this.presetId = 'custom';
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'disconnect-wire') {
      const wireId = String(payload?.id ?? '');
      this.wires = this.wires.filter((w) => w.id !== wireId);
      this.presetId = 'custom';
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'clear-workspace') {
      this.components = [];
      this.wires = [];
      this.selectedComponentId = null;
      this.presetId = 'custom';
      this.circuitTitle = 'Blank Sandbox Workspace';
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'set-gpio-pin') {
      const pinId = typeof payload?.pinId === 'string' ? payload.pinId : 'PA7';
      if (payload?.mode === 'input' || payload?.mode === 'output') {
        this.context.peripherals.gpio.setPinMode(pinId, payload.mode);
      }
      if (payload?.level === 'HIGH' || payload?.level === 'LOW') {
        this.context.peripherals.gpio.writePin(pinId, payload.level);
      }
      this.runEvaluation(this.context, true);
      return;
    }

    if (action === 'evaluate') {
      this.runEvaluation(this.context, true);
    }
  }

  public getState(): ElectronicsWorkbenchState {
    return {
      presetId: this.presetId,
      circuitTitle: this.circuitTitle,
      components: this.components.map((c) => ({ ...c })),
      wires: this.wires.map((w) => ({ ...w })),
      selectedComponentId: this.selectedComponentId,
      evaluation: this.evaluation,
      evalCount: this.evalCount,
    };
  }

  private applyPreset(
    presetId: StarterCircuitId,
    context: SimulationContext,
    emitEvents: boolean,
  ): void {
    const starter = createStarterCircuit(presetId);
    this.presetId = presetId;
    this.circuitTitle = starter.title;
    this.components = starter.components;
    this.wires = starter.wires;
    this.selectedComponentId = starter.components[0]?.id ?? null;

    if (presetId === 'gpio-led' && context.deviceId === 'flipper-zero') {
      // Ensure PA7 starts safely as output without overriding user HIGH toggle unless reset
      const currentPa7 = context.peripherals.gpio.readPin('PA7');
      if (currentPa7.mode !== 'output') {
        context.peripherals.gpio.setPinMode('PA7', 'output');
      }
    }

    this.runEvaluation(context, emitEvents);
  }

  private runEvaluation(context: SimulationContext, emitEvents: boolean): void {
    const gpioPins = context.peripherals.gpio.getState().pins;
    this.evaluation = evaluateWorkbenchCircuit(this.components, this.wires, gpioPins);
    this.evalCount += 1;

    context.peripherals.display.writeScreen('Electronics Workbench', [
      `${this.presetId.toUpperCase()} · ${this.components.length} parts`,
      `LEDs Lit: ${this.evaluation.ledLitCount} · I=${this.evaluation.totalEstimatedMa} mA`,
      this.evaluation.shortDetected
        ? 'ALERT: Short Circuit!'
        : `Warnings: ${this.evaluation.warnings.length} · Sim`,
    ]);

    if (emitEvents) {
      const summary = `${this.circuitTitle}: ${this.evaluation.ledLitCount} LED(s) lit, ${this.evaluation.warnings.length} warning(s)`;
      context.emit('circuit:evaluated', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        activeComponents: Object.values(this.evaluation.componentStates).filter((s) => s.active).length,
        warningsCount: this.evaluation.warnings.length,
        ledLitCount: this.evaluation.ledLitCount,
        summary,
        synthetic: true,
      });

      // Emit binary state snapshot onto logic bus so shared Logic Analyzer reflects LED/switch/gate levels
      const ledState: 0 | 1 = this.evaluation.ledLitCount > 0 ? 1 : 0;
      const pwrState: 0 | 1 = this.evaluation.powerPresent && !this.evaluation.shortDetected ? 1 : 0;
      const pa7 = gpioPins.PA7;
      const gpioBit: 0 | 1 = pa7?.level === 'HIGH' ? 1 : 0;
      const sampleRepeat = (bit: 0 | 1): Array<0 | 1> => Array.from({ length: 16 }, () => bit);

      context.emit('logic:signal-frame', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        sourceLab: 'workbench',
        protocolHint: 'digital',
        sampleRateHz: 10_000,
        timeStepUs: 100,
        summary: `Workbench Eval #${this.evalCount} (PWR=${pwrState}, LED=${ledState})`,
        channels: [
          { id: 'CH0', name: 'PWR_RAIL', color: '#10b981', samples: sampleRepeat(pwrState) },
          { id: 'CH1', name: 'LED_OUT', color: '#38bdf8', samples: sampleRepeat(ledState) },
          { id: 'CH2', name: 'GPIO_PA7', color: '#f59e0b', samples: sampleRepeat(gpioBit) },
          {
            id: 'CH3',
            name: 'WARN_FLAG',
            color: '#a78bfa',
            samples: sampleRepeat(this.evaluation.warnings.length > 0 ? 1 : 0),
          },
        ],
      });
    }
  }
}
