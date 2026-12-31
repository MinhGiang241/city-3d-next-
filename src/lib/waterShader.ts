import * as THREE from "three";

export interface WaterThemeColors {
  shallowColor: string;
  deepColor: string;
  foamColor: string;
  skyColor: string;
  sunColor: string;
  sunDir: [number, number, number];
  opacity: number;
}

export const WATER_THEMES: Record<"sunset" | "day" | "night", WaterThemeColors> =
  {
    sunset: {
      shallowColor: "#54b4b6",
      deepColor: "#257587",
      foamColor: "#eef6f4",
      skyColor: "#ffd9ba",
      sunColor: "#ffe5bd",
      sunDir: [-0.45, 0.78, 0.44],
      opacity: 0.88,
    },
    day: {
      shallowColor: "#52bac0",
      deepColor: "#21748d",
      foamColor: "#eef9fc",
      skyColor: "#d6eefc",
      sunColor: "#ffffff",
      sunDir: [-0.38, 0.84, 0.39],
      opacity: 0.88,
    },
    night: {
      shallowColor: "#206678",
      deepColor: "#0c3444",
      foamColor: "#7eb8c9",
      skyColor: "#2b4d82",
      sunColor: "#bcd8ff",
      sunDir: [-0.48, 0.74, 0.46],
      opacity: 0.9,
    },
  };

const WATER_VERTEX_SHADER = /* glsl */ `
  attribute float aDepth;
  varying float vDepth;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform float uWaveAmp;

  void main() {
    vDepth = aDepth;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    // Gentle micro vertex ripple away from shore
    float shoreMask = smoothstep(0.0, 0.35, aDepth);
    float wave = sin(worldPos.x * 2.1 + uTime * 1.45) * 0.008
               + cos(worldPos.z * 1.8 - uTime * 1.25) * 0.008;
    worldPos.y += wave * shoreMask * uWaveAmp;
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying float vDepth;
  varying vec3 vWorldPos;

  uniform float uTime;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSkyColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  uniform float uFoamStrength;

  // Smooth multi-directional procedural ripple height
  float waveHeight(vec2 p, float t) {
    float w = 0.0;
    w += sin(p.x * 3.8 + p.y * 2.2 + t * 1.35) * 0.34;
    w += cos(p.x * 5.6 - p.y * 4.4 - t * 1.65) * 0.26;
    w += sin(p.x * 9.5 + p.y * 8.1 + t * 2.15) * 0.16;
    w += cos(p.x * 14.0 - p.y * 11.5 + t * 2.65) * 0.10;
    return w;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float eps = 0.06;
    float hC = waveHeight(p, uTime);
    float hX = waveHeight(p + vec2(eps, 0.0), uTime);
    float hZ = waveHeight(p + vec2(0.0, eps), uTime);

    vec3 N = normalize(vec3((hC - hX) * 0.42, 1.0, (hC - hZ) * 0.42));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Depth-based color absorption (shallow aqua -> deep emerald teal)
    float depthFactor = smoothstep(0.04, 0.95, vDepth);
    vec3 waterCol = mix(uShallowColor, uDeepColor, depthFactor);

    // Subtle caustic-like shimmer across mid-depths
    float shimmer = smoothstep(0.35, 0.85, hC * 0.5 + 0.5);
    waterCol += uShallowColor * shimmer * 0.065;

    // Fresnel sky reflection (balanced so turquoise water stays rich & jewel-like)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    waterCol = mix(waterCol, uSkyColor, fresnel * 0.24);

    // Crisp sunlight specular glints on micro-ripples
    float spec = pow(max(dot(N, H), 0.0), 96.0);
    float broadSpec = pow(max(dot(N, H), 0.0), 18.0);
    waterCol += uSunColor * (spec * 0.85 + broadSpec * 0.14);

    // Animated shoreline foam ripple right next to quay walls & banks
    float shoreBand = 1.0 - smoothstep(0.01, 0.24, vDepth);
    float foamWave = sin(vDepth * 34.0 - uTime * 2.2 + hC * 2.4) * 0.5 + 0.5;
    float foamMask = shoreBand * smoothstep(0.38, 0.82, foamWave + shoreBand * 0.45);
    waterCol = mix(waterCol, uFoamColor, foamMask * uFoamStrength);

    // Slightly clearer at shallow shoreline, richer in deep channel
    float alpha = mix(uOpacity * 0.82, min(0.96, uOpacity + 0.08), depthFactor);
    alpha = max(alpha, foamMask * 0.88);

    gl_FragColor = vec4(waterCol, alpha);
  }
`;

export function createWaterShaderMaterial(
  mode: "sunset" | "day" | "night",
  options: { waveAmp?: number; foamStrength?: number } = {},
): THREE.ShaderMaterial {
  const theme = WATER_THEMES[mode];
  return new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWaveAmp: { value: options.waveAmp ?? 1.0 },
      uFoamStrength: { value: options.foamStrength ?? 0.55 },
      uShallowColor: { value: new THREE.Color(theme.shallowColor) },
      uDeepColor: { value: new THREE.Color(theme.deepColor) },
      uFoamColor: { value: new THREE.Color(theme.foamColor) },
      uSkyColor: { value: new THREE.Color(theme.skyColor) },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uSunDir: { value: new THREE.Vector3(...theme.sunDir) },
      uOpacity: { value: theme.opacity },
    },
  });
}

export function applyWaterThemeToMaterial(
  mat: THREE.ShaderMaterial,
  mode: "sunset" | "day" | "night",
) {
  const theme = WATER_THEMES[mode];
  mat.uniforms.uShallowColor.value.set(theme.shallowColor);
  mat.uniforms.uDeepColor.value.set(theme.deepColor);
  mat.uniforms.uFoamColor.value.set(theme.foamColor);
  mat.uniforms.uSkyColor.value.set(theme.skyColor);
  mat.uniforms.uSunColor.value.set(theme.sunColor);
  mat.uniforms.uSunDir.value.set(...theme.sunDir);
  mat.uniforms.uOpacity.value = theme.opacity;
}
