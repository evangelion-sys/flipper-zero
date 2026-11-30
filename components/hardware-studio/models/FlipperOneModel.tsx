'use client';

import React, { useEffect, useMemo } from 'react';
import { ModelLayerId } from '@/core/hardware-studio/types';
import { FLIPPER_ONE_COMPONENTS } from '@/core/hardware-studio/flipperOneComponents';
import { SelectablePart } from '@/components/hardware-studio/models/SelectablePart';
import {
  createCenteredBevelGeometry,
  createConceptualPcbTexture,
  createOneScreenTexture,
} from '@/components/hardware-studio/models/proceduralMaterials';

// Scale: 1 unit = 25 mm -> Flipper One 155 x 67 x 40 mm = 6.20 x 2.68 x 1.60 units
const ONE_W = 6.2;
const ONE_H = 2.68;
const ONE_D = 1.6;

interface FlipperOneModelProps {
  selectedId: string | null;
  hoveredId: string | null;
  exploded: boolean;
  layerVisibility: Record<ModelLayerId, boolean>;
  onSelect: (componentId: string) => void;
  onHoverChange: (componentId: string | null) => void;
}

function getExplode(id: string): [number, number, number] {
  const found = FLIPPER_ONE_COMPONENTS.find((c) => c.id === id);
  return found ? found.explodeOffset : [0, 0, 0];
}

