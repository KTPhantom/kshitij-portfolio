'use client'

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { useStore } from '@/store/useStore'
import { Cockpit } from './Cockpit'
import { CloudSea, Sky } from './World'
import { atmosphere, updateAtmosphere } from './atmosphere'
import { flightState } from './flightState'

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/**
 * The aircraft: a group carrying the cockpit and the pilot's camera.
 * Heading/bank/pitch rotate this group; the world stays put. The camera
 * adds head movement and the scroll-driven climb out of the cockpit.
 */
const Aircraft = ({ reducedMotion }: { reducedMotion: boolean }) => {
  const aircraft = useRef<THREE.Group>(null)
  const camera = useRef<THREE.PerspectiveCamera>(null)
  const size = useThree((s) => s.size)
  const portrait = size.width / size.height < 1
  const sim = useRef({ heading: 0, bank: 0, headX: 0, headY: 0 })
  const forward = useRef(new THREE.Vector3())

  useFrame((state, dt) => {
    const a = aircraft.current
    const cam = camera.current
    if (!a || !cam) return
    const d = Math.min(dt, 1 / 20)
    const t = state.clock.elapsedTime
    const s = sim.current

    // Heading eases toward the section's heading; bank follows turn rate
    const prev = s.heading
    s.heading = THREE.MathUtils.damp(s.heading, flightState.heading, 1.6, d)
    const turnRate = (s.heading - prev) / Math.max(d, 1e-4) // deg/s
    const bankTarget = THREE.MathUtils.clamp(-turnRate * 0.018, -0.42, 0.42)
    s.bank = THREE.MathUtils.damp(s.bank, bankTarget, 2.4, d)

    const gust = reducedMotion ? 0 : 1
    const pitch = gust * (Math.sin(t * 1.3) * 0.0035 + Math.sin(t * 2.9 + 1.1) * 0.0018)
    const roll = s.bank + gust * (Math.sin(t * 0.71) * 0.006 + Math.sin(t * 1.9) * 0.0025)

    a.rotation.set(pitch, THREE.MathUtils.degToRad(-s.heading), roll, 'YXZ')
    flightState.bank = roll
    flightState.pitch = pitch

    // Head movement from pointer (mouse only)
    const parallax = flightState.touch || reducedMotion ? 0 : 1
    s.headX = THREE.MathUtils.damp(s.headX, flightState.pointerX * parallax, 3, d)
    s.headY = THREE.MathUtils.damp(s.headY, flightState.pointerY * parallax, 3, d)

    // Climb out through the canopy as the hero un-pins
    const p = smooth(0, 1, flightState.heroProgress)
    cam.position.set(s.headX * 0.05, s.headY * 0.03 + p * 1.0, -p * 1.35)
    // Rest attitude looks down enough to frame all three MFDs; levels out on the climb
    cam.rotation.set(-0.2 + p * 0.23 + s.headY * 0.03, -s.headX * 0.06, 0, 'YXZ')

    // Ground track: the cloud sea scrolls along the aircraft's forward vector
    const speed = reducedMotion ? 0 : 85 + Math.min(400, Math.abs(flightState.velocity) * 14)
    forward.current.set(0, 0, -1).applyAxisAngle(THREE.Object3D.DEFAULT_UP, THREE.MathUtils.degToRad(-s.heading))
    atmosphere.uTravel.value.x += forward.current.x * speed * d
    atmosphere.uTravel.value.y += forward.current.z * speed * d

    // Dusk → night across the sortie; the sun drifts as we turn
    updateAtmosphere(smooth(0.1, 0.92, flightState.progress), THREE.MathUtils.degToRad(-s.heading * 0.78))
    atmosphere.uTime.value = t
  })

  return (
    <group ref={aircraft}>
      <PerspectiveCamera makeDefault ref={camera} fov={portrait ? 74 : 54} near={0.02} far={6000} />
      <Cockpit />
    </group>
  )
}

/** Sun-tracking key light — warm rim on cockpit edges */
const SunLight = () => {
  const light = useRef<THREE.DirectionalLight>(null)
  useFrame(() => {
    if (!light.current) return
    light.current.position.copy(atmosphere.uSunDir.value).multiplyScalar(10)
    light.current.color.copy(atmosphere.uSunColor.value)
    light.current.intensity = 2.4 * (1 - atmosphere.uNight.value * 0.8)
  })
  return <directionalLight ref={light} intensity={2.4} />
}

/** Compile shaders up front and report readiness after real frames land */
const Ready = () => {
  const { gl, scene, camera } = useThree()
  const setSceneReady = useStore((s) => s.setSceneReady)
  useEffect(() => {
    let cancelled = false
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (!cancelled) setSceneReady()
          })
        )
      })
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera, setSceneReady])
  return null
}

export const FlightScene = ({
  reducedMotion,
  quality,
}: {
  reducedMotion: boolean
  quality: 'high' | 'low'
}) => (
  <>
    <Sky />
    <CloudSea quality={quality} />

    <hemisphereLight args={['#4a5a8c', '#0b0b0e', 0.55]} />
    <SunLight />

    {/* Procedural reflections — no HDRI download */}
    <Environment resolution={128} frames={1}>
      <Lightformer form="rect" intensity={2.2} color="#ffb27a" position={[0, 0.4, -8]} scale={[18, 1.6, 1]} />
      <Lightformer form="rect" intensity={0.7} color="#5b6fa8" position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
      <Lightformer form="ring" intensity={1.2} color="#ffd2a8" position={[6, 2, -6]} scale={2} />
    </Environment>

    <Aircraft reducedMotion={reducedMotion} />

    {/* 2× MSAA: half the VRAM of 4× on a half-float target, and the grain hides the difference */}
    <EffectComposer multisampling={quality === 'high' ? 2 : 0} enableNormalPass={false}>
      <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={quality === 'high' ? 0.75 : 0.45} radius={0.72} />
      <Vignette offset={0.28} darkness={0.72} />
      <ToneMapping mode={ToneMappingMode.AGX} />
    </EffectComposer>

    <Ready />
  </>
)
