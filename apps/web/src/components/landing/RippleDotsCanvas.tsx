'use client';

import { useEffect, useRef } from 'react';

export default function RippleDotsCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const dots: Array<{
      baseX: number;
      baseY: number;
      currentZ: number;
      targetZ: number;
      currentOpacity: number;
      targetOpacity: number;
      size: number;
    }> = [];

    const spacing = 26;
    const mouse = { x: -1000, y: -1000, active: false };

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;

      dots.length = 0;
      const cols = Math.ceil(canvas.width / spacing) + 1;
      const rows = Math.ceil(canvas.height / spacing) + 1;

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * spacing;
          const y = j * spacing;
          dots.push({
            baseX: x,
            baseY: y,
            currentZ: 0,
            targetZ: 0,
            currentOpacity: 0,
            targetOpacity: 0,
            size: 2.2,
          });
        }
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.x = -1000;
      mouse.y = -1000;
    };

    const parent = canvas.parentElement;
    if (parent) {
      parent.addEventListener('mousemove', handleMouseMove);
      parent.addEventListener('mouseleave', handleMouseLeave);
    }

    const hoverRadius = 160;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];

        const dx = mouse.x - dot.baseX;
        const dy = mouse.y - dot.baseY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (mouse.active && dist < hoverRadius) {
          const factor = 1 - dist / hoverRadius;
          dot.targetZ = Math.pow(factor, 2) * 28;
          dot.targetOpacity = Math.pow(factor, 1.2) * 0.95;
        } else {
          dot.targetZ = 0;
          dot.targetOpacity = 0;
        }

        // Smooth spring/lerp transitions
        dot.currentZ += (dot.targetZ - dot.currentZ) * 0.14;
        dot.currentOpacity += (dot.targetOpacity - dot.currentOpacity) * 0.14;

        // Skip drawing completely invisible dots to keep rest of screen clean
        if (dot.currentOpacity < 0.01) continue;

        const currentScale = dot.size + (dot.currentZ / 28) * 5.2;
        const offsetY = -dot.currentZ * 0.45;

        ctx.beginPath();
        ctx.arc(dot.baseX, dot.baseY + offsetY, Math.max(0.5, currentScale), 0, Math.PI * 2);

        if (dot.currentZ > 2) {
          ctx.shadowBlur = dot.currentZ * 1.1;
          ctx.shadowColor = 'rgba(96, 165, 250, 0.9)';
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.fillStyle = `rgba(255, 255, 255, ${dot.currentOpacity})`;
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
      if (parent) {
        parent.removeEventListener('mousemove', handleMouseMove);
        parent.removeEventListener('mouseleave', handleMouseLeave);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
}
