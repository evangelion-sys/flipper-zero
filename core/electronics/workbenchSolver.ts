import type { GpioPinState } from '@/core/simulation/types';
import type {
  CircuitEvaluationResult,
  CircuitWarning,
  ComponentRuntimeEval,
  StarterCircuitId,
  WorkbenchComponent,
  WorkbenchComponentType,
  WorkbenchPinDef,
  WorkbenchWire,
} from '@/core/electronics/types';

export interface ComponentCatalogItem {
  type: WorkbenchComponentType;
  name: string;
  category: 'power' | 'passive' | 'interactive' | 'output' | 'logic' | 'routing';
  summary: string;
  pins: WorkbenchPinDef[];
  defaults: Partial<WorkbenchComponent>;
}

export const WORKBENCH_COMPONENT_CATALOG: readonly ComponentCatalogItem[] = [
  {
    type: 'power-source',
    name: 'Virtual 3.3V / 5V Source',
    category: 'power',
    summary: 'Bounded DC supply (+V and GND) or VirtualGPIO pin source bridge.',
    pins: [
      { id: 'vcc', label: '+V', dx: 70, dy: 20 },
      { id: 'gnd', label: 'GND', dx: 70, dy: 48 },
    ],
    defaults: { voltageVolts: 3.3 },
  },
  {
    type: 'breadboard',
    name: 'Mini Breadboard Strip',
    category: 'routing',
    summary: '4-tie shared conductive terminal strip linking connected jumper wires.',
    pins: [
      { id: 't1', label: 'A1', dx: 16, dy: 22 },
      { id: 't2', label: 'A2', dx: 42, dy: 22 },
      { id: 't3', label: 'A3', dx: 68, dy: 22 },
      { id: 't4', label: 'A4', dx: 94, dy: 22 },
    ],
    defaults: {},
  },
  {
    type: 'resistor',
    name: 'Current-Limiting Resistor',
    category: 'passive',
    summary: 'Limits current (educational I = (V - Vf) / R) to protect virtual LEDs.',
    pins: [
      { id: 'a', label: 'L1', dx: 0, dy: 24 },
      { id: 'b', label: 'L2', dx: 84, dy: 24 },
    ],
    defaults: { resistanceOhms: 220 },
  },
  {
    type: 'potentiometer',
    name: 'Potentiometer (Variable R)',
    category: 'passive',
    summary: 'Adjustable resistive divider element scaling effective series resistance (0–10 kΩ).',
    pins: [
      { id: 'in', label: 'IN', dx: 0, dy: 28 },
      { id: 'wiper', label: 'WIPER', dx: 84, dy: 28 },
    ],
    defaults: { resistanceOhms: 1000, potPercent: 25 },
  },
  {
    type: 'led',
    name: 'LED Indicator',
    category: 'output',
    summary: 'Lights when Anode (+ ) is HIGH, Cathode (-) is LOW, and current >= 1 mA.',
    pins: [
      { id: 'anode', label: 'A (+)', dx: 0, dy: 24 },
      { id: 'cathode', label: 'K (-)', dx: 78, dy: 24 },
    ],
    defaults: { ledColor: 'emerald' },
  },
  {
    type: 'push-button',
    name: 'Momentary Push Button',
    category: 'interactive',
    summary: 'Conducts between IN and OUT only while pressed.',
    pins: [
      { id: 'in', label: 'IN', dx: 0, dy: 24 },
      { id: 'out', label: 'OUT', dx: 78, dy: 24 },
    ],
    defaults: { pressed: false },
  },
  {
    type: 'switch',
    name: 'SPST Toggle Switch',
    category: 'interactive',
    summary: 'Latched mechanical switch opening or closing a conductive path.',
    pins: [
      { id: 'in', label: 'COM', dx: 0, dy: 24 },
      { id: 'out', label: 'NO', dx: 78, dy: 24 },
    ],
    defaults: { closed: false },
  },
  {
    type: 'capacitor',
    name: 'Decoupling Capacitor',
    category: 'passive',
    summary: 'Models conceptual charge storage when bridged across +V and GND.',
    pins: [
      { id: 'pos', label: '+', dx: 0, dy: 24 },
      { id: 'neg', label: '-', dx: 78, dy: 24 },
    ],
    defaults: { capacitanceUf: 10 },
  },
  {
    type: 'logic-gate',
    name: '2-Input Logic Gate',
    category: 'logic',
    summary: 'Boolean gate (AND / OR / NAND / XOR) computing Y from inputs A and B.',
    pins: [
      { id: 'inA', label: 'A', dx: 0, dy: 16 },
      { id: 'inB', label: 'B', dx: 0, dy: 42 },
      { id: 'out', label: 'Y', dx: 88, dy: 29 },
    ],
    defaults: { gateKind: 'AND' },
  },
  {
    type: 'digital-ic',
    name: 'Generic Digital IC (Buffer/Not)',
    category: 'logic',
    summary: 'Single-channel educational inverter (NOT) or non-inverting buffer stage.',
    pins: [
      { id: 'in', label: 'IN', dx: 0, dy: 26 },
      { id: 'out', label: 'OUT', dx: 84, dy: 26 },
    ],
    defaults: { icKind: 'INVERTER' },
  },
  {
    type: 'buzzer',
    name: 'Piezo Buzzer (Digital)',
    category: 'output',
    summary: 'Emits conceptual tone indicator when + is HIGH and - is LOW.',
    pins: [
      { id: 'pos', label: '+', dx: 0, dy: 24 },
      { id: 'neg', label: '-', dx: 78, dy: 24 },
    ],
    defaults: {},
  },
  {
    type: 'jumper-wire',
    name: 'Jumper Bridge Node',
    category: 'routing',
    summary: 'Pass-through wire bridge extending signal routing across workspace columns.',
    pins: [
      { id: 'p1', label: 'J1', dx: 0, dy: 20 },
      { id: 'p2', label: 'J2', dx: 72, dy: 20 },
    ],
    defaults: {},
  },
];

