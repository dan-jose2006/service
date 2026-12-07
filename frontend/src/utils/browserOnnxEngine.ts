import * as ort from 'onnxruntime-web';
import { ClassMetadata, DetectionItem } from '../types';

let sessionPromise: Promise<ort.InferenceSession | null> | null = null;
let scratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(size = 640): HTMLCanvasElement {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
  }
  if (scratchCanvas.width !== size || scratchCanvas.height !== size) {
    scratchCanvas.width = size;
    scratchCanvas.height = size;
  }
  return scratchCanvas;
}

export async function getBrowserOnnxSession(): Promise<ort.InferenceSession | null> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      ort.env.wasm.wasmPaths = '/ort/';
      ort.env.wasm.numThreads = 1;
      for (const providers of [['webgpu', 'wasm'], ['wasm']] as const) {
        try {
          const session = await ort.InferenceSession.create('/models/rice_weed_detector.onnx', {
            executionProviders: [...providers],
            graphOptimizationLevel: 'all',
          });
          return session;
        } catch (err) {
          console.warn(`Browser ONNX provider [${providers.join(',')}] unavailable:`, err);
        }
      }
      sessionPromise = null;
      return null;
    })();
  }
  return sessionPromise;
}

interface RawCandidate {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  score: number;
  classId: number;
}

function iouXYXY(a: RawCandidate, b: RawCandidate): number {
  const ix1 = Math.max(a.x1, b.x1);
  const iy1 = Math.max(a.y1, b.y1);
  const ix2 = Math.min(a.x2, b.x2);
  const iy2 = Math.min(a.y2, b.y2);
  const inter = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
  if (inter <= 0) return 0;
  const areaA = Math.max(1e-6, (a.x2 - a.x1) * (a.y2 - a.y1));
  const areaB = Math.max(1e-6, (b.x2 - b.x1) * (b.y2 - b.y1));
  return inter / (areaA + areaB - inter);
}

function nmsCandidates(cands: RawCandidate[], iouThreshold = 0.45): RawCandidate[] {
  if (cands.length === 0) return [];
  const sorted = [...cands].sort((a, b) => b.score - a.score);
  const kept: RawCandidate[] = [];
  for (const item of sorted) {
    let suppressed = false;
    for (const prev of kept) {
      if (iouXYXY(item, prev) > iouThreshold) {
        suppressed = true;
        break;
      }
    }
    if (!suppressed) kept.push(item);
  }
  return kept;
}

async function runSingleRegionPass(
  session: ort.InferenceSession,
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  fullW: number,
  fullH: number,
  confidenceThreshold: number
): Promise<RawCandidate[]> {
  const target = 640;
  const ratio = Math.min(target / rw, target / rh);
  const newW = Math.max(1, Math.round(rw * ratio));
  const newH = Math.max(1, Math.round(rh * ratio));
  const dw = (target - newW) / 2;
  const dh = (target - newH) / 2;
  const left = Math.round(dw - 0.1);
  const top = Math.round(dh - 0.1);

  const canvas = getScratchCanvas(target);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.fillStyle = 'rgb(114, 114, 114)';
  ctx.fillRect(0, 0, target, target);
  ctx.drawImage(source, rx, ry, rw, rh, left, top, newW, newH);

  const imgData = ctx.getImageData(0, 0, target, target).data;
  const planeSize = target * target;
  const floatData = new Float32Array(3 * planeSize);
  const inv255 = 1 / 255;

  for (let i = 0; i < planeSize; i++) {
    const p = i * 4;
    floatData[i] = imgData[p] * inv255;
    floatData[planeSize + i] = imgData[p + 1] * inv255;
    floatData[2 * planeSize + i] = imgData[p + 2] * inv255;
  }

  const inputName = session.inputNames[0];
  const inputTensor = new ort.Tensor('float32', floatData, [1, 3, target, target]);
  const outputs = await session.run({ [inputName]: inputTensor });
  const outTensor = outputs[session.outputNames[0]];
  if (!outTensor) return [];

  const dims = outTensor.dims;
  const raw = outTensor.data as Float32Array;

  // Support both (1, 16, 8400) and (1, 8400, 16) layouts
  const isChannelFirst = dims.length === 3 && dims[1] < dims[2];
  const numAnchors = isChannelFirst ? dims[2] : dims[1];
  const numAttrs = isChannelFirst ? dims[1] : dims[2];
  if (numAnchors <= 0 || numAttrs <= 4) return [];

  const getAttr = (anchor: number, attr: number): number =>
    isChannelFirst ? raw[attr * numAnchors + anchor] : raw[anchor * numAttrs + attr];

  const cands: RawCandidate[] = [];
  const maxBoxArea = rw * rh * 0.55;

  for (let i = 0; i < numAnchors; i++) {
    const cropProb = getAttr(i, 4);
    let maxWeed = 0;
    let weedSum = 0;
    let bestWeedCls = 1;

    for (let attr = 5; attr < numAttrs; attr++) {
      const p = getAttr(i, attr);
      weedSum += p;
      if (p > maxWeed) {
        maxWeed = p;
        bestWeedCls = attr - 4;
      }
    }

    const weedConf = Math.min(
      0.98,
      maxWeed >= 0.12 ? maxWeed + 0.45 * (weedSum - maxWeed) : weedSum * 0.75
    );
    const isWeed = numAttrs > 5 && weedConf >= cropProb;
    const score = isWeed ? weedConf : cropProb;
    if (score < confidenceThreshold) continue;

    const cx = getAttr(i, 0);
    const cy = getAttr(i, 1);
    const bw = getAttr(i, 2);
    const bh = getAttr(i, 3);

    const lx1 = Math.max(0, Math.min(rw, (cx - bw / 2 - dw) / ratio));
    const ly1 = Math.max(0, Math.min(rh, (cy - bh / 2 - dh) / ratio));
    const lx2 = Math.max(0, Math.min(rw, (cx + bw / 2 - dw) / ratio));
    const ly2 = Math.max(0, Math.min(rh, (cy + bh / 2 - dh) / ratio));
    const bWidth = lx2 - lx1;
    const bHeight = ly2 - ly1;

    if (bWidth < 4 || bHeight < 4 || bWidth * bHeight >= maxBoxArea) continue;

    cands.push({
      x1: Math.max(0, Math.min(1, (rx + lx1) / fullW)),
      y1: Math.max(0, Math.min(1, (ry + ly1) / fullH)),
      x2: Math.max(0, Math.min(1, (rx + lx2) / fullW)),
      y2: Math.max(0, Math.min(1, (ry + ly2) / fullH)),
      score,
      classId: isWeed ? bestWeedCls : 0,
    });
  }

  return nmsCandidates(cands, 0.45);
}

