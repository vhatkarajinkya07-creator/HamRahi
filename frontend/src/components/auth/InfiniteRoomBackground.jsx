import React, { useRef, useLayoutEffect, useEffect } from 'react';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';

const InfiniteRoomBackground = () => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  
  // Store refs for cleanup and animation
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const segmentsRef = useRef([]);
  const scrollPosRef = useRef(0);
  const materialsToAnimateRef = useRef([]);

  // --- CONFIGURATION ---
  const TUNNEL_WIDTH = 24;
  const TUNNEL_HEIGHT = 16;
  const SEGMENT_DEPTH = 6;
  const NUM_SEGMENTS = 14; 

  // Grid Divisions
  const FLOOR_COLS = 6; 
  const WALL_ROWS = 4;  

  // Derived dimensions
  const COL_WIDTH = TUNNEL_WIDTH / FLOOR_COLS;
  const ROW_HEIGHT = TUNNEL_HEIGHT / WALL_ROWS;

  // Travel Unsplash images
  const imageUrls = [
    "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1504150558240-0b4fd8946624?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1473625247510-8ceb1760943f?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1530789253388-582c481c54b0?q=80&w=600&fit=crop",
    "https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=600&fit=crop",
  ];

  // Helper: Create a segment with grid lines and filled cells
  const createSegment = (zPos) => {
    const group = new THREE.Group();
    group.position.z = zPos;

    const w = TUNNEL_WIDTH / 2;
    const h = TUNNEL_HEIGHT / 2;
    const d = SEGMENT_DEPTH;

    // Grid Lines
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0xb0b0b0, transparent: true, opacity: 0.5 });
    const lineGeo = new THREE.BufferGeometry();
    const vertices = [];

    // Longitudinal Lines
    for (let i = 0; i <= FLOOR_COLS; i++) {
      const x = -w + (i * COL_WIDTH);
      vertices.push(x, -h, 0, x, -h, -d);
      vertices.push(x, h, 0, x, h, -d);
    }
    for (let i = 1; i < WALL_ROWS; i++) {
      const y = -h + (i * ROW_HEIGHT);
      vertices.push(-w, y, 0, -w, y, -d);
      vertices.push(w, y, 0, w, y, -d);
    }

    // Latitudinal Lines
    vertices.push(-w, -h, 0, w, -h, 0);
    vertices.push(-w, h, 0, w, h, 0);
    vertices.push(-w, -h, 0, -w, h, 0);
    vertices.push(w, -h, 0, w, h, 0);

    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const lines = new THREE.LineSegments(lineGeo, lineMaterial);
    group.add(lines);

    populateImages(group, w, h, d);
    return group;
  };

  const populateImages = (group, w, h, d) => {
    const textureLoader = new THREE.TextureLoader();
    const cellMargin = 0.4;

    const addImg = (pos, rot, wd, ht) => {
        const url = imageUrls[Math.floor(Math.random() * imageUrls.length)];
        const geom = new THREE.PlaneGeometry(wd - cellMargin, ht - cellMargin);
        const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, side: THREE.DoubleSide });
        
        textureLoader.load(url, (tex) => {
            tex.minFilter = THREE.LinearFilter;
            mat.map = tex;
            mat.needsUpdate = true;
            // Add to animation list for opacity tween instead of GSAP
            materialsToAnimateRef.current.push({ material: mat, target: 0.85 });
        });
        
        const m = new THREE.Mesh(geom, mat);
        m.position.copy(pos);
        m.rotation.copy(rot);
        m.name = "slab_image";
        group.add(m);
    };

    // Floor
    let lastFloorIdx = -999;
    for (let i = 0; i < FLOOR_COLS; i++) {
        if (i > lastFloorIdx + 1 && Math.random() > 0.80) {
            addImg(new THREE.Vector3(-w + i*COL_WIDTH + COL_WIDTH/2, -h, -d/2), new THREE.Euler(-Math.PI/2,0,0), COL_WIDTH, d);
            lastFloorIdx = i;
        }
    }
    
    // Ceiling
    let lastCeilIdx = -999;
    for (let i = 0; i < FLOOR_COLS; i++) {
        if (i > lastCeilIdx + 1 && Math.random() > 0.88) {
            addImg(new THREE.Vector3(-w + i*COL_WIDTH + COL_WIDTH/2, h, -d/2), new THREE.Euler(Math.PI/2,0,0), COL_WIDTH, d);
            lastCeilIdx = i;
        }
    }
    
    // Left Wall
    let lastLeftIdx = -999;
    for (let i = 0; i < WALL_ROWS; i++) {
        if (i > lastLeftIdx + 1 && Math.random() > 0.80) {
            addImg(new THREE.Vector3(-w, -h + i*ROW_HEIGHT + ROW_HEIGHT/2, -d/2), new THREE.Euler(0,Math.PI/2,0), d, ROW_HEIGHT);
            lastLeftIdx = i;
        }
    }
    
    // Right Wall
    let lastRightIdx = -999;
    for (let i = 0; i < WALL_ROWS; i++) {
        if (i > lastRightIdx + 1 && Math.random() > 0.80) {
            addImg(new THREE.Vector3(w, -h + i*ROW_HEIGHT + ROW_HEIGHT/2, -d/2), new THREE.Euler(0,-Math.PI/2,0), d, ROW_HEIGHT);
            lastRightIdx = i;
        }
    }
  };

  // --- INITIAL SETUP ---
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    // THREE JS SETUP
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 1000);
    camera.position.set(0, 0, 0); 
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ 
      canvas: canvasRef.current, 
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    // Generate segments
    const segments = [];
    for (let i = 0; i < NUM_SEGMENTS; i++) {
      const z = -i * SEGMENT_DEPTH;
      const segment = createSegment(z);
      scene.add(segment);
      segments.push(segment);
    }
    segmentsRef.current = segments;

    // Animation Loop
    let frameId;
    let clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!cameraRef.current || !sceneRef.current || !rendererRef.current) return;

      const delta = clock.getDelta();

      // Opacity tweening without GSAP
      for (let i = materialsToAnimateRef.current.length - 1; i >= 0; i--) {
        const item = materialsToAnimateRef.current[i];
        if (item.material.opacity < item.target) {
            item.material.opacity += (item.target - item.material.opacity) * 0.05; // ease in
            if (Math.abs(item.target - item.material.opacity) < 0.01) {
                item.material.opacity = item.target;
                materialsToAnimateRef.current.splice(i, 1); // remove from queue
            }
        }
      }

      const targetZ = -scrollPosRef.current * 0.05; 
      const currentZ = cameraRef.current.position.z;
      cameraRef.current.position.z += (targetZ - currentZ) * 0.1;

      // Bidirectional Infinite Logic
      const tunnelLength = NUM_SEGMENTS * SEGMENT_DEPTH;
      const camZ = cameraRef.current.position.z;
      
      segmentsRef.current.forEach((segment) => {
        // Moving Forward
        if (segment.position.z > camZ + SEGMENT_DEPTH) {
            let minZ = 0;
            segmentsRef.current.forEach(s => minZ = Math.min(minZ, s.position.z));
            segment.position.z = minZ - SEGMENT_DEPTH;
            
            // Re-populate
            const toRemove = [];
            segment.traverse((c) => { if (c.name === 'slab_image') toRemove.push(c); });
            toRemove.forEach(c => {
                segment.remove(c);
                if (c.geometry) c.geometry.dispose(); 
                if (c.material.map) c.material.map.dispose();
                if (c.material) c.material.dispose();
            });
            populateImages(segment, TUNNEL_WIDTH / 2, TUNNEL_HEIGHT / 2, SEGMENT_DEPTH);
        }

        // Moving Backward
        if (segment.position.z < camZ - tunnelLength - SEGMENT_DEPTH) {
            let maxZ = -999999;
            segmentsRef.current.forEach(s => maxZ = Math.max(maxZ, s.position.z));
            segment.position.z = maxZ + SEGMENT_DEPTH;

            // Re-populate
            const toRemove = [];
            segment.traverse((c) => { if (c.name === 'slab_image') toRemove.push(c); });
            toRemove.forEach(c => {
                segment.remove(c);
                if (c.geometry) c.geometry.dispose(); 
                if (c.material.map) c.material.map.dispose();
                if (c.material) c.material.dispose();
            });
            populateImages(segment, TUNNEL_WIDTH / 2, TUNNEL_HEIGHT / 2, SEGMENT_DEPTH);
        }
      });

      rendererRef.current.render(sceneRef.current, cameraRef.current);
    };
    
    clock.start();
    animate();

    const onScroll = () => { scrollPosRef.current = window.scrollY; };
    window.addEventListener('scroll', onScroll);
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      
      // Full cleanup
      if (rendererRef.current) rendererRef.current.dispose();
      materialsToAnimateRef.current = [];
    };
  }, []);

  // --- THEME UPDATE EFFECT ---
  useEffect(() => {
    if (!sceneRef.current) return;

    // Define theme colors
    const bgHex = isDarkMode ? 0x050505 : 0xffffff;
    const fogHex = isDarkMode ? 0x050505 : 0xffffff; 
    
    const lineHex = isDarkMode ? 0x555555 : 0xb0b0b0;
    const lineOp = isDarkMode ? 0.35 : 0.5;

    // Apply to scene
    sceneRef.current.background = new THREE.Color(bgHex);
    sceneRef.current.fog = new THREE.FogExp2(fogHex, 0.02);

    // Apply to existing grid lines
    segmentsRef.current.forEach(segment => {
        segment.children.forEach(child => {
            if (child.isLineSegments) {
                child.material.color.setHex(lineHex);
                child.material.opacity = lineOp;
                child.material.needsUpdate = true;
            }
        });
    });
  }, [isDarkMode]);

  // The wrapper is intentionally tall (10000vh) to allow infinite scrolling.
  // The canvas is fixed in the background.
  return (
    <div ref={containerRef} className={`absolute inset-0 w-full h-[10000vh] pointer-events-none transition-colors duration-700 z-0 ${isDarkMode ? 'bg-[#050505]' : 'bg-white'}`}>
      <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
};

export default InfiniteRoomBackground;