export function getComponentCatalogItem(type: WorkbenchComponentType): ComponentCatalogItem {
  const found = WORKBENCH_COMPONENT_CATALOG.find((item) => item.type === type);
  if (!found) {
    throw new Error(`Unknown workbench component type "${type}".`);
  }
  return found;
}

function pinKey(compId: string, pinId: string): string {
  return `${compId}:${pinId}`;
}

export function getEffectiveResistanceOhms(comp: WorkbenchComponent): number {
  if (comp.type === 'resistor') {
    return Math.max(10, comp.resistanceOhms ?? 220);
  }
  if (comp.type === 'potentiometer') {
    const base = Math.max(100, comp.resistanceOhms ?? 1000);
    const ratio = Math.min(100, Math.max(1, comp.potPercent ?? 25)) / 100;
    return Math.max(10, Math.round(base * ratio));
  }
  return 0;
}

/**
 * Bounded educational digital + DC current-limiting circuit evaluator.
 * Not a nodal analog SPICE engine; assumptions are explicitly documented.
 */
export function evaluateWorkbenchCircuit(
  components: WorkbenchComponent[],
  wires: WorkbenchWire[],
  gpioPins?: Record<string, GpioPinState>,
): CircuitEvaluationResult {
  const warnings: CircuitWarning[] = [];
  const compMap = new Map(components.map((c) => [c.id, c]));

  // Build adjacency graph of conductive passive links (wires + closed switches + pressed buttons + breadboard strips + jumper nodes)
  const adjacency = new Map<string, Set<string>>();
  const ensureNode = (k: string) => {
    if (!adjacency.has(k)) adjacency.set(k, new Set<string>());
  };
  const connect = (a: string, b: string) => {
    ensureNode(a);
    ensureNode(b);
    adjacency.get(a)!.add(b);
    adjacency.get(b)!.add(a);
  };

  for (const comp of components) {
    const cat = getComponentCatalogItem(comp.type);
    for (const p of cat.pins) {
      ensureNode(pinKey(comp.id, p.id));
    }

    if (comp.type === 'breadboard') {
      connect(pinKey(comp.id, 't1'), pinKey(comp.id, 't2'));
      connect(pinKey(comp.id, 't2'), pinKey(comp.id, 't3'));
      connect(pinKey(comp.id, 't3'), pinKey(comp.id, 't4'));
    } else if (comp.type === 'jumper-wire') {
      connect(pinKey(comp.id, 'p1'), pinKey(comp.id, 'p2'));
    } else if (comp.type === 'push-button' && comp.pressed) {
      connect(pinKey(comp.id, 'in'), pinKey(comp.id, 'out'));
    } else if (comp.type === 'switch' && comp.closed) {
      connect(pinKey(comp.id, 'in'), pinKey(comp.id, 'out'));
    }
  }

  // Wires link pin-to-pin cleanly; skip orphaned wires cleanly with warning
  const validWires: WorkbenchWire[] = [];
  for (const w of wires) {
    const fromComp = compMap.get(w.fromComponentId);
    const toComp = compMap.get(w.toComponentId);
    if (!fromComp || !toComp) {
      warnings.push({
        id: `warn-wire-${w.id}`,
        severity: 'warn',
        code: 'INVALID_WIRE',
        message: `Wire ${w.id} references a deleted component.`,
      });
      continue;
    }
    validWires.push(w);
    connect(pinKey(w.fromComponentId, w.fromPinId), pinKey(w.toComponentId, w.toPinId));
  }

  // Also create directed resistive edges (track resistance along path)
  const resistiveGraph = new Map<string, Array<{ target: string; ohms: number }>>();
  const addResistiveEdge = (a: string, b: string, ohms: number) => {
    if (!resistiveGraph.has(a)) resistiveGraph.set(a, []);
    if (!resistiveGraph.has(b)) resistiveGraph.set(b, []);
    resistiveGraph.get(a)!.push({ target: b, ohms });
    resistiveGraph.get(b)!.push({ target: a, ohms });
  };
  for (const [node, neighbors] of adjacency.entries()) {
    for (const nb of neighbors) {
      addResistiveEdge(node, nb, 0);
    }
  }
  for (const comp of components) {
    if (comp.type === 'resistor') {
      addResistiveEdge(
        pinKey(comp.id, 'a'),
        pinKey(comp.id, 'b'),
        getEffectiveResistanceOhms(comp),
      );
    } else if (comp.type === 'potentiometer') {
      addResistiveEdge(
        pinKey(comp.id, 'in'),
        pinKey(comp.id, 'wiper'),
        getEffectiveResistanceOhms(comp),
      );
    }
  }

  // Gather direct HIGH and LOW sources (including VirtualGPIO output pins bridged to power-source components)
  const highSeeds: Array<{ key: string; volts: number; sourceId: string }> = [];
  const lowSeeds: string[] = [];

  for (const comp of components) {
    if (comp.type === 'power-source') {
      lowSeeds.push(pinKey(comp.id, 'gnd'));
      if (comp.gpioPinId && gpioPins?.[comp.gpioPinId]) {
        const gpio = gpioPins[comp.gpioPinId];
        if (gpio.mode === 'input') {
          warnings.push({
            id: `warn-gpio-mode-${comp.id}`,
            severity: 'warn',
            code: 'GPIO_INPUT_CONFLICT',
            componentId: comp.id,
            message: `GPIO pin ${gpio.id} is configured as INPUT; configure it as OUTPUT to actively drive HIGH/LOW.`,
          });
        } else if (gpio.level === 'HIGH') {
          highSeeds.push({
            key: pinKey(comp.id, 'vcc'),
            volts: gpio.id === '5V' ? 5.0 : 3.3,
            sourceId: comp.id,
          });
        } else {
          lowSeeds.push(pinKey(comp.id, 'vcc'));
        }
      } else {
        highSeeds.push({
          key: pinKey(comp.id, 'vcc'),
          volts: comp.voltageVolts ?? 3.3,
          sourceId: comp.id,
        });
      }
    }
  }

  // BFS helper returning shortest resistance to each reachable node
  const propagateWithResistance = (seeds: Array<{ key: string; volts: number }>) => {
    const distOhms = new Map<string, { ohms: number; volts: number }>();
    const queue: Array<{ key: string; ohms: number; volts: number }> = [];
    for (const s of seeds) {
      distOhms.set(s.key, { ohms: 0, volts: s.volts });
      queue.push({ key: s.key, ohms: 0, volts: s.volts });
    }
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const edges = resistiveGraph.get(curr.key) ?? [];
      for (const edge of edges) {
        const nextOhms = curr.ohms + edge.ohms;
        const existing = distOhms.get(edge.target);
        if (!existing || nextOhms < existing.ohms) {
          distOhms.set(edge.target, { ohms: nextOhms, volts: curr.volts });
          queue.push({ key: edge.target, ohms: nextOhms, volts: curr.volts });
        }
      }
    }
    return distOhms;
  };

  // Evaluate logic gates & digital ICs iteratively (up to 3 passes) so chained gates resolve cleanly
  const drivenHigh = [...highSeeds];
  const drivenLow = lowSeeds.map((k) => ({ key: k, volts: 0 }));

  let highReach = propagateWithResistance(drivenHigh);
  let lowReach = propagateWithResistance(drivenLow);

  for (let pass = 0; pass < 3; pass += 1) {
    let added = false;
    for (const comp of components) {
      if (comp.type === 'logic-gate') {
        const aKey = pinKey(comp.id, 'inA');
        const bKey = pinKey(comp.id, 'inB');
        const outKey = pinKey(comp.id, 'out');
        const aVal = highReach.has(aKey) ? 1 : lowReach.has(aKey) ? 0 : 0;
        const bVal = highReach.has(bKey) ? 1 : lowReach.has(bKey) ? 0 : 0;
        const kind = comp.gateKind ?? 'AND';
        const outBit =
          kind === 'AND'
            ? aVal & bVal
            : kind === 'OR'
              ? aVal | bVal
              : kind === 'NAND'
                ? aVal & bVal
                  ? 0
                  : 1
                : aVal ^ bVal;
        if (outBit === 1 && !highReach.has(outKey)) {
          drivenHigh.push({ key: outKey, volts: 3.3, sourceId: comp.id });
          added = true;
        } else if (outBit === 0 && !lowReach.has(outKey)) {
          drivenLow.push({ key: outKey, volts: 0 });
          added = true;
        }
      } else if (comp.type === 'digital-ic') {
        const inKey = pinKey(comp.id, 'in');
        const outKey = pinKey(comp.id, 'out');
        const inVal = highReach.has(inKey) ? 1 : 0;
        const kind = comp.icKind ?? 'INVERTER';
        const outBit = kind === 'INVERTER' ? (inVal === 1 ? 0 : 1) : inVal;
        if (outBit === 1 && !highReach.has(outKey)) {
          drivenHigh.push({ key: outKey, volts: 3.3, sourceId: comp.id });
          added = true;
        } else if (outBit === 0 && !lowReach.has(outKey)) {
          drivenLow.push({ key: outKey, volts: 0 });
          added = true;
        }
      }
    }
    if (!added) break;
    highReach = propagateWithResistance(drivenHigh);
    lowReach = propagateWithResistance(drivenLow);
  }

  // Detect direct power-to-ground short (0 ohm path from high source to low ground)
  let shortDetected = false;
  for (const low of lowSeeds) {
    const reach = highReach.get(low);
    if (reach && reach.ohms === 0) {
      shortDetected = true;
      warnings.push({
        id: 'warn-short-circuit',
        severity: 'error',
        code: 'SHORT_CIRCUIT',
        message: 'Direct 0 Ω short circuit detected between +V and GND! Insert a resistor or load.',
      });
      break;
    }
  }

  const pinLevels: Record<string, 'HIGH' | 'LOW' | 'FLOAT'> = {};
  for (const comp of components) {
    for (const p of getComponentCatalogItem(comp.type).pins) {
      const k = pinKey(comp.id, p.id);
      if (highReach.has(k) && !shortDetected) {
        pinLevels[k] = 'HIGH';
      } else if (lowReach.has(k)) {
        pinLevels[k] = 'LOW';
      } else {
        pinLevels[k] = 'FLOAT';
      }
    }
  }

  const componentStates: Record<string, ComponentRuntimeEval> = {};
  let ledLitCount = 0;
  let buzzerActiveCount = 0;
  let totalEstimatedMa = 0;

  for (const comp of components) {
    if (comp.type === 'led') {
      const anode = highReach.get(pinKey(comp.id, 'anode'));
      const cathode = lowReach.get(pinKey(comp.id, 'cathode'));
      const revAnode = lowReach.get(pinKey(comp.id, 'anode'));
      const revCathode = highReach.get(pinKey(comp.id, 'cathode'));

      if (shortDetected) {
        componentStates[comp.id] = {
          active: false,
          energized: false,
          level: 'LOW',
          currentMa: 0,
          brightnessPct: 0,
          note: 'Supply collapsed due to short circuit.',
        };
      } else if (anode && cathode) {
        const seriesOhms = anode.ohms + cathode.ohms;
        const vf = 2.0; // Educational LED forward drop model
        const netV = Math.max(0, anode.volts - vf);
        const currentMa =
          seriesOhms === 0 ? 45 : Number(((netV / seriesOhms) * 1000).toFixed(2));
        if (seriesOhms < 47) {
          warnings.push({
            id: `warn-no-resistor-${comp.id}`,
            severity: 'warn',
            code: 'MISSING_RESISTOR',
            componentId: comp.id,
            message: `${comp.label} lacks a sufficient current-limiting resistor (~${currentMa} mA modeled). Add a 220 Ω–1 kΩ resistor.`,
          });
        }
        const active = currentMa >= 0.4;
        const brightnessPct = active ? Math.min(100, Math.max(15, Math.round((currentMa / 10) * 100))) : 0;
        if (active) {
          ledLitCount += 1;
          totalEstimatedMa += currentMa;
        }
        componentStates[comp.id] = {
          active,
          energized: true,
          level: active ? 'HIGH' : 'LOW',
          currentMa,
          brightnessPct,
          voltageDropV: vf,
          note: active
            ? `Forward biased (${currentMa} mA est., ${brightnessPct}% brightness)`
            : 'Series resistance too high for visible glow (<0.4 mA)',
        };
      } else if (revAnode && revCathode) {
        warnings.push({
          id: `warn-polarity-${comp.id}`,
          severity: 'warn',
          code: 'REVERSED_POLARITY',
          componentId: comp.id,
          message: `${comp.label} is reverse-biased (Anode at LOW, Cathode at HIGH). Swap connections.`,
        });
        componentStates[comp.id] = {
          active: false,
          energized: true,
          level: 'LOW',
          currentMa: 0,
          brightnessPct: 0,
          note: 'Reverse-biased: no current flows.',
        };
      } else {
        warnings.push({
          id: `warn-open-led-${comp.id}`,
          severity: 'info',
          code: 'OPEN_CIRCUIT',
          componentId: comp.id,
          message: `${comp.label} has an incomplete path (+V -> Anode, Cathode -> GND).`,
        });
        componentStates[comp.id] = {
          active: false,
          energized: false,
          level: 'FLOAT',
          currentMa: 0,
          brightnessPct: 0,
          note: 'Open circuit — check switches or missing wires.',
        };
      }
      continue;
    }

    if (comp.type === 'buzzer') {
      const pos = highReach.get(pinKey(comp.id, 'pos'));
      const neg = lowReach.get(pinKey(comp.id, 'neg'));
      const active = !shortDetected && Boolean(pos && neg);
      if (active) {
        buzzerActiveCount += 1;
        totalEstimatedMa += 12;
      }
      componentStates[comp.id] = {
        active,
        energized: active,
        level: active ? 'HIGH' : 'LOW',
        currentMa: active ? 12 : 0,
        note: active ? '2.0 kHz conceptual tone active' : 'Silent (no closed HIGH->GND loop)',
      };
      continue;
    }

    if (comp.type === 'capacitor') {
      const pos = highReach.get(pinKey(comp.id, 'pos'));
      const neg = lowReach.get(pinKey(comp.id, 'neg'));
      const charged = !shortDetected && Boolean(pos && neg);
      componentStates[comp.id] = {
        active: charged,
        energized: charged,
        level: charged ? 'HIGH' : 'LOW',
        currentMa: 0,
        chargeState: charged ? 'charged' : 'empty',
        note: charged
          ? `Charged to ~${pos?.volts ?? 3.3}V (${comp.capacitanceUf ?? 10} µF decoupling model)`
          : 'Discharged / unbridged',
      };
      continue;
    }

    if (comp.type === 'push-button') {
      const inHigh = highReach.has(pinKey(comp.id, 'in'));
      componentStates[comp.id] = {
        active: Boolean(comp.pressed),
        energized: inHigh,
        level: comp.pressed && inHigh ? 'HIGH' : 'LOW',
        currentMa: 0,
        note: comp.pressed ? 'Pressed (contacts closed)' : 'Released (open circuit)',
      };
      continue;
    }

    if (comp.type === 'switch') {
      const inHigh = highReach.has(pinKey(comp.id, 'in'));
      componentStates[comp.id] = {
        active: Boolean(comp.closed),
        energized: inHigh,
        level: comp.closed && inHigh ? 'HIGH' : 'LOW',
        currentMa: 0,
        note: comp.closed ? 'Closed (conducting)' : 'Open (isolated)',
      };
      continue;
    }

    if (comp.type === 'logic-gate') {
      const aHigh = highReach.has(pinKey(comp.id, 'inA'));
      const bHigh = highReach.has(pinKey(comp.id, 'inB'));
      const outHigh = highReach.has(pinKey(comp.id, 'out'));
      componentStates[comp.id] = {
        active: outHigh,
        energized: aHigh || bHigh || outHigh,
        level: outHigh ? 'HIGH' : 'LOW',
        currentMa: 1,
        note: `${comp.gateKind ?? 'AND'}(A=${aHigh ? 1 : 0}, B=${bHigh ? 1 : 0}) -> Y=${outHigh ? 1 : 0}`,
      };
      continue;
    }

    if (comp.type === 'digital-ic') {
      const inHigh = highReach.has(pinKey(comp.id, 'in'));
      const outHigh = highReach.has(pinKey(comp.id, 'out'));
      componentStates[comp.id] = {
        active: outHigh,
        energized: true,
        level: outHigh ? 'HIGH' : 'LOW',
        currentMa: 1,
        note: `${comp.icKind ?? 'INVERTER'}(IN=${inHigh ? 1 : 0}) -> OUT=${outHigh ? 1 : 0}`,
      };
      continue;
    }

    if (comp.type === 'resistor' || comp.type === 'potentiometer') {
      const effOhms = getEffectiveResistanceOhms(comp);
      const pA = comp.type === 'resistor' ? 'a' : 'in';
      const pB = comp.type === 'resistor' ? 'b' : 'wiper';
      const energized = highReach.has(pinKey(comp.id, pA)) || highReach.has(pinKey(comp.id, pB));
      componentStates[comp.id] = {
        active: energized,
        energized,
        level: energized ? 'HIGH' : 'LOW',
        currentMa: 0,
        note: `${effOhms} Ω effective resistance`,
      };
      continue;
    }

    if (comp.type === 'power-source') {
      const vccHigh = highReach.has(pinKey(comp.id, 'vcc'));
      componentStates[comp.id] = {
        active: vccHigh && !shortDetected,
        energized: vccHigh,
        level: vccHigh ? 'HIGH' : 'LOW',
        currentMa: Number(totalEstimatedMa.toFixed(2)),
        note: comp.gpioPinId
          ? `GPIO ${comp.gpioPinId} driver (${vccHigh ? 'HIGH' : 'LOW'})`
          : `${comp.voltageVolts ?? 3.3} V bounded DC source`,
      };
      continue;
    }

    componentStates[comp.id] = {
      active: true,
      energized: false,
      level: 'LOW',
      currentMa: 0,
      note: 'Conductive routing node',
    };
  }

  const powerPresent = highSeeds.length > 0;
  const groundPresent = lowSeeds.length > 0;

  if (components.length > 0 && !powerPresent) {
    warnings.push({
      id: 'warn-no-power',
      severity: 'warn',
      code: 'UNPOWERED',
      message: 'No Virtual Power Source or GPIO HIGH driver placed in workspace.',
    });
  }

  return {
    valid: !shortDetected && powerPresent && groundPresent && warnings.every((w) => w.severity !== 'error'),
    powerPresent,
    groundPresent,
    shortDetected,
    totalEstimatedMa: Number(totalEstimatedMa.toFixed(2)),
    ledLitCount,
    buzzerActiveCount,
    pinLevels,
    componentStates,
    warnings,
    assumptionsNote:
      'Bounded educational DC threshold & digital logic model (Vf=2.0V LED, ideal switches, no transient SPICE solver).',
  };
}