export async function predictBrowserOnnx(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  origW: number,
  origH: number,
  confidenceThreshold: number,
  classCatalog: ClassMetadata[],
  useTiles = true
): Promise<DetectionItem[] | null> {
  const session = await getBrowserOnnxSession();
  if (!session || origW < 16 || origH < 16) return null;

  const regions: Array<[number, number, number, number]> = [[0, 0, origW, origH]];
  if (useTiles && (origW > 700 || origH > 700)) {
    if (origW / origH >= 1.35) {
      // Wide 16:9 / 3:2 drone shot: 3 fast passes (full + left 60% + right 60%)
      const mw = Math.max(320, Math.round(origW * 0.6));
      regions.push([0, 0, mw, origH], [origW - mw, 0, mw, origH]);
    } else {
      const mw = Math.max(320, Math.round(origW * 0.58));
      const mh = Math.max(320, Math.round(origH * 0.58));
      regions.push(
        [0, 0, mw, mh],
        [origW - mw, 0, mw, mh],
        [0, origH - mh, mw, mh],
        [origW - mw, origH - mh, mw, mh]
      );
    }
  }

  const allCands: RawCandidate[] = [];
  for (const [rx, ry, rw, rh] of regions) {
    const hits = await runSingleRegionPass(
      session,
      source,
      rx,
      ry,
      rw,
      rh,
      origW,
      origH,
      confidenceThreshold
    );
    allCands.push(...hits);
  }

  const weedCands = nmsCandidates(
    allCands.filter((c) => c.classId > 0),
    0.45
  ).slice(0, 12);
  const cropCands = nmsCandidates(
    allCands.filter((c) => c.classId === 0),
    0.45
  ).slice(0, 10);

  const combined = [...weedCands, ...cropCands];
  return combined.map((c, idx) => {
    const meta =
      classCatalog.find((m) => m.class_id === c.classId) ||
      classCatalog[0];
    const width = Math.max(0.005, c.x2 - c.x1);
    const height = Math.max(0.005, c.y2 - c.y1);
    return {
      id: idx + 1,
      class_label: meta.name,
      scientific_name: meta.scientific_name,
      confidence: Number(c.score.toFixed(4)),
      bbox: {
        x: Number(c.x1.toFixed(4)),
        y: Number(c.y1.toFixed(4)),
        width: Number(width.toFixed(4)),
        height: Number(height.toFixed(4)),
      },
      is_weed: meta.is_weed ?? c.classId > 0,
      severity_level: (meta.severity as 'low' | 'medium' | 'high') || (c.classId > 0 ? 'high' : 'low'),
      area_ratio: Number((width * height).toFixed(4)),
      metadata: `YOLOv8s-ONNX-Web | Class ${meta.class_id}: ${meta.raw_name}`,
    };
  });
}
