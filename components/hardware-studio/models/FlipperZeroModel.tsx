'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ModelLayerId } from '@/core/hardware-studio/types';
import { FLIPPER_ZERO_COMPONENTS } from '@/core/hardware-studio/flipperZeroComponents';
import { SelectablePart } from '@/components/hardware-studio/models/SelectablePart';
import {
  createCenteredBevelGeometry,
  createConceptualPcbTexture,
  createZeroScreenTexture,
} from '@/components/hardware-studio/models/proceduralMaterials';

// Scale: 1 unit = 25 mm -> Flipper Zero 100.3 x 40.1 x 25.6 mm = 4.012 x 1.604 x 1.024 units
const ZERO_W = 4.012;
const ZERO_H = 1.604;
const ZERO_D = 1.024;

interface FlipperZeroModelProps {
  selectedId: string | null;
  hoveredId: string | null;
  exploded: boolean;
  layerVisibility: Record<ModelLayerId, boolean>;
  onSelect: (componentId: string) => void;
  onHoverChange: (componentId: string | null) => void;
}

function getExplode(id: string): [number, number, number] {
  const found = FLIPPER_ZERO_COMPONENTS.find((c) => c.id === id);
  return found ? found.explodeOffset : [0, 0, 0];
}

export function FlipperZeroModel({
  selectedId,
  hoveredId,
  exploded,
  layerVisibility,
  onSelect,
  onHoverChange,
}: FlipperZeroModelProps) {
  const screenTex = useMemo(() => createZeroScreenTexture(), []);
  const pcbTex = useMemo(() => createConceptualPcbTexture('STM32WB55RG · CONCEPTUAL'), []);

  const geometries = useMemo(() => {
    const frontShell = createCenteredBevelGeometry(ZERO_W, ZERO_H, ZERO_D * 0.48, 0.34, 0.05);
    const rearShell = createCenteredBevelGeometry(ZERO_W, ZERO_H, ZERO_D * 0.46, 0.34, 0.05);
    const bezelFrame = createCenteredBevelGeometry(1.76, 1.04, 0.08, 0.1, 0.015);
    const pcbGeo = createCenteredBevelGeometry(3.45, 1.24, 0.07, 0.12, 0.01);
    const batteryGeo = createCenteredBevelGeometry(1.85, 0.96, 0.24, 0.08, 0.02);
    return { frontShell, rearShell, bezelFrame, pcbGeo, batteryGeo };
  }, []);

  useEffect(() => {
    return () => {
      screenTex?.dispose();
      pcbTex?.dispose();
      geometries.frontShell.dispose();
      geometries.rearShell.dispose();
      geometries.bezelFrame.dispose();
      geometries.pcbGeo.dispose();
      geometries.batteryGeo.dispose();
    };
  }, [geometries, pcbTex, screenTex]);

  const gpioPins = useMemo(() => {
    const pins: Array<[number, number]> = [];
    for (let i = 0; i < 9; i++) {
      const x = -0.78 + i * 0.17;
      pins.push([x, -0.055], [x, 0.055]);
    }
    return pins;
  }, []);

  return (
    <group name="flipper-zero-assembly" position={[0, 0.05, 0]}>
      {/* Front Enclosure Shell */}
      <SelectablePart
        componentId="fz-enclosure-front"
        visible={layerVisibility['exterior-case']}
        explodeOffset={getExplode('fz-enclosure-front')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.frontShell} position={[0, 0, 0.22]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#D9DDE3"
            roughness={0.42}
            metalness={0.05}
            clearcoat={0.12}
          />
        </mesh>
        {/* Orange signature bezel band */}
        <mesh position={[-0.82, 0.02, 0.45]}>
          <boxGeometry args={[1.88, 1.16, 0.04]} />
          <meshStandardMaterial color="#EA6C1A" roughness={0.35} metalness={0.08} />
        </mesh>
      </SelectablePart>

      {/* Rear Enclosure Shell */}
      <SelectablePart
        componentId="fz-enclosure-rear"
        visible={layerVisibility['exterior-case']}
        explodeOffset={getExplode('fz-enclosure-rear')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.rearShell} position={[0, 0, -0.25]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#262C36"
            roughness={0.55}
            metalness={0.08}
            clearcoat={0.08}
          />
        </mesh>
        {/* Lanyard eyelet ring */}
        <mesh position={[-1.96, -0.45, -0.15]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.12, 0.035, 10, 24]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.35} metalness={0.7} />
        </mesh>
      </SelectablePart>

      {/* 1.4" Monochrome LCD Display */}
      <SelectablePart
        componentId="fz-display-lcd"
        visible={layerVisibility.display}
        explodeOffset={getExplode('fz-display-lcd')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.bezelFrame} position={[-0.82, 0.02, 0.48]}>
          <meshStandardMaterial color="#181B20" roughness={0.28} metalness={0.15} />
        </mesh>
        <mesh position={[-0.82, 0.02, 0.525]}>
          <planeGeometry args={[1.56, 0.78]} />
          <meshStandardMaterial
            map={screenTex ?? undefined}
            color={screenTex ? '#FFFFFF' : '#E27A14'}
            roughness={0.25}
            metalness={0.04}
            emissive="#8A4505"
            emissiveIntensity={0.22}
          />
        </mesh>
      </SelectablePart>

      {/* 4-Way Directional Pad */}
      <SelectablePart
        componentId="fz-dpad-ring"
        visible={layerVisibility.buttons}
        explodeOffset={getExplode('fz-dpad-ring')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[0.85, 0.06, 0.49]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.48, 0.5, 0.08, 36]} />
          <meshStandardMaterial color="#EA6C1A" roughness={0.4} metalness={0.06} />
        </mesh>
        <mesh position={[0.85, 0.06, 0.525]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.04, 36]} />
          <meshStandardMaterial color="#E5E9F0" roughness={0.5} metalness={0.04} />
        </mesh>
      </SelectablePart>

      {/* Center OK Button */}
      <SelectablePart
        componentId="fz-center-ok"
        visible={layerVisibility.buttons}
        explodeOffset={getExplode('fz-center-ok')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[0.85, 0.06, 0.54]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.18, 0.08, 28]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.35} metalness={0.1} />
        </mesh>
      </SelectablePart>

      {/* Back Button */}
      <SelectablePart
        componentId="fz-back-button"
        visible={layerVisibility.buttons}
        explodeOffset={getExplode('fz-back-button')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[1.56, -0.32, 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.17, 0.08, 24]} />
          <meshStandardMaterial color="#E5E9F0" roughness={0.42} metalness={0.05} />
        </mesh>
      </SelectablePart>

      {/* Infrared Transceiver Window */}
      <SelectablePart
        componentId="fz-ir-window"
        visible={layerVisibility['exterior-case']}
        explodeOffset={getExplode('fz-ir-window')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[-1.92, 0.34, 0.12]} rotation={[0, 0, 0.25]} castShadow>
          <boxGeometry args={[0.24, 0.52, 0.62]} />
          <meshPhysicalMaterial
            color="#3B0B14"
            roughness={0.14}
            metalness={0.05}
            clearcoat={0.9}
            transparent
            opacity={0.86}
          />
        </mesh>
      </SelectablePart>

      {/* 18-Pin GPIO Expansion Header (Top edge) */}
      <SelectablePart
        componentId="fz-gpio-header"
        visible={layerVisibility.connectors}
        explodeOffset={getExplode('fz-gpio-header')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[-0.1, 0.79, 0]} castShadow>
          <boxGeometry args={[1.68, 0.09, 0.28]} />
          <meshStandardMaterial color="#171A21" roughness={0.55} metalness={0.1} />
        </mesh>
        {gpioPins.map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 0.84, pz]}>
            <cylinderGeometry args={[0.016, 0.016, 0.06, 8]} />
            <meshStandardMaterial color="#EAB308" roughness={0.22} metalness={0.9} />
          </mesh>
        ))}
      </SelectablePart>

      {/* USB-C Port & microSD Bay (Bottom edge) */}
      <SelectablePart
        componentId="fz-usbc-port"
        visible={layerVisibility.connectors}
        explodeOffset={getExplode('fz-usbc-port')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        {/* USB-C shroud */}
        <mesh position={[-0.5, -0.79, 0]}>
          <boxGeometry args={[0.38, 0.06, 0.16]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.28} metalness={0.85} />
        </mesh>
        {/* microSD slot */}
        <mesh position={[0.28, -0.79, 0]}>
          <boxGeometry args={[0.52, 0.04, 0.1]} />
          <meshStandardMaterial color="#11141A" roughness={0.7} metalness={0.1} />
        </mesh>
      </SelectablePart>

      {/* iButton 1-Wire Contacts (Tail edge) */}
      <SelectablePart
        componentId="fz-ibutton-pads"
        visible={layerVisibility.connectors}
        explodeOffset={getExplode('fz-ibutton-pads')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[2.01, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.05, 24]} />
          <meshStandardMaterial color="#D4AF37" roughness={0.25} metalness={0.88} />
        </mesh>
        <mesh position={[2.03, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.05, 20]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.2} metalness={0.92} />
        </mesh>
      </SelectablePart>

      {/* Conceptual Main PCB Carrier */}
      <SelectablePart
        componentId="fz-conceptual-pcb"
        visible={layerVisibility.mainboard}
        explodeOffset={getExplode('fz-conceptual-pcb')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.pcbGeo} position={[0, 0, 0.02]}>
          <meshStandardMaterial
            map={pcbTex ?? undefined}
            color={pcbTex ? '#FFFFFF' : '#10B981'}
            roughness={0.48}
            metalness={0.2}
          />
        </mesh>
      </SelectablePart>

      {/* Conceptual LiPo Battery Pack Block */}
      <SelectablePart
        componentId="fz-conceptual-battery"
        visible={layerVisibility['internal-assembly']}
        explodeOffset={getExplode('fz-conceptual-battery')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.batteryGeo} position={[-0.35, -0.02, -0.14]}>
          <meshStandardMaterial color="#64748B" roughness={0.35} metalness={0.65} />
        </mesh>
      </SelectablePart>
    </group>
  );
}
