import React, { useEffect, useRef } from 'react';
import {
  BIMETALLIC_PAIRS,
  Lang,
  SOLID_MATERIALS,
  SolidGeometry,
  SolidView,
} from '../data/physics';

export interface SolidCanvasProps {
  lang: Lang;
  view: SolidView;
  geometry: SolidGeometry;
  materialId: string;
  l0: number; // meters
  deltaT: number; // °C (0 to 200)
  // Bimetallic
  bimetallicPairId: string;
  cutoffDeltaT: number; // °C (40 to 160)
  // Railway
  railLength: number; // meters (10 to 50)
  railTemp: number; // °C (20 to 60)
  railGapMm: number; // mm (1 to 25)
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStudioGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  ctx.fillStyle = '#f8fcff';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(14, 116, 144, 0.065)';
  ctx.lineWidth = 1;
  const step = 28;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
}

function drawBurnerFlames(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  baseY: number,
  intensity: number, // 0..1
  time: number
) {
  // Metallic burner rail
  const railGrad = ctx.createLinearGradient(0, baseY, 0, baseY + 14);
  railGrad.addColorStop(0, '#475569');
  railGrad.addColorStop(0.5, '#64748b');
  railGrad.addColorStop(1, '#1e293b');
  drawRoundedRect(ctx, startX - 10, baseY, endX - startX + 20, 14, 5);
  ctx.fillStyle = railGrad;
  ctx.fill();

  const count = Math.max(4, Math.floor((endX - startX) / 36));
  const spacing = (endX - startX) / (count + 1);

  for (let i = 1; i <= count; i++) {
    const fx = startX + spacing * i;
    // Nozzle
    ctx.fillStyle = '#334155';
    ctx.fillRect(fx - 4, baseY - 5, 8, 5);

    if (intensity > 0.01) {
      const flicker =
        Math.sin(time * 0.012 + i * 2.1) * 3.5 +
        Math.cos(time * 0.019 + i * 1.3) * 2;
      const flameH = (12 + intensity * 34) + flicker * intensity;
      const flameW = 7 + intensity * 6;

      // Soft warm glow halo
      const halo = ctx.createRadialGradient(
        fx,
        baseY - 6 - flameH * 0.4,
        2,
        fx,
        baseY - 6 - flameH * 0.4,
        flameH * 1.15
      );
      halo.addColorStop(0, `rgba(251, 146, 60, ${0.32 * intensity})`);
      halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(fx, baseY - 6 - flameH * 0.4, flameH * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Outer orange-amber flame
      ctx.beginPath();
      ctx.moveTo(fx - flameW, baseY - 5);
      ctx.quadraticCurveTo(
        fx - flameW * 0.9,
        baseY - 5 - flameH * 0.55,
        fx + flicker * 0.45,
        baseY - 5 - flameH
      );
      ctx.quadraticCurveTo(
        fx + flameW * 0.9,
        baseY - 5 - flameH * 0.55,
        fx + flameW,
        baseY - 5
      );
      ctx.closePath();
      const outerGrad = ctx.createLinearGradient(
        fx,
        baseY - 5,
        fx,
        baseY - 5 - flameH
      );
      outerGrad.addColorStop(0, '#f97316');
      outerGrad.addColorStop(0.55, '#fbbf24');
      outerGrad.addColorStop(1, 'rgba(254, 240, 138, 0.2)');
      ctx.fillStyle = outerGrad;
      ctx.fill();

      // Inner blue hot core
      const innerH = flameH * 0.52;
      const innerW = flameW * 0.5;
      ctx.beginPath();
      ctx.moveTo(fx - innerW, baseY - 5);
      ctx.quadraticCurveTo(
        fx - innerW * 0.7,
        baseY - 5 - innerH * 0.6,
        fx + flicker * 0.2,
        baseY - 5 - innerH
      );
      ctx.quadraticCurveTo(
        fx + innerW * 0.7,
        baseY - 5 - innerH * 0.6,
        fx + innerW,
        baseY - 5
      );
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.88)';
      ctx.fill();
    }
  }
}

