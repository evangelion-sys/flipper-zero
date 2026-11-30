'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { Vector3Tuple } from '@/core/hardware-studio/types';

const _targetVec = new THREE.Vector3();

interface SelectablePartProps {
  componentId: string;
  visible?: boolean;
  explodeOffset: Vector3Tuple;
  exploded: boolean;
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHoverChange: (id: string | null) => void;
  children: React.ReactNode;
}

export function SelectablePart({
  componentId,
  visible = true,
  explodeOffset,
  exploded,
  selectedId,
  hoveredId,
  onSelect,
  onHoverChange,
  children,
}: SelectablePartProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef(0);

  const isSelected = selectedId === componentId;
  const isHovered = hoveredId === componentId;

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of materials) {
        if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
          if (mat.userData.baseEmissive === undefined) {
            mat.userData.baseEmissive = mat.emissive.getHex();
            mat.userData.baseEmissiveIntensity = mat.emissiveIntensity;
          }
          if (isSelected) {
            mat.emissive.setHex(0x10b981);
            mat.emissiveIntensity = 0.38;
          } else if (isHovered) {
            mat.emissive.setHex(0x34d399);
            mat.emissiveIntensity = 0.2;
          } else {
            mat.emissive.setHex(mat.userData.baseEmissive as number);
            mat.emissiveIntensity = mat.userData.baseEmissiveIntensity as number;
          }
        }
      }
    });
  }, [isHovered, isSelected]);

  useFrame((_state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const target = exploded ? 1 : 0;
    if (Math.abs(progressRef.current - target) < 0.001 && progressRef.current === target) {
      return;
    }

    progressRef.current = THREE.MathUtils.damp(progressRef.current, target, 7.5, Math.min(delta, 0.1));
    if (Math.abs(progressRef.current - target) < 0.002) {
      progressRef.current = target;
    }

    _targetVec.set(
      explodeOffset[0] * progressRef.current,
      explodeOffset[1] * progressRef.current,
      explodeOffset[2] * progressRef.current,
    );
    group.position.copy(_targetVec);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!visible) return;
    e.stopPropagation();
    onSelect(componentId);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!visible) return;
    e.stopPropagation();
    onHoverChange(componentId);
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (hoveredId === componentId) {
      onHoverChange(null);
    }
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'default';
    }
  };

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined' && document.body.style.cursor === 'pointer') {
        document.body.style.cursor = 'default';
      }
    };
  }, []);

  return (
    <group
      ref={groupRef}
      name={componentId}
      visible={visible}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {children}
    </group>
  );
}
