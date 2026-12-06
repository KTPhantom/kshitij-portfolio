'use client'

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { scrollToSection } from '@/lib/scroll'
import { SECTIONS } from '@/data/portfolio'
import { flightState } from './flightState'
import {
  drawHud,
  drawNav,
  drawRadar,
  drawSys,
  HUD_SIZE,
  MFD_H,
  MFD_W,
  navRowAt,
  OSB,
  osbAt,
  resolveMonoFamily,
} from './displays'

/**
 * Events reach the scene from <body> (so the MFDs work beneath the DOM
 * layer), which means every click is raycast — including clicks on real
 * buttons and links, and clicks after the cockpit is hidden (three.js
 * raycasts invisible meshes). The MFDs only respond inside the cockpit and
 * never to a press that landed on a DOM control.
 */
const DOM_CONTROLS = 'a, button, input, textarea, select, label, [role="dialog"]'
function blockedByDom(e: ThreeEvent<PointerEvent | MouseEvent>) {
  if (flightState.heroProgress > 0.6) return true
  const target = e.nativeEvent.target
  return target instanceof Element && target.closest(DOM_CONTROLS) !== null
}

/* ------------------------------------------------------------------ */
/* Materials — shared, created once                                     */
/* ------------------------------------------------------------------ */

const useMaterials = () =>
  useMemo(
    () => ({
      frame: new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.42, metalness: 0.75 }),
      panel: new THREE.MeshStandardMaterial({ color: '#0c0d10', roughness: 0.86, metalness: 0.25 }),
      shield: new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.96, metalness: 0.1 }),
      bezel: new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.6, metalness: 0.5 }),
      button: new THREE.MeshStandardMaterial({ color: '#202227', roughness: 0.5, metalness: 0.4 }),
      glass: new THREE.MeshStandardMaterial({
        color: '#9fb6d9',
        roughness: 0.04,
        metalness: 1,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
      warn: new THREE.MeshStandardMaterial({ color: '#ff5f1f', emissive: '#ff5f1f', emissiveIntensity: 2.2 }),
    }),
    []
  )

/* ------------------------------------------------------------------ */
/* Canvas-texture display                                               */
/* ------------------------------------------------------------------ */

type Page = 'nav' | 'radar' | 'sys'

const PAGE_TARGET: Record<Page, string> = { nav: 'dossier', radar: 'missions', sys: 'dossier' }

function useCanvasTexture(w: number, h: number) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return { canvas, ctx, texture }
  }, [w, h])
}

const MFD_PLANE: [number, number] = [0.3, 0.3 * (MFD_H / MFD_W)]

