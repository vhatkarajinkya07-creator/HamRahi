import { useRef, useEffect, useCallback } from "react";
import { useTheme } from "../../context/ThemeContext";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import "./DataTunnelBackground.css";

// ─── Theme palettes ──────────────────────────────────────
const THEMES = {
  dark: {
    bg: "#0D0F1C",
    lineColor: "#2a3040",
    signalColor: "#8fc9ff",
    lineOpacity: 0.52,
    bloomStrength: 2.8,
    bloomRadius: 0.5,
    fogDensity: 0.002,
  },
  light: {
    bg: "#FFFAF3",
    lineColor: "#c8bfae",
    signalColor: "#4FA9FF",
    lineOpacity: 0.38,
    bloomStrength: 1.0,
    bloomRadius: 0.35,
    fogDensity: 0.0015,
  },
};

// ─── Static config (matching reference) ──────────────────
const CONFIG = {
  lineCount: 80,
  segmentCount: 150,
  spreadHeight: 30.33,
  spreadDepth: 0,
  curveLength: 50,
  straightLength: 100,
  curvePower: 0.8265,
  waveSpeed: 2.48,
  waveHeight: 0.145,
  signalCount: 94,
  speedGlobal: 0.345,
  trailLength: 3,
  maxTrail: 150,
};

// ─── Path math (identical to reference) ──────────────────
function getPathPoint(t, lineIndex, time) {
  const totalLen = CONFIG.curveLength + CONFIG.straightLength;
  const currentX = -CONFIG.curveLength + t * totalLen;

  let y = 0;
  let z = 0;
  const spreadFactor = (lineIndex / CONFIG.lineCount - 0.5) * 2;

  if (currentX < 0) {
    const ratio = (currentX + CONFIG.curveLength) / CONFIG.curveLength;
    let shapeFactor = (Math.cos(ratio * Math.PI) + 1) / 2;
    shapeFactor = Math.pow(shapeFactor, CONFIG.curvePower);

    y = spreadFactor * CONFIG.spreadHeight * shapeFactor;
    z = spreadFactor * CONFIG.spreadDepth * shapeFactor;

    const waveFactor = shapeFactor;
    const wave =
      Math.sin(time * CONFIG.waveSpeed + currentX * 0.1 + lineIndex) *
      CONFIG.waveHeight *
      waveFactor;
    y += wave;
  }

  return new THREE.Vector3(currentX, y, z);
}

