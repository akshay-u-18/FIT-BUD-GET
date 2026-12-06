import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Play,
  Pause,
  Compass,
  Box,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { DetailedExercise } from '../data/exerciseLibrary';

interface Anatomy3DCanvasProps {
  exercise: DetailedExercise | null;
  exerciseName?: string;
  isSlowMo?: boolean;
}

type CameraPresetView = 'perspective' | 'front' | 'back' | 'top' | 'bottom' | 'side';

export const SUPPORTED_3D_ANIMATIONS: readonly string[] = [
  'chest_press',
  'dumbbell_flyes',
  'barbell_curl',
  'bicep_curl',
  'hammer_curl',
  'pushup',
  'incline_pushup',
  'pike_pushup',
  'squat',
  'lunge',
  'shoulder_press',
  'lateral_raises',
  'triceps_extension',
  'dips',
  'bent_row',
  'lat_pulldown',
  'calf_raise',
  'glute_bridge',
  'plank',
  'crunches',
  'leg_raises',
  'superman',
  'mountain_climbers',
  'burpees',
  'jumping_jacks',
];

export function getExerciseVideoData(exercise: DetailedExercise | null): {
  url: string | null;
  title: string;
  primaryMuscleFocus: string;
  hasVideo: boolean;
} {
  if (!exercise) {
    return {
      url: null,
      title: 'No Exercise Selected',
      primaryMuscleFocus: '',
      hasVideo: false,
    };
  }

  const k = (exercise?.animationKey || '').toLowerCase();
  const id = (exercise?.id || '').toLowerCase();
  const n = (exercise?.name || '').toLowerCase();

  // ONLY the exact matching exercises have authentic recorded reference videos:
  // 1. Dumbbell Chest Flyes (Reference standard uploaded video)
  if (id === 'db-flyes' || k === 'dumbbell_flyes' || (n.includes('dumbbell') && n.includes('fly'))) {
    return {
      url: '/assets/aistudio/Best_Chest_Workout___3D_Animation_Video_Gym___Chest_Workout___Chest_Exercise__shorts.publer.com_086a615b.mp4',
      title: '3D Anatomical Dumbbell Chest Flyes (Reference Standard)',
      primaryMuscleFocus: 'Pectoralis Major & Anterior Deltoid',
      hasVideo: true,
    };
  }

  // 2. Standing Barbell Biceps Curl
  if (id === 'bb-bicep-curl' || (k === 'barbell_curl' && !n.includes('dumbbell') && !n.includes('hammer'))) {
    return {
      url: '/assets/aistudio/Best_workout_Biceps___Biceps_Exercises__gym_3D_animation.publer.com_02ecd60d.mp4',
      title: '3D Anatomical Standing Barbell Biceps Curl',
      primaryMuscleFocus: 'Biceps Brachii (Short & Long Head)',
      hasVideo: true,
    };
  }

  // 3. Hanging / Lying Leg Raises
  if (id === 'bw-leg-raises' || (k === 'leg_raises' && id === 'bw-leg-raises') || n === 'lying leg raises') {
    return {
      url: '/assets/aistudio/Abs_workout___SixPack_Abs_Exercise___SixPack_Abs_Workout__Abs__shortvideo.publer.com_f99c65bd.mp4',
      title: "3D Anatomical Captain's Chair Leg Raises & Abs",
      primaryMuscleFocus: 'Rectus Abdominis & Deep Core',
      hasVideo: true,
    };
  }

  // All other exercises (Squats, Push-ups, Glute Bridges, Shoulder Press, Rows, Lunges, Calf Raises, Plank, etc.)
  // DO NOT use a shared fallback video! They use their own exercise-specific 3D interactive animation.
  return {
    url: null,
    title: exercise?.name || 'Exercise Animation',
    primaryMuscleFocus: exercise?.targetMuscle || 'Target Muscle Active',
    hasVideo: false,
  };
}