export function createStarterCircuit(presetId: StarterCircuitId): {
  title: string;
  components: WorkbenchComponent[];
  wires: WorkbenchWire[];
} {
  if (presetId === 'led-basic') {
    return {
      title: 'Starter 1: Basic Current-Limited LED Circuit',
      components: [
        { id: 'pwr-1', type: 'power-source', label: '3.3V Supply', x: 60, y: 120, rotation: 0, voltageVolts: 3.3 },
        { id: 'res-1', type: 'resistor', label: 'R1 (220 Ω)', x: 220, y: 112, rotation: 0, resistanceOhms: 220 },
        { id: 'led-1', type: 'led', label: 'LED1 (Emerald)', x: 380, y: 112, rotation: 0, ledColor: 'emerald' },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'pwr-1', fromPinId: 'vcc', toComponentId: 'res-1', toPinId: 'a', color: '#10b981' },
        { id: 'w-2', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#38bdf8' },
        { id: 'w-3', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'pwr-1', toPinId: 'gnd', color: '#94a3b8' },
      ],
    };
  }

  if (presetId === 'button-led') {
    return {
      title: 'Starter 2: Push-Button Controlled LED',
      components: [
        { id: 'pwr-1', type: 'power-source', label: '3.3V Supply', x: 48, y: 130, rotation: 0, voltageVolts: 3.3 },
        { id: 'btn-1', type: 'push-button', label: 'BTN1 (Momentary)', x: 185, y: 118, rotation: 0, pressed: false },
        { id: 'res-1', type: 'resistor', label: 'R1 (220 Ω)', x: 325, y: 118, rotation: 0, resistanceOhms: 220 },
        { id: 'led-1', type: 'led', label: 'LED1', x: 465, y: 118, rotation: 0, ledColor: 'emerald' },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'pwr-1', fromPinId: 'vcc', toComponentId: 'btn-1', toPinId: 'in', color: '#10b981' },
        { id: 'w-2', fromComponentId: 'btn-1', fromPinId: 'out', toComponentId: 'res-1', toPinId: 'a', color: '#38bdf8' },
        { id: 'w-3', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#38bdf8' },
        { id: 'w-4', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'pwr-1', toPinId: 'gnd', color: '#94a3b8' },
      ],
    };
  }

  if (presetId === 'switch-circuit') {
    return {
      title: 'Starter 3: Toggle Switch + Potentiometer + Buzzer',
      components: [
        { id: 'pwr-1', type: 'power-source', label: '5V Bench Rail', x: 48, y: 130, rotation: 0, voltageVolts: 5.0 },
        { id: 'sw-1', type: 'switch', label: 'SW1 (Latch)', x: 180, y: 95, rotation: 0, closed: true },
        { id: 'pot-1', type: 'potentiometer', label: 'POT1 (1 kΩ)', x: 320, y: 95, rotation: 0, resistanceOhms: 1000, potPercent: 25 },
        { id: 'led-1', type: 'led', label: 'LED1 (Amber)', x: 460, y: 95, rotation: 0, ledColor: 'amber' },
        { id: 'buz-1', type: 'buzzer', label: 'BZ1 (Piezo)', x: 320, y: 205, rotation: 0 },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'pwr-1', fromPinId: 'vcc', toComponentId: 'sw-1', toPinId: 'in', color: '#10b981' },
        { id: 'w-2', fromComponentId: 'sw-1', fromPinId: 'out', toComponentId: 'pot-1', toPinId: 'in', color: '#38bdf8' },
        { id: 'w-3', fromComponentId: 'pot-1', fromPinId: 'wiper', toComponentId: 'led-1', toPinId: 'anode', color: '#38bdf8' },
        { id: 'w-4', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'pwr-1', toPinId: 'gnd', color: '#94a3b8' },
        { id: 'w-5', fromComponentId: 'sw-1', fromPinId: 'out', toComponentId: 'buz-1', toPinId: 'pos', color: '#f59e0b' },
        { id: 'w-6', fromComponentId: 'buz-1', fromPinId: 'neg', toComponentId: 'pwr-1', toPinId: 'gnd', color: '#94a3b8' },
      ],
    };
  }

  if (presetId === 'logic-gate') {
    return {
      title: 'Starter 4: 2-Input AND Logic Gate Circuit',
      components: [
        { id: 'pwr-1', type: 'power-source', label: '3.3V Logic Rail', x: 40, y: 120, rotation: 0, voltageVolts: 3.3 },
        { id: 'btn-a', type: 'push-button', label: 'Input A Button', x: 165, y: 65, rotation: 0, pressed: true },
        { id: 'sw-b', type: 'switch', label: 'Input B Switch', x: 165, y: 165, rotation: 0, closed: false },
        { id: 'gate-1', type: 'logic-gate', label: 'U1 (AND Gate)', x: 310, y: 112, rotation: 0, gateKind: 'AND' },
        { id: 'res-1', type: 'resistor', label: 'R1 (330 Ω)', x: 440, y: 118, rotation: 0, resistanceOhms: 330 },
        { id: 'led-1', type: 'led', label: 'Y Output LED', x: 440, y: 215, rotation: 0, ledColor: 'emerald' },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'pwr-1', fromPinId: 'vcc', toComponentId: 'btn-a', toPinId: 'in', color: '#10b981' },
        { id: 'w-2', fromComponentId: 'pwr-1', fromPinId: 'vcc', toComponentId: 'sw-b', toPinId: 'in', color: '#10b981' },
        { id: 'w-3', fromComponentId: 'btn-a', fromPinId: 'out', toComponentId: 'gate-1', toPinId: 'inA', color: '#38bdf8' },
        { id: 'w-4', fromComponentId: 'sw-b', fromPinId: 'out', toComponentId: 'gate-1', toPinId: 'inB', color: '#38bdf8' },
        { id: 'w-5', fromComponentId: 'gate-1', fromPinId: 'out', toComponentId: 'res-1', toPinId: 'a', color: '#a78bfa' },
        { id: 'w-6', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#a78bfa' },
        { id: 'w-7', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'pwr-1', toPinId: 'gnd', color: '#94a3b8' },
      ],
    };
  }

  // gpio-led
  return {
    title: 'Starter 5: GPIO PA7-Driven Virtual LED',
    components: [
      { id: 'pwr-gpio', type: 'power-source', label: 'GPIO Pin PA7 Driver', x: 55, y: 120, rotation: 0, voltageVolts: 3.3, gpioPinId: 'PA7' },
      { id: 'res-1', type: 'resistor', label: 'R1 (220 Ω)', x: 225, y: 112, rotation: 0, resistanceOhms: 220 },
      { id: 'led-1', type: 'led', label: 'GPIO Status LED', x: 390, y: 112, rotation: 0, ledColor: 'emerald' },
    ],
    wires: [
      { id: 'w-1', fromComponentId: 'pwr-gpio', fromPinId: 'vcc', toComponentId: 'res-1', toPinId: 'a', color: '#10b981' },
      { id: 'w-2', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#38bdf8' },
      { id: 'w-3', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'pwr-gpio', toPinId: 'gnd', color: '#94a3b8' },
    ],
  };
}
