'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import { atmosphere, noiseGLSL } from './atmosphere'

const SKY_RADIUS = 2400

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww; // pin to the far plane
  }
`

const skyFragment = /* glsl */ `
  #define OCTAVES 1
  uniform float uTime;
  uniform float uNight;
  uniform vec3 uSunDir;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  varying vec3 vDir;
  ${noiseGLSL}

  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;
    vec3 sd = normalize(uSunDir);

    vec3 col = mix(uHorizon, uZenith, pow(clamp(h + 0.02, 0.0, 1.0), 0.42));

    // Warm band hugging the horizon, strongest toward the sun's azimuth
    vec2 az = normalize(dir.xz + 1e-5);
    vec2 sunAz = normalize(sd.xz + 1e-5);
    float toward = pow(max(dot(az, sunAz), 0.0), 5.0);
    float band = exp(-abs(h - 0.01) * 16.0);
    col += uSunColor * band * toward * 0.55 * (1.0 - uNight * 0.85);

    // Sun: wide bloom, tight corona, HDR disc for the bloom pass
    float sunDot = max(dot(dir, sd), 0.0);
    col += uSunColor * pow(sunDot, 14.0) * 0.22 * (1.0 - uNight);
    col += uSunColor * pow(sunDot, 220.0) * 1.1 * (1.0 - uNight * 0.7);
    float disc = smoothstep(0.99955, 0.99975, sunDot) * smoothstep(-0.02, 0.01, sd.y);
    col = mix(col, vec3(4.0, 3.2, 2.3), disc * (1.0 - uNight));

    // Below the horizon falls to the cloud-sea's far haze
    col = mix(col, uHorizon * 0.5, smoothstep(0.0, -0.06, h));

    // Stars — cell-hashed on the sphere, fading in as the sun sets
    vec3 sp = dir * 300.0;
    vec3 cell = floor(sp);
    float r = hash13(cell);
    float star = step(0.9972, r) * smoothstep(0.22, 0.0, length(fract(sp) - 0.5));
    float twinkle = 0.65 + 0.35 * sin(uTime * 1.7 + r * 91.0);
    float starVis = smoothstep(0.03, 0.3, h) * (0.08 + 0.92 * uNight);
    col += vec3(0.86, 0.9, 1.0) * star * twinkle * starVis * 1.6;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const cloudVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const makeCloudFragment = (octaves: number) => /* glsl */ `
  #define OCTAVES ${octaves}
  uniform float uNight;
  uniform vec2 uTravel;
  uniform vec3 uSunDir;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  varying vec3 vWorld;
  ${noiseGLSL}

  float density(vec2 p) {
    return fbm(p * 0.0032) * 0.78 + fbm(p * 0.0105 + 7.31) * 0.34;
  }

  void main() {
    vec2 p = vWorld.xz + uTravel;
    float n = density(p);
    float d = smoothstep(0.42, 0.74, n);

    // Fake self-shadowing: compare against a sample nudged toward the sun
    vec2 sunXZ = normalize(uSunDir.xz + 1e-5);
    float nl = density(p + sunXZ * 30.0);
    float lit = clamp((n - nl) * 7.0 + 0.55, 0.0, 1.0);

    vec3 view = normalize(vWorld - cameraPosition);
    float toward = pow(max(dot(normalize(view.xz + 1e-5), sunXZ), 0.0), 3.0);

    vec3 shadowCol = mix(vec3(0.075, 0.085, 0.14), vec3(0.018, 0.022, 0.04), uNight);
    vec3 litCol = uSunColor * (0.42 + 0.75 * toward) * (1.0 - uNight * 0.8) + shadowCol;
    vec3 cloud = mix(shadowCol, litCol, lit);
    vec3 gap = mix(vec3(0.025, 0.03, 0.05), vec3(0.008, 0.01, 0.018), uNight);
    vec3 col = mix(gap, cloud, d);

    // Aerial perspective into the horizon colour the sky uses
    float dist = length(vWorld.xz - cameraPosition.xz);
    float fogT = smoothstep(120.0, 1500.0, dist);
    vec3 haze = uHorizon * 0.5 + uSunColor * toward * 0.22 * (1.0 - uNight);
    col = mix(col, haze, fogT);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const Sky = () => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: {
          uTime: atmosphere.uTime,
          uNight: atmosphere.uNight,
          uSunDir: atmosphere.uSunDir,
          uZenith: atmosphere.uZenith,
          uHorizon: atmosphere.uHorizon,
          uSunColor: atmosphere.uSunColor,
        },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  )

  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[SKY_RADIUS, 48, 24]} />
    </mesh>
  )
}

export const CloudSea = ({ quality = 'high' }: { quality?: 'high' | 'low' }) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: cloudVertex,
        fragmentShader: makeCloudFragment(quality === 'high' ? 5 : 4),
        uniforms: {
          uNight: atmosphere.uNight,
          uTravel: atmosphere.uTravel,
          uSunDir: atmosphere.uSunDir,
          uHorizon: atmosphere.uHorizon,
          uSunColor: atmosphere.uSunColor,
        },
      }),
    [quality]
  )

  return (
    <mesh material={material} position={[0, -60, 0]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
      <planeGeometry args={[4200, 4200, 1, 1]} />
    </mesh>
  )
}
