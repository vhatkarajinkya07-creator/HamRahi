//don't change -AJINKYA

import { useEffect, useRef } from "react";
import * as Cesium from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";

export function useCesiumViewer(containerRef, options = {}) {
  const viewerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Check for user-provided Cesium Ion Access Token
    const userToken = (
      options.accessToken ||
      import.meta.env.VITE_CESIUM_ION_ACCESS_TOKEN ||
      import.meta.env.VITE_CESIUM_ION_TOKEN ||
      import.meta.env.VITE_CESIUM_TOKEN ||
      ""
    ).trim();

    const hasUserToken = Boolean(userToken);

    if (hasUserToken) {
      Cesium.Ion.defaultAccessToken = userToken;
    }

    const baseOptions = {
      animation: false,
      timeline: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      infoBox: false,
      selectionIndicator: false,
      creditContainer: document.createElement("div"),
      contextOptions: { webgl: { alpha: true } },
    };

    if (hasUserToken) {
      if (!options.terrain && !options.terrainProvider) {
        baseOptions.terrain = Cesium.Terrain.fromWorldTerrain();
      }
    } else {
      // Avoid 401 Unauthorized errors from api.cesium.com when no valid user token is provided
      if (!options.terrain && !options.terrainProvider) {
        baseOptions.terrainProvider = new Cesium.EllipsoidTerrainProvider();
      }
      if (options.baseLayer === undefined && options.imageryProvider === undefined) {
        baseOptions.baseLayer = new Cesium.ImageryLayer(
          new Cesium.OpenStreetMapImageryProvider({
            url: "https://tile.openstreetmap.org/",
          })
        );
      }
    }

    const { onReady, accessToken, ...cesiumProps } = options;
    const mergedOptions = { ...baseOptions, ...cesiumProps };

    let viewer;
    try {
      viewer = new Cesium.Viewer(containerRef.current, mergedOptions);
    } catch (err) {
      console.warn("Failed to initialize Cesium Viewer with default options, falling back to open imagery:", err);
      viewer = new Cesium.Viewer(containerRef.current, {
        ...baseOptions,
        terrainProvider: new Cesium.EllipsoidTerrainProvider(),
        baseLayer: new Cesium.ImageryLayer(
          new Cesium.OpenStreetMapImageryProvider({
            url: "https://tile.openstreetmap.org/",
          })
        ),
        ...cesiumProps,
      });
    }

    // --- MAXIMUM LIGHTWEIGHT PERFORMANCE OPTIMIZATIONS FOR ALL DEVICES ---
    
    // 1. Set resolution scale to 0.75x — cuts GPU pixel rasterization by ~44% for smooth 60fps on M1/low-end GPUs
    viewer.useBrowserRecommendedResolution = false;
    viewer.resolutionScale = 0.75; 

    // 2. Only re-render when camera moves or scene changes — saves ~90% idle GPU
    viewer.scene.requestRenderMode = true;
    viewer.scene.maximumRenderTimeChange = 0;

    // 3. Reduce terrain mesh complexity & tile cache size
    viewer.scene.globe.maximumScreenSpaceError = 4;
    viewer.scene.globe.tileCacheSize = 100;
    
    // 4. Disable expensive shaders (HDR, water, lighting, and ground/sky atmosphere)
    viewer.scene.highDynamicRange = false;
    viewer.scene.globe.showWaterEffect = false;
    viewer.scene.globe.enableLighting = false;
    viewer.scene.globe.showGroundAtmosphere = false;
    if (viewer.scene.skyAtmosphere) {
      viewer.scene.skyAtmosphere.show = false;
    }
    
    // 5. Disable ALL post-processing (each pass = full-screen GPU blit)
    if (viewer.scene.postProcessStages) {
      viewer.scene.postProcessStages.fxaa.enabled = false;
      viewer.scene.postProcessStages.bloom.enabled = false;
      viewer.scene.postProcessStages.ambientOcclusion.enabled = false;
    }
    
    // 6. Limit render FPS to 30 — Cesium globe doesn't need 60fps
    viewer.targetFrameRate = 30;

    // 7. Disable fog (expensive per-pixel shader)
    viewer.scene.fog.enabled = false;

    viewer.scene.globe.depthTestAgainstTerrain = hasUserToken;
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#111");
    viewer.scene.screenSpaceCameraController.minimumZoomDistance = 100;

    viewerRef.current = viewer;
    if (onReady) onReady(viewer);

    return () => {
      if (viewerRef.current && !viewerRef.current.isDestroyed()) {
        viewerRef.current.destroy();
      }
      viewerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef]);

  return viewerRef;
}

