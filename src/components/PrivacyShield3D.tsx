import { useEffect, useRef } from 'react';

interface PrivacyShield3DProps {
  /** Incrementing this key triggers a crystalline refraction pulse. */
  scanPulseKey?: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Face3D {
  points: Vec3[];
  fill: string;
  stroke: string;
}

function rotatePoint(p: Vec3, rx: number, ry: number): Vec3 {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function projectPoint(p: Vec3, cx: number, cy: number, fov: number) {
  const scale = fov / (fov + p.z + 100);
  return {
    x: cx + p.x * scale,
    y: cy + p.y * scale,
    z: p.z,
  };
}

/**
 * Translucent glacial crystal prism & orbital privacy shield inspired by the
 * frosted-glass crystal motif. Respects prefers-reduced-motion and touchscreens.
 */
export function PrivacyShield3D({ scanPulseKey = 0 }: PrivacyShield3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseStartRef = useRef<number>(0);
  const targetRotRef = useRef({ rx: 0.42, ry: 0.68 });
  const currentRotRef = useRef({ rx: 0.42, ry: 0.68 });
  const isHoveredRef = useRef(false);

  useEffect(() => {
    pulseStartRef.current = performance.now();
  }, [scanPulseKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    const width = 280;
    const height = 220;
    let animId = 0;

    const syncDpr = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncDpr();

    pulseStartRef.current = performance.now();

    const drawScene = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      const isReduced = reducedMotionQuery.matches;
      const pulseElapsed = isReduced ? 2000 : now - pulseStartRef.current;
      const pulseProgress = Math.min(1, Math.max(0, pulseElapsed / 1400));
      const pulseWave = Math.sin(pulseProgress * Math.PI);

      const { rx, ry } = currentRotRef.current;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const fov = 320;

      // Soft icy periwinkle halo glow
      const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 110);
      glow.addColorStop(0, `rgba(96, 165, 250, ${0.32 + pulseWave * 0.22})`);
      glow.addColorStop(0.55, 'rgba(186, 230, 253, 0.18)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Orbital ring & cardinal node dots (echoing Design Philosophy diagram)
      const ringR = 82 + pulseWave * 5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        const dx = cx + Math.cos(a) * ringR;
        const dy = cy + Math.sin(a) * ringR;
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#3b82f6' : '#94a3b8';
        ctx.fill();
      }
      ctx.restore();

      // Inner crystal cube + protective frosted document plane
      const s = 38 + pulseWave * 3;
      const verts: Vec3[] = [
        { x: -s, y: -s, z: -s },
        { x: s, y: -s, z: -s },
        { x: s, y: s, z: -s },
        { x: -s, y: s, z: -s },
        { x: -s, y: -s, z: s },
        { x: s, y: -s, z: s },
        { x: s, y: s, z: s },
        { x: -s, y: s, z: s },
      ];

      const faces: Face3D[] = [
        { points: [verts[0], verts[1], verts[2], verts[3]], fill: 'rgba(147, 197, 253, 0.42)', stroke: 'rgba(255, 255, 255, 0.9)' },
        { points: [verts[4], verts[5], verts[6], verts[7]], fill: 'rgba(59, 130, 246, 0.48)', stroke: 'rgba(255, 255, 255, 0.95)' },
        { points: [verts[0], verts[1], verts[5], verts[4]], fill: 'rgba(224, 242, 254, 0.65)', stroke: 'rgba(255, 255, 255, 0.95)' },
        { points: [verts[2], verts[3], verts[7], verts[6]], fill: 'rgba(37, 99, 235, 0.42)', stroke: 'rgba(255, 255, 255, 0.85)' },
        { points: [verts[1], verts[2], verts[6], verts[5]], fill: 'rgba(96, 165, 250, 0.52)', stroke: 'rgba(255, 255, 255, 0.92)' },
        { points: [verts[0], verts[3], verts[7], verts[4]], fill: 'rgba(186, 230, 253, 0.58)', stroke: 'rgba(255, 255, 255, 0.92)' },
      ];

      // Inner glowing shield diamond core inside crystal
      const coreR = 20;
      faces.push({
        points: [
          { x: 0, y: -coreR, z: 0 },
          { x: coreR, y: 0, z: 0 },
          { x: 0, y: coreR, z: 0 },
          { x: -coreR, y: 0, z: 0 },
        ],
        fill: 'rgba(255, 255, 255, 0.72)',
        stroke: 'rgba(59, 130, 246, 0.65)',
      });

      const projected = faces
        .map((face) => {
          const rotated = face.points.map((pt) => rotatePoint(pt, rx, ry));
          const avgZ = rotated.reduce((acc, p) => acc + p.z, 0) / rotated.length;
          return {
            face,
            avgZ,
            pts2d: rotated.map((p) => projectPoint(p, cx, cy, fov)),
          };
        })
        .sort((a, b) => b.avgZ - a.avgZ);

      for (const item of projected) {
        ctx.beginPath();
        item.pts2d.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.fillStyle = item.face.fill;
        ctx.fill();
        ctx.strokeStyle = item.face.stroke;
        ctx.lineWidth = 1.25;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      if (reducedMotionQuery.matches) {
        currentRotRef.current = { rx: 0.42, ry: 0.68 };
        drawScene(now);
        return;
      }

      if (!isHoveredRef.current || !finePointerQuery.matches) {
        targetRotRef.current = {
          rx: 0.42 + Math.sin(now * 0.0008) * 0.08,
          ry: 0.68 + now * 0.00035,
        };
      }

      currentRotRef.current.rx +=
        (targetRotRef.current.rx - currentRotRef.current.rx) * 0.08;
      currentRotRef.current.ry +=
        (targetRotRef.current.ry - currentRotRef.current.ry) * 0.08;

      drawScene(now);
      animId = window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (reducedMotionQuery.matches || !finePointerQuery.matches) return;
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      isHoveredRef.current = true;
      targetRotRef.current = {
        rx: 0.42 - ny * 0.6,
        ry: 0.68 + nx * 0.8,
      };
    };

    const handlePointerLeave = () => {
      isHoveredRef.current = false;
    };

    const handleClick = () => {
      if (reducedMotionQuery.matches) return;
      pulseStartRef.current = performance.now();
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('click', handleClick);

    animId = window.requestAnimationFrame(tick);

    const handlePrefChange = () => {
      window.cancelAnimationFrame(animId);
      animId = window.requestAnimationFrame(tick);
    };
    reducedMotionQuery.addEventListener('change', handlePrefChange);

    return () => {
      window.cancelAnimationFrame(animId);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('click', handleClick);
      reducedMotionQuery.removeEventListener('change', handlePrefChange);
    };
  }, []);

  return (
    <div className="relative flex items-center justify-center select-none" aria-hidden="true">
      <canvas
        ref={canvasRef}
        title="Interactive 3D glass prism — click to pulse"
        className="h-[200px] w-[250px] cursor-pointer sm:h-[220px] sm:w-[280px]"
        style={{ width: 280, height: 220 }}
      />
    </div>
  );
}
