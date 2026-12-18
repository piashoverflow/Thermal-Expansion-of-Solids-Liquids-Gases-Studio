import React, { useEffect, useRef, useState } from 'react';
import {
  ABSOLUTE_ZERO_C,
  GAS_SUBSTANCES,
  Lang,
} from '../data/physics';

export interface GasCanvasProps {
  lang: Lang;
  gasId: string;
  v0: number; // cm^3 at 0°C (100 to 500)
  thetaC: number; // °C (-100 to +250)
  showExtrapolation: boolean;
  onChangeTheta: (thetaC: number) => void;
}

interface GasParticle {
  nx: number; // normalized 0..1 inside cylinder width
  ny: number; // normalized 0..1 inside gas chamber height
  vx: number; // normalized velocity
  vy: number;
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

export const GasCanvas: React.FC<GasCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Persistent particle pool
  const particlesRef = useRef<GasParticle[]>(
    Array.from({ length: 48 }, (_, i) => {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const speed = 0.008 + ((i * 17) % 10) * 0.0009;
      return {
        nx: 0.1 + ((i * 37) % 80) / 100,
        ny: 0.1 + ((i * 53) % 80) / 100,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
      };
    })
  );

  const smoothRef = useRef({
    thetaC: props.thetaC,
    v0: props.v0,
    pistonFlash: 0,
  });

  // Live plot metrics for pointer hit-testing & dragging
  const plotMetricsRef = useRef({
    plotPadLeft: 0,
    plotPadRight: 0,
    plotPadTop: 0,
    plotPadBottom: 0,
    plotW: 1,
    minC: -300,
    maxC: 260,
    curX: 0,
    curY: 0,
  });

  const isDraggingRef = useRef(false);
  const isHoveringRef = useRef(false);
  const [cursorStyle, setCursorStyle] = useState<'default' | 'grab' | 'grabbing'>('default');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 760;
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