const Mfd = ({ page, position }: { page: Page; position: [number, number, number] }) => {
  const { ctx, texture } = useCanvasTexture(MFD_W, MFD_H)
  const hover = useRef({ row: -1, osb: -1, inside: false })
  const dirty = useRef(true)
  const lastDraw = useRef(0)

  const draw = (t: number) => {
    const { row, osb, inside } = hover.current
    if (page === 'nav') drawNav(ctx, row, osb)
    else if (page === 'radar') drawRadar(ctx, t, osb, inside && osb === -1)
    else drawSys(ctx, osb, inside && osb === -1)
    texture.needsUpdate = true
  }

  useEffect(() => {
    let alive = true
    document.fonts.ready.then(() => {
      if (!alive) return
      resolveMonoFamily()
      dirty.current = true
    })
    return () => {
      alive = false
      texture.dispose()
    }
  }, [texture])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    // Radar animates at ~30fps; static pages redraw only when hover changes
    if (page === 'radar' ? t - lastDraw.current > 1 / 30 : dirty.current) {
      draw(t)
      lastDraw.current = t
      dirty.current = false
    }
  })

  const toCanvas = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const uv = e.uv ?? new THREE.Vector2(0.5, 0.5)
    return { x: uv.x * MFD_W, y: (1 - uv.y) * MFD_H }
  }

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (blockedByDom(e)) {
      if (hover.current.inside) onLeave()
      return
    }
    e.stopPropagation()
    const { x, y } = toCanvas(e)
    const osb = osbAt(x, y)
    const row = page === 'nav' && osb === -1 ? navRowAt(y) : -1
    const h = hover.current
    if (h.osb !== osb || h.row !== row || !h.inside) {
      hover.current = { row, osb, inside: true }
      dirty.current = true
    }
    document.body.style.cursor = 'pointer'
  }

  const onLeave = () => {
    hover.current = { row: -1, osb: -1, inside: false }
    dirty.current = true
    document.body.style.cursor = ''
  }

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (blockedByDom(e)) return
    e.stopPropagation()
    const { x, y } = toCanvas(e)
    const osb = osbAt(x, y)
    if (osb >= 0) return scrollToSection(OSB[osb].id)
    if (page === 'nav') {
      const row = navRowAt(y)
      if (row >= 0) return scrollToSection(SECTIONS[row + 1].id)
    }
    scrollToSection(PAGE_TARGET[page])
  }

  return (
    <group position={position}>
      <mesh onPointerMove={onMove} onPointerLeave={onLeave} onClick={onClick}>
        <planeGeometry args={MFD_PLANE} />
        <meshBasicMaterial map={texture} toneMapped={false} color={[1.35, 1.35, 1.35]} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* HUD combiner                                                         */
/* ------------------------------------------------------------------ */

const HudCombiner = ({ glass }: { glass: THREE.Material }) => {
  const { ctx, texture } = useCanvasTexture(HUD_SIZE, HUD_SIZE)
  const lastDraw = useRef(0)
  const matRef = useRef<THREE.MeshBasicMaterial>(null)

  useEffect(() => () => texture.dispose(), [texture])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (matRef.current) matRef.current.opacity = 0.95 * (1 - Math.min(1, flightState.heroProgress * 2.2))
    if (t - lastDraw.current < 1 / 30) return
    lastDraw.current = t
    drawHud(ctx, {
      roll: flightState.bank,
      pitch: flightState.pitch,
      heading: flightState.heading,
      speed: 420 + Math.min(260, Math.abs(flightState.velocity) * 9),
      altitude: 31000 + flightState.progress * 6000,
    })
    texture.needsUpdate = true
  })

  return (
    <group position={[0, -0.27, -0.98]}>
      {/* Housing */}
      <RoundedBox args={[0.27, 0.05, 0.2]} radius={0.012} position={[0, 0.0, 0.02]}>
        <meshStandardMaterial color="#121316" roughness={0.7} metalness={0.4} />
      </RoundedBox>
      <group position={[0, 0.16, -0.02]} rotation={[-0.22, 0, 0]}>
        {/* Combiner glass */}
        <mesh material={glass}>
          <planeGeometry args={[0.3, 0.28]} />
        </mesh>
        {/* Projected symbology — additive so it reads as light on glass */}
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[0.3, 0.28]} />
          <meshBasicMaterial
            ref={matRef}
            map={texture}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            color={[1.6, 1.6, 1.6]}
          />
        </mesh>
        {/* Side posts — slim machined rails that catch the sunset, not slabs */}
        {[-0.153, 0.153].map((x) => (
          <mesh key={x} position={[x, -0.03, 0]}>
            <boxGeometry args={[0.005, 0.3, 0.008]} />
            <meshStandardMaterial color="#3a3d44" roughness={0.3} metalness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Bezel buttons — one InstancedMesh for every OSB on every display    */
/* ------------------------------------------------------------------ */

const MFD_X = [-0.44, 0, 0.44]

const BezelButtons = ({ material }: { material: THREE.Material }) => {
  const ref = useRef<THREE.InstancedMesh>(null)
  const transforms = useMemo(() => {
    const out: [number, number][] = []
    const [w, h] = MFD_PLANE
    MFD_X.forEach((mx) => {
      for (let i = 0; i < 5; i++) {
        const x = mx - w / 2 + 0.03 + (i * (w - 0.06)) / 4
        out.push([x, h / 2 + 0.028], [x, -h / 2 - 0.028])
      }
      for (let i = 0; i < 4; i++) {
        const y = -h / 2 + 0.03 + (i * (h - 0.06)) / 3
        out.push([mx - w / 2 - 0.028, y], [mx + w / 2 + 0.028, y])
      }
    })
    return out
  }, [])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    transforms.forEach(([x, y], i) => {
      m.makeTranslation(x, y, 0.028)
      ref.current?.setMatrixAt(i, m)
    })
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true
  }, [transforms])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, transforms.length]} material={material}>
      <boxGeometry args={[0.026, 0.02, 0.012]} />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ */
