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

    viewer.scene.globe.depthTestAgainstTerrain = hasUserToken;
    viewer.scene.globe.enableLighting = true;
    viewer.scene.globe.showGroundAtmosphere = true;
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#111");
    viewer.scene.screenSpaceCameraController.minimumZoomDistance = 1000;
    viewer.clock.shouldAnimate = true;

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