// ─── Component ───────────────────────────────────────────
export default function DataTunnelBackground() {
  const containerRef = useRef(null);
  const { theme } = useTheme();

  // Refs for mutable Three.js objects so we can update colors without rebuilding
  const threeRef = useRef(null);

  // Memoized color-update function
  const applyThemeColors = useCallback(
    (currentTheme) => {
      const t = threeRef.current;
      if (!t) return;
      const palette = THEMES[currentTheme] || THEMES.dark;

      t.scene.background.set(palette.bg);
      t.scene.fog.color.set(palette.bg);
      t.bgMaterial.color.set(palette.lineColor);
      t.bgMaterial.opacity = palette.lineOpacity;
      t.signalColorObj.set(palette.signalColor);
      t.bloomPass.strength = palette.bloomStrength;
      t.bloomPass.radius = palette.bloomRadius;
      t.scene.fog.density = palette.fogDensity;
    },
    []
  );

  // Update colors when theme changes (without rebuilding the scene)
  useEffect(() => {
    applyThemeColors(theme);
  }, [theme, applyThemeColors]);

  // ── Main Three.js setup (runs once) ──────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const palette = THEMES[theme] || THEMES.dark;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bg);
    scene.fog = new THREE.FogExp2(palette.bg, palette.fogDensity);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      1,
      1000
    );
    camera.position.set(0, 0, 90);
    camera.lookAt(0, 0, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Content group (for centering)
    const contentGroup = new THREE.Group();
    const positionX = (CONFIG.curveLength - CONFIG.straightLength) / 2;
    contentGroup.position.set(positionX, 0, 0);
    scene.add(contentGroup);

    // Post-processing
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      palette.bloomStrength,
      0.4,
      0.85
    );
    bloomPass.threshold = 0;
    bloomPass.strength = palette.bloomStrength;
    bloomPass.radius = palette.bloomRadius;

    const composer = new EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);

    // Background line material
    const bgMaterial = new THREE.LineBasicMaterial({
      color: palette.lineColor,
      transparent: true,
      opacity: palette.lineOpacity,
      depthWrite: false,
    });

    // Signal material
    const signalMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      transparent: true,
    });

    const signalColorObj = new THREE.Color(palette.signalColor);

    // ── Build lines ────────────────────────────────────
    const backgroundLines = [];
    for (let i = 0; i < CONFIG.lineCount; i++) {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(CONFIG.segmentCount * 3);
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
      );
      const line = new THREE.Line(geometry, bgMaterial);
      line.userData = { id: i };
      line.renderOrder = 0;
      contentGroup.add(line);
      backgroundLines.push(line);
    }

    // ── Build signals ──────────────────────────────────
    const signals = [];
    for (let i = 0; i < CONFIG.signalCount; i++) {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(CONFIG.maxTrail * 3);
      const colors = new Float32Array(CONFIG.maxTrail * 3);
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
      );
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      const mesh = new THREE.Line(geometry, signalMaterial);
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      contentGroup.add(mesh);
      signals.push({
        mesh,
        laneIndex: Math.floor(Math.random() * CONFIG.lineCount),
        speed: 0.2 + Math.random() * 0.5,
        progress: Math.random(),
        history: [],
        assignedColor: signalColorObj.clone(),
      });
    }

    // Store refs for theme updates
    threeRef.current = {
      scene,
      camera,
      renderer,
      composer,
      bloomPass,
      bgMaterial,
      signalMaterial,
      signalColorObj,
      backgroundLines,
      signals,
      contentGroup,
    };

    // ── Animation loop ─────────────────────────────────
    const clock = new THREE.Clock();
    let animId;

    function animate() {
      animId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Update lines
      for (let li = 0; li < backgroundLines.length; li++) {
        const line = backgroundLines[li];
        const positions = line.geometry.attributes.position.array;
        const lineId = line.userData.id;
        for (let j = 0; j < CONFIG.segmentCount; j++) {
          const t = j / (CONFIG.segmentCount - 1);
          const vec = getPathPoint(t, lineId, time);
          positions[j * 3] = vec.x;
          positions[j * 3 + 1] = vec.y;
          positions[j * 3 + 2] = vec.z;
        }
        line.geometry.attributes.position.needsUpdate = true;
      }

      // Update signals
      const currentSignalColor = signalColorObj;
      for (let si = 0; si < signals.length; si++) {
        const sig = signals[si];
        sig.progress += sig.speed * 0.005 * CONFIG.speedGlobal;

        if (sig.progress > 1.0) {
          sig.progress = 0;
          sig.laneIndex = Math.floor(Math.random() * CONFIG.lineCount);
          sig.history = [];
          sig.assignedColor.copy(currentSignalColor);
        }

        const pos = getPathPoint(sig.progress, sig.laneIndex, time);
        sig.history.push(pos);
        if (sig.history.length > CONFIG.trailLength + 1) {
          sig.history.shift();
        }

        const positions = sig.mesh.geometry.attributes.position.array;
        const colorsArr = sig.mesh.geometry.attributes.color.array;
        const drawCount = Math.max(1, CONFIG.trailLength);
        const currentLen = sig.history.length;

        for (let i = 0; i < drawCount; i++) {
          let index = currentLen - 1 - i;
          if (index < 0) index = 0;
          const p = sig.history[index] || new THREE.Vector3();
          positions[i * 3] = p.x;
          positions[i * 3 + 1] = p.y;
          positions[i * 3 + 2] = p.z;

          let alpha = 1;
          if (CONFIG.trailLength > 0) {
            alpha = Math.max(0, 1 - i / CONFIG.trailLength);
          }
          colorsArr[i * 3] = sig.assignedColor.r * alpha;
          colorsArr[i * 3 + 1] = sig.assignedColor.g * alpha;
          colorsArr[i * 3 + 2] = sig.assignedColor.b * alpha;
        }

        sig.mesh.geometry.setDrawRange(0, drawCount);
        sig.mesh.geometry.attributes.position.needsUpdate = true;
        sig.mesh.geometry.attributes.color.needsUpdate = true;
      }

      composer.render();
    }

    animate();

    // ── Resize handler ─────────────────────────────────
    function onResize() {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    }
    window.addEventListener("resize", onResize);

    // ── Cleanup ────────────────────────────────────────
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);

      // Dispose signals
      signals.forEach((s) => {
        contentGroup.remove(s.mesh);
        s.mesh.geometry.dispose();
      });

      // Dispose lines
      backgroundLines.forEach((l) => {
        contentGroup.remove(l);
        l.geometry.dispose();
      });

      bgMaterial.dispose();
      signalMaterial.dispose();
      bloomPass.dispose();
      composer.dispose();
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      threeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="data-tunnel-container" aria-hidden="true">
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      <div className="data-tunnel-overlay" />
    </div>
  );
}
