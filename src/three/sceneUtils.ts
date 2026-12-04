import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createConfiguredRenderer(
  mount: HTMLElement,
  isSoftwareGl: boolean
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);
  return renderer;
}

export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  timerRef: { current: number }
): void {
  try {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          timerRef.current = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timerRef.current = window.setTimeout(cb, 80);
        }
      };
      timerRef.current = window.setTimeout(poll, 5);
      return;
    }
  } catch {
    // fallback below
  }
  timerRef.current = window.setTimeout(cb, 80);
}

export function createObsidianMarbleTexture(
  renderer: THREE.WebGLRenderer
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base dark obsidian charcoal
  ctx.fillStyle = '#0e0e12';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#2e2e2e';
  rCtx.fillRect(0, 0, size, size);

  // Subtle marble stone tiles
  const grid = 128;
  ctx.strokeStyle = 'rgba(212, 175, 122, 0.08)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= size; i += grid) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Organic diagonal chalk & champagne-gold mineral veins
  for (let v = 0; v < 26; v++) {
    const startX = (v * 73) % size;
    const startY = (v * 41) % size;
    const isGold = v % 4 === 0;
    ctx.strokeStyle = isGold
      ? 'rgba(212, 175, 122, 0.14)'
      : 'rgba(245, 242, 235, 0.06)';
    ctx.lineWidth = isGold ? 1.1 : 1.8;

    rCtx.strokeStyle = 'rgba(115, 115, 115, 0.32)';
    rCtx.lineWidth = 1.6;

    ctx.beginPath();
    rCtx.beginPath();
    ctx.moveTo(startX, startY);
    rCtx.moveTo(startX, startY);

    let px = startX;
    let py = startY;
    for (let s = 1; s <= 6; s++) {
      px += Math.sin(v + s * 1.3) * 34 + 28;
      py += Math.cos(v * 0.7 + s) * 26 + 22;
      ctx.lineTo(px, py);
      rCtx.lineTo(px, py);
    }
    ctx.stroke();
    rCtx.stroke();
  }

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 12);
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 12);
  roughnessMap.anisotropy = maxAniso;

  return { map, roughnessMap };
}

export function createBrushedBrassTexture(
  renderer: THREE.WebGLRenderer
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8a46e';
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 2) {
    const lum = (y * 17) % 19;
    ctx.fillStyle =
      lum > 9 ? 'rgba(255, 246, 224, 0.08)' : 'rgba(68, 48, 22, 0.08)';
    ctx.fillRect(0, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createSignageTexture(
  renderer: THREE.WebGLRenderer,
  title: string,
  tagline: string,
  accentHex: string
): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c0c10';
  ctx.fillRect(0, 0, w, h);

  // Inner brass hairline border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Store Title
  ctx.fillStyle = '#f5f2eb';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 72px Outfit, sans-serif';
  ctx.fillText(title, w / 2, h / 2 - 22);

  // Subtitle Tagline
  ctx.fillStyle = accentHex;
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(tagline.toUpperCase(), w / 2, h / 2 + 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createGoldenDomeTexture(
  renderer: THREE.WebGLRenderer
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#fff2cf');
  grad.addColorStop(0.45, '#e8b96b');
  grad.addColorStop(0.85, '#9d6c2f');
  grad.addColorStop(1, '#3a2815');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Architectural skylight mullion lattice
  ctx.strokeStyle = 'rgba(32, 22, 12, 0.55)';
  ctx.lineWidth = 4;
  for (let x = 0; x <= w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createBacklitWindowTexture(
  renderer: THREE.WebGLRenderer,
  storeId: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isGaming = storeId === 'level-up';
  const isWarmHome = storeId === 'form-fable';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isGaming) {
    bgGrad.addColorStop(0, '#1e1348');
    bgGrad.addColorStop(0.5, '#12183a');
    bgGrad.addColorStop(1, '#090b16');
  } else if (isWarmHome) {
    bgGrad.addColorStop(0, '#f3dec0');
    bgGrad.addColorStop(0.55, '#c69a63');
    bgGrad.addColorStop(1, '#4a3520');
  } else {
    bgGrad.addColorStop(0, '#f7e0b4');
    bgGrad.addColorStop(0.5, '#b68646');
    bgGrad.addColorStop(1, '#261d14');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Vertical glowing display bays & shelf lines
  const bayCount = 4;
  const bayW = w / bayCount;
  for (let i = 0; i < bayCount; i++) {
    const bx = i * bayW + 18;
    const bw = bayW - 36;
    ctx.fillStyle = isGaming
      ? 'rgba(139, 92, 246, 0.24)'
      : 'rgba(255, 243, 214, 0.28)';
    ctx.fillRect(bx, 34, bw, h - 78);

    ctx.strokeStyle = isGaming ? '#60a5fa' : '#ffe3ad';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, 34, bw, h - 78);

    // Shelf bars inside backlit showcase
    for (let s = 1; s <= 3; s++) {
      const sy = 40 + s * 68;
      ctx.fillStyle = isGaming ? '#8b5cf6' : '#f5d292';
      ctx.fillRect(bx + 8, sy, bw - 16, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function disposeSceneResources(scene: THREE.Scene): void {
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.roughnessMap?.dispose();
        std.normalMap?.dispose();
        std.emissiveMap?.dispose();
        m.dispose();
      }
    }
  });
}