export const SolidCanvas: React.FC<SolidCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Smooth animated visual state
  const animStateRef = useRef({
    deltaT: props.deltaT,
    railTemp: props.railTemp,
    sparkTimer: 0,
    prevCircuitClosed: true,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 720;
    let height = 560;
    let dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      width = rect.width;
      height = rect.height;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;

    const renderComparator = (
      c: CanvasRenderingContext2D,
      w: number,
      h: number,
      time: number,
      p: SolidCanvasProps,
      smoothDT: number
    ) => {
      const mat =
        SOLID_MATERIALS.find((m) => m.id === p.materialId) ??
        SOLID_MATERIALS[0];
      const strain = mat.alpha * smoothDT; // ΔL / L0
      const beta = 2 * mat.alpha;
      const gamma = 3 * mat.alpha;
      const deltaL_mm = p.l0 * strain * 1000;
      const heatIntensity = Math.min(1, smoothDT / 200);

      // Top Header Banner inside canvas
      c.fillStyle = '#0f172a';
      c.font = '700 15px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      const titleText =
        p.lang === 'bn'
          ? p.geometry === 'rod'
            ? 'দৈর্ঘ্য প্রসারণ (1D Rod) ও মাইক্রোমিটার গেজ'
            : p.geometry === 'plate'
            ? 'ক্ষেত্রফল প্রসারণ (2D Plate · β = 2α)'
            : 'আয়তন প্রসারণ (3D Cube · γ = 3α)'
          : p.geometry === 'rod'
          ? '1D Linear Rod Expansion & Micrometer Gauge'
          : p.geometry === 'plate'
          ? '2D Superficial Plate Expansion (β = 2α)'
          : '3D Cubical Volume Expansion (γ = 3α)';
      c.fillText(titleText, 22, 30);

      // Calibration Badge (150x Magnified)
      const magText =
        p.lang === 'bn'
          ? 'দৃশ্যমান বিবর্ধন: ১৫০× (সঠিক অনুপাত)'
          : 'Visual Magnification: 150× Calibrated';
      c.font = '600 11.5px "IBM Plex Mono", "Hind Siliguri", monospace';
      const tw = c.measureText(magText).width + 18;
      drawRoundedRect(c, w - tw - 20, 12, tw, 24, 6);
      c.fillStyle = '#e0f2fe';
      c.fill();
      c.strokeStyle = '#7dd3fc';
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = '#0369a1';
      c.fillText(magText, w - tw - 11, 28);

      // Main Apparatus Area
      const apparatusBottom = h - 150;
      const centerY = Math.max(150, apparatusBottom * 0.5);

      // Exaggerated visual expansion in px (capped neatly so it stays inside gauge stroke)
      // At max alpha=23e-6, dT=200 => strain=0.0046. Scale visually up to ~56px.
      const maxVisualDeltaPx = Math.min(62, w * 0.085);
      const visualDeltaPx = Math.min(
        maxVisualDeltaPx,
        (strain / 0.0046) * maxVisualDeltaPx
      );

      // Micrometer Gauge geometry on right
      const gaugeR = Math.min(54, Math.max(40, w * 0.072));
      const gaugeCX = w - gaugeR - 30;
      const gaugeCY = centerY - 6;

      // Left clamp + specimen region
      const clampX = 32;
      const clampW = 28;
      const specLeft = clampX + clampW;
      const maxSpecAreaRight = gaugeCX - gaugeR - 46;
      const baseSpan = Math.max(
        130,
        Math.min(260, maxSpecAreaRight - specLeft - maxVisualDeltaPx)
      );

      // Draw optical bench base plate
      const benchY = apparatusBottom - 16;
      const benchGrad = c.createLinearGradient(0, benchY, 0, benchY + 18);
      benchGrad.addColorStop(0, '#cbd5e1');
      benchGrad.addColorStop(0.5, '#e2e8f0');
      benchGrad.addColorStop(1, '#94a3b8');
      drawRoundedRect(c, 22, benchY, w - 44, 16, 6);
      c.fillStyle = benchGrad;
      c.fill();
      c.strokeStyle = '#64748b';
      c.lineWidth = 1;
      c.stroke();

      // Burner underneath specimen
      const burnerY = benchY - 18;
      drawBurnerFlames(
        c,
        specLeft + 12,
        specLeft + baseSpan + visualDeltaPx - 8,
        burnerY,
        heatIntensity,
        time
      );

      // Rising heat shimmer waves when heated
      if (heatIntensity > 0.05) {
        c.save();
        c.strokeStyle = `rgba(234, 88, 12, ${0.18 + heatIntensity * 0.22})`;
        c.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const wx = specLeft + 25 + ((baseSpan - 30) / 5) * i;
          c.beginPath();
          for (let dy = 0; dy < 38; dy += 4) {
            const waveX = wx + Math.sin(dy * 0.25 - time * 0.009 + i) * 4;
            const waveY = burnerY - 16 - dy;
            if (dy === 0) c.moveTo(waveX, waveY);
            else c.lineTo(waveX, waveY);
          }
          c.stroke();
        }
        c.restore();
      }

      // Draw specimen depending on geometry
      let plungerContactX = specLeft + baseSpan + visualDeltaPx;
      let plungerContactY = centerY - 6;

      if (p.geometry === 'rod') {
        const rodH = 44;
        const rodY = centerY - rodH / 2 - 6;

        // Heavy Left Fixed Clamp
        c.fillStyle = '#334155';
        drawRoundedRect(c, clampX, rodY - 22, clampW, rodH + 44, 6);
        c.fill();
        // Clamp pillar down to bench
        c.fillStyle = '#475569';
        c.fillRect(clampX + 6, rodY + rodH + 20, 16, benchY - (rodY + rodH + 20));
        // Bolts
        c.fillStyle = '#cbd5e1';
        c.beginPath();
        c.arc(clampX + 14, rodY - 10, 4, 0, Math.PI * 2);
        c.arc(clampX + 14, rodY + rodH + 10, 4, 0, Math.PI * 2);
        c.fill();

        // Main Expanded Rod
        const totalW = baseSpan + visualDeltaPx;
        const rodGrad = c.createLinearGradient(0, rodY, 0, rodY + rodH);
        rodGrad.addColorStop(0, mat.baseColors[0]);
        rodGrad.addColorStop(0.35, mat.baseColors[1]);
        rodGrad.addColorStop(1, mat.baseColors[2]);
        drawRoundedRect(c, specLeft, rodY, totalW, rodH, 4);
        c.fillStyle = rodGrad;
        c.fill();

        // Thermal heat glow overlay on metal
        if (heatIntensity > 0.02) {
          c.fillStyle = `rgba(239, 68, 68, ${heatIntensity * 0.26})`;
          c.fill();
        }
        c.strokeStyle = mat.stroke;
        c.lineWidth = 1.5;
        c.stroke();

        // Highlight expanded ΔL segment on the right end
        if (visualDeltaPx > 1) {
          c.fillStyle = 'rgba(16, 185, 129, 0.34)';
          c.fillRect(specLeft + baseSpan, rodY + 1, visualDeltaPx - 1, rodH - 2);
          c.strokeStyle = '#059669';
          c.lineWidth = 1.5;
          c.strokeRect(specLeft + baseSpan, rodY + 1, visualDeltaPx - 1, rodH - 2);
        }

        // Dashed original length L0 marker line
        c.save();
        c.setLineDash([5, 4]);
        c.strokeStyle = '#0f172a';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(specLeft + baseSpan, rodY - 26);
        c.lineTo(specLeft + baseSpan, rodY + rodH + 20);
        c.stroke();
        c.restore();

        // Dimension callouts L0 and ΔL
        c.fillStyle = '#0f172a';
        c.font = '600 12px "IBM Plex Mono", monospace';
        c.textAlign = 'center';
        c.fillText(`L₀ = ${p.l0.toFixed(1)} m`, specLeft + baseSpan / 2, rodY - 12);

        if (visualDeltaPx > 3) {
          c.fillStyle = '#047857';
          c.font = '700 12px "IBM Plex Mono", monospace';
          c.fillText(
            `+ΔL`,
            specLeft + baseSpan + visualDeltaPx / 2,
            rodY - 12
          );
        }
        c.textAlign = 'left';

        // Material stamp on rod
        c.fillStyle = 'rgba(255,255,255,0.92)';
        c.font = '700 13px "Plus Jakarta Sans", sans-serif';
        c.fillText(mat.symbol, specLeft + 14, rodY + rodH / 2 + 5);

        plungerContactX = specLeft + totalW;
        plungerContactY = rodY + rodH / 2;
      } else if (p.geometry === 'plate') {
        const baseSide = Math.min(138, baseSpan * 0.72);
        const plateDelta = visualDeltaPx * 0.72;
        const plateX = specLeft + 16;
        const plateBottom = centerY + baseSide * 0.48;
        const plateTop0 = plateBottom - baseSide;
        const newSide = baseSide + plateDelta;
        const newTop = plateBottom - newSide;

        // Left & bottom fixed reference L-bracket
        c.strokeStyle = '#334155';
        c.lineWidth = 6;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(plateX - 4, newTop - 10);
        c.lineTo(plateX - 4, plateBottom + 4);
        c.lineTo(plateX + newSide + 10, plateBottom + 4);
        c.stroke();

        // Expanded 2D plate body
        const pGrad = c.createLinearGradient(
          plateX,
          newTop,
          plateX + newSide,
          plateBottom
        );
        pGrad.addColorStop(0, mat.baseColors[1]);
        pGrad.addColorStop(0.55, mat.baseColors[0]);
        pGrad.addColorStop(1, mat.baseColors[2]);
        c.fillStyle = pGrad;
        c.fillRect(plateX, newTop, newSide, newSide);

        if (heatIntensity > 0.02) {
          c.fillStyle = `rgba(239, 68, 68, ${heatIntensity * 0.22})`;
          c.fillRect(plateX, newTop, newSide, newSide);
        }

        // Shade the two 2D expansion strips (2 * L0 * ΔL) + corner ΔL²
        if (plateDelta > 1.5) {
          c.fillStyle = 'rgba(16, 185, 129, 0.38)';
          // Right strip
          c.fillRect(plateX + baseSide, plateTop0, plateDelta, baseSide);
          // Top strip
          c.fillRect(plateX, newTop, baseSide, plateDelta);
          // Corner ΔL^2
          c.fillStyle = 'rgba(5, 150, 105, 0.65)';
          c.fillRect(plateX + baseSide, newTop, plateDelta, plateDelta);
        }

        c.strokeStyle = mat.stroke;
        c.lineWidth = 1.6;
        c.strokeRect(plateX, newTop, newSide, newSide);

        // Original A0 dashed boundary
        c.save();
        c.setLineDash([5, 4]);
        c.strokeStyle = '#0f172a';
        c.lineWidth = 1.5;
        c.strokeRect(plateX, plateTop0, baseSide, baseSide);
        c.restore();

        // Labels inside plate
        c.fillStyle = '#ffffff';
        c.font = '700 13px "IBM Plex Mono", monospace';
        c.textAlign = 'center';
        c.fillText(
          `A₀ = ${(p.l0 * p.l0).toFixed(1)} m²`,
          plateX + baseSide / 2,
          plateTop0 + baseSide / 2 + 4
        );
        if (plateDelta > 6) {
          c.fillStyle = '#065f46';
          c.font = '700 11px "IBM Plex Mono", monospace';
          c.fillText('ΔA ≈ 2L₀ΔL', plateX + baseSide / 2, newTop - 7);
        }
        c.textAlign = 'left';

        plungerContactX = plateX + newSide;
        plungerContactY = plateTop0 + baseSide / 2;
      } else {
        // 3D Isometric Cube Expansion
        const baseSide = Math.min(108, baseSpan * 0.56);
        const cubeDelta = visualDeltaPx * 0.58;
        const s0 = baseSide;
        const s1 = baseSide + cubeDelta;
        const depthX = 0.52;
        const depthY = -0.36;

        const ox = specLeft + 34;
        const oy = centerY + baseSide * 0.52;

        // Draw expanded 3D cube faces
        // Front face
        const frontGrad = c.createLinearGradient(ox, oy - s1, ox + s1, oy);
        frontGrad.addColorStop(0, mat.baseColors[1]);
        frontGrad.addColorStop(1, mat.baseColors[0]);
        c.fillStyle = frontGrad;
        c.fillRect(ox, oy - s1, s1, s1);

        // Top face
        c.beginPath();
        c.moveTo(ox, oy - s1);
        c.lineTo(ox + s1 * depthX, oy - s1 + s1 * depthY);
        c.lineTo(ox + s1 + s1 * depthX, oy - s1 + s1 * depthY);
        c.lineTo(ox + s1, oy - s1);
        c.closePath();
        c.fillStyle = mat.baseColors[1];
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.fill();

        // Right face
        c.beginPath();
        c.moveTo(ox + s1, oy - s1);
        c.lineTo(ox + s1 + s1 * depthX, oy - s1 + s1 * depthY);
        c.lineTo(ox + s1 + s1 * depthX, oy + s1 * depthY);
        c.lineTo(ox + s1, oy);
        c.closePath();
        c.fillStyle = mat.baseColors[2];
        c.fill();

        // Thermal tint + emerald expanded shell accent
        if (cubeDelta > 1.5) {
          c.fillStyle = 'rgba(16, 185, 129, 0.25)';
          c.beginPath();
          c.moveTo(ox + s1, oy - s1);
          c.lineTo(ox + s1 + s1 * depthX, oy - s1 + s1 * depthY);
          c.lineTo(ox + s1 + s1 * depthX, oy + s1 * depthY);
          c.lineTo(ox + s1, oy);
          c.closePath();
          c.fill();
        }
        if (heatIntensity > 0.02) {
          c.fillStyle = `rgba(239, 68, 68, ${heatIntensity * 0.2})`;
          c.fillRect(ox, oy - s1, s1, s1);
        }

        // Crisp edges of expanded cube
        c.strokeStyle = mat.stroke;
        c.lineWidth = 1.6;
        c.strokeRect(ox, oy - s1, s1, s1);
        c.beginPath();
        c.moveTo(ox, oy - s1);
        c.lineTo(ox + s1 * depthX, oy - s1 + s1 * depthY);
        c.lineTo(ox + s1 + s1 * depthX, oy - s1 + s1 * depthY);
        c.lineTo(ox + s1 + s1 * depthX, oy + s1 * depthY);
        c.lineTo(ox + s1, oy);
        c.moveTo(ox + s1, oy - s1);
        c.lineTo(ox + s1 + s1 * depthX, oy - s1 + s1 * depthY);
        c.stroke();

        // Original V0 dashed wireframe cube inside
        c.save();
        c.setLineDash([4, 4]);
        c.strokeStyle = '#0f172a';
        c.lineWidth = 1.4;
        c.strokeRect(ox, oy - s0, s0, s0);
        c.beginPath();
        c.moveTo(ox, oy - s0);
        c.lineTo(ox + s0 * depthX, oy - s0 + s0 * depthY);
        c.lineTo(ox + s0 + s0 * depthX, oy - s0 + s0 * depthY);
        c.lineTo(ox + s0 + s0 * depthX, oy + s0 * depthY);
        c.lineTo(ox + s0, oy);
        c.stroke();
        c.restore();

        c.fillStyle = '#ffffff';
        c.font = '700 12.5px "IBM Plex Mono", monospace';
        c.textAlign = 'center';
        c.fillText(
          `V₀ = ${(p.l0 ** 3).toFixed(0)} m³`,
          ox + s0 / 2,
          oy - s0 / 2 + 4
        );
        c.fillStyle = '#047857';
        c.font = '700 11px "IBM Plex Mono", monospace';
        c.fillText('γ = 3α', ox + s1 + 22, oy - s1 + 12);
        c.textAlign = 'left';

        plungerContactX = ox + s1 + s1 * depthX;
        plungerContactY = oy - s1 * 0.5 + s1 * depthY * 0.5;
      }

      // Draw Micrometer Plunger Shaft connecting specimen edge to Dial Gauge
      const plungerEndX = gaugeCX - gaugeR + 4;
      c.strokeStyle = '#64748b';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(plungerContactX, plungerContactY);
      c.lineTo(plungerEndX, plungerContactY);
      c.stroke();
      // Contact tip pad
      c.fillStyle = '#059669';
      c.fillRect(plungerContactX - 2, plungerContactY - 9, 5, 18);

      // Gauge stand to bench
      c.fillStyle = '#475569';
      c.fillRect(gaugeCX - 7, gaugeCY + gaugeR - 2, 14, benchY - (gaugeCY + gaugeR - 2));

      // Dial Gauge Housing
      c.save();
      c.shadowColor = 'rgba(2, 132, 199, 0.22)';
      c.shadowBlur = 16;
      c.beginPath();
      c.arc(gaugeCX, gaugeCY, gaugeR + 5, 0, Math.PI * 2);
      c.fillStyle = '#0f172a';
      c.fill();
      c.restore();

      c.beginPath();
      c.arc(gaugeCX, gaugeCY, gaugeR, 0, Math.PI * 2);
      c.fillStyle = '#ffffff';
      c.fill();
      c.strokeStyle = '#0284c7';
      c.lineWidth = 2;
      c.stroke();

      // Dial Ticks (0 to 100%)
      for (let t = 0; t < 40; t++) {
        const ang = -Math.PI / 2 + (t / 40) * Math.PI * 2;
        const isMajor = t % 5 === 0;
        const r1 = gaugeR - (isMajor ? 11 : 6);
        const r2 = gaugeR - 3;
        c.strokeStyle = isMajor ? '#0f172a' : '#94a3b8';
        c.lineWidth = isMajor ? 1.8 : 1;
        c.beginPath();
        c.moveTo(gaugeCX + Math.cos(ang) * r1, gaugeCY + Math.sin(ang) * r1);
        c.lineTo(gaugeCX + Math.cos(ang) * r2, gaugeCY + Math.sin(ang) * r2);
        c.stroke();
      }

      // Active Emerald Arc on Dial Gauge
      const dialFraction = Math.min(1, strain / 0.0046);
      const needleAng = -Math.PI / 2 + dialFraction * Math.PI * 1.75;
      c.beginPath();
      c.arc(gaugeCX, gaugeCY, gaugeR - 14, -Math.PI / 2, needleAng);
      c.strokeStyle = '#059669';
      c.lineWidth = 4;
      c.stroke();

      // Rotating Needle
      c.strokeStyle = '#dc2626';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(gaugeCX, gaugeCY);
      c.lineTo(
        gaugeCX + Math.cos(needleAng) * (gaugeR - 10),
        gaugeCY + Math.sin(needleAng) * (gaugeR - 10)
      );
      c.stroke();

      c.beginPath();
      c.arc(gaugeCX, gaugeCY, 4.5, 0, Math.PI * 2);
      c.fillStyle = '#0f172a';
      c.fill();

      // Digital Gauge Readout below center (synced to 1D ΔL, 2D ΔA, or 3D ΔV)
      const deltaA_cm2 = p.l0 * p.l0 * beta * smoothDT * 1e4;
      const deltaV_m3 = p.l0 * p.l0 * p.l0 * gamma * smoothDT;
      const gaugeValueStr =
        p.geometry === 'plate'
          ? deltaA_cm2 >= 1000
            ? `${(deltaA_cm2 / 1e4).toFixed(3)} m²`
            : `${deltaA_cm2.toFixed(1)} cm²`
          : p.geometry === 'cube'
          ? deltaV_m3 >= 0.01
            ? `${deltaV_m3.toFixed(3)} m³`
            : `${(deltaV_m3 * 1e6).toFixed(0)} cm³`
          : `${deltaL_mm.toFixed(2)} mm`;
      const gaugeSubLabel =
        p.geometry === 'plate'
          ? 'AREA ΔA'
          : p.geometry === 'cube'
          ? 'VOLUME ΔV'
          : 'LINEAR ΔL';

      c.fillStyle = '#047857';
      c.font = '700 10.5px "IBM Plex Mono", monospace';
      c.textAlign = 'center';
      c.fillText(gaugeValueStr, gaugeCX, gaugeCY + 24);
      c.fillStyle = '#475569';
      c.font = '700 9px "Plus Jakarta Sans", sans-serif';
      c.fillText(gaugeSubLabel, gaugeCX, gaugeCY - 16);
      c.textAlign = 'left';

      // Bottom Section: Side-by-Side Comparison Bars proving β = 2α and γ = 3α
      const panelY = h - 134;
      const panelH = 118;
      drawRoundedRect(c, 20, panelY, w - 40, panelH, 12);
      c.fillStyle = 'rgba(255, 255, 255, 0.94)';
      c.fill();
      c.strokeStyle = '#bae6fd';
      c.lineWidth = 1.2;
      c.stroke();

      c.fillStyle = '#0f172a';
      c.font = '700 12.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      c.fillText(
        p.lang === 'bn'
          ? 'আপেক্ষিক প্রসারণ তুলনা (α : β : γ = 1 : 2 : 3)'
          : 'Fractional Thermal Expansion Proof (α : β : γ = 1 : 2 : 3)',
        34,
        panelY + 21
      );

      const maxFrac = 3 * 23e-6 * 200; // max possible γΔT
      const bars = [
        {
          label: p.lang === 'bn' ? 'দৈর্ঘ্য (ΔL/L₀ = αΔT)' : 'Linear (ΔL/L₀ = αΔT)',
          val: mat.alpha * smoothDT,
          ratio: '1×',
          color: '#0284c7',
          bg: '#e0f2fe',
        },
        {
          label: p.lang === 'bn' ? 'ক্ষেত্রফল (ΔA/A₀ = 2αΔT)' : 'Area (ΔA/A₀ = 2αΔT)',
          val: beta * smoothDT,
          ratio: '2×',
          color: '#059669',
          bg: '#d1fae5',
        },
        {
          label: p.lang === 'bn' ? 'আয়তন (ΔV/V₀ = 3αΔT)' : 'Volume (ΔV/V₀ = 3αΔT)',
          val: gamma * smoothDT,
          ratio: '3×',
          color: '#d97706',
          bg: '#fef3c7',
        },
      ];

      const labelColW = 165;
      const valColW = 92;
      const barAreaX = 34 + labelColW;
      const barAreaW = Math.max(80, w - 68 - labelColW - valColW);

      bars.forEach((b, idx) => {
        const by = panelY + 34 + idx * 26;
        c.fillStyle = '#334155';
        c.font = '600 11.5px "Hind Siliguri", "IBM Plex Mono", sans-serif';
        c.fillText(b.label, 34, by + 12);

        drawRoundedRect(c, barAreaX, by + 1, barAreaW, 14, 7);
        c.fillStyle = b.bg;
        c.fill();

        const fillW = Math.max(4, (b.val / maxFrac) * barAreaW);
        drawRoundedRect(c, barAreaX, by + 1, fillW, 14, 7);
        c.fillStyle = b.color;
        c.fill();

        c.fillStyle = '#0f172a';
        c.font = '700 11.5px "IBM Plex Mono", monospace';
        c.textAlign = 'right';
        c.fillText(
          `${(b.val * 100).toFixed(3)}% (${b.ratio})`,
          w - 34,
          by + 12
        );
        c.textAlign = 'left';
      });
    };

    const renderBimetallic = (
      c: CanvasRenderingContext2D,
      w: number,
      h: number,
      time: number,
      p: SolidCanvasProps,
      smoothDT: number
    ) => {
      const pair =
        BIMETALLIC_PAIRS.find((b) => b.id === p.bimetallicPairId) ??
        BIMETALLIC_PAIRS[0];
      const deltaAlpha = pair.alphaTop - pair.alphaBot;
      const heatIntensity = Math.min(1, smoothDT / 200);
      const isClosed = smoothDT <= p.cutoffDeltaT;

      if (animStateRef.current.prevCircuitClosed && !isClosed) {
        animStateRef.current.sparkTimer = 18;
      }
      animStateRef.current.prevCircuitClosed = isClosed;
      if (animStateRef.current.sparkTimer > 0) {
        animStateRef.current.sparkTimer -= 1;
      }

      // Header
      c.fillStyle = '#0f172a';
      c.font = '700 15px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      c.fillText(
        p.lang === 'bn'
          ? 'দ্বিধাতব পাত ও স্বয়ংক্রিয় থার্মোস্ট্যাট সুইচ'
          : 'Bimetallic Strip Automatic Thermostat Simulator',
        22,
        30
      );

      // Circuit status pill
      const statusText = isClosed
        ? p.lang === 'bn'
          ? '● বর্তনী সংযুক্ত (হিটার চালু)'
          : '● CIRCUIT CLOSED (HEATER ON)'
        : p.lang === 'bn'
        ? '○ বর্তনী বিচ্ছিন্ন (স্বয়ংক্রিয় বন্ধ)'
        : '○ CIRCUIT OPEN (AUTO CUTOFF)';
      c.font = '700 12px "Hind Siliguri", "IBM Plex Mono", sans-serif';
      const stW = c.measureText(statusText).width + 22;
      drawRoundedRect(c, w - stW - 20, 12, stW, 26, 8);
      c.fillStyle = isClosed ? '#dcfce7' : '#fee2e2';
      c.fill();
      c.strokeStyle = isClosed ? '#16a34a' : '#dc2626';
      c.lineWidth = 1.4;
      c.stroke();
      c.fillStyle = isClosed ? '#15803d' : '#b91c1c';
      c.fillText(statusText, w - stW - 9, 29);

      // Anchor & Strip Geometry
      const anchorX = Math.max(76, w * 0.14);
      const anchorY = h * 0.44;
      const stripLen = Math.min(280, w * 0.42);
      const layerT = 13;

      // Curvature bends DOWNWARD because top layer (Brass) has larger α than bottom (Steel)
      // Scale angular bend smoothly: max ~0.68 rad
      const bendAngle = Math.min(
        0.72,
        (deltaAlpha / 17.8e-6) * (smoothDT / 200) * 0.65
      );
      const cutoffBend = Math.min(
        0.72,
        (deltaAlpha / 17.8e-6) * (p.cutoffDeltaT / 200) * 0.65
      );

      // Compute points along the circular arc
      const getStripPoint = (s: number, normalOffset: number, totalTheta: number) => {
        if (Math.abs(totalTheta) < 0.001) {
          return { x: anchorX + s, y: anchorY + normalOffset };
        }
        const R = stripLen / totalTheta; // center of curvature is at (anchorX, anchorY + R)
        const phi = (s / stripLen) * totalTheta;
        const rad = R - normalOffset; // normalOffset < 0 is top (outer arc), > 0 is bottom (inner arc)
        return {
          x: anchorX + rad * Math.sin(phi),
          y: anchorY + R - rad * Math.cos(phi),
        };
      };

      // Draw Thermostat Circuit Wiring (Upper path)
      const tipAtCutoff = getStripPoint(stripLen, -layerT, cutoffBend);
      const contactX = tipAtCutoff.x;
      const contactY = tipAtCutoff.y - 2;

      const batteryX = w - 108;
      const batteryY = h * 0.27;
      const lampX = w - 108;
      const lampY = h * 0.56;

      // Wire path coordinates
      const wirePts = [
        { x: anchorX - 18, y: anchorY },
        { x: anchorX - 44, y: anchorY },
        { x: anchorX - 44, y: h * 0.16 },
        { x: batteryX, y: h * 0.16 },
        { x: batteryX, y: batteryY - 22 },
      ];
      const wirePts2 = [
        { x: batteryX, y: batteryY + 22 },
        { x: lampX, y: lampY - 24 },
      ];
      const wirePts3 = [
        { x: lampX, y: lampY + 24 },
        { x: lampX, y: h * 0.72 },
        { x: contactX + 34, y: h * 0.72 },
        { x: contactX + 34, y: contactY - 30 },
        { x: contactX, y: contactY - 30 },
        { x: contactX, y: contactY - 6 },
      ];

      const drawWirePolyline = (pts: { x: number; y: number }[]) => {
        c.beginPath();
        pts.forEach((pt, idx) =>
          idx === 0 ? c.moveTo(pt.x, pt.y) : c.lineTo(pt.x, pt.y)
        );
        c.strokeStyle = isClosed ? '#059669' : '#94a3b8';
        c.lineWidth = 3.2;
        c.lineJoin = 'round';
        c.stroke();

        // Moving current pulses if closed
        if (isClosed) {
          c.save();
          c.strokeStyle = '#34d399';
          c.lineWidth = 3;
          c.setLineDash([8, 16]);
          c.lineDashOffset = -(time * 0.045);
          c.stroke();
          c.restore();
        }
      };

      drawWirePolyline(wirePts);
      drawWirePolyline(wirePts2);
      drawWirePolyline(wirePts3);

      // Power Source (DC/AC Battery Box)
      drawRoundedRect(c, batteryX - 30, batteryY - 22, 60, 44, 8);
      c.fillStyle = '#ffffff';
      c.fill();
      c.strokeStyle = '#0284c7';
      c.lineWidth = 1.6;
      c.stroke();
      c.fillStyle = '#0f172a';
      c.font = '700 12px "IBM Plex Mono", monospace';
      c.textAlign = 'center';
      c.fillText('12V DC', batteryX, batteryY + 4);
      c.textAlign = 'left';

      // Heater Load / Indicator Lamp
      c.save();
      if (isClosed) {
        const glow = c.createRadialGradient(lampX, lampY, 6, lampX, lampY, 46);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.75)');
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        c.fillStyle = glow;
        c.beginPath();
        c.arc(lampX, lampY, 46, 0, Math.PI * 2);
        c.fill();
      }
      c.beginPath();
      c.arc(lampX, lampY, 24, 0, Math.PI * 2);
      c.fillStyle = isClosed ? '#fef08a' : '#f1f5f9';
      c.fill();
      c.strokeStyle = isClosed ? '#d97706' : '#64748b';
      c.lineWidth = 2;
      c.stroke();

      // Filament coil inside lamp
      c.beginPath();
      c.moveTo(lampX - 10, lampY + 4);
      c.lineTo(lampX - 5, lampY - 7);
      c.lineTo(lampX, lampY + 5);
      c.lineTo(lampX + 5, lampY - 7);
      c.lineTo(lampX + 10, lampY + 4);
      c.strokeStyle = isClosed ? '#ea580c' : '#94a3b8';
      c.lineWidth = 2.2;
      c.stroke();
      c.restore();

      c.fillStyle = '#334155';
      c.font = '600 11px "Hind Siliguri", sans-serif';
      c.textAlign = 'center';
      c.fillText(
        p.lang === 'bn' ? 'থার্মোস্ট্যাট লোড' : 'Heater Load',
        lampX,
        lampY + 38
      );
      c.textAlign = 'left';

      // Contact Screw Pin at Cutoff Threshold
      c.fillStyle = '#334155';
      c.fillRect(contactX - 4, contactY - 26, 8, 18);
      c.beginPath();
      c.arc(contactX, contactY - 5, 6, 0, Math.PI * 2);
      c.fillStyle = isClosed ? '#10b981' : '#e11d48';
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.5;
      c.stroke();

      // Label threshold pin
      c.fillStyle = '#475569';
      c.font = '600 11px "IBM Plex Mono", monospace';
      c.fillText(
        `Cutoff ΔT=${p.cutoffDeltaT}°C`,
        contactX - 24,
        contactY - 36
      );

      // Draw actual bimetallic strip (clamped gently at contact if closed, or curving freely down when open)
      const effectiveBend = isClosed
        ? Math.min(bendAngle, cutoffBend)
        : bendAngle;

      const steps = 40;
      // Top Layer (Higher α)
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const pt = getStripPoint((stripLen * i) / steps, -layerT, effectiveBend);
        if (i === 0) c.moveTo(pt.x, pt.y);
        else c.lineTo(pt.x, pt.y);
      }
      for (let i = steps; i >= 0; i--) {
        const pt = getStripPoint((stripLen * i) / steps, 0, effectiveBend);
        c.lineTo(pt.x, pt.y);
      }
      c.closePath();
      const topGrad = c.createLinearGradient(
        anchorX,
        anchorY - layerT,
        anchorX + stripLen,
        anchorY + 60
      );
      topGrad.addColorStop(0, pair.topColors[0]);
      topGrad.addColorStop(1, pair.topColors[1]);
      c.fillStyle = topGrad;
      c.fill();
      c.strokeStyle = '#713f12';
      c.lineWidth = 1.3;
      c.stroke();

      // Bottom Layer (Lower α)
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const pt = getStripPoint((stripLen * i) / steps, 0, effectiveBend);
        if (i === 0) c.moveTo(pt.x, pt.y);
        else c.lineTo(pt.x, pt.y);
      }
      for (let i = steps; i >= 0; i--) {
        const pt = getStripPoint((stripLen * i) / steps, layerT, effectiveBend);
        c.lineTo(pt.x, pt.y);
      }
      c.closePath();
      const botGrad = c.createLinearGradient(
        anchorX,
        anchorY,
        anchorX + stripLen,
        anchorY + 80
      );
      botGrad.addColorStop(0, pair.botColors[0]);
      botGrad.addColorStop(1, pair.botColors[1]);
      c.fillStyle = botGrad;
      c.fill();
      c.strokeStyle = '#1e293b';
      c.lineWidth = 1.3;
      c.stroke();

      // Rivets along bond seam
      for (let r = 1; r <= 6; r++) {
        const pt = getStripPoint((stripLen * r) / 7, 0, effectiveBend);
        c.beginPath();
        c.arc(pt.x, pt.y, 2.4, 0, Math.PI * 2);
        c.fillStyle = '#f8fafc';
        c.fill();
        c.strokeStyle = '#334155';
        c.lineWidth = 0.8;
        c.stroke();
      }

      // Spark flash at contact separation
      if (animStateRef.current.sparkTimer > 0) {
        c.save();
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + time * 0.05;
          c.beginPath();
          c.moveTo(contactX, contactY);
          c.lineTo(contactX + Math.cos(a) * 14, contactY + Math.sin(a) * 14);
          c.stroke();
        }
        c.restore();
      }

      // Left Insulating Clamp Block
      drawRoundedRect(c, anchorX - 24, anchorY - 26, 26, 52, 6);
      c.fillStyle = '#1e293b';
      c.fill();
      c.strokeStyle = '#475569';
      c.lineWidth = 1.5;
      c.stroke();

      // Layer Callout Labels
      const midTop = getStripPoint(stripLen * 0.48, -layerT - 14, effectiveBend);
      const midBot = getStripPoint(stripLen * 0.48, layerT + 18, effectiveBend);
      c.font = '700 12px "Hind Siliguri", "IBM Plex Mono", sans-serif';
      c.fillStyle = '#854d0e';
      c.fillText(
        `${pair.topName[p.lang]} (α = ${(pair.alphaTop * 1e6).toFixed(1)}×10⁻⁶)`,
        midTop.x - 42,
        midTop.y
      );
      c.fillStyle = '#334155';
      c.fillText(
        `${pair.botName[p.lang]} (α = ${(pair.alphaBot * 1e6).toFixed(1)}×10⁻⁶)`,
        midBot.x - 42,
        midBot.y
      );

      // Heat Source Below Strip
      drawBurnerFlames(
        c,
        anchorX + 20,
        anchorX + stripLen - 20,
        h - 86,
        heatIntensity,
        time
      );

      // Bottom Pedagogical Note inside canvas
      drawRoundedRect(c, 20, h - 56, w - 40, 40, 10);
      c.fillStyle = 'rgba(255, 255, 255, 0.94)';
      c.fill();
      c.strokeStyle = '#bae6fd';
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = '#0f172a';
      c.font = '600 12.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      c.fillText(
        p.lang === 'bn'
          ? `তাপমাত্রা বৃদ্ধিতে ${pair.topName.bn} বেশি প্রসারিত হয়ে বাইরের চাপে থাকে এবং পাতটি ${pair.botName.bn}-এর দিকে বেঁকে যায়।`
          : `Upon heating, ${pair.topName.en} expands more (outer arc), curving the bonded strip smoothly toward ${pair.botName.en}.`,
        34,
        h - 32
      );
    };

    const renderRailway = (
      c: CanvasRenderingContext2D,
      w: number,
      h: number,
      time: number,
      p: SolidCanvasProps,
      smoothRailTemp: number
    ) => {
      const alphaSteel = 11.5e-6;
      const baseTemp = 20;
      const dt = Math.max(0, smoothRailTemp - baseTemp);
      // Total closure across one joint between two rails of length L0 = L0 * alpha * dT
      const closureMm = p.railLength * alphaSteel * dt * 1000;
      const remainingGapMm = p.railGapMm - closureMm;
      const isBuckling = remainingGapMm < 0;
      const excessMm = isBuckling ? -remainingGapMm : 0;

      // Header
      c.fillStyle = '#0f172a';
      c.font = '700 15px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      c.fillText(
        p.lang === 'bn'
          ? 'রেললাইনের তাপীয় প্রসারণ ও ফাঁকা জায়গা (Expansion Gap)'
          : 'Railway Track Thermal Expansion & Buckling Tester',
        22,
        30
      );

      // Safety Status Badge
      const badgeTxt = isBuckling
        ? p.lang === 'bn'
          ? '▲ বিপদ: রেললাইন বেঁকে গেছে (Buckling!)'
          : '▲ HAZARD: LATERAL TRACK BUCKLING!'
        : p.lang === 'bn'
        ? '✓ নিরাপদ প্রসারণ ফাঁক বজায় আছে'
        : '✓ SAFE EXPANSION CLEARANCE';
      c.font = '700 12px "Hind Siliguri", "IBM Plex Mono", sans-serif';
      const bW = c.measureText(badgeTxt).width + 22;
      drawRoundedRect(c, w - bW - 20, 12, bW, 26, 8);
      c.fillStyle = isBuckling ? '#fee2e2' : '#dcfce7';
      c.fill();
      c.strokeStyle = isBuckling ? '#dc2626' : '#16a34a';
      c.lineWidth = 1.4;
      c.stroke();
      c.fillStyle = isBuckling ? '#b91c1c' : '#15803d';
      c.fillText(badgeTxt, w - bW - 9, 29);

      // Track bed gravel area
      const trackY = h * 0.49;
      const bedH = 190;
      drawRoundedRect(c, 22, trackY - bedH / 2, w - 44, bedH, 14);
      c.fillStyle = '#e2e8f0';
      c.fill();
      c.strokeStyle = '#cbd5e1';
      c.lineWidth = 1.2;
      c.stroke();

      // Gravel speckle texture (deterministic)
      c.fillStyle = 'rgba(100, 116, 139, 0.25)';
      for (let i = 0; i < 120; i++) {
        const gx = 30 + ((i * 73) % (w - 60));
        const gy = trackY - bedH / 2 + 12 + ((i * 41) % (bedH - 24));
        c.fillRect(gx, gy, 3, 2);
      }

      // Wooden/Concrete Sleepers
      const sleeperCount = 13;
      const marginX = 48;
      const spanW = w - marginX * 2;
      for (let i = 0; i < sleeperCount; i++) {
        const sx = marginX + (spanW / (sleeperCount - 1)) * i;
        drawRoundedRect(c, sx - 8, trackY - 76, 16, 152, 3);
        c.fillStyle = '#785a3e';
        c.fill();
        c.strokeStyle = '#573f29';
        c.lineWidth = 1;
        c.stroke();
      }

      // Visual gap scaling: 25 mm -> 58px max gap
      const visualGapPx = Math.max(0, (remainingGapMm / 25) * 58);
      const midX = w / 2;
      const buckleAmp = isBuckling
        ? Math.min(48, 8 + excessMm * 4.5) +
          Math.sin(time * 0.008) * 1.2
        : 0;

      // Helper to draw a pair of parallel steel rails (top & bottom rail of track)
      const railOffsets = [-42, 42];
      const heatRatio = Math.min(1, dt / 40);

      railOffsets.forEach((roOffset, railIdx) => {
        const baseY = trackY + roOffset;

        if (!isBuckling) {
          // Left Segment
          const leftEnd = midX - visualGapPx / 2;
          const rightStart = midX + visualGapPx / 2;

          const drawStraightRail = (x1: number, x2: number) => {
            const g = c.createLinearGradient(0, baseY - 8, 0, baseY + 8);
            g.addColorStop(0, '#334155');
            g.addColorStop(0.4, '#cbd5e1');
            g.addColorStop(1, '#1e293b');
            c.fillStyle = g;
            c.fillRect(x1, baseY - 7, x2 - x1, 14);
            if (heatRatio > 0.05) {
              c.fillStyle = `rgba(234, 88, 12, ${heatRatio * 0.25})`;
              c.fillRect(x1, baseY - 7, x2 - x1, 14);
            }
            c.strokeStyle = '#0f172a';
            c.lineWidth = 1.2;
            c.strokeRect(x1, baseY - 7, x2 - x1, 14);
          };

          drawStraightRail(34, leftEnd);
          drawStraightRail(rightStart, w - 34);

          // Highlight expansion joint plates (fishplate bolts)
          c.fillStyle = '#0284c7';
          c.fillRect(leftEnd - 6, baseY - 9, 6, 18);
          c.fillRect(rightStart, baseY - 9, 6, 18);
        } else {
          // Buckled continuous compressed rail (dramatic sinusoidal lateral sun-kink!)
          const drawBuckledPath = (yBase: number) => {
            c.beginPath();
            const segs = 60;
            for (let i = 0; i <= segs; i++) {
              const t = i / segs; // 0..1
              const x = 34 + t * (w - 68);
              // Smooth bell-shaped sinusoidal kink peaked near center joint
              const env = Math.pow(Math.sin(t * Math.PI), 2);
              const kink =
                Math.sin((t - 0.5) * Math.PI * 2.2) * buckleAmp * env +
                (railIdx === 0 ? -1 : -1) * buckleAmp * 0.55 * env;
              const y = yBase + kink;
              if (i === 0) c.moveTo(x, y);
              else c.lineTo(x, y);
            }
          };

          // Red stress glow beneath buckled steel
          c.save();
          drawBuckledPath(baseY);
          c.strokeStyle = 'rgba(220, 38, 38, 0.35)';
          c.lineWidth = 24;
          c.lineCap = 'round';
          c.stroke();

          // Dark rail base
          drawBuckledPath(baseY);
          c.strokeStyle = '#1e293b';
          c.lineWidth = 15;
          c.stroke();

          // Metallic top shine tinted hot red-orange at center
          drawBuckledPath(baseY);
          const kinkGrad = c.createLinearGradient(34, 0, w - 34, 0);
          kinkGrad.addColorStop(0, '#94a3b8');
          kinkGrad.addColorStop(0.5, '#ef4444');
          kinkGrad.addColorStop(1, '#94a3b8');
          c.strokeStyle = kinkGrad;
          c.lineWidth = 8;
          c.stroke();
          c.restore();
        }
      });

      // Caliper Gap Overlay at Center Joint
      const calY = trackY - 114;
      c.strokeStyle = isBuckling ? '#dc2626' : '#059669';
      c.lineWidth = 1.8;
      if (!isBuckling) {
        const lx = midX - visualGapPx / 2;
        const rx = midX + visualGapPx / 2;
        c.beginPath();
        c.moveTo(lx, trackY - 52);
        c.lineTo(lx, calY);
        c.moveTo(rx, trackY - 52);
        c.lineTo(rx, calY);
        c.moveTo(lx - 14, calY + 6);
        c.lineTo(rx + 14, calY + 6);
        c.stroke();
      }
      c.textAlign = 'center';
      c.fillStyle = isBuckling ? '#b91c1c' : '#047857';
      c.font = '700 13px "IBM Plex Mono", monospace';
      c.fillText(
        isBuckling
          ? p.lang === 'bn'
            ? `ফাঁক শূন্য! অতিরিক্ত চাপ: +${excessMm.toFixed(2)} mm`
            : `GAP CLOSED! Excess Expansion: +${excessMm.toFixed(2)} mm`
          : p.lang === 'bn'
          ? `অবশিষ্ট ফাঁক: ${remainingGapMm.toFixed(2)} mm`
          : `Remaining Gap: ${remainingGapMm.toFixed(2)} mm`,
        midX,
        calY - 4
      );
      c.textAlign = 'left';

      // Bottom Engineering Readout Strip
      const cardY = h - 98;
      drawRoundedRect(c, 22, cardY, w - 44, 78, 12);
      c.fillStyle = 'rgba(255, 255, 255, 0.95)';
      c.fill();
      c.strokeStyle = isBuckling ? '#fca5a5' : '#bae6fd';
      c.lineWidth = 1.3;
      c.stroke();

      const cols = 3;
      const colW = (w - 68) / cols;
      // Young's modulus of steel E ≈ 200 GPa -> thermal stress σ = E * (excess / L0)
      const stressMPa = isBuckling
        ? (200e3 * (excessMm / 1000)) / p.railLength
        : 0;

      const items = [
        {
          k: p.lang === 'bn' ? 'তাপমাত্রা বৃদ্ধি (ΔT)' : 'Temp Rise (ΔT)',
          v: `+${dt.toFixed(1)} °C (${smoothRailTemp.toFixed(0)}°C)`,
          col: '#0f172a',
        },
        {
          k: p.lang === 'bn' ? 'মোট প্রসারণ (ΔL)' : 'Total Expansion (ΔL)',
          v: `${closureMm.toFixed(2)} mm`,
          col: '#0369a1',
        },
        {
          k: p.lang === 'bn' ? 'তাপীয় পীড়ন (Stress)' : 'Compressive Stress',
          v: isBuckling ? `${stressMPa.toFixed(1)} MPa` : '0.0 MPa (Free)',
          col: isBuckling ? '#dc2626' : '#059669',
        },
      ];

      items.forEach((it, idx) => {
        const ix = 38 + idx * colW;
        c.fillStyle = '#475569';
        c.font = '600 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        c.fillText(it.k, ix, cardY + 27);
        c.fillStyle = it.col;
        c.font = '700 15px "IBM Plex Mono", monospace';
        c.fillText(it.v, ix, cardY + 54);
      });
    };

    const tick = (time: number) => {
      const p = propsRef.current;
      const s = animStateRef.current;
      s.deltaT += (p.deltaT - s.deltaT) * 0.16;
      s.railTemp += (p.railTemp - s.railTemp) * 0.16;

      ctx.save();
      ctx.scale(dpr, dpr);
      drawStudioGrid(ctx, width, height);

      if (p.view === 'comparator') {
        renderComparator(ctx, width, height, time, p, s.deltaT);
      } else if (p.view === 'bimetallic') {
        renderBimetallic(ctx, width, height, time, p, s.deltaT);
      } else {
        renderRailway(ctx, width, height, time, p, s.railTemp);
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block rounded-2xl"
      aria-label="Solid thermal expansion interactive simulation canvas"
    />
  );
};