/* Cockpit assembly (aircraft-local space, eye at origin, looking -Z)   */
/* ------------------------------------------------------------------ */

export const Cockpit = () => {
  const m = useMaterials()
  const group = useRef<THREE.Group>(null)

  useEffect(() => () => Object.values(m).forEach((mat) => mat.dispose()), [m])

  useFrame(() => {
    // Hide once the camera has climbed out — saves draw calls and stray raycasts
    if (group.current) group.current.visible = flightState.heroProgress < 0.98
  })

  return (
    <group ref={group}>
      {/* Glare shield — the dark hood above the instrument panel */}
      <mesh material={m.shield} position={[0, -0.3, -1.18]}>
        <boxGeometry args={[2.4, 0.06, 0.46]} />
      </mesh>
      <mesh material={m.shield} position={[0, -0.3, -0.95]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, 2.4, 16]} />
      </mesh>

      {/* Upfront instrument panel, tilted toward the pilot */}
      <group position={[0, -0.6, -1.08]} rotation={[-0.34, 0, 0]}>
        <mesh material={m.panel} position={[0, -0.05, -0.03]}>
          <boxGeometry args={[2.2, 0.62, 0.06]} />
        </mesh>
        {MFD_X.map((x) => (
          <RoundedBox key={x} args={[0.38, 0.32, 0.03]} radius={0.01} position={[x, 0, 0.012]} material={m.bezel} />
        ))}
        <Mfd page="nav" position={[MFD_X[0], 0, 0.029]} />
        <Mfd page="radar" position={[MFD_X[1], 0, 0.029]} />
        <Mfd page="sys" position={[MFD_X[2], 0, 0.029]} />
        <BezelButtons material={m.button} />

        {/* Master caution light */}
        <mesh material={m.warn} position={[0.7, 0.19, 0.01]}>
          <boxGeometry args={[0.045, 0.022, 0.01]} />
        </mesh>
      </group>

      <HudCombiner glass={m.glass} />

      {/* Windscreen bow — frames the view on both sides */}
      <mesh material={m.frame} position={[0, -0.32, -0.9]} rotation={[0.62, 0, 0]}>
        <torusGeometry args={[1.02, 0.03, 10, 64, Math.PI]} />
      </mesh>

      {/* Canopy rails */}
      {[-1.02, 1.02].map((x) => (
        <mesh key={x} material={m.frame} position={[x, -0.34, -0.25]}>
          <boxGeometry args={[0.06, 0.05, 1.6]} />
        </mesh>
      ))}

      {/* Side consoles */}
      {[-0.78, 0.78].map((x) => (
        <mesh key={x} material={m.panel} position={[x, -0.7, -0.5]}>
          <boxGeometry args={[0.42, 0.14, 1.1]} />
        </mesh>
      ))}

      {/* Throttle */}
      <group position={[-0.66, -0.56, -0.72]} rotation={[0.35, 0, 0.12]}>
        <mesh material={m.frame}>
          <capsuleGeometry args={[0.036, 0.1, 6, 12]} />
        </mesh>
        <mesh material={m.warn} position={[0.02, 0.08, 0.025]}>
          <sphereGeometry args={[0.01, 12, 12]} />
        </mesh>
      </group>

      {/* Instrument glow spilling onto the shield */}
      <pointLight position={[0, -0.5, -0.85]} color="#ffb27a" intensity={0.5} distance={1.4} decay={2} />
    </group>
  )
}
