import * as THREE from 'three'

/**
 * Shared atmosphere uniforms. Sky and cloud shaders read the SAME objects so
 * the horizon colour always matches where clouds fade into it.
 */
export const atmosphere = {
  uTime: { value: 0 },
  /** 0 = golden dusk, 1 = full night */
  uNight: { value: 0 },
  /** World-space direction toward the sun (unit) */
  uSunDir: { value: new THREE.Vector3(0, 0.08, -1).normalize() },
  uZenith: { value: new THREE.Color('#0b1430') },
  uHorizon: { value: new THREE.Color('#d9733f') },
  uSunColor: { value: new THREE.Color('#ffc58a') },
  /** Accumulated ground-track offset (world XZ) — the cloud sea samples at world + travel */
  uTravel: { value: new THREE.Vector2(0, 0) },
}

const DUSK = {
  zenith: new THREE.Color('#0b1430'),
  horizon: new THREE.Color('#d9733f'),
  sun: new THREE.Color('#ffc58a'),
}
const NIGHT = {
  zenith: new THREE.Color('#03050b'),
  horizon: new THREE.Color('#1a2240'),
  sun: new THREE.Color('#7f8fc0'),
}

/** Blend palette and sun elevation for a given night amount (0..1). */
export function updateAtmosphere(night: number, azimuth: number) {
  atmosphere.uNight.value = night
  atmosphere.uZenith.value.copy(DUSK.zenith).lerp(NIGHT.zenith, night)
  atmosphere.uHorizon.value.copy(DUSK.horizon).lerp(NIGHT.horizon, night)
  atmosphere.uSunColor.value.copy(DUSK.sun).lerp(NIGHT.sun, night)
  // Sun sets through the sortie: +7° at the start, -6° by the end
  const elevation = THREE.MathUtils.degToRad(7 - night * 13)
  atmosphere.uSunDir.value
    .set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation))
    .normalize()
}

/** GLSL helpers shared by the sky and cloud shaders */
export const noiseGLSL = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * .1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
               mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < OCTAVES; i++) { v += a * vnoise(p); p = r * p * 2.03; a *= 0.5; }
    return v;
  }
`
