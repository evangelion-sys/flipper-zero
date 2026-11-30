import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  SimulationError,
  type SimulationContext,
  type SimulationModuleDescriptor,
} from '@/core/simulation/types';
import {
  executeI2cTransaction,
  I2C_CATALOG_PERIPHERALS,
  validateI2c7BitAddress,
  type I2cTransactionResult,
  type I2cVirtualPeripheral,
} from '@/core/electronics/serialProtocols';

export interface I2cLabState extends Record<string, unknown> {
  registeredPeripherals: I2cVirtualPeripheral[];
  scanPerformed: boolean;
  scannedAddresses: string[];
  targetAddress7Bit: number;
  selectedRegisterHex: string;
  operation: 'read' | 'write';
  writeValueHex: string;
  transactionCount: number;
  lastResult: I2cTransactionResult | null;
}

function cloneCatalog(): I2cVirtualPeripheral[] {
  return I2C_CATALOG_PERIPHERALS.map((p) => ({
    ...p,
    registers: p.registers.map((r) => ({ ...r })),
  }));
}

export class I2cLabModule extends BaseSimulationModule<I2cLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'electronics-i2c',
    name: 'I²C Two-Wire Bus Module',
    version: '1.0.0',
    description:
      'Virtual 7-bit I²C address registry, bus scanner, START/STOP conditions, ACK/NACK handshakes, and synthetic peripheral registers.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['gpio'],
    requiredPeripherals: ['display', 'gpio'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private registeredPeripherals: I2cVirtualPeripheral[] = cloneCatalog();
  private scanPerformed = false;
  private scannedAddresses: string[] = [];
  private targetAddress7Bit = 0x48;
  private selectedRegisterHex = '0x00';
  private operation: 'read' | 'write' = 'read';
  private writeValueHex = '0xAA';
  private transactionCount = 0;
  private lastResult: I2cTransactionResult | null = null;

  protected onInitialize(context: SimulationContext): void {
    this.registeredPeripherals = cloneCatalog();
    this.scanPerformed = false;
    this.scannedAddresses = [];
    this.targetAddress7Bit = 0x48;
    this.selectedRegisterHex = '0x00';
    this.operation = 'read';
    this.writeValueHex = '0xAA';
    this.transactionCount = 0;
    this.lastResult = null;
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.scanBus(context);
  }

  protected onStop(_context: SimulationContext): void {}

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'scan') {
      this.scanBus(this.context);
      return;
    }

    if (action === 'select-target') {
      if (typeof payload?.address7Bit === 'number') {
        const check = validateI2c7BitAddress(payload.address7Bit);
        if (!check.valid) {
          throw new SimulationError('INVALID_PERIPHERAL_INPUT', check.reason ?? 'Invalid I²C address.');
        }
        this.targetAddress7Bit = payload.address7Bit;
        const dev = this.registeredPeripherals.find((p) => p.address7Bit === this.targetAddress7Bit);
        if (dev && dev.registers.length > 0 && typeof payload?.registerHex !== 'string') {
          this.selectedRegisterHex = dev.registers[0].regHex;
        }
      }
      if (typeof payload?.registerHex === 'string') {
        this.selectedRegisterHex = payload.registerHex;
      }
      if (payload?.operation === 'read' || payload?.operation === 'write') {
        this.operation = payload.operation;
      }
      if (typeof payload?.writeValueHex === 'string') {
        this.writeValueHex = payload.writeValueHex;
      }
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'add-peripheral') {
      const addr = Number(payload?.address7Bit);
      const check = validateI2c7BitAddress(addr);
      if (!check.valid) {
        throw new SimulationError('INVALID_PERIPHERAL_INPUT', check.reason ?? 'Invalid I²C address.');
      }
      if (this.registeredPeripherals.some((p) => p.address7Bit === addr)) {
        throw new SimulationError(
          'INVALID_PERIPHERAL_INPUT',
          `Address 0x${addr.toString(16).toUpperCase().padStart(2, '0')} is already attached on the virtual I²C bus.`,
        );
      }
      const catalogMatch = I2C_CATALOG_PERIPHERALS.find((p) => p.address7Bit === addr);
      const addrHex = `0x${addr.toString(16).toUpperCase().padStart(2, '0')}`;
      const added: I2cVirtualPeripheral = catalogMatch
        ? { ...catalogMatch, registers: catalogMatch.registers.map((r) => ({ ...r })) }
        : {
            id: `custom-i2c-${addrHex.toLowerCase()}`,
            address7Bit: addr,
            addressHex: addrHex,
            name: typeof payload?.name === 'string' && payload.name.trim() ? payload.name.trim() : `Custom Sensor (${addrHex})`,
            modelSummary: 'Custom user-added virtual 7-bit I²C peripheral.',
            registers: [
              { regHex: '0x00', name: 'DATA_REG', writable: true, valueHex: '0x2A', description: 'General synthetic byte' },
            ],
            synthetic: true,
          };
      this.registeredPeripherals = [...this.registeredPeripherals, added];
      this.targetAddress7Bit = addr;
      this.selectedRegisterHex = added.registers[0]?.regHex ?? '0x00';
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'remove-peripheral') {
      const addr = Number(payload?.address7Bit);
      this.registeredPeripherals = this.registeredPeripherals.filter((p) => p.address7Bit !== addr);
      this.scannedAddresses = this.registeredPeripherals.map((p) => p.addressHex);
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'execute') {
      const addr =
        typeof payload?.address7Bit === 'number' ? payload.address7Bit : this.targetAddress7Bit;
      const op =
        payload?.operation === 'read' || payload?.operation === 'write'
          ? payload.operation
          : this.operation;
      const regHex =
        typeof payload?.registerHex === 'string' ? payload.registerHex : this.selectedRegisterHex;
      const writeVal =
        typeof payload?.writeValueHex === 'string' ? payload.writeValueHex : this.writeValueHex;

      this.targetAddress7Bit = addr;
      this.operation = op;
      this.selectedRegisterHex = regHex;
      this.writeValueHex = writeVal;

      const { result, updatedPeripherals } = executeI2cTransaction({
        address7Bit: addr,
        operation: op,
        registerHex: regHex,
        writeValueHex: writeVal,
        registeredPeripherals: this.registeredPeripherals,
      });

      this.registeredPeripherals = updatedPeripherals;
      this.lastResult = result;
      this.transactionCount += 1;
      this.syncDisplay(this.context);

      const summary = `I²C ${result.operation.toUpperCase()} ${result.addressHex} reg=${result.registerHex} -> ${result.dataHex} (${result.acknowledged ? 'ACK' : 'NACK'})`;
      this.context.emit('lab:signal-generated', {
        sessionId: this.context.sessionId,
        deviceId: this.context.deviceId,
        labId: 'i2c',
        summary,
        seed: this.context.prng.initialSeed,
        synthetic: true,
      });

      this.context.emit('logic:signal-frame', {
        sessionId: this.context.sessionId,
        deviceId: this.context.deviceId,
        sourceLab: 'i2c',
        protocolHint: 'i2c',
        sampleRateHz: 300_000,
        timeStepUs: 3.33,
        summary,
        channels: [
          { id: 'CH0', name: 'SDA', color: '#10b981', samples: result.sdaSamples },
          { id: 'CH1', name: 'SCL', color: '#38bdf8', samples: result.sclSamples },
        ],
      });
    }
  }

  public getState(): I2cLabState {
    return {
      registeredPeripherals: this.registeredPeripherals.map((p) => ({
        ...p,
        registers: p.registers.map((r) => ({ ...r })),
      })),
      scanPerformed: this.scanPerformed,
      scannedAddresses: [...this.scannedAddresses],
      targetAddress7Bit: this.targetAddress7Bit,
      selectedRegisterHex: this.selectedRegisterHex,
      operation: this.operation,
      writeValueHex: this.writeValueHex,
      transactionCount: this.transactionCount,
      lastResult: this.lastResult,
    };
  }

  private scanBus(context: SimulationContext): void {
    this.scanPerformed = true;
    this.scannedAddresses = this.registeredPeripherals
      .map((p) => p.addressHex)
      .sort();
    this.syncDisplay(context);
    context.log(
      'info',
      `I²C virtual bus scan found ${this.scannedAddresses.length} device(s): ${this.scannedAddresses.join(', ') || 'none'}`,
    );
  }

  private syncDisplay(context: SimulationContext): void {
    const addrHex = `0x${this.targetAddress7Bit.toString(16).toUpperCase().padStart(2, '0')}`;
    context.peripherals.display.writeScreen('I²C Bus Lab', [
      `Bus: ${this.registeredPeripherals.length} virtual slaves`,
      `Target: ${addrHex} (${this.operation.toUpperCase()})`,
      this.lastResult
        ? `Last: ${this.lastResult.acknowledged ? 'ACK' : 'NACK'} ${this.lastResult.dataHex}`
        : 'Ready for scan / R/W',
    ]);
  }
}
