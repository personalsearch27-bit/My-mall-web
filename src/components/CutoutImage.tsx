import React, { useEffect, useState } from 'react';

interface CachedCutout {
  url: string;
  extracted: boolean;
}

const cutoutCache = new Map<string, CachedCutout>();
const pendingExtraction = new Map<string, Promise<CachedCutout>>();

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function sampleCorner(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number
): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  const maxX = Math.min(width, startX + 5);
  const maxY = Math.min(height, startY + 5);
  for (let y = Math.max(0, startY); y < maxY; y++) {
    for (let x = Math.max(0, startX); x < maxX; x++) {
      const idx = (y * width + x) * 4;
      r += data[idx];
      g += data[idx + 1];
      b += data[idx + 2];
      count++;
    }
  }
  return count > 0 ? [r / count, g / count, b / count] : [0, 0, 0];
}

async function processStudioCutout(src: string): Promise<CachedCutout> {
  const existing = cutoutCache.get(src);
  if (existing) return existing;

  const inFlight = pendingExtraction.get(src);
  if (inFlight) return inFlight;

  const promise = new Promise<CachedCutout>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const maxDim = 820;
        const scale = Math.min(
          1,
          maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ url: src, extracted: false });
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const cTL = sampleCorner(data, w, h, 0, 0);
        const cTR = sampleCorner(data, w, h, w - 5, 0);
        const cBL = sampleCorner(data, w, h, 0, h - 5);
        const cBR = sampleCorner(data, w, h, w - 5, h - 5);

        const corners = [cTL, cTR, cBL, cBR];
        let maxCornerDist = 0;
        for (let i = 0; i < corners.length; i++) {
          for (let j = i + 1; j < corners.length; j++) {
            const d = colorDist(
              corners[i][0],
              corners[i][1],
              corners[i][2],
              corners[j][0],
              corners[j][1],
              corners[j][2]
            );
            if (d > maxCornerDist) maxCornerDist = d;
          }
        }

        const bgR = (cTL[0] + cTR[0] + cBL[0] + cBR[0]) / 4;
        const bgG = (cTL[1] + cTR[1] + cBL[1] + cBR[1]) / 4;
        const bgB = (cTL[2] + cTR[2] + cBL[2] + cBR[2]) / 4;
        const bgLuma = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

        const isDarkStudio = bgLuma < 26 && maxCornerDist < 28;
        const isLightStudio = bgLuma > 210 && maxCornerDist < 34;

        if (!isDarkStudio && !isLightStudio) {
          const result = { url: src, extracted: false };
          cutoutCache.set(src, result);
          resolve(result);
          return;
        }

        // Thresholds tuned so interior dark garments stay 100% solid while
        // studio backdrops dissolve cleanly around rim-lit boundaries.
        const hardThreshold = isDarkStudio ? 12 : 18;
        const featherThreshold = isDarkStudio ? 28 : 42;

        const total = w * h;
        const visited = new Uint8Array(total);
        const bgMask = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const enqueueIfBg = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          visited[idx] = 1;
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];

          const d = colorDist(r, g, b, bgR, bgG, bgB);
          // For light backdrops, ensure darker product bodies cannot flood
          if (isLightStudio) {
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            if (luma < 188) return;
          }

          if (d <= featherThreshold) {
            bgMask[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          enqueueIfBg(x, 0);
          enqueueIfBg(x, h - 1);
        }
        for (let y = 1; y < h - 1; y++) {
          enqueueIfBg(0, y);
          enqueueIfBg(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % w;
          const y = (idx - x) / w;

          if (x > 0) enqueueIfBg(x - 1, y);
          if (x + 1 < w) enqueueIfBg(x + 1, y);
          if (y > 0) enqueueIfBg(x, y - 1);
          if (y + 1 < h) enqueueIfBg(x, y + 1);
        }

        // Apply transparency and anti-aliased fringe feathering
        for (let idx = 0; idx < total; idx++) {
          const p = idx * 4;
          if (bgMask[idx]) {
            const d = colorDist(data[p], data[p + 1], data[p + 2], bgR, bgG, bgB);
            if (d <= hardThreshold) {
              data[p + 3] = 0;
            } else {
              const t =
                (d - hardThreshold) / Math.max(1, featherThreshold - hardThreshold);
              data[p + 3] = Math.round(Math.min(1, Math.max(0, t * t)) * 220);
            }
          }
        }

        // Smooth 1px outer matte along extracted boundary to eliminate jagged pixels
        const alphaCopy = new Uint8ClampedArray(total);
        for (let i = 0; i < total; i++) alphaCopy[i] = data[i * 4 + 3];

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (alphaCopy[idx] === 255) {
              const hasTransparentNeighbor =
                alphaCopy[idx - 1] === 0 ||
                alphaCopy[idx + 1] === 0 ||
                alphaCopy[idx - w] === 0 ||
                alphaCopy[idx + w] === 0;
              if (hasTransparentNeighbor) {
                const p = idx * 4;
                const d = colorDist(
                  data[p],
                  data[p + 1],
                  data[p + 2],
                  bgR,
                  bgG,
                  bgB
                );
                if (d < featherThreshold * 1.45) {
                  data[p + 3] = Math.min(255, Math.round(145 + d * 1.4));
                }
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              const fallback = { url: src, extracted: false };
              cutoutCache.set(src, fallback);
              resolve(fallback);
              return;
            }
            const objectUrl = URL.createObjectURL(blob);
            const result = { url: objectUrl, extracted: true };
            cutoutCache.set(src, result);
            resolve(result);
          },
          'image/png'
        );
      } catch {
        resolve({ url: src, extracted: false });
      }
    };

    img.onerror = () => {
      resolve({ url: src, extracted: false });
    };

    img.src = src;
  }).finally(() => {
    pendingExtraction.delete(src);
  });

  pendingExtraction.set(src, promise);
  return promise;
}

interface CutoutImageProps {
  src?: string;
  alt: string;
  className?: string;
  filterCss?: string;
  fallbackFit?: 'cover' | 'contain';
  featherFallback?: boolean;
}

export const CutoutImage: React.FC<CutoutImageProps> = ({
  src,
  alt,
  className = '',
  filterCss = 'none',
  fallbackFit = 'contain',
  featherFallback = true,
}) => {
  const [resolved, setResolved] = useState<CachedCutout>(() => {
    if (src && cutoutCache.has(src)) {
      return cutoutCache.get(src)!;
    }
    return { url: src ?? '', extracted: false };
  });

  useEffect(() => {
    if (!src) {
      setResolved({ url: '', extracted: false });
      return;
    }

    const cached = cutoutCache.get(src);
    if (cached) {
      setResolved(cached);
      return;
    }

    let active = true;
    processStudioCutout(src).then((res) => {
      if (active) setResolved(res);
    });

    return () => {
      active = false;
    };
  }, [src]);

  if (!src) return null;

  const isExtracted = resolved.extracted;

  return (
    <img
      src={resolved.url || src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`${
        isExtracted
          ? 'object-contain'
          : fallbackFit === 'cover'
          ? 'object-cover'
          : 'object-contain'
      } ${className}`}
      style={{
        filter: filterCss,
        ...(isExtracted
          ? {}
          : featherFallback
          ? {
              maskImage:
                'radial-gradient(ellipse 88% 88% at 50% 50%, black 66%, transparent 99%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 88% 88% at 50% 50%, black 66%, transparent 99%)',
            }
          : {}),
      }}
    />
  );
};
