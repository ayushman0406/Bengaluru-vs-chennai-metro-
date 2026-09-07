import { useEffect, useRef } from 'react';

/**
 * GenerativeMetroCanvas
 * High-performance HTML5 Canvas simulation of twin transit rail corridors in 3D perspective.
 * Responds to pointer movement by tilting perspective camera & casting ambient rail lighting.
 * Built strictly with 60fps hardware-accelerated 2D context and reduced-motion safety.
 */
export default function GenerativeMetroCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animationFrameId;
    let isVisible = true;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Viewport dimensions
    let width = (canvas.width = canvas.parentElement.clientWidth);
    let height = (canvas.height = canvas.parentElement.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas.parentElement) return;
      width = canvas.parentElement.clientWidth;
      height = canvas.parentElement.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    }
    resize();
    window.addEventListener('resize', resize);

    // Pointer coordinates with smooth interpolation
    let targetPointer = { x: width * 0.5, y: height * 0.4 };
    let currentPointer = { x: width * 0.5, y: height * 0.4 };

    function handleMouseMove(e) {
      const rect = canvas.getBoundingClientRect();
      targetPointer.x = e.clientX - rect.left;
      targetPointer.y = e.clientY - rect.top;
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Train pulse state
    let blrProgress = 0;
    let maaProgress = 0.5;

    // Ambient floating signal particles
    const particles = Array.from({ length: 32 }, (_, i) => ({
      xRatio: (Math.random() - 0.5) * 1.8,
      z: Math.random(),
      speed: 0.003 + Math.random() * 0.004,
      size: 1 + Math.random() * 2,
      color: i % 2 === 0 ? '#4f6bff' : '#ff5436',
    }));

    // IntersectionObserver to pause rendering when offscreen
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    let lastTime = performance.now();

    function render(time) {
      if (!isVisible && !reducedMotion) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      // Smooth pointer lag (spring camera tilt)
      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.05;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // Vanishing point shifted slightly by mouse parallax
      const horizonY = height * 0.28 + (currentPointer.y - height * 0.5) * 0.08;
      const vanishingX = width * 0.5 + (currentPointer.x - width * 0.5) * 0.15;

      // Horizon atmospheric glow
      const horizonGlow = ctx.createRadialGradient(
        vanishingX,
        horizonY,
        10,
        vanishingX,
        horizonY,
        width * 0.6
      );
      horizonGlow.addColorStop(0, 'rgba(79, 107, 255, 0.18)');
      horizonGlow.addColorStop(0.5, 'rgba(255, 84, 54, 0.10)');
      horizonGlow.addColorStop(1, 'rgba(13, 17, 23, 0)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, 0, width, height);

      // Pointer searchlight beam
      const mouseBeam = ctx.createRadialGradient(
        currentPointer.x,
        currentPointer.y,
        0,
        currentPointer.x,
        currentPointer.y,
        320
      );
      mouseBeam.addColorStop(0, 'rgba(79, 107, 255, 0.12)');
      mouseBeam.addColorStop(0.6, 'rgba(255, 84, 54, 0.05)');
      mouseBeam.addColorStop(1, 'transparent');
      ctx.fillStyle = mouseBeam;
      ctx.fillRect(0, 0, width, height);

      // Helper function to project 3D track point to 2D screen
      function project(xOffset, z) {
        // z ranges from 0 (horizon) to 1 (near camera)
        const scale = Math.pow(z, 2.2);
        const screenX = vanishingX + xOffset * width * 0.6 * scale;
        const screenY = horizonY + (height - horizonY) * scale;
        return { x: screenX, y: screenY, scale };
      }

      // Track configuration:
      // Left side: Bengaluru Tracks (Japanese Indigo)
      // Right side: Chennai Tracks (Terracotta Vermilion)
      const tracks = [
        { name: 'BLR', xOffset: -0.65, color: '#4f6bff', glow: 'rgba(79, 107, 255, 0.45)' },
        { name: 'MAA', xOffset: 0.65, color: '#ff5436', glow: 'rgba(255, 84, 54, 0.45)' },
      ];

      // Draw perspective ties / cross-sleepers
      const sleeperCount = 28;
      for (let i = 1; i <= sleeperCount; i++) {
        const z = i / sleeperCount;
        const alpha = Math.pow(z, 1.8) * 0.35;

        tracks.forEach((track) => {
          const pLeft = project(track.xOffset - 0.14, z);
          const pRight = project(track.xOffset + 0.14, z);

          ctx.beginPath();
          ctx.moveTo(pLeft.x, pLeft.y);
          ctx.lineTo(pRight.x, pRight.y);
          ctx.strokeStyle = `rgba(148, 163, 184, ${alpha})`;
          ctx.lineWidth = Math.max(1, z * 2.5);
          ctx.stroke();
        });
      }

      // Draw Rails for both cities
      tracks.forEach((track) => {
        [-0.14, 0.14].forEach((railOffset) => {
          ctx.beginPath();
          const start = project(track.xOffset + railOffset, 0.05);
          const end = project(track.xOffset + railOffset, 1.0);

          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);

          // Rail gradient from dim at horizon to bright near camera
          const railGrad = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
          railGrad.addColorStop(0, 'rgba(148, 163, 184, 0.1)');
          railGrad.addColorStop(0.5, track.glow);
          railGrad.addColorStop(1, track.color);

          ctx.strokeStyle = railGrad;
          ctx.lineWidth = 2.2;
          ctx.shadowColor = track.color;
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0; // reset
        });
      });

      // Animate Moving Trains
      if (!reducedMotion) {
        blrProgress = (blrProgress + dt * 0.35) % 1.0;
        maaProgress = (maaProgress + dt * 0.28) % 1.0;
      }

      function drawTrain(track, progress) {
        // Draw head and light trail
        const trailSegments = 16;
        for (let s = 0; s < trailSegments; s++) {
          const trailZ = progress - s * 0.012;
          if (trailZ < 0.06 || trailZ > 0.98) continue;

          const pCenter = project(track.xOffset, trailZ);
          const headAlpha = (1 - s / trailSegments) * Math.pow(trailZ, 1.4);
          const radius = Math.max(2, pCenter.scale * 14 * (1 - (s / trailSegments) * 0.4));

          ctx.beginPath();
          ctx.ellipse(pCenter.x, pCenter.y, radius * 1.8, radius * 0.7, 0, 0, Math.PI * 2);
          ctx.fillStyle = track.color;
          ctx.globalAlpha = headAlpha * 0.85;
          ctx.shadowColor = track.color;
          ctx.shadowBlur = 15;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1;
        }

        // Headlight beam projecting down the track
        if (progress > 0.08 && progress < 0.95) {
          const head = project(track.xOffset, progress);
          const beamTarget = project(track.xOffset, Math.min(1.0, progress + 0.16));

          const beamGrad = ctx.createRadialGradient(
            head.x,
            head.y,
            2,
            beamTarget.x,
            beamTarget.y,
            head.scale * 120
          );
          beamGrad.addColorStop(0, track.color);
          beamGrad.addColorStop(1, 'transparent');

          ctx.beginPath();
          ctx.moveTo(head.x - head.scale * 12, head.y);
          ctx.lineTo(beamTarget.x - head.scale * 35, beamTarget.y);
          ctx.lineTo(beamTarget.x + head.scale * 35, beamTarget.y);
          ctx.lineTo(head.x + head.scale * 12, head.y);
          ctx.closePath();
          ctx.fillStyle = beamGrad;
          ctx.globalAlpha = 0.35;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      drawTrain(tracks[0], blrProgress);
      drawTrain(tracks[1], maaProgress);

      // Animate floating transit particles
      particles.forEach((p) => {
        if (!reducedMotion) {
          p.z -= p.speed * dt * 60;
          if (p.z <= 0.05) p.z = 0.95;
        }

        const pos = project(p.xOffset, p.z);
        const pAlpha = Math.sin(p.z * Math.PI) * 0.6;

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.size * pos.scale, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = pAlpha;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      });

      if (!reducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    }

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
}