export function FlipperOneModel({
  selectedId,
  hoveredId,
  exploded,
  layerVisibility,
  onSelect,
  onHoverChange,
}: FlipperOneModelProps) {
  const screenTex = useMemo(() => createOneScreenTexture(), []);
  const pcbTex = useMemo(() => createConceptualPcbTexture('RK3576 + RP2350B · CONCEPTUAL'), []);

  const geometries = useMemo(() => {
    const mainBody = createCenteredBevelGeometry(ONE_W, ONE_H, ONE_D * 0.72, 0.36, 0.07);
    const backPlate = createCenteredBevelGeometry(4.85, 2.1, 0.24, 0.24, 0.04);
    const displayFrame = createCenteredBevelGeometry(2.85, 1.72, 0.1, 0.12, 0.02);
    const m2Card = createCenteredBevelGeometry(1.78, 0.88, 0.06, 0.04, 0.01);
    const pcbGeo = createCenteredBevelGeometry(5.2, 2.05, 0.08, 0.12, 0.015);
    return { mainBody, backPlate, displayFrame, m2Card, pcbGeo };
  }, []);

  useEffect(() => {
    return () => {
      screenTex?.dispose();
      pcbTex?.dispose();
      geometries.mainBody.dispose();
      geometries.backPlate.dispose();
      geometries.displayFrame.dispose();
      geometries.m2Card.dispose();
      geometries.pcbGeo.dispose();
    };
  }, [geometries, pcbTex, screenTex]);

  return (
    <group name="flipper-one-assembly" position={[0, 0.1, 0]}>
      {/* Main Workstation Body Shell */}
      <SelectablePart
        componentId="fo-main-body"
        visible={layerVisibility['exterior-case']}
        explodeOffset={getExplode('fo-main-body')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.mainBody} position={[0, 0, 0.1]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#202630"
            roughness={0.44}
            metalness={0.18}
            clearcoat={0.14}
          />
        </mesh>
        {/* Recessed M.2 rear bay frame */}
        <mesh position={[-0.2, 0, -0.45]}>
          <boxGeometry args={[4.4, 1.8, 0.12]} />
          <meshStandardMaterial color="#12161C" roughness={0.65} metalness={0.15} />
        </mesh>
      </SelectablePart>

      {/* 256 x 144 Grayscale Auxiliary Display */}
      <SelectablePart
        componentId="fo-display-panel"
        visible={layerVisibility.display}
        explodeOffset={getExplode('fo-display-panel')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.displayFrame} position={[-1.15, 0.12, 0.68]}>
          <meshStandardMaterial color="#0E1217" roughness={0.28} metalness={0.2} />
        </mesh>
        <mesh position={[-1.15, 0.12, 0.735]}>
          <planeGeometry args={[2.56, 1.44]} />
          <meshStandardMaterial
            map={screenTex ?? undefined}
            color={screenTex ? '#FFFFFF' : '#64748B'}
            roughness={0.2}
            metalness={0.05}
            emissive="#123026"
            emissiveIntensity={0.2}
          />
        </mesh>
      </SelectablePart>

      {/* Tactile Controls & Touchpad Cluster */}
      <SelectablePart
        componentId="fo-front-controls"
        visible={layerVisibility.buttons}
        explodeOffset={getExplode('fo-front-controls')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        {/* Capacitive pad & input plate */}
        <mesh position={[1.55, 0.34, 0.7]} castShadow>
          <boxGeometry args={[1.65, 1.02, 0.08]} />
          <meshStandardMaterial color="#151B22" roughness={0.38} metalness={0.22} />
        </mesh>
        {/* Directional & action keys */}
        {[-0.55, 0, 0.55].map((dx, i) => (
          <mesh key={i} position={[1.55 + dx, -0.58, 0.7]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.21, 0.22, 0.09, 24]} />
            <meshStandardMaterial
              color={i === 1 ? '#10B981' : '#334155'}
              roughness={0.38}
              metalness={0.18}
            />
          </mesh>
        ))}
      </SelectablePart>

      {/* Interchangeable Rear Back Plate */}
      <SelectablePart
        componentId="fo-back-plate"
        visible={layerVisibility['exterior-case']}
        explodeOffset={getExplode('fo-back-plate')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.backPlate} position={[-0.2, -0.05, -0.68]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#2D3542"
            roughness={0.4}
            metalness={0.28}
            clearcoat={0.18}
          />
        </mesh>
      </SelectablePart>

      {/* M.2 Key-B Expansion Slot & Insertable Module */}
      <SelectablePart
        componentId="fo-m2-bay"
        visible={layerVisibility['expansion-hardware']}
        explodeOffset={getExplode('fo-m2-bay')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        {/* Key-B connector socket */}
        <mesh position={[0.72, 0, -0.5]}>
          <boxGeometry args={[0.26, 0.96, 0.14]} />
          <meshStandardMaterial color="#0F172A" roughness={0.5} metalness={0.2} />
        </mesh>
        {/* M.2 Key-B Module Card */}
        <mesh geometry={geometries.m2Card} position={[-0.24, 0, -0.52]} castShadow>
          <meshStandardMaterial color="#065F46" roughness={0.42} metalness={0.25} />
        </mesh>
        {/* Retention standoff screw */}
        <mesh position={[-1.12, 0, -0.52]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.12, 16]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.22} metalness={0.9} />
        </mesh>
      </SelectablePart>

      {/* Detachable RF Antenna Rail */}
      <SelectablePart
        componentId="fo-antenna-rail"
        visible={layerVisibility['expansion-hardware']}
        explodeOffset={getExplode('fo-antenna-rail')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[0, 1.38, -0.28]} castShadow>
          <boxGeometry args={[4.4, 0.18, 0.42]} />
          <meshStandardMaterial color="#3B4252" roughness={0.36} metalness={0.55} />
        </mesh>
        {/* Twin SMA coaxial stubs */}
        {[-1.4, 1.4].map((x, idx) => (
          <mesh key={idx} position={[x, 1.56, -0.28]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 0.24, 16]} />
            <meshStandardMaterial color="#D4AF37" roughness={0.25} metalness={0.9} />
          </mesh>
        ))}
      </SelectablePart>

      {/* Dual RJ45 Gigabit Ethernet Ports */}
      <SelectablePart
        componentId="fo-dual-rj45"
        visible={layerVisibility.connectors}
        explodeOffset={getExplode('fo-dual-rj45')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        {[-0.45, 0.45].map((dy, idx) => (
          <mesh key={idx} position={[-3.08, dy, 0.05]} castShadow>
            <boxGeometry args={[0.24, 0.62, 0.68]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.28} metalness={0.85} />
          </mesh>
        ))}
      </SelectablePart>

      {/* HDMI 2.1, Dual USB-C 3.1 & USB-A 3.1 Bay */}
      <SelectablePart
        componentId="fo-usb-hdmi-io"
        visible={layerVisibility.connectors}
        explodeOffset={getExplode('fo-usb-hdmi-io')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        {/* Full-size HDMI 2.1 */}
        <mesh position={[-1.05, -1.32, 0.06]}>
          <boxGeometry args={[0.72, 0.16, 0.34]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.3} metalness={0.85} />
        </mesh>
        {/* 2x USB-C 3.1 */}
        {[-0.1, 0.55].map((x, idx) => (
          <mesh key={idx} position={[x, -1.32, 0.06]}>
            <boxGeometry args={[0.42, 0.14, 0.2]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.25} metalness={0.88} />
          </mesh>
        ))}
        {/* USB-A 3.1 Host */}
        <mesh position={[1.45, -1.32, 0.06]}>
          <boxGeometry args={[0.68, 0.16, 0.34]} />
          <meshStandardMaterial color="#2563EB" roughness={0.35} metalness={0.55} />
        </mesh>
      </SelectablePart>

      {/* microSD, Nano-SIM & 3.5mm Audio Bay */}
      <SelectablePart
        componentId="fo-media-sim-bay"
        visible={layerVisibility.connectors}
        explodeOffset={getExplode('fo-media-sim-bay')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh position={[3.08, -0.1, 0.06]}>
          <boxGeometry args={[0.14, 1.15, 0.44]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* 3.5mm TRRS ring */}
        <mesh position={[3.14, -0.45, 0.06]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
          <meshStandardMaterial color="#D4AF37" roughness={0.25} metalness={0.88} />
        </mesh>
      </SelectablePart>

      {/* Conceptual Main SoC + Auxiliary MCU PCB Carrier */}
      <SelectablePart
        componentId="fo-conceptual-soc-pcb"
        visible={layerVisibility.mainboard}
        explodeOffset={getExplode('fo-conceptual-soc-pcb')}
        exploded={exploded}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={onSelect}
        onHoverChange={onHoverChange}
      >
        <mesh geometry={geometries.pcbGeo} position={[0, 0, 0.08]}>
          <meshStandardMaterial
            map={pcbTex ?? undefined}
            color={pcbTex ? '#FFFFFF' : '#10B981'}
            roughness={0.48}
            metalness={0.2}
          />
        </mesh>
      </SelectablePart>
    </group>
  );
}
