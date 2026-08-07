

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import * as Cesium from "cesium";
import { useCesiumViewer } from "../../hooks/useCesiumViewer";

export default function HeroCesium({ scale }) {
  const cesiumContainer = useRef(null);
  const [isVisible, setIsVisible] = useState(true);

  const viewerRef = useCesiumViewer(cesiumContainer, {
    onReady: (viewer) => {
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(78, 12, 0.7e7),
      });

      const controller = viewer.scene.screenSpaceCameraController;
      controller.enableRotate = false;
      controller.enableZoom = false;
      controller.enableTilt = false;
      controller.enableTranslate = false;
      controller.enableLook = false;
      viewer.canvas.style.pointerEvents = "none";
    },
  });

  // Track visibility — stop the rAF loop when hero is off-screen
  useEffect(() => {
    const el = cesiumContainer.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { rootMargin: "100px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return; // Don't burn GPU when off-screen

    let raf;
    let lastTime = 0;

    const tick = (time) => {
      // Throttle to ~30fps — hero rotation doesn't need 60fps
      if (time - lastTime >= 33) {
        const viewer = viewerRef.current;
        if (viewer && !viewer.isDestroyed()) {
          viewer.scene.camera.rotate(Cesium.Cartesian3.UNIT_Z, -0.00042);
          viewer.scene.requestRender();
        }
        lastTime = time;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewerRef, isVisible]);

  return (
    <motion.div
      className="absolute inset-0 h-full w-full pointer-events-none [&_canvas]:outline-none"
      ref={cesiumContainer}
      aria-hidden="true"
      style={{ scale }}
    />
  );
}