    const tick = (time: number) => {
      const p = propsRef.current;
      const gas =
        GAS_SUBSTANCES.find((g) => g.id === p.gasId) ?? GAS_SUBSTANCES[0];

      const sm = smoothRef.current;
      const thetaLerp = isDraggingRef.current ? 0.55 : 0.14;
      sm.thetaC += (p.thetaC - sm.thetaC) * thetaLerp;
      sm.v0 += (p.v0 - sm.v0) * 0.14;
      if (sm.pistonFlash > 0) sm.pistonFlash = Math.max(0, sm.pistonFlash - 0.06);

      const tempK = sm.thetaC + 273.15;
      const vTheta = sm.v0 * (1 + sm.thetaC / 273.15);
      const maxScaleV = 1000; // cm^3 full scale for cylinder & chart

      ctx.save();
      ctx.scale(dpr, dpr);

      // Studio Grid Background
      ctx.fillStyle = '#f8fcff';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(14, 116, 144, 0.065)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 28; x < width; x += 28) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 28; y < height; y += 28) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Canvas Main Title
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 15px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        p.lang === 'bn'
          ? 'স্থির চাপে গ্যাসের আয়তন প্রসারণ (চার্লসের সূত্র · V/T = ধ্রুবক)'
          : "Isobaric Gas Expansion & Charles's Law Chamber (V/T = Const.)",
        20,
        29
      );

      // Universal γ_p stamp top-right
      const badgeTxt =
        p.lang === 'bn'
          ? 'সর্বজনীন γₚ = 1/273.15 K⁻¹'
          : 'Universal γₚ = 1/273.15 K⁻¹';
      ctx.font = '700 11.5px "IBM Plex Mono", "Hind Siliguri", monospace';
      const bW = ctx.measureText(badgeTxt).width + 20;
      drawRoundedRect(ctx, width - bW - 18, 11, bW, 24, 7);
      ctx.fillStyle = '#dcfce7';
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#047857';
      ctx.fillText(badgeTxt, width - bW - 8, 27);

      // Split Divider (Left Cylinder 42% | Right V-θ Plot 58%)
      const splitX = Math.max(245, Math.min(315, width * 0.42));

      // ============================================================
      // LEFT HALF: FRICTIONLESS WEIGHTED CONSTANT-PRESSURE CYLINDER
      // ============================================================
      const cylW = Math.min(138, splitX - 96);
      const cylCX = splitX * 0.52;
      const cylLeft = cylCX - cylW / 2;
      const cylRight = cylCX + cylW / 2;
      const cylBottom = height - 92;
      const cylTop = 84;
      const cylMaxH = cylBottom - cylTop;

      // Thermal Base Unit below cylinder (Heater if θ>0, Cryo Cooler if θ<0)
      const baseH = 22;
      const baseY = cylBottom + 4;
      drawRoundedRect(ctx, cylLeft - 14, baseY, cylW + 28, baseH, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fill();

      if (sm.thetaC > 3) {
        const heatRatio = Math.min(1, sm.thetaC / 250);
        const glow = ctx.createLinearGradient(cylLeft, 0, cylRight, 0);
        glow.addColorStop(0, 'rgba(249,115,22,0.2)');
        glow.addColorStop(0.5, `rgba(239,68,68,${0.45 + heatRatio * 0.55})`);
        glow.addColorStop(1, 'rgba(249,115,22,0.2)');
        ctx.fillStyle = glow;
        ctx.fillRect(cylLeft + 2, baseY - 4, cylW - 4, 5);

        // Animated mini flames beneath heater plate
        for (let i = 0; i < 4; i++) {
          const fx = cylLeft + 20 + ((cylW - 40) / 3) * i;
          const flick = Math.sin(time * 0.015 + i * 2) * 3;
          const fh = 8 + heatRatio * 14 + flick * heatRatio;
          ctx.beginPath();
          ctx.moveTo(fx - 6, baseY + baseH + 14);
          ctx.quadraticCurveTo(fx, baseY + baseH + 14 - fh, fx + 6, baseY + baseH + 14);
          ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
          ctx.fill();
        }
      } else if (sm.thetaC < -3) {
        const coolRatio = Math.min(1, Math.abs(sm.thetaC) / 100);
        const frost = ctx.createLinearGradient(cylLeft, 0, cylRight, 0);
        frost.addColorStop(0, 'rgba(56,189,248,0.25)');
        frost.addColorStop(0.5, `rgba(14,165,233,${0.45 + coolRatio * 0.5})`);
        frost.addColorStop(1, 'rgba(56,189,248,0.25)');
        ctx.fillStyle = frost;
        ctx.fillRect(cylLeft + 2, baseY - 4, cylW - 4, 5);

        // Cryo snowflake/cold glow beneath base
        ctx.fillStyle = '#0284c7';
        ctx.font = '700 11px "IBM Plex Mono", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          p.lang === 'bn' ? '❄ হিমায়ন কয়েল সক্রিয়' : '❄ CRYO COOLING COIL',
          cylCX,
          baseY + baseH + 16
        );
        ctx.textAlign = 'left';
      }

      // Compute gas chamber height proportional to V_theta / maxScaleV
      const clampedV = Math.max(25, Math.min(maxScaleV, vTheta));
      const chamberH = Math.max(22, (clampedV / maxScaleV) * (cylMaxH - 36));
      const pistonBottomY = cylBottom - chamberH;

      // Cylinder Glass Backdrop
      const glassGrad = ctx.createLinearGradient(cylLeft, 0, cylRight, 0);
      glassGrad.addColorStop(0, 'rgba(224, 242, 254, 0.55)');
      glassGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.85)');
      glassGrad.addColorStop(1, 'rgba(186, 230, 253, 0.45)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(cylLeft, cylTop, cylW, cylMaxH);

      // Subtle gas chamber interior thermal tint
      const chamberTint =
        sm.thetaC >= 0
          ? `rgba(254, 215, 170, ${0.08 + (sm.thetaC / 250) * 0.2})`
          : `rgba(186, 230, 253, ${0.18 + (Math.abs(sm.thetaC) / 100) * 0.25})`;
      ctx.fillStyle = chamberTint;
      ctx.fillRect(cylLeft + 3, pistonBottomY, cylW - 6, chamberH);

      // Reference V0 dashed line inside cylinder (Volume at 0°C)
      const v0Y = cylBottom - (sm.v0 / maxScaleV) * (cylMaxH - 36);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cylLeft - 6, v0Y);
      ctx.lineTo(cylRight + 6, v0Y);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#0369a1';
      ctx.font = '700 10.5px "IBM Plex Mono", monospace';
      ctx.fillText('V₀', cylRight + 9, v0Y + 3.5);

      // Kinetic Bouncing Gas Molecules inside chamber
      // RMS speed scales with sqrt(T_K / 273.15) and subtly with 1/sqrt(molarMass)
      const speedScale =
        Math.sqrt(Math.max(40, tempK) / 273.15) *
        Math.pow(28.97 / gas.molarMass, 0.22);

      const particles = particlesRef.current;
      const padX = gas.radius + 4;
      const padY = gas.radius + 3;
      const innerW = Math.max(20, cylW - padX * 2);
      const innerH = Math.max(12, chamberH - padY * 2);

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        pt.nx += pt.vx * speedScale;
        pt.ny += pt.vy * speedScale;

        if (pt.nx <= 0) {
          pt.nx = 0;
          pt.vx = Math.abs(pt.vx);
        } else if (pt.nx >= 1) {
          pt.nx = 1;
          pt.vx = -Math.abs(pt.vx);
        }
        if (pt.ny <= 0) {
          pt.ny = 0;
          pt.vy = Math.abs(pt.vy);
          sm.pistonFlash = Math.min(1, sm.pistonFlash + 0.14);
        } else if (pt.ny >= 1) {
          pt.ny = 1;
          pt.vy = -Math.abs(pt.vy);
        }

        const px = cylLeft + padX + pt.nx * innerW;
        const py = pistonBottomY + padY + pt.ny * innerH;

        ctx.beginPath();
        ctx.arc(px, py, gas.radius, 0, Math.PI * 2);
        ctx.fillStyle = gas.particleColor;
        ctx.fill();

        // Crisp specular highlight dot on molecule
        ctx.beginPath();
        ctx.arc(px - gas.radius * 0.3, py - gas.radius * 0.3, gas.radius * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = gas.particleCore;
        ctx.fill();
      }

      // Frictionless Weighted Piston Head
      const pistonH = 22;
      const pistonTopY = pistonBottomY - pistonH;
      const pistonGrad = ctx.createLinearGradient(cylLeft, 0, cylRight, 0);
      pistonGrad.addColorStop(0, '#475569');
      pistonGrad.addColorStop(0.45, '#cbd5e1');
      pistonGrad.addColorStop(1, '#334155');
      ctx.fillStyle = pistonGrad;
      ctx.fillRect(cylLeft + 3, pistonTopY, cylW - 6, pistonH);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cylLeft + 3, pistonTopY, cylW - 6, pistonH);

      // Dual rubber O-ring seals
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cylLeft + 2, pistonTopY + 4, 4, 4);
      ctx.fillRect(cylRight - 6, pistonTopY + 4, 4, 4);
      ctx.fillRect(cylLeft + 2, pistonBottomY - 8, 4, 4);
      ctx.fillRect(cylRight - 6, pistonBottomY - 8, 4, 4);

      // Underside kinetic pressure glow flash
      if (sm.pistonFlash > 0.05) {
        ctx.fillStyle = `rgba(16, 185, 129, ${sm.pistonFlash * 0.45})`;
        ctx.fillRect(cylLeft + 4, pistonBottomY - 2, cylW - 8, 3);
      }

      // Piston Shaft & Constant-Pressure Mass Block on Top
      const shaftH = 22;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cylCX - 6, pistonTopY - shaftH, 12, shaftH);

      const weightW = 76;
      const weightH = 26;
      const weightY = Math.max(46, pistonTopY - shaftH - weightH + 2);
      const wtGrad = ctx.createLinearGradient(
        cylCX - weightW / 2,
        0,
        cylCX + weightW / 2,
        0
      );
      wtGrad.addColorStop(0, '#b45309');
      wtGrad.addColorStop(0.5, '#f59e0b');
      wtGrad.addColorStop(1, '#92400e');
      drawRoundedRect(ctx, cylCX - weightW / 2, weightY, weightW, weightH, 5);
      ctx.fillStyle = wtGrad;
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('P = Const.', cylCX, weightY + 16.5);
      ctx.textAlign = 'left';

      // Cylinder Outer Glass Walls & Graduated cm³ Scale on Left
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cylLeft, cylTop);
      ctx.lineTo(cylLeft, cylBottom);
      ctx.lineTo(cylRight, cylBottom);
      ctx.lineTo(cylRight, cylTop);
      ctx.stroke();

      // Graduated cm³ scale ticks along left wall
      ctx.fillStyle = '#334155';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      for (let vTick = 0; vTick <= maxScaleV; vTick += 100) {
        const ty = cylBottom - (vTick / maxScaleV) * (cylMaxH - 36);
        const major = vTick % 200 === 0;
        ctx.strokeStyle = major ? '#0f172a' : '#64748b';
        ctx.lineWidth = major ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(cylLeft, ty);
        ctx.lineTo(cylLeft + (major ? 10 : 5), ty);
        ctx.stroke();

        if (major) {
          ctx.fillText(`${vTick}`, cylLeft - 6, ty + 3.5);
        }
      }
      ctx.fillStyle = '#0369a1';
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.fillText('cm³', cylLeft - 6, cylTop - 4);
      ctx.textAlign = 'left';

      // Live Volume Readout Pill beneath cylinder base
      ctx.textAlign = 'center';
      ctx.fillStyle = '#047857';
      ctx.font = '700 12.5px "IBM Plex Mono", monospace';
      ctx.fillText(
        `V = ${vTheta.toFixed(1)} cm³  (${gas.formula})`,
        cylCX,
        height - 20
      );
      ctx.textAlign = 'left';

      // ============================================================
      // RIGHT HALF: LIVE V vs θ (°C) / T (K) EXTRAPOLATION PLOT
      // ============================================================
      const plotPadLeft = splitX + 48;
      const plotPadRight = width - 26;
      const plotPadTop = 64;
      const plotPadBottom = height - 86;
      const plotW = Math.max(180, plotPadRight - plotPadLeft);
      const plotH = Math.max(180, plotPadBottom - plotPadTop);

      // White crisp chart backdrop card
      drawRoundedRect(
        ctx,
        splitX + 8,
        46,
        width - splitX - 24,
        height - 62,
        14
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Axis ranges: θ from -300°C to +260°C, V from 0 to 1000 cm³
      const minC = -300;
      const maxC = 260;
      const xOfC = (cVal: number) =>
        plotPadLeft + ((cVal - minC) / (maxC - minC)) * plotW;
      const yOfV = (vVal: number) =>
        plotPadBottom - (vVal / maxScaleV) * plotH;

      // Chart Grid Lines
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      for (let v = 0; v <= maxScaleV; v += 200) {
        const y = yOfV(v);
        ctx.beginPath();
        ctx.moveTo(plotPadLeft, y);
        ctx.lineTo(plotPadRight, y);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${v}`, plotPadLeft - 7, y + 3.5);
      }

      const xTicks = [-273.15, -200, -100, 0, 100, 200];
      xTicks.forEach((cVal) => {
        const x = xOfC(cVal);
        ctx.strokeStyle =
          cVal === 0
            ? '#64748b'
            : cVal === ABSOLUTE_ZERO_C
            ? 'rgba(225, 29, 72, 0.35)'
            : '#e2e8f0';
        ctx.lineWidth = cVal === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(x, plotPadTop);
        ctx.lineTo(x, plotPadBottom);
        ctx.stroke();

        // Celsius tick label
        ctx.textAlign = 'center';
        ctx.fillStyle = cVal === ABSOLUTE_ZERO_C ? '#e11d48' : '#334155';
        ctx.font =
          cVal === ABSOLUTE_ZERO_C
            ? '700 9.5px "IBM Plex Mono", monospace'
            : '600 9.5px "IBM Plex Mono", monospace';
        ctx.fillText(
          cVal === ABSOLUTE_ZERO_C ? '-273.15' : `${cVal}°`,
          x,
          plotPadBottom + 14
        );

        // Kelvin secondary row beneath Celsius
        const kVal = Math.round(cVal + 273.15);
        ctx.fillStyle = cVal === ABSOLUTE_ZERO_C ? '#e11d48' : '#0284c7';
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.fillText(`${kVal}K`, x, plotPadBottom + 27);
      });
      ctx.textAlign = 'left';

      // Main X-axis (V = 0) and Y-axis at θ = 0°C
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(plotPadLeft, plotPadBottom);
      ctx.lineTo(plotPadRight, plotPadBottom);
      ctx.stroke();

      // Axis Titles
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        p.lang === 'bn'
          ? 'তাপমাত্রা θ (°C) / পরম তাপমাত্রা T (K)'
          : 'Temperature θ (°C) / Absolute Temperature T (K)',
        plotPadLeft + plotW / 2,
        plotPadBottom + 44
      );
      ctx.textAlign = 'left';

      ctx.save();
      ctx.translate(splitX + 20, plotPadTop + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        p.lang === 'bn' ? 'আয়তন V (cm³)' : 'Volume V (cm³)',
        0,
        0
      );
      ctx.restore();

      // Dashed Backward Extrapolation Line from 0°C (or -100°C) down to Absolute Zero (-273.15°C, 0)
      const xZeroAbs = xOfC(ABSOLUTE_ZERO_C);
      const yZeroAbs = yOfV(0);
      const xExpStart = xOfC(-100);
      const yExpStart = yOfV(sm.v0 * (1 + -100 / 273.15));
      const xExpEnd = xOfC(250);
      const yExpEnd = yOfV(Math.min(maxScaleV, sm.v0 * (1 + 250 / 273.15)));

      if (p.showExtrapolation) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(xZeroAbs, yZeroAbs);
        ctx.lineTo(xExpStart, yExpStart);
        ctx.stroke();
        ctx.restore();

        // Absolute Zero Bullseye Marker
        ctx.beginPath();
        ctx.arc(xZeroAbs, yZeroAbs, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe4e6';
        ctx.fill();
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(xZeroAbs, yZeroAbs, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();

        // Callout tag for Absolute Zero
        const azText =
          p.lang === 'bn' ? 'পরম শূন্য (-273.15°C)' : 'Absolute Zero (0 K)';
        ctx.font = '700 10.5px "Hind Siliguri", "IBM Plex Mono", sans-serif';
        const azW = ctx.measureText(azText).width + 12;
        drawRoundedRect(ctx, xZeroAbs + 6, yZeroAbs - 34, azW, 21, 5);
        ctx.fillStyle = '#fff1f2';
        ctx.fill();
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#be123c';
        ctx.fillText(azText, xZeroAbs + 12, yZeroAbs - 20);
      }

      // Solid Experimental Isobaric Line (-100°C to +250°C)
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(xExpStart, yExpStart);
      ctx.lineTo(xExpEnd, yExpEnd);
      ctx.stroke();

      // V0 Intercept Dot at θ = 0°C
      const xZeroC = xOfC(0);
      const yV0 = yOfV(sm.v0);
      ctx.beginPath();
      ctx.arc(xZeroC, yV0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0284c7';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#0369a1';
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.fillText(`(0°C, ${sm.v0.toFixed(0)})`, xZeroC + 7, yV0 + 13);

      // Current Live Operating Point (θ, Vθ)
      const curX = xOfC(sm.thetaC);
      const curY = yOfV(Math.min(maxScaleV, vTheta));

      // Save live plot bounds & point coordinates for direct pointer dragging
      plotMetricsRef.current = {
        plotPadLeft,
        plotPadRight,
        plotPadTop,
        plotPadBottom,
        plotW,
        minC,
        maxC,
        curX,
        curY,
      };

      // Dashed drop-lines from operating point to axes
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX, plotPadBottom);
      ctx.moveTo(curX, curY);
      ctx.lineTo(plotPadLeft, curY);
      ctx.stroke();
      ctx.restore();

      // Interactive draggable live marker (expands cleanly on hover / active drag)
      const activeHandle = isDraggingRef.current || isHoveringRef.current;
      const outerR = isDraggingRef.current ? 16 : isHoveringRef.current ? 14 : 11;
      const innerR = isDraggingRef.current ? 7.5 : isHoveringRef.current ? 6.8 : 5.8;

      ctx.beginPath();
      ctx.arc(curX, curY, outerR, 0, Math.PI * 2);
      ctx.fillStyle = isDraggingRef.current
        ? 'rgba(5, 150, 105, 0.34)'
        : 'rgba(16, 185, 129, 0.24)';
      ctx.fill();
      if (activeHandle) {
        ctx.strokeStyle = 'rgba(5, 150, 105, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(curX, curY, innerR, 0, Math.PI * 2);
      ctx.fillStyle = isDraggingRef.current ? '#047857' : '#059669';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Subtle left/right drag cue arrows beside the point when hovered or dragging
      if (activeHandle) {
        ctx.fillStyle = '#047857';
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('◀', curX - outerR - 7, curY + 3.5);
        ctx.fillText('▶', curX + outerR + 7, curY + 3.5);
        ctx.textAlign = 'left';
      }

      // Floating Coordinate Callout Box
      const coordStr = `(${sm.thetaC.toFixed(0)}°C, ${vTheta.toFixed(1)} cm³)`;
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      const cw = ctx.measureText(coordStr).width + 14;
      const boxX = Math.min(plotPadRight - cw - 4, Math.max(plotPadLeft + 4, curX - cw / 2));
      const boxY = Math.max(plotPadTop + 4, curY - 34);
      drawRoundedRect(ctx, boxX, boxY, cw, 21, 6);
      ctx.fillStyle = isDraggingRef.current ? '#065f46' : '#0f172a';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(coordStr, boxX + 7, boxY + 14);

      // Legend / Slope & Interactive Drag Hint Box in top-left of chart
      const legendW = 186;
      drawRoundedRect(ctx, plotPadLeft + 8, plotPadTop + 6, legendW, 54, 8);
      ctx.fillStyle = 'rgba(240, 249, 255, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 10.5px "IBM Plex Mono", monospace';
      ctx.fillText(`V/T = ${(sm.v0 / 273.15).toFixed(3)} cm³/K`, plotPadLeft + 16, plotPadTop + 21);
      ctx.fillStyle = '#047857';
      ctx.font = '600 10px "Hind Siliguri", "IBM Plex Mono", sans-serif';
      ctx.fillText(
        p.lang === 'bn' ? 'সকল আদর্শ গ্যাসের ঢাল অভিন্ন' : 'Identical γₚ for all ideal gases',
        plotPadLeft + 16,
        plotPadTop + 36
      );
      ctx.fillStyle = '#0369a1';
      ctx.font = '600 9.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        p.lang === 'bn'
          ? '↔ পয়েন্ট টেনে তাপমাত্রা বদলান'
          : '↔ Drag point on graph to scrub θ',
        plotPadLeft + 16,
        plotPadTop + 51
      );

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const updateThetaFromPointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const m = plotMetricsRef.current;
    if (m.plotW <= 1) return;
    const rawC = m.minC + ((x - m.plotPadLeft) / m.plotW) * (m.maxC - m.minC);
    const clampedC = Math.round(Math.max(-100, Math.min(250, rawC)));
    propsRef.current.onChangeTheta(clampedC);
  };

  const isInsideGraphInteractArea = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const m = plotMetricsRef.current;
    const distToDot = Math.hypot(x - m.curX, y - m.curY);
    if (distToDot <= 26) return true;
    return (
      x >= m.plotPadLeft - 8 &&
      x <= m.plotPadRight + 8 &&
      y >= m.plotPadTop - 8 &&
      y <= m.plotPadBottom + 8
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isInsideGraphInteractArea(e.clientX, e.clientY)) return;
    isDraggingRef.current = true;
    isHoveringRef.current = true;
    setCursorStyle('grabbing');
    e.currentTarget.setPointerCapture(e.pointerId);
    updateThetaFromPointer(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current) {
      updateThetaFromPointer(e.clientX);
      return;
    }
    const over = isInsideGraphInteractArea(e.clientX, e.clientY);
    if (over !== isHoveringRef.current) {
      isHoveringRef.current = over;
      setCursorStyle(over ? 'grab' : 'default');
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const over = isInsideGraphInteractArea(e.clientX, e.clientY);
    isHoveringRef.current = over;
    setCursorStyle(over ? 'grab' : 'default');
  };

  const handlePointerLeave = () => {
    if (!isDraggingRef.current) {
      isHoveringRef.current = false;
      setCursorStyle('default');
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      style={{ cursor: cursorStyle }}
      className="w-full h-full block rounded-2xl touch-none select-none"
      aria-label="Isobaric gas expansion piston cylinder and interactive draggable Charles Law V vs T plot"
    />
  );
};