export const Anatomy3DCanvas: React.FC<Anatomy3DCanvasProps> = ({
  exercise,
  exerciseName,
  isSlowMo = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerWrapperRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [slowMo, setSlowMo] = useState<boolean>(isSlowMo);
  const [studioTheme, setStudioTheme] = useState<'clean' | 'dark'>('clean');
  const [cameraView, setCameraView] = useState<CameraPresetView>('perspective');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [repPhaseLabel, setRepPhaseLabel] = useState<string>('CONCENTRIC (DRIVE)');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const isPlayingRef = useRef<boolean>(isPlaying);
  const slowMoRef = useRef<boolean>(slowMo);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const lastPhaseRef = useRef<string>('CONCENTRIC (DRIVE)');

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    slowMoRef.current = slowMo;
  }, [slowMo]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement && document.fullscreenElement === playerWrapperRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const animFrameRef = useRef<number>(0);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Mesh and rig references for kinematics & muscle bulging
  const modelRef = useRef<{
    root: THREE.Group;
    bodyWrapper: THREE.Group;
    pelvisGroup: THREE.Group;
    torsoGroup: THREE.Group;
    chestGroup: THREE.Group;
    headGroup: THREE.Group;
    neck: THREE.Mesh;
    chestPectorals: THREE.Group;
    pecLeft: THREE.Mesh;
    pecRight: THREE.Mesh;
    absWall: THREE.Mesh;
    absPads: THREE.Mesh[];
    obliquesLeft: THREE.Mesh;
    obliquesRight: THREE.Mesh;
    latsLeft: THREE.Mesh;
    latsRight: THREE.Mesh;
    traps: THREE.Mesh;
    erectorSpinae: THREE.Mesh;
    deltoidLeft: THREE.Mesh;
    deltoidRight: THREE.Mesh;
    bicepLeft: THREE.Mesh;
    bicepRight: THREE.Mesh;
    tricepLeft: THREE.Mesh;
    tricepRight: THREE.Mesh;
    leftUpperArmGroup: THREE.Group;
    leftForearmGroup: THREE.Group;
    leftHandGroup: THREE.Group;
    rightUpperArmGroup: THREE.Group;
    rightForearmGroup: THREE.Group;
    rightHandGroup: THREE.Group;
    leftThighGroup: THREE.Group;
    leftCalfGroup: THREE.Group;
    leftFootGroup: THREE.Group;
    rightThighGroup: THREE.Group;
    rightCalfGroup: THREE.Group;
    rightFootGroup: THREE.Group;
    leftQuad: THREE.Mesh;
    rightQuad: THREE.Mesh;
    leftTeardrop: THREE.Mesh;
    rightTeardrop: THREE.Mesh;
    leftHamstring: THREE.Mesh;
    rightHamstring: THREE.Mesh;
    leftCalf: THREE.Mesh;
    rightCalf: THREE.Mesh;
    gluteLeft: THREE.Mesh;
    gluteRight: THREE.Mesh;
    leftDumbbell: THREE.Group;
    rightDumbbell: THREE.Group;
    barbell: THREE.Group;
    barbellBar: THREE.Mesh;
    bench: THREE.Group;
    latMachine: THREE.Group;
    primaryActiveMat: THREE.MeshStandardMaterial;
    secondaryActiveMat: THREE.MeshStandardMaterial;
  } | null>(null);

  const toggleFullscreen = () => {
    const wrapper = playerWrapperRef.current;
    if (!wrapper) return;

    if (!document.fullscreenElement) {
      wrapper.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // ==================== CAMERA POSITIONING & PRESETS ====================
  const getExerciseFraming = () => {
    const k = exercise?.animationKey || '';
    if (k === 'chest_press' || k === 'dumbbell_flyes') {
      return { centerX: 0, centerY: 0.55, centerZ: -0.10, dist: 2.35 };
    }
    if (k === 'glute_bridge' || k === 'crunches' || k === 'leg_raises' || k === 'superman') {
      return { centerX: 0, centerY: 0.32, centerZ: 0, dist: 2.20 };
    }
    if (['pushup', 'incline_pushup', 'pike_pushup', 'plank', 'mountain_climbers', 'burpees'].includes(k)) {
      return { centerX: 0, centerY: 0.38, centerZ: 0, dist: 2.30 };
    }
    // Upright exercises (squats, curls, shoulder press, rows, lunges, calf raises, jumping jacks)
    return { centerX: 0, centerY: 0.96, centerZ: 0, dist: 2.45 };
  };

  const applyCameraPreset = (view: CameraPresetView) => {
    setCameraView(view);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const { centerX, centerY, centerZ, dist } = getExerciseFraming();
    controls.target.set(centerX, centerY, centerZ);
    camera.up.set(0, 1, 0);

    const isSupine = ['chest_press', 'dumbbell_flyes', 'glute_bridge', 'crunches', 'leg_raises'].includes(
      exercise?.animationKey || ''
    );

    switch (view) {
      case 'front':
        if (isSupine) {
          // For supine exercises, front view looks from above/front of torso
          camera.position.set(centerX, centerY + 1.25, centerZ + dist * 0.85);
        } else {
          camera.position.set(centerX, centerY, centerZ + dist);
        }
        break;
      case 'back':
        if (isSupine) {
          camera.position.set(centerX, centerY + 1.25, centerZ - dist * 0.85);
        } else {
          camera.position.set(centerX, centerY, centerZ - dist);
        }
        break;
      case 'top':
        camera.up.set(0, 0, -1);
        camera.position.set(centerX, centerY + dist + 0.35, centerZ + 0.001);
        break;
      case 'bottom':
        camera.position.set(centerX, Math.max(0.12, centerY - dist * 0.45), centerZ + dist * 0.75);
        break;
      case 'side':
        camera.position.set(centerX + dist * 1.05, centerY, centerZ);
        break;
      case 'perspective':
      default:
        camera.position.set(centerX + 1.45, centerY + 0.55, centerZ + 1.75);
        break;
    }
    controls.update();
  };

  // ==================== INTERACTIVE 3D SCENE SETUP ====================
  useEffect(() => {
    if (!exercise) return;

    const container = containerRef.current;
    if (!container) return;

    const isClean = studioTheme === 'clean';

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const bgColor = isClean ? 0xf8fafc : 0x060913;
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.FogExp2(bgColor, isClean ? 0.028 : 0.055);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 440;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isClean ? 1.15 : 1.30;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.8;
    controls.maxDistance = 5.5;

    // Studio Lighting - Calibrated to match the uploaded reference standard video
    const ambientLight = new THREE.AmbientLight(isClean ? 0xffffff : 0x7e8b9d, isClean ? 1.85 : 1.45);
    scene.add(ambientLight);

    // Key Light
    const keyLight = new THREE.DirectionalLight(0xffffff, isClean ? 2.6 : 2.4);
    keyLight.position.set(3.0, 5.0, 3.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    // Fill Light
    const fillLight = new THREE.DirectionalLight(isClean ? 0xe2e8f0 : 0xa5b4fc, isClean ? 1.5 : 1.25);
    fillLight.position.set(-3.0, 3.5, 2.5);
    scene.add(fillLight);

    // Rim / Back Light to highlight muscular silhouette & V-taper
    const rimBack = new THREE.DirectionalLight(isClean ? 0xffffff : 0x00e5ff, isClean ? 1.8 : 2.2);
    rimBack.position.set(0, 4.0, -3.6);
    scene.add(rimBack);

    // Floor Platform
    if (isClean) {
      // Clean Studio Floor & Soft Contact Shadow (Matching Reference Video)
      const studioFloorGeo = new THREE.CylinderGeometry(2.8, 2.8, 0.02, 64);
      const studioFloorMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.85,
        metalness: 0.04,
      });
      const studioFloor = new THREE.Mesh(studioFloorGeo, studioFloorMat);
      studioFloor.position.y = -0.01;
      studioFloor.receiveShadow = true;
      scene.add(studioFloor);

      const studioRingGeo = new THREE.RingGeometry(2.78, 2.82, 64);
      const studioRingMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, side: THREE.DoubleSide });
      const studioRing = new THREE.Mesh(studioRingGeo, studioRingMat);
      studioRing.rotation.x = Math.PI / 2;
      studioRing.position.y = 0.001;
      scene.add(studioRing);
    } else {
      // Cybernetic Floor Platform & Blue Grid
      const platformGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.04, 64);
      const platformMat = new THREE.MeshStandardMaterial({
        color: 0x080d18,
        roughness: 0.35,
        metalness: 0.45,
      });
      const platform = new THREE.Mesh(platformGeo, platformMat);
      platform.position.y = -0.02;
      platform.receiveShadow = true;
      scene.add(platform);

      const blueGrid = new THREE.GridHelper(5.2, 24, 0x00e5ff, 0x162c46);
      blueGrid.position.y = 0.003;
      scene.add(blueGrid);
    }

    // ==================== MATERIALS ====================
    const baseMuscleMat = new THREE.MeshStandardMaterial({
      color: isClean ? 0xcbd5e1 : 0xd3dae4,
      roughness: isClean ? 0.38 : 0.32,
      metalness: 0.08,
    });

    const jointMat = new THREE.MeshStandardMaterial({
      color: 0xb4becd,
      roughness: 0.40,
      metalness: 0.05,
    });

    const skinFaceMat = new THREE.MeshStandardMaterial({
      color: 0xd8c2b4,
      roughness: 0.48,
      metalness: 0.04,
    });

    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1f1917,
      roughness: 0.85,
      metalness: 0.05,
    });

    const shortsMat = new THREE.MeshStandardMaterial({
      color: 0x16181f,
      roughness: 0.70,
      metalness: 0.12,
    });

    const waistbandMat = new THREE.MeshStandardMaterial({
      color: 0x222733,
      roughness: 0.60,
      metalness: 0.20,
    });

    const shoeSoleMat = new THREE.MeshStandardMaterial({
      color: 0xecf0f5,
      roughness: 0.35,
      metalness: 0.05,
    });

    const shoeUpperMat = new THREE.MeshStandardMaterial({
      color: 0x1b1f29,
      roughness: 0.65,
      metalness: 0.15,
    });

    // Primary target active muscle: Glowing Orange-Red
    const primaryActiveMat = new THREE.MeshStandardMaterial({
      color: 0xff3b00,
      emissive: 0xff2600,
      emissiveIntensity: 1.25,
      roughness: 0.24,
      metalness: 0.04,
    });

    // Secondary active assisting muscle: Warm Amber
    const secondaryActiveMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
      roughness: 0.26,
      metalness: 0.04,
    });

    const getMuscleMaterial = (muscleKey: 'chest' | 'biceps' | 'triceps' | 'deltoids_front' | 'deltoids_side' | 'deltoids_rear' | 'lats' | 'traps' | 'abs' | 'obliques' | 'quads' | 'hamstrings' | 'glutes' | 'calves') => {
      const primaries = exercise?.highlightMuscles?.primary || [];
      const secondaries = exercise?.highlightMuscles?.secondary || [];

      if (primaries.includes(muscleKey)) return primaryActiveMat;
      if (secondaries.includes(muscleKey)) return secondaryActiveMat;
      return baseMuscleMat;
    };

    // Equipment Materials
    const chromeSteelMat = new THREE.MeshStandardMaterial({
      color: 0xedf2f7,
      metalness: 0.92,
      roughness: 0.14,
    });

    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e26,
      metalness: 0.50,
      roughness: 0.40,
    });

    const benchVinylMat = new THREE.MeshStandardMaterial({
      color: 0x0f131a,
      roughness: 0.55,
      metalness: 0.08,
    });

    const benchSteelMat = new THREE.MeshStandardMaterial({
      color: 0x222a38,
      metalness: 0.75,
      roughness: 0.28,
    });

    // ==================== ANATOMICAL SCULPTED HUMAN RIG ====================
    const root = new THREE.Group();
    scene.add(root);

    const bodyWrapper = new THREE.Group();
    root.add(bodyWrapper);

    const pelvisGroup = new THREE.Group();
    pelvisGroup.position.set(0, 0.98, 0);
    bodyWrapper.add(pelvisGroup);

    const pelvisGeo = new THREE.CylinderGeometry(0.178, 0.162, 0.22, 32);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, shortsMat);
    pelvisMesh.position.y = -0.02;
    pelvisMesh.castShadow = true;
    pelvisGroup.add(pelvisMesh);

    const waistband = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.180, 0.045, 32), waistbandMat);
    waistband.position.y = 0.085;
    pelvisGroup.add(waistband);

    const gluteGeo = new THREE.SphereGeometry(0.128, 24, 24);
    gluteGeo.scale(1.0, 1.25, 1.15);
    const gluteLeft = new THREE.Mesh(gluteGeo, getMuscleMaterial('glutes'));
    gluteLeft.position.set(-0.092, -0.04, -0.082);
    gluteLeft.castShadow = true;
    pelvisGroup.add(gluteLeft);

    const gluteRight = new THREE.Mesh(gluteGeo, getMuscleMaterial('glutes'));
    gluteRight.position.set(0.092, -0.04, -0.082);
    gluteRight.castShadow = true;
    pelvisGroup.add(gluteRight);

    // Torso
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.09, 0);
    pelvisGroup.add(torsoGroup);

    const absWallGeo = new THREE.CylinderGeometry(0.175, 0.160, 0.30, 32);
    const absWall = new THREE.Mesh(absWallGeo, getMuscleMaterial('abs'));
    absWall.position.set(0, 0.15, 0);
    absWall.castShadow = true;
    torsoGroup.add(absWall);

    const absPads: THREE.Mesh[] = [];
    const absPadGeo = new THREE.BoxGeometry(0.068, 0.065, 0.038);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const pad = new THREE.Mesh(absPadGeo, getMuscleMaterial('abs'));
        pad.position.set(
          col === 0 ? -0.045 : 0.045,
          0.08 + row * 0.075,
          0.158 - row * 0.015
        );
        pad.castShadow = true;
        torsoGroup.add(pad);
        absPads.push(pad);
      }
    }

    const obliqueGeo = new THREE.BoxGeometry(0.048, 0.22, 0.12);
    const obliquesLeft = new THREE.Mesh(obliqueGeo, getMuscleMaterial('obliques'));
    obliquesLeft.position.set(-0.162, 0.14, 0.03);
    obliquesLeft.rotation.z = -0.15;
    torsoGroup.add(obliquesLeft);

    const obliquesRight = new THREE.Mesh(obliqueGeo, getMuscleMaterial('obliques'));
    obliquesRight.position.set(0.162, 0.14, 0.03);
    obliquesRight.rotation.z = 0.15;
    torsoGroup.add(obliquesRight);

    // Chest & Upper Thoracic Ribcage
    const chestGroup = new THREE.Group();
    chestGroup.position.set(0, 0.35, 0);
    torsoGroup.add(chestGroup);

    const ribcageGeo = new THREE.CylinderGeometry(0.245, 0.180, 0.28, 32);
    const ribcage = new THREE.Mesh(ribcageGeo, baseMuscleMat);
    ribcage.castShadow = true;
    chestGroup.add(ribcage);

    const chestPectorals = new THREE.Group();
    chestGroup.add(chestPectorals);

    const pecGeo = new THREE.BoxGeometry(0.162, 0.135, 0.092);
    const pecLeft = new THREE.Mesh(pecGeo, getMuscleMaterial('chest'));
    pecLeft.position.set(-0.096, 0.03, 0.142);
    pecLeft.rotation.z = -0.08;
    pecLeft.castShadow = true;
    chestPectorals.add(pecLeft);

    const pecRight = new THREE.Mesh(pecGeo, getMuscleMaterial('chest'));
    pecRight.position.set(0.096, 0.03, 0.142);
    pecRight.rotation.z = 0.08;
    pecRight.castShadow = true;
    chestPectorals.add(pecRight);

    const latsGeo = new THREE.BoxGeometry(0.098, 0.30, 0.14);
    const latsLeft = new THREE.Mesh(latsGeo, getMuscleMaterial('lats'));
    latsLeft.position.set(-0.218, -0.03, -0.04);
    latsLeft.rotation.z = -0.22;
    chestGroup.add(latsLeft);

    const latsRight = new THREE.Mesh(latsGeo, getMuscleMaterial('lats'));
    latsRight.position.set(0.218, -0.03, -0.04);
    latsRight.rotation.z = 0.22;
    chestGroup.add(latsRight);

    const traps = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.24, 0.18, 32),
      getMuscleMaterial('traps')
    );
    traps.position.set(0, 0.10, -0.055);
    chestGroup.add(traps);

    const erectorSpinae = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.38, 0.04),
      baseMuscleMat
    );
    erectorSpinae.position.set(0, 0.06, -0.155);
    torsoGroup.add(erectorSpinae);

    // Neck & Head
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.088, 0.14, 28),
      skinFaceMat
    );
    neck.position.set(0, 0.17, 0);
    chestGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.14, 0);
    neck.add(headGroup);

    const craniumGeo = new THREE.SphereGeometry(0.106, 32, 32);
    craniumGeo.scale(0.88, 1.12, 0.98);
    const cranium = new THREE.Mesh(craniumGeo, skinFaceMat);
    headGroup.add(cranium);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.11), skinFaceMat);
    jaw.position.set(0, -0.065, 0.02);
    headGroup.add(jaw);

    const hairGeo = new THREE.SphereGeometry(0.110, 28, 28, 0, Math.PI * 2, 0, Math.PI * 0.58);
    hairGeo.scale(0.89, 1.14, 0.99);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 0.02, -0.005);
    headGroup.add(hair);

    // Arms
    const deltoidCapGeo = new THREE.SphereGeometry(0.112, 28, 28);
    deltoidCapGeo.scale(1.15, 1.35, 1.15);

    const leftUpperArmGroup = new THREE.Group();
    leftUpperArmGroup.position.set(-0.285, 0.07, 0);
    chestGroup.add(leftUpperArmGroup);

    const deltoidLeft = new THREE.Mesh(deltoidCapGeo, getMuscleMaterial('deltoids_side'));
    leftUpperArmGroup.add(deltoidLeft);

    const humerusLeft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.060, 0.054, 0.28, 24),
      baseMuscleMat
    );
    humerusLeft.position.set(0, -0.15, 0);
    leftUpperArmGroup.add(humerusLeft);

    const bicepGeo = new THREE.SphereGeometry(0.075, 24, 24);
    bicepGeo.scale(0.92, 1.55, 1.10);
    const bicepLeft = new THREE.Mesh(bicepGeo, getMuscleMaterial('biceps'));
    bicepLeft.position.set(0, -0.14, 0.045);
    leftUpperArmGroup.add(bicepLeft);

    const tricepGeo = new THREE.SphereGeometry(0.078, 24, 24);
    tricepGeo.scale(0.95, 1.62, 0.98);
    const tricepLeft = new THREE.Mesh(tricepGeo, getMuscleMaterial('triceps'));
    tricepLeft.position.set(0, -0.14, -0.045);
    leftUpperArmGroup.add(tricepLeft);

    const leftForearmGroup = new THREE.Group();
    leftForearmGroup.position.set(0, -0.29, 0);
    leftUpperArmGroup.add(leftForearmGroup);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 20), jointMat);
    leftForearmGroup.add(elbowJoint);

    const forearmGeo = new THREE.CylinderGeometry(0.058, 0.042, 0.27, 24);
    const forearmLeft = new THREE.Mesh(forearmGeo, baseMuscleMat);
    forearmLeft.position.set(0, -0.135, 0);
    leftForearmGroup.add(forearmLeft);

    const leftHandGroup = new THREE.Group();
    leftHandGroup.position.set(0, -0.27, 0);
    leftForearmGroup.add(leftHandGroup);

    const handGeo = new THREE.BoxGeometry(0.058, 0.072, 0.055);
    const handLeft = new THREE.Mesh(handGeo, skinFaceMat);
    leftHandGroup.add(handLeft);

    const leftDumbbell = new THREE.Group();
    leftHandGroup.add(leftDumbbell);
    const dbHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 16), chromeSteelMat);
    dbHandle.rotation.x = Math.PI / 2;
    leftDumbbell.add(dbHandle);
    const dbPlateGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.035, 24);
    const dbL1 = new THREE.Mesh(dbPlateGeo, castIronMat);
    dbL1.position.z = -0.10;
    dbL1.rotation.x = Math.PI / 2;
    leftDumbbell.add(dbL1);
    const dbL2 = new THREE.Mesh(dbPlateGeo, castIronMat);
    dbL2.position.z = 0.10;
    dbL2.rotation.x = Math.PI / 2;
    leftDumbbell.add(dbL2);
    leftDumbbell.visible = false;

    // Right Arm
    const rightUpperArmGroup = new THREE.Group();
    rightUpperArmGroup.position.set(0.285, 0.07, 0);
    chestGroup.add(rightUpperArmGroup);

    const deltoidRight = new THREE.Mesh(deltoidCapGeo, getMuscleMaterial('deltoids_side'));
    rightUpperArmGroup.add(deltoidRight);

    const humerusRight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.060, 0.054, 0.28, 24),
      baseMuscleMat
    );
    humerusRight.position.set(0, -0.15, 0);
    rightUpperArmGroup.add(humerusRight);

    const bicepRight = new THREE.Mesh(bicepGeo, getMuscleMaterial('biceps'));
    bicepRight.position.set(0, -0.14, 0.045);
    rightUpperArmGroup.add(bicepRight);

    const tricepRight = new THREE.Mesh(tricepGeo, getMuscleMaterial('triceps'));
    tricepRight.position.set(0, -0.14, -0.045);
    rightUpperArmGroup.add(tricepRight);

    const rightForearmGroup = new THREE.Group();
    rightForearmGroup.position.set(0, -0.29, 0);
    rightUpperArmGroup.add(rightForearmGroup);

    const elbowJointR = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 20), jointMat);
    rightForearmGroup.add(elbowJointR);

    const forearmRight = new THREE.Mesh(forearmGeo, baseMuscleMat);
    forearmRight.position.set(0, -0.135, 0);
    rightForearmGroup.add(forearmRight);

    const rightHandGroup = new THREE.Group();
    rightHandGroup.position.set(0, -0.27, 0);
    rightForearmGroup.add(rightHandGroup);

    const handRight = new THREE.Mesh(handGeo, skinFaceMat);
    rightHandGroup.add(handRight);

    const rightDumbbell = new THREE.Group();
    rightHandGroup.add(rightDumbbell);
    const dbHandleR = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 16), chromeSteelMat);
    dbHandleR.rotation.x = Math.PI / 2;
    rightDumbbell.add(dbHandleR);
    const dbR1 = new THREE.Mesh(dbPlateGeo, castIronMat);
    dbR1.position.z = -0.10;
    dbR1.rotation.x = Math.PI / 2;
    rightDumbbell.add(dbR1);
    const dbR2 = new THREE.Mesh(dbPlateGeo, castIronMat);
    dbR2.position.z = 0.10;
    dbR2.rotation.x = Math.PI / 2;
    rightDumbbell.add(dbR2);
    rightDumbbell.visible = false;

    // Legs
    const leftThighGroup = new THREE.Group();
    leftThighGroup.position.set(-0.118, -0.06, 0);
    pelvisGroup.add(leftThighGroup);

    const femurLeft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.084, 0.066, 0.42, 24),
      baseMuscleMat
    );
    femurLeft.position.set(0, -0.21, 0);
    leftThighGroup.add(femurLeft);

    const quadGeo = new THREE.SphereGeometry(0.098, 24, 24);
    quadGeo.scale(1.08, 1.95, 1.05);
    const leftQuad = new THREE.Mesh(quadGeo, getMuscleMaterial('quads'));
    leftQuad.position.set(0, -0.19, 0.048);
    leftThighGroup.add(leftQuad);

    const teardropGeo = new THREE.SphereGeometry(0.068, 20, 20);
    teardropGeo.scale(0.88, 1.45, 0.92);
    const leftTeardrop = new THREE.Mesh(teardropGeo, getMuscleMaterial('quads'));
    leftTeardrop.position.set(0.040, -0.30, 0.048);
    leftThighGroup.add(leftTeardrop);

    const hamGeo = new THREE.SphereGeometry(0.090, 22, 22);
    hamGeo.scale(0.96, 1.85, 0.96);
    const leftHamstring = new THREE.Mesh(hamGeo, getMuscleMaterial('hamstrings'));
    leftHamstring.position.set(0, -0.20, -0.048);
    leftThighGroup.add(leftHamstring);

    const leftCalfGroup = new THREE.Group();
    leftCalfGroup.position.set(0, -0.42, 0);
    leftThighGroup.add(leftCalfGroup);

    const kneeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 20), jointMat);
    leftCalfGroup.add(kneeLeft);

    const shinLeft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.042, 0.42, 24),
      baseMuscleMat
    );
    shinLeft.position.set(0, -0.21, 0);
    leftCalfGroup.add(shinLeft);

    const calfGeo = new THREE.SphereGeometry(0.080, 24, 24);
    calfGeo.scale(0.96, 1.75, 1.05);
    const leftCalf = new THREE.Mesh(calfGeo, getMuscleMaterial('calves'));
    leftCalf.position.set(0, -0.16, -0.048);
    leftCalfGroup.add(leftCalf);

    const leftFootGroup = new THREE.Group();
    leftFootGroup.position.set(0, -0.42, 0.06);
    leftCalfGroup.add(leftFootGroup);

    const footSole = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.035, 0.24), shoeSoleMat);
    footSole.position.set(0, -0.015, 0);
    leftFootGroup.add(footSole);
    const footUpper = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.22), shoeUpperMat);
    footUpper.position.set(0, 0.022, 0);
    leftFootGroup.add(footUpper);

    // Right Leg
    const rightThighGroup = new THREE.Group();
    rightThighGroup.position.set(0.118, -0.06, 0);
    pelvisGroup.add(rightThighGroup);

    const femurRight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.084, 0.066, 0.42, 24),
      baseMuscleMat
    );
    femurRight.position.set(0, -0.21, 0);
    rightThighGroup.add(femurRight);

    const rightQuad = new THREE.Mesh(quadGeo, getMuscleMaterial('quads'));
    rightQuad.position.set(0, -0.19, 0.048);
    rightThighGroup.add(rightQuad);

    const rightTeardrop = new THREE.Mesh(teardropGeo, getMuscleMaterial('quads'));
    rightTeardrop.position.set(-0.040, -0.30, 0.048);
    rightThighGroup.add(rightTeardrop);

    const rightHamstring = new THREE.Mesh(hamGeo, getMuscleMaterial('hamstrings'));
    rightHamstring.position.set(0, -0.20, -0.048);
    rightThighGroup.add(rightHamstring);

    const rightCalfGroup = new THREE.Group();
    rightCalfGroup.position.set(0, -0.42, 0);
    rightThighGroup.add(rightCalfGroup);

    const kneeRight = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 20), jointMat);
    rightCalfGroup.add(kneeRight);

    const shinRight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.042, 0.42, 24),
      baseMuscleMat
    );
    shinRight.position.set(0, -0.21, 0);
    rightCalfGroup.add(shinRight);

    const rightCalf = new THREE.Mesh(calfGeo, getMuscleMaterial('calves'));
    rightCalf.position.set(0, -0.16, -0.048);
    rightCalfGroup.add(rightCalf);

    const rightFootGroup = new THREE.Group();
    rightFootGroup.position.set(0, -0.42, 0.06);
    rightCalfGroup.add(rightFootGroup);

    const footSoleR = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.035, 0.24), shoeSoleMat);
    footSoleR.position.set(0, -0.015, 0);
    rightFootGroup.add(footSoleR);
    const footUpperR = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.22), shoeUpperMat);
    footUpperR.position.set(0, 0.022, 0);
    rightFootGroup.add(footUpperR);

    // Equipment
    const barbell = new THREE.Group();
    root.add(barbell);

    const barbellBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 1.65, 24),
      chromeSteelMat
    );
    barbellBar.rotation.z = Math.PI / 2;
    barbell.add(barbellBar);

    const olyPlateGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.045, 32);
    const plateL1 = new THREE.Mesh(olyPlateGeo, castIronMat);
    plateL1.rotation.z = Math.PI / 2;
    plateL1.position.x = -0.72;
    barbell.add(plateL1);

    const plateL2 = new THREE.Mesh(olyPlateGeo, castIronMat);
    plateL2.rotation.z = Math.PI / 2;
    plateL2.position.x = -0.77;
    plateL2.scale.set(0.85, 0.85, 0.85);
    barbell.add(plateL2);

    const plateR1 = new THREE.Mesh(olyPlateGeo, castIronMat);
    plateR1.rotation.z = Math.PI / 2;
    plateR1.position.x = 0.72;
    barbell.add(plateR1);

    const plateR2 = new THREE.Mesh(olyPlateGeo, castIronMat);
    plateR2.rotation.z = Math.PI / 2;
    plateR2.position.x = 0.77;
    plateR2.scale.set(0.85, 0.85, 0.85);
    barbell.add(plateR2);

    barbell.visible = false;

    // Olympic Flat Bench
    const bench = new THREE.Group();
    root.add(bench);

    const benchPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.07, 1.25),
      benchVinylMat
    );
    benchPad.position.set(0, 0.435, -0.10);
    benchPad.castShadow = true;
    benchPad.receiveShadow = true;
    bench.add(benchPad);

    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.40, 0.08), benchSteelMat);
    frontLeg.position.set(0, 0.20, 0.42);
    bench.add(frontLeg);

    const frontFootBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.08), benchSteelMat);
    frontFootBar.position.set(0, 0.02, 0.42);
    bench.add(frontFootBar);

    const rearLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.40, 0.08), benchSteelMat);
    rearLeg.position.set(0, 0.20, -0.62);
    bench.add(rearLeg);

    const spineBeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.05), benchSteelMat);
    spineBeam.position.set(0, 0.36, -0.10);
    bench.add(spineBeam);

    const uprightGeo = new THREE.BoxGeometry(0.065, 0.95, 0.065);
    const leftUpright = new THREE.Mesh(uprightGeo, benchSteelMat);
    leftUpright.position.set(-0.48, 0.475, -0.42);
    bench.add(leftUpright);

    const rightUpright = new THREE.Mesh(uprightGeo, benchSteelMat);
    rightUpright.position.set(0.48, 0.475, -0.42);
    bench.add(rightUpright);

    const cradleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.12);
    const leftCradle = new THREE.Mesh(cradleGeo, chromeSteelMat);
    leftCradle.position.set(-0.48, 0.92, -0.40);
    bench.add(leftCradle);

    const rightCradle = new THREE.Mesh(cradleGeo, chromeSteelMat);
    rightCradle.position.set(0.48, 0.92, -0.40);
    bench.add(rightCradle);

    bench.visible = false;

    // Lat Pulldown Machine
    const latMachine = new THREE.Group();
    root.add(latMachine);

    const latFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 16), benchSteelMat);
    latFrame.position.set(0, 1.15, -0.35);
    latMachine.add(latFrame);

    const latBoom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.70), benchSteelMat);
    latBoom.position.set(0, 2.25, 0);
    latMachine.add(latBoom);

    const latBarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.45, 20), chromeSteelMat);
    latBarMesh.rotation.z = Math.PI / 2;
    latBarMesh.position.set(0, 2.05, 0.15);
    latMachine.add(latBarMesh);
    latMachine.visible = false;

    modelRef.current = {
      root,
      bodyWrapper,
      pelvisGroup,
      torsoGroup,
      chestGroup,
      headGroup,
      neck,
      chestPectorals,
      pecLeft,
      pecRight,
      absWall,
      absPads,
      obliquesLeft,
      obliquesRight,
      latsLeft,
      latsRight,
      traps,
      erectorSpinae,
      deltoidLeft,
      deltoidRight,
      bicepLeft,
      bicepRight,
      tricepLeft,
      tricepRight,
      leftUpperArmGroup,
      leftForearmGroup,
      leftHandGroup,
      rightUpperArmGroup,
      rightForearmGroup,
      rightHandGroup,
      leftThighGroup,
      leftCalfGroup,
      leftFootGroup,
      rightThighGroup,
      rightCalfGroup,
      rightFootGroup,
      leftQuad,
      rightQuad,
      leftTeardrop,
      rightTeardrop,
      leftHamstring,
      rightHamstring,
      leftCalf,
      rightCalf,
      gluteLeft,
      gluteRight,
      leftDumbbell,
      rightDumbbell,
      barbell,
      barbellBar,
      bench,
      latMachine,
      primaryActiveMat,
      secondaryActiveMat,
    };

    applyCameraPreset(cameraView);

    // ==================== BIOMECHANICAL KINEMATICS ANIMATION LOOP ====================
    let lastTime = performance.now();
    let elapsed = 0;
    let isInViewport = true;
    let needsInitialRender = true;
    let needsCameraRender = false;

    const handleControlsChange = () => {
      needsCameraRender = true;
    };
    controls.addEventListener('change', handleControlsChange);

    const animLoop = (time: number) => {
      animFrameRef.current = requestAnimationFrame(animLoop);

      const model = modelRef.current;
      if (!model || !rendererRef.current || !sceneRef.current || !cameraRef.current) return;

      const dt = Math.min(0.1, Math.max(0, (time - lastTime) / 1000));
      lastTime = time;

      if (!isInViewport && !needsInitialRender) {
        return;
      }

      if (autoRotateRef.current && controlsRef.current) {
        controlsRef.current.autoRotate = true;
        controlsRef.current.autoRotateSpeed = 1.4;
      } else if (controlsRef.current) {
        controlsRef.current.autoRotate = false;
      }
      controlsRef.current?.update();

      const shouldAnimate = isPlayingRef.current || autoRotateRef.current || needsInitialRender || needsCameraRender;
      if (!shouldAnimate) {
        return;
      }
      needsInitialRender = false;
      needsCameraRender = false;

      const speed = slowMoRef.current ? 0.5 : 1.0;
      if (isPlayingRef.current) {
        elapsed += dt * speed;
      }

      const cycleDuration = 3.2;
      const cycleFraction = (elapsed % cycleDuration) / cycleDuration;

      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${Math.round(cycleFraction * 100)}%`;
      }

      const nextPhase =
        cycleFraction < 0.44
          ? 'CONCENTRIC (DRIVE / SQUEEZE)'
          : cycleFraction < 0.58
          ? 'PEAK MUSCLE CONTRACTION'
          : 'ECCENTRIC (CONTROLLED RETURN)';
      if (nextPhase !== lastPhaseRef.current) {
        lastPhaseRef.current = nextPhase;
        setRepPhaseLabel(nextPhase);
      }

      const t = (1 - Math.cos(cycleFraction * Math.PI * 2)) / 2;

      // Dynamic emissive pulsing on working muscles during contraction
      primaryActiveMat.emissiveIntensity = 1.0 + t * 0.75;
      secondaryActiveMat.emissiveIntensity = 0.65 + t * 0.40;

      // Base visibility reset
      model.barbell.visible = false;
      model.bench.visible = false;
      model.leftDumbbell.visible = false;
      model.rightDumbbell.visible = false;
      model.latMachine.visible = false;

      // Default Neutral Standing Pose
      model.bodyWrapper.position.set(0, 0, 0);
      model.bodyWrapper.rotation.set(0, 0, 0);

      model.pelvisGroup.position.set(0, 0.98, 0);
      model.pelvisGroup.rotation.set(0, 0, 0);

      model.torsoGroup.position.set(0, 0.09, 0);
      model.torsoGroup.rotation.set(0, 0, 0);

      model.chestGroup.position.set(0, 0.35, 0);
      model.chestGroup.rotation.set(0, 0, 0);

      model.headGroup.rotation.set(0, 0, 0);

      model.leftUpperArmGroup.rotation.set(0, 0, 0.12);
      model.rightUpperArmGroup.rotation.set(0, 0, -0.12);
      model.leftForearmGroup.rotation.set(0, 0, 0);
      model.rightForearmGroup.rotation.set(0, 0, 0);

      model.leftThighGroup.rotation.set(0, 0, 0.05);
      model.rightThighGroup.rotation.set(0, 0, -0.05);
      model.leftCalfGroup.rotation.set(0, 0, 0);
      model.rightCalfGroup.rotation.set(0, 0, 0);
      model.leftFootGroup.rotation.set(0, 0, 0);
      model.rightFootGroup.rotation.set(0, 0, 0);

      model.bicepLeft.scale.set(0.92, 1.55, 1.10);
      model.bicepRight.scale.set(0.92, 1.55, 1.10);
      model.pecLeft.scale.set(1.0, 1.0, 1.0);
      model.pecRight.scale.set(1.0, 1.0, 1.0);

      const k = exercise?.animationKey || '';

      // ==================== 1. FLAT BENCH PRESS (CHEST PRESS) ====================
      if (k === 'chest_press') {
        model.bench.visible = true;
        model.barbell.visible = true;

        model.bodyWrapper.position.set(0, 0.51, 0.12);
        model.bodyWrapper.rotation.set(-Math.PI / 2, 0, 0);

        model.chestGroup.rotation.x = -0.06;

        model.leftThighGroup.rotation.set(0.85, 0.22, 0.42);
        model.rightThighGroup.rotation.set(0.85, -0.22, -0.42);

        model.leftCalfGroup.rotation.set(0.95, 0, 0);
        model.rightCalfGroup.rotation.set(0.95, 0, 0);

        model.leftFootGroup.rotation.set(-0.25, 0, 0);
        model.rightFootGroup.rotation.set(-0.25, 0, 0);

        const barY = 0.63 + t * 0.32;
        model.barbell.position.set(0, barY, -0.34);

        const armFlex = (1 - t);
        model.leftUpperArmGroup.rotation.set(0.50 + armFlex * 0.65, 0.15, 1.25 - t * 0.55);
        model.rightUpperArmGroup.rotation.set(0.50 + armFlex * 0.65, -0.15, -1.25 + t * 0.55);

        model.leftForearmGroup.rotation.set(armFlex * 1.45, 0, 0);
        model.rightForearmGroup.rotation.set(armFlex * 1.45, 0, 0);

        const chestSqueeze = 1.0 + t * 0.25;
        model.pecLeft.scale.set(chestSqueeze, chestSqueeze, 1.0);
        model.pecRight.scale.set(chestSqueeze, chestSqueeze, 1.0);
      }

      // ==================== 2. DUMBBELL FLYES ====================
      else if (k === 'dumbbell_flyes') {
        model.bench.visible = true;
        model.leftDumbbell.visible = true;
        model.rightDumbbell.visible = true;

        model.bodyWrapper.position.set(0, 0.51, 0.12);
        model.bodyWrapper.rotation.set(-Math.PI / 2, 0, 0);

        model.leftThighGroup.rotation.set(0.85, 0.22, 0.42);
        model.rightThighGroup.rotation.set(0.85, -0.22, -0.42);
        model.leftCalfGroup.rotation.set(0.95, 0, 0);
        model.rightCalfGroup.rotation.set(0.95, 0, 0);

        const openAngle = (1 - t) * 0.95;
        model.leftUpperArmGroup.rotation.set(0.40, 0.20, 0.65 + openAngle);
        model.rightUpperArmGroup.rotation.set(0.40, -0.20, -0.65 - openAngle);

        model.leftForearmGroup.rotation.set(0.35, 0, 0);
        model.rightForearmGroup.rotation.set(0.35, 0, 0);

        const chestSqueeze = 1.0 + t * 0.30;
        model.pecLeft.scale.set(chestSqueeze, chestSqueeze, 1.0);
        model.pecRight.scale.set(chestSqueeze, chestSqueeze, 1.0);
      }

      // ==================== 3. BARBELL / DUMBBELL BICEPS CURLS ====================
      else if (k === 'barbell_curl' || k === 'bicep_curl' || k === 'hammer_curl') {
        if (k === 'barbell_curl') {
          model.barbell.visible = true;
        } else {
          model.leftDumbbell.visible = true;
          model.rightDumbbell.visible = true;
        }

        model.leftUpperArmGroup.rotation.set(0.06, 0, 0.12);
        model.rightUpperArmGroup.rotation.set(0.06, 0, -0.12);

        const curlAngle = 0.15 + t * 2.20;
        model.leftForearmGroup.rotation.set(curlAngle, 0, k === 'hammer_curl' ? 0 : -0.15);
        model.rightForearmGroup.rotation.set(curlAngle, 0, k === 'hammer_curl' ? 0 : 0.15);

        const bicepPeak = 1.0 + t * 0.45;
        model.bicepLeft.scale.set(0.92 * bicepPeak, 1.55, 1.10 * bicepPeak);
        model.bicepRight.scale.set(0.92 * bicepPeak, 1.55, 1.10 * bicepPeak);

        if (k === 'barbell_curl') {
          const barY = 0.44 + t * 0.54;
          const barZ = 0.26 + Math.sin(t * Math.PI) * 0.14;
          model.barbell.position.set(0, barY, barZ);
        }
      }

      // ==================== 4. PUSH-UPS ====================
      else if (k === 'pushup' || k === 'incline_pushup' || k === 'pike_pushup') {
        const isPike = k === 'pike_pushup';
        const isIncline = k === 'incline_pushup';

        if (isIncline) {
          model.bench.visible = true;
          model.bodyWrapper.position.set(0, 0.58 - (1 - t) * 0.22, 0.15);
          model.bodyWrapper.rotation.set(Math.PI / 2 - 0.45, 0, 0);
        } else if (isPike) {
          model.bodyWrapper.position.set(0, 0.48 - (1 - t) * 0.20, 0);
          model.pelvisGroup.rotation.x = -0.75;
          model.bodyWrapper.rotation.set(Math.PI / 2 - 0.70, 0, 0);
        } else {
          const bodyY = 0.16 + t * 0.25;
          model.bodyWrapper.position.set(0, bodyY, 0);
          model.bodyWrapper.rotation.set(Math.PI / 2, 0, 0);
        }

        const armDrop = (1 - t);
        model.leftUpperArmGroup.rotation.set(0.40 + armDrop * 0.65, 0.20, 0.85);
        model.rightUpperArmGroup.rotation.set(0.40 + armDrop * 0.65, -0.20, -0.85);

        model.leftForearmGroup.rotation.set(armDrop * 1.50, 0, 0);
        model.rightForearmGroup.rotation.set(armDrop * 1.50, 0, 0);

        model.leftFootGroup.rotation.set(0.65, 0, 0);
        model.rightFootGroup.rotation.set(0.65, 0, 0);
      }

      // ==================== 5. SQUATS & LUNGES ====================
      else if (k === 'squat') {
        const squatDepth = (1 - t);
        model.pelvisGroup.position.set(0, 0.98 - squatDepth * 0.42, -squatDepth * 0.15);
        model.torsoGroup.rotation.x = squatDepth * 0.42;

        model.leftThighGroup.rotation.set(squatDepth * 1.45, 0, 0.10);
        model.rightThighGroup.rotation.set(squatDepth * 1.45, 0, -0.10);

        model.leftCalfGroup.rotation.set(-squatDepth * 1.50, 0, 0);
        model.rightCalfGroup.rotation.set(-squatDepth * 1.50, 0, 0);

        model.leftUpperArmGroup.rotation.set(0.75, 0, 0.15);
        model.rightUpperArmGroup.rotation.set(0.75, 0, -0.15);
        model.leftForearmGroup.rotation.set(0.35, 0, 0);
        model.rightForearmGroup.rotation.set(0.35, 0, 0);
      } else if (k === 'lunge') {
        const lungeDepth = (1 - t);
        model.pelvisGroup.position.set(0, 0.98 - lungeDepth * 0.36, 0);

        model.leftThighGroup.rotation.set(lungeDepth * 1.40, 0, 0.05);
        model.leftCalfGroup.rotation.set(-lungeDepth * 1.40, 0, 0);

        model.rightThighGroup.rotation.set(-lungeDepth * 0.75, 0, -0.05);
        model.rightCalfGroup.rotation.set(lungeDepth * 1.55, 0, 0);
      }

      // ==================== 6. OVERHEAD SHOULDER PRESS & LATERAL RAISES ====================
      else if (k === 'shoulder_press') {
        model.leftDumbbell.visible = true;
        model.rightDumbbell.visible = true;

        const pressUp = t;
        model.leftUpperArmGroup.rotation.set(0.20 - pressUp * 0.15, 0, 1.40 + pressUp * 1.35);
        model.rightUpperArmGroup.rotation.set(0.20 - pressUp * 0.15, 0, -1.40 - pressUp * 1.35);

        model.leftForearmGroup.rotation.set((1 - pressUp) * 1.40, 0, 0);
        model.rightForearmGroup.rotation.set((1 - pressUp) * 1.40, 0, 0);
      } else if (k === 'lateral_raises') {
        model.leftDumbbell.visible = true;
        model.rightDumbbell.visible = true;

        const raiseAngle = t * 1.40;
        model.leftUpperArmGroup.rotation.set(0, 0, 0.12 + raiseAngle);
        model.rightUpperArmGroup.rotation.set(0, 0, -0.12 - raiseAngle);

        model.leftForearmGroup.rotation.set(0.12, 0, 0);
        model.rightForearmGroup.rotation.set(0.12, 0, 0);
      }

      // ==================== 7. TRICEPS EXTENSION & DIPS ====================
      else if (k === 'triceps_extension') {
        model.leftDumbbell.visible = true;
        model.rightDumbbell.visible = true;

        model.leftUpperArmGroup.rotation.set(0, 0, 2.85);
        model.rightUpperArmGroup.rotation.set(0, 0, -2.85);

        const tricepExt = t * 1.85;
        model.leftForearmGroup.rotation.set(2.0 - tricepExt, 0, 0);
        model.rightForearmGroup.rotation.set(2.0 - tricepExt, 0, 0);
      } else if (k === 'dips') {
        const dipDepth = (1 - t);
        model.pelvisGroup.position.set(0, 1.15 - dipDepth * 0.32, 0);

        model.leftUpperArmGroup.rotation.set(-0.35 - dipDepth * 0.50, 0, 0.35);
        model.rightUpperArmGroup.rotation.set(-0.35 - dipDepth * 0.50, 0, -0.35);

        model.leftForearmGroup.rotation.set(dipDepth * 1.45, 0, 0);
        model.rightForearmGroup.rotation.set(dipDepth * 1.45, 0, 0);

        model.leftCalfGroup.rotation.set(1.20, 0, 0);
        model.rightCalfGroup.rotation.set(1.20, 0, 0);
      }

      // ==================== 8. BACK: BENT-OVER ROWS & LAT PULLDOWNS ====================
      else if (k === 'bent_row') {
        model.barbell.visible = true;

        model.torsoGroup.rotation.x = 0.75;
        model.pelvisGroup.position.set(0, 0.90, -0.15);
        model.leftThighGroup.rotation.set(0.35, 0, 0.10);
        model.rightThighGroup.rotation.set(0.35, 0, -0.10);
        model.leftCalfGroup.rotation.set(-0.35, 0, 0);
        model.rightCalfGroup.rotation.set(-0.35, 0, 0);

        const rowPull = t;
        model.leftUpperArmGroup.rotation.set(0.35 - rowPull * 0.85, 0, 0.25);
        model.rightUpperArmGroup.rotation.set(0.35 - rowPull * 0.85, 0, -0.25);

        model.leftForearmGroup.rotation.set(rowPull * 1.35, 0, 0);
        model.rightForearmGroup.rotation.set(rowPull * 1.35, 0, 0);

        const barY = 0.32 + rowPull * 0.32;
        const barZ = 0.18 - rowPull * 0.12;
        model.barbell.position.set(0, barY, barZ);
      } else if (k === 'lat_pulldown') {
        model.latMachine.visible = true;

        model.pelvisGroup.position.set(0, 0.55, 0);
        model.leftThighGroup.rotation.set(1.45, 0, 0.10);
        model.rightThighGroup.rotation.set(1.45, 0, -0.10);
        model.leftCalfGroup.rotation.set(-1.45, 0, 0);
        model.rightCalfGroup.rotation.set(-1.45, 0, 0);

        const pullDown = t;
        model.leftUpperArmGroup.rotation.set(0, 0, 2.65 - pullDown * 1.55);
        model.rightUpperArmGroup.rotation.set(0, 0, -2.65 + pullDown * 1.55);

        model.leftForearmGroup.rotation.set(pullDown * 1.35, 0, 0);
        model.rightForearmGroup.rotation.set(pullDown * 1.35, 0, 0);
      }

      // ==================== 9. CALF RAISES ====================
      else if (k === 'calf_raise') {
        const raiseHeight = t * 0.12;
        model.pelvisGroup.position.set(0, 0.98 + raiseHeight, 0);
        model.leftFootGroup.rotation.set(-t * 0.55, 0, 0);
        model.rightFootGroup.rotation.set(-t * 0.55, 0, 0);

        const calfPeak = 1.0 + t * 0.30;
        model.leftCalf.scale.set(calfPeak, calfPeak, 1.0);
        model.rightCalf.scale.set(calfPeak, calfPeak, 1.0);
      }

      // ==================== 10. GLUTE BRIDGES ====================
      else if (k === 'glute_bridge') {
        model.bodyWrapper.position.set(0, 0.12, 0);
        model.bodyWrapper.rotation.set(-Math.PI / 2, 0, 0);

        model.leftThighGroup.rotation.set(1.10 - t * 0.45, 0, 0.12);
        model.rightThighGroup.rotation.set(1.10 - t * 0.45, 0, -0.12);
        model.leftCalfGroup.rotation.set(1.45, 0, 0);
        model.rightCalfGroup.rotation.set(1.45, 0, 0);
        model.leftFootGroup.rotation.set(-0.35, 0, 0);
        model.rightFootGroup.rotation.set(-0.35, 0, 0);

        const bridgeLift = t * 0.30;
        model.pelvisGroup.position.set(0, 0.98 + bridgeLift, 0);

        const glutePeak = 1.0 + t * 0.40;
        model.gluteLeft.scale.set(1.0 * glutePeak, 1.25 * glutePeak, 1.15 * glutePeak);
        model.gluteRight.scale.set(1.0 * glutePeak, 1.25 * glutePeak, 1.15 * glutePeak);
        model.leftHamstring.scale.set(0.96 * (1 + t * 0.25), 1.85, 0.96);
        model.rightHamstring.scale.set(0.96 * (1 + t * 0.25), 1.85, 0.96);
      }

      // ==================== 11. CORE & FLOOR ====================
      else if (k === 'plank') {
        model.bodyWrapper.position.set(0, 0.22, 0);
        model.bodyWrapper.rotation.set(Math.PI / 2, 0, 0);

        model.leftUpperArmGroup.rotation.set(0.65, 0, 0.20);
        model.rightUpperArmGroup.rotation.set(0.65, 0, -0.20);
        model.leftForearmGroup.rotation.set(1.50, 0, 0);
        model.rightForearmGroup.rotation.set(1.50, 0, 0);

        const breath = Math.sin(elapsed * 3) * 0.02;
        model.absWall.scale.set(1.0 + breath, 1.0, 1.0 + breath);
      } else if (k === 'crunches') {
        model.bodyWrapper.position.set(0, 0.12, 0);
        model.bodyWrapper.rotation.set(-Math.PI / 2, 0, 0);

        model.leftThighGroup.rotation.set(1.20, 0, 0.15);
        model.rightThighGroup.rotation.set(1.20, 0, -0.15);
        model.leftCalfGroup.rotation.set(1.55, 0, 0);
        model.rightCalfGroup.rotation.set(1.55, 0, 0);

        const crunchCurl = t * 0.48;
        model.chestGroup.rotation.x = -crunchCurl;
        model.headGroup.rotation.x = -crunchCurl * 0.6;
      } else if (k === 'leg_raises') {
        model.bodyWrapper.position.set(0, 0.12, 0);
        model.bodyWrapper.rotation.set(-Math.PI / 2, 0, 0);

        const legLift = t * 1.48;
        model.leftThighGroup.rotation.set(legLift, 0, 0.05);
        model.rightThighGroup.rotation.set(legLift, 0, -0.05);
      } else if (k === 'superman') {
        model.bodyWrapper.position.set(0, 0.10, 0);
        model.bodyWrapper.rotation.set(Math.PI / 2, 0, 0);

        const arch = t * 0.35;
        model.chestGroup.rotation.x = arch;
        model.leftThighGroup.rotation.set(-arch, 0, 0.10);
        model.rightThighGroup.rotation.set(-arch, 0, -0.10);
      } else if (k === 'mountain_climbers') {
        model.bodyWrapper.position.set(0, 0.32, 0);
        model.bodyWrapper.rotation.set(Math.PI / 2, 0, 0);

        const cycle2 = (elapsed * 3.5) % (Math.PI * 2);
        const legA = Math.max(0, Math.sin(cycle2)) * 1.5;
        const legB = Math.max(0, Math.sin(cycle2 + Math.PI)) * 1.5;

        model.leftThighGroup.rotation.set(legA, 0, 0.05);
        model.leftCalfGroup.rotation.set(-legA * 1.1, 0, 0);

        model.rightThighGroup.rotation.set(legB, 0, -0.05);
        model.rightCalfGroup.rotation.set(-legB * 1.1, 0, 0);
      } else if (k === 'burpees') {
        if (cycleFraction < 0.28) {
          const p = cycleFraction / 0.28;
          model.pelvisGroup.position.set(0, 0.98 - p * 0.52, 0);
          model.leftThighGroup.rotation.set(p * 1.5, 0, 0.1);
          model.rightThighGroup.rotation.set(p * 1.5, 0, -0.1);
          model.leftCalfGroup.rotation.set(-p * 1.5, 0, 0);
          model.rightCalfGroup.rotation.set(-p * 1.5, 0, 0);
        } else if (cycleFraction < 0.68) {
          const p = (cycleFraction - 0.28) / 0.40;
          model.bodyWrapper.position.set(0, 0.20, 0);
          model.bodyWrapper.rotation.set(Math.PI / 2, 0, 0);
          const push = Math.sin(p * Math.PI);
          model.leftForearmGroup.rotation.set(push * 1.2, 0, 0);
          model.rightForearmGroup.rotation.set(push * 1.2, 0, 0);
        } else {
          const p = (cycleFraction - 0.68) / 0.32;
          const jump = Math.sin(p * Math.PI) * 0.25;
          model.pelvisGroup.position.set(0, 0.98 + jump, 0);
          model.leftUpperArmGroup.rotation.set(0, 0, Math.sin(p * Math.PI) * 2.5);
          model.rightUpperArmGroup.rotation.set(0, 0, -Math.sin(p * Math.PI) * 2.5);
        }
      } else if (k === 'jumping_jacks') {
        const jumpPhase = (1 - Math.cos(cycleFraction * Math.PI * 4)) / 2;
        model.pelvisGroup.position.set(0, 0.98 + jumpPhase * 0.10, 0);
        model.leftUpperArmGroup.rotation.set(0, 0, 0.12 + jumpPhase * 2.65);
        model.rightUpperArmGroup.rotation.set(0, 0, -0.12 - jumpPhase * 2.65);
        model.leftThighGroup.rotation.set(0, 0, 0.05 + jumpPhase * 0.45);
        model.rightThighGroup.rotation.set(0, 0, -0.05 - jumpPhase * 0.45);
      } else {
        const breath = Math.sin(elapsed * 2) * 0.03;
        model.chestGroup.scale.set(1.0 + breath, 1.0 + breath * 0.5, 1.0 + breath);
      }

      rendererRef.current.render(sceneRef.current, cameraRef.current);
    };

    animFrameRef.current = requestAnimationFrame(animLoop);

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 440;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (entry) {
                isInViewport = entry.isIntersecting;
                if (isInViewport) {
                  lastTime = performance.now();
                  needsCameraRender = true;
                }
              }
            },
            { threshold: 0.05 }
          )
        : null;
    intersectionObserver?.observe(container);

    return () => {
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      controls.removeEventListener('change', handleControlsChange);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      controlsRef.current?.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      if (rendererRef.current) {
        if (rendererRef.current.domElement.parentNode === container) {
          container.removeChild(rendererRef.current.domElement);
        }
        rendererRef.current.dispose();
      }
      rendererRef.current = null;
      controlsRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      modelRef.current = null;
    };
  }, [exercise?.id, exercise?.animationKey, studioTheme]);

  const isAnimationSupported = Boolean(
    exercise &&
    exercise.animationKey &&
    SUPPORTED_3D_ANIMATIONS.includes(exercise.animationKey)
  );

  // If no exercise is selected, no exercise found, or animation not supported, display the clean "Animation Unavailable" card
  if (!exercise || !isAnimationSupported) {
    return (
      <div className="relative rounded-2xl overflow-hidden bg-[#060913] border border-white/10 shadow-2xl p-8 flex flex-col items-center justify-center text-center space-y-3 min-h-[360px]">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shadow-lg">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-1 max-w-md">
          <h4 className="text-base font-extrabold text-white font-manrope">
            3D Animation Unavailable
          </h4>
          <p className="text-xs text-zinc-400 leading-relaxed font-manrope">
            No 3D motion simulation exists for <span className="text-white font-bold">{exercise?.name || exerciseName || 'this exercise'}</span>. FitBudget never substitutes unrelated exercises.
          </p>
          <p className="text-[11px] text-zinc-500 font-mono">
            Follow the step-by-step form instructions, target muscles, sets, and reps provided below.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={playerWrapperRef}
      className={`relative rounded-2xl overflow-hidden ${
        studioTheme === 'clean' ? 'bg-[#f1f5f9]' : 'bg-[#060913]'
      } border border-white/10 shadow-2xl flex flex-col transition-colors duration-300`}
    >
      {/* Top Overlay Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Working Active Muscle Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/85 backdrop-blur-md border border-white/10 shadow-lg pointer-events-auto">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff3b00] animate-pulse" />
          <span className="text-[11px] font-extrabold text-white font-manrope">
            {exercise.targetMuscle}
          </span>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#ff3b00]/20 text-[#ff7043] font-mono font-bold">
            Target Active
          </span>
        </div>

        {/* Camera Angles Presets & Studio Theme Toggle */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Studio Theme Switcher: Clean Reference vs Dark */}
          <button
            onClick={() => setStudioTheme(studioTheme === 'clean' ? 'dark' : 'clean')}
            className="px-2.5 py-1 rounded-xl bg-black/85 backdrop-blur-md border border-white/10 text-[10px] font-mono font-bold text-white hover:bg-black/95 transition flex items-center gap-1.5 shadow-lg"
            title="Toggle Studio Aesthetic (Clean Reference Standard vs Cyber Dark)"
          >
            <Sparkles className="w-3 h-3 text-orange-400" />
            <span className="hidden sm:inline">Theme:</span>
            <span className={studioTheme === 'clean' ? 'text-orange-400 font-bold' : 'text-cyan-400 font-bold'}>
              {studioTheme === 'clean' ? 'Clean Studio (Ref)' : 'Dark'}
            </span>
          </button>

          <div className="hidden sm:flex items-center gap-1 bg-black/85 backdrop-blur-md p-1 rounded-xl border border-white/10 text-[10px] font-mono shadow-lg">
            {(['perspective', 'front', 'back', 'top', 'bottom', 'side'] as const).map((view) => (
              <button
                key={view}
                onClick={() => applyCameraPreset(view)}
                className={`px-2 py-0.5 rounded capitalize transition font-bold ${
                  cameraView === view
                    ? 'bg-[#ff3b00] text-white shadow'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
                title={`View exercise from ${view} angle`}
              >
                {view}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 3D Canvas Viewport (Exclusively 3D Athlete Animation) */}
      <div
        ref={containerRef}
        className="w-full h-80 sm:h-96 md:h-[440px] cursor-grab active:cursor-grabbing relative"
      />

      {/* Bottom Bar: Rep Phase, Scrub Bar, Speed, and Controls */}
      <div className="px-4 py-2.5 bg-black/95 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00e5ff]" />
          <span className="font-extrabold text-white text-[11px] font-mono tracking-wider">
            {repPhaseLabel}
          </span>
        </div>

        {/* Rep Progress Bar */}
        <div className="flex-1 max-w-xs h-1.5 bg-zinc-800 rounded-full overflow-hidden mx-2 hidden sm:block">
          <div
            ref={progressBarRef}
            className="h-full bg-gradient-to-r from-[#ff3b00] via-[#fb923c] to-[#00e5ff] transition-all duration-75"
            style={{ width: '0%' }}
          />
        </div>

        {/* Playback Controls & Speed Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSlowMo(!slowMo)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition ${
              slowMo
                ? 'bg-[#ff3b00] text-white border-[#ff3b00]'
                : 'bg-white/5 text-zinc-300 border-white/10 hover:text-white'
            }`}
            title="Toggle 0.5x Slow-Motion for deep form analysis"
          >
            {slowMo ? '0.5x Slow-Mo' : '1.0x Normal'}
          </button>

          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={`p-1.5 rounded-lg border transition ${
              autoRotate
                ? 'bg-[#00e5ff]/20 text-[#00e5ff] border-[#00e5ff]/40'
                : 'text-zinc-400 border-white/10 hover:text-white'
            }`}
            title="Toggle Continuous 360° Auto-Rotation"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/10 transition"
            title={isPlaying ? 'Pause Loop' : 'Resume Loop'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-[#00e5ff]" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white border border-white/10 transition"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
