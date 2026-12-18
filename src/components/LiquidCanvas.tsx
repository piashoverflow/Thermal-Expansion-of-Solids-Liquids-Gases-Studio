import React, { useEffect, useRef } from 'react';
import {
  CONTAINER_MATERIALS,
  Lang,
  LIQUID_SUBSTANCES,
  LiquidStage,
} from '../data/physics';

export interface LiquidCanvasProps {
  lang: Lang;
  liquidId: string;
  containerId: string;
  v0: number; // cm^3 (100 to 1000)
  deltaT: number; // °C (0 to 80)
  stage: LiquidStage; // 0: Initial A, 1: Glass dip A->B, 2: Liquid rise B->C
  isPlayingSequence: boolean;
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

export const LiquidCanvas: React.FC<LiquidCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Smooth animated interpolation state
  const animRef = useRef({
    meniscusOffsetPx: 0, // relative to Level A (positive = UP, negative = DOWN)
    glassExpandPx: 0,
    bathHeat: 0,
    liquidHeat: 0,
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

    const tick = (time: number) => {
      const p = propsRef.current;
      const liquid =
        LIQUID_SUBSTANCES.find((l) => l.id === p.liquidId) ??
        LIQUID_SUBSTANCES[0];
      const container =
        CONTAINER_MATERIALS.find((c) => c.id === p.containerId) ??
        CONTAINER_MATERIALS[0];

      const gammaR = liquid.gammaR;
      const gammaG = container.gammaG;
      const gammaA = Math.max(0, gammaR - gammaG);

      const dVg = p.v0 * gammaG * p.deltaT;
      const dVa = p.v0 * gammaA * p.deltaT;
      const dVr = p.v0 * gammaR * p.deltaT;

      // Visual scaling for stem meniscus:
      // Ensure Level B dip and Level C rise are always clearly perceptible when ΔT > 0,
      // while anti-overlap layout guarantees every label stays individually legible even at tiny ΔT.
      const dtFactor = p.deltaT / 80;
      const maxDipPx = 46;
      const maxRisePx = 104;

      // Normalized dip based on gammaG (Copper=5.01e-5 max)
      const dipTargetPx =
        p.deltaT <= 0.1
          ? 0
          : Math.max(12 * Math.sqrt(dtFactor), (gammaG / 5.01e-5) * maxDipPx * dtFactor) *
            (0.72 + 0.28 * (p.v0 / 1000));

      // Normalized rise based on gammaA (Ethanol~1.12e-3 max)
      const riseTargetPx =
        p.deltaT <= 0.1
          ? 0
          : Math.max(26 * Math.sqrt(dtFactor), Math.pow(gammaA / 1.12e-3, 0.55) * maxRisePx * dtFactor) *
            (0.72 + 0.28 * (p.v0 / 1000));

      // Target meniscus position based on Stage
      let targetMeniscus = 0;
      let targetGlassExp = 0;
      let targetBathHeat = 0;
      let targetLiquidHeat = 0;

      if (p.stage === 0 || p.deltaT <= 0.1) {
        targetMeniscus = 0;
        targetGlassExp = 0;
        targetBathHeat = 0;
        targetLiquidHeat = 0;
      } else if (p.stage === 1) {
        // Heat reaches glass bulb first -> bulb expands -> level dips A -> B
        targetMeniscus = -dipTargetPx;
        targetGlassExp = Math.min(7, (gammaG / 5.01e-5) * 6.5 * dtFactor + 1.8 * dtFactor);
        targetBathHeat = dtFactor;
        targetLiquidHeat = 0.08 * dtFactor;
      } else {
        // Stage 2: Heat conducts into liquid -> meniscus rises B -> A -> C
        targetMeniscus = riseTargetPx;
        targetGlassExp = Math.min(7, (gammaG / 5.01e-5) * 6.5 * dtFactor + 1.8 * dtFactor);
        targetBathHeat = dtFactor;
        targetLiquidHeat = dtFactor;
      }

      const anim = animRef.current;
      anim.meniscusOffsetPx += (targetMeniscus - anim.meniscusOffsetPx) * 0.095;
      anim.glassExpandPx += (targetGlassExp - anim.glassExpandPx) * 0.1;
      anim.bathHeat += (targetBathHeat - anim.bathHeat) * 0.1;
      anim.liquidHeat += (targetLiquidHeat - anim.liquidHeat) * 0.08;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background studio grid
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

      // Canvas Top Title
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 15px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        p.lang === 'bn'
          ? 'দীর্ঘ-গলা ফ্লাস্কে তরলের প্রকৃত (B→C) ও আপাত (A→C) প্রসারণ'
          : 'Long-Necked Flask Dip-and-Rise Expansion Rig (γᵣ = γₐ + γ_g)',
        22,
        30
      );

      // Stage Indicator Badge top-right
      const stageLabels: Record<LiquidStage, Record<Lang, string>> = {
        0: { bn: 'ধাপ ০: আদি সাম্যাবস্থা (স্তর A)', en: 'Stage 0: Initial State (Level A)' },
        1: { bn: 'ধাপ ১: পাত্রের প্রসারণ (A → B পতন)', en: 'Stage 1: Glass Expands (Dip A → B)' },
        2: { bn: 'ধাপ ২: তরলের প্রসারণ (B → A → C উত্থান)', en: 'Stage 2: Liquid Expands (Rise B → C)' },
      };
      const stText = stageLabels[p.stage][p.lang];
      ctx.font = '700 12px "Hind Siliguri", "IBM Plex Mono", sans-serif';
      const stW = ctx.measureText(stText).width + 22;
      drawRoundedRect(ctx, width - stW - 20, 12, stW, 26, 8);
      ctx.fillStyle =
        p.stage === 0 ? '#e0f2fe' : p.stage === 1 ? '#fef3c7' : '#dcfce7';
      ctx.fill();
      ctx.strokeStyle =
        p.stage === 0 ? '#0284c7' : p.stage === 1 ? '#d97706' : '#059669';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle =
        p.stage === 0 ? '#0369a1' : p.stage === 1 ? '#b45309' : '#047857';
      ctx.fillText(stText, width - stW - 9, 29);

      // Layout geometry (balanced so left pins and right dual-column brackets have generous room)
      const flaskCX = Math.max(210, Math.min(width * 0.43, 330));
      const heaterY = height - 86;
      const bathBottom = heaterY - 12;
      const bathW = 210;
      const bathH = 148;
      const bathTop = bathBottom - bathH;
      const bathLeft = flaskCX - bathW / 2;

      const bulbR0 = 56;
      const bulbR = bulbR0 + anim.glassExpandPx;
      const bulbCY = bathBottom - 70;
      const stemW = 24;
      const stemTop = 74;
      const stemBottom = bulbCY - bulbR + 10;

      // Level A baseline inside narrow stem (clamped safely away from clamp & bulb)
      const levelAY = stemBottom - (stemBottom - stemTop) * 0.4;
      const levelBY = Math.min(stemBottom - 16, levelAY + dipTargetPx);
      const levelCY = Math.max(stemTop + 42, levelAY - riseTargetPx);
      const currentMeniscusY = Math.max(
        stemTop + 36,
        Math.min(stemBottom - 12, levelAY - anim.meniscusOffsetPx)
      );

      // 1. Lab Retort Stand (behind flask)
      const standX = flaskCX - 146;
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, standX - 20, heaterY + 6, 175, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(standX - 4, 62, 8, heaterY - 56);
      // Clamp arm holding stem neck
      ctx.fillStyle = '#64748b';
      ctx.fillRect(standX + 4, stemTop + 18, flaskCX - standX - stemW / 2 - 4, 7);
      drawRoundedRect(ctx, flaskCX - stemW / 2 - 8, stemTop + 13, stemW + 16, 17, 4);
      ctx.fillStyle = '#334155';
      ctx.fill();

      // 2. Electric Lab Hotplate / Thermal Bath Heater
      const plateGrad = ctx.createLinearGradient(0, heaterY - 10, 0, heaterY + 8);
      plateGrad.addColorStop(0, '#334155');
      plateGrad.addColorStop(1, '#0f172a');
      drawRoundedRect(ctx, bathLeft - 14, heaterY - 10, bathW + 28, 18, 6);
      ctx.fillStyle = plateGrad;
      ctx.fill();

      // Glowing heating coil on hotplate top
      if (anim.bathHeat > 0.02) {
        const glow = ctx.createLinearGradient(bathLeft, 0, bathLeft + bathW, 0);
        glow.addColorStop(0, 'rgba(239, 68, 68, 0.15)');
        glow.addColorStop(0.5, `rgba(249, 115, 22, ${0.4 + anim.bathHeat * 0.55})`);
        glow.addColorStop(1, 'rgba(239, 68, 68, 0.15)');
        ctx.fillStyle = glow;
        ctx.fillRect(bathLeft + 8, heaterY - 13, bathW - 16, 4);
      }

      // 3. Water/Oil Heating Bath Beaker
      const bathWaterTop = bathTop + 20;
      const waterGrad = ctx.createLinearGradient(0, bathWaterTop, 0, bathBottom);
      const rTint = Math.round(56 + anim.bathHeat * 185);
      const gTint = Math.round(189 - anim.bathHeat * 65);
      const bTint = Math.round(248 - anim.bathHeat * 180);
      waterGrad.addColorStop(0, `rgba(${rTint}, ${gTint}, ${bTint}, 0.24)`);
      waterGrad.addColorStop(1, `rgba(${rTint}, ${gTint}, ${bTint}, 0.42)`);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(bathLeft + 4, bathWaterTop, bathW - 8, bathBottom - bathWaterTop - 3);

      // Rising warm bath bubbles when heated
      if (anim.bathHeat > 0.05) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + anim.bathHeat * 0.35})`;
        for (let i = 0; i < 14; i++) {
          const bx = bathLeft + 16 + ((i * 37) % (bathW - 32));
          // Keep bubbles outside bulb center visually
          if (Math.abs(bx - flaskCX) < bulbR - 8) continue;
          const speed = 0.03 + (i % 4) * 0.012;
          const by =
            bathBottom -
            10 -
            ((time * speed * (0.4 + anim.bathHeat) + i * 29) %
              (bathBottom - bathWaterTop - 16));
          ctx.beginPath();
          ctx.arc(bx, by, 2.2 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Beaker Glass Outline
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bathLeft - 4, bathTop);
      ctx.lineTo(bathLeft + 2, bathTop + 8);
      ctx.lineTo(bathLeft + 2, bathBottom - 6);
      ctx.quadraticCurveTo(bathLeft + 2, bathBottom, bathLeft + 10, bathBottom);
      ctx.lineTo(bathLeft + bathW - 10, bathBottom);
      ctx.quadraticCurveTo(
        bathLeft + bathW - 2,
        bathBottom,
        bathLeft + bathW - 2,
        bathBottom - 6
      );
      ctx.lineTo(bathLeft + bathW - 2, bathTop + 8);
      ctx.lineTo(bathLeft + bathW + 4, bathTop);
      ctx.stroke();

      // Bath Label
      ctx.fillStyle = '#0369a1';
      ctx.font = '600 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        p.lang === 'bn' ? 'তাপীয় জল-স্নান (Water Bath)' : 'Thermal Heating Bath',
        bathLeft + 8,
        bathBottom - 8
      );

      // 4. Round-Bottomed Flask + Liquid Interior
      // Original glass bulb reference dashed circle (so students see the bulb expand in Stage 1!)
      if (anim.glassExpandPx > 0.6) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(flaskCX, bulbCY, bulbR0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Liquid inside bulb
      const liqBulbGrad = ctx.createRadialGradient(
        flaskCX - 16,
        bulbCY - 14,
        8,
        flaskCX,
        bulbCY,
        bulbR
      );
      liqBulbGrad.addColorStop(0, liquid.colorTop);
      liqBulbGrad.addColorStop(0.6, liquid.colorMid);
      liqBulbGrad.addColorStop(1, liquid.colorDeep);

      ctx.beginPath();
      ctx.arc(flaskCX, bulbCY, bulbR - 3, 0, Math.PI * 2);
      ctx.fillStyle = liqBulbGrad;
      ctx.fill();

      // Liquid column inside capillary stem up to currentMeniscusY
      const stemInnerLeft = flaskCX - stemW / 2 + 2.5;
      const stemInnerW = stemW - 5;
      const stemLiqGrad = ctx.createLinearGradient(
        stemInnerLeft,
        0,
        stemInnerLeft + stemInnerW,
        0
      );
      stemLiqGrad.addColorStop(0, liquid.colorDeep);
      stemLiqGrad.addColorStop(0.42, liquid.colorTop);
      stemLiqGrad.addColorStop(1, liquid.colorMid);

      ctx.fillStyle = stemLiqGrad;
      ctx.beginPath();
      ctx.moveTo(stemInnerLeft, bulbCY - bulbR + 14);
      ctx.lineTo(stemInnerLeft, currentMeniscusY);
      // Curved meniscus (concave for water/ethanol/glycerin, convex for mercury)
      const curveOffset = liquid.meniscusType === 'concave' ? 5 : -5;
      ctx.quadraticCurveTo(
        flaskCX,
        currentMeniscusY + curveOffset,
        stemInnerLeft + stemInnerW,
        currentMeniscusY
      );
      ctx.lineTo(stemInnerLeft + stemInnerW, bulbCY - bulbR + 14);
      ctx.closePath();
      ctx.fill();

      // Convection thermal shimmer inside liquid bulb in Stage 2
      if (anim.liquidHeat > 0.15) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 * anim.liquidHeat})`;
        ctx.lineWidth = 1.6;
        for (let k = -1; k <= 1; k++) {
          const cx = flaskCX + k * 18;
          ctx.beginPath();
          for (let dy = 0; dy < 36; dy += 4) {
            const xw = cx + Math.sin(dy * 0.25 - time * 0.01 + k) * 3.5;
            const yw = bulbCY + 24 - dy;
            if (dy === 0) ctx.moveTo(xw, yw);
            else ctx.lineTo(xw, yw);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Stage 1 Heat-Reaches-Glass arrows pointing inward to bulb wall
      if (p.stage === 1 && p.deltaT > 0) {
        ctx.save();
        const pulse = 0.65 + 0.35 * Math.sin(time * 0.008);
        ctx.strokeStyle = `rgba(217, 119, 6, ${pulse})`;
        ctx.fillStyle = `rgba(217, 119, 6, ${pulse})`;
        ctx.lineWidth = 2;
        [-1, 1].forEach((dir) => {
          const ax1 = flaskCX + dir * (bulbR + 24);
          const ax2 = flaskCX + dir * (bulbR + 5);
          ctx.beginPath();
          ctx.moveTo(ax1, bulbCY);
          ctx.lineTo(ax2, bulbCY);
          ctx.stroke();
          // Arrowhead
          ctx.beginPath();
          ctx.moveTo(ax2, bulbCY);
          ctx.lineTo(ax2 + dir * 6, bulbCY - 4);
          ctx.lineTo(ax2 + dir * 6, bulbCY + 4);
          ctx.closePath();
          ctx.fill();
        });
        ctx.restore();
      }

      // Flask Outer Glass Wall Contour
      ctx.save();
      ctx.strokeStyle = container.glassStroke;
      ctx.lineWidth = 3;
      const neckHalf = stemW / 2;
      const joinAngle = Math.asin(Math.min(0.95, neckHalf / bulbR));
      const startAng = -Math.PI / 2 + joinAngle;
      const endAng = Math.PI * 1.5 - joinAngle;

      ctx.beginPath();
      ctx.moveTo(flaskCX - neckHalf, stemTop);
      ctx.lineTo(flaskCX - neckHalf, bulbCY - Math.cos(joinAngle) * bulbR);
      ctx.arc(flaskCX, bulbCY, bulbR, endAng, startAng, true);
      ctx.lineTo(flaskCX + neckHalf, stemTop);
      ctx.stroke();

      // Glass rim lip
      ctx.beginPath();
      ctx.moveTo(flaskCX - neckHalf - 4, stemTop);
      ctx.lineTo(flaskCX + neckHalf + 4, stemTop);
      ctx.stroke();

      // Specular glass reflection streak
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(flaskCX, bulbCY, bulbR - 8, Math.PI * 0.72, Math.PI * 1.15);
      ctx.stroke();
      ctx.restore();

      // Etched Graduation Ticks along Capillary Stem
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1;
      for (let ty = stemTop + 14; ty < stemBottom - 8; ty += 8) {
        const major = Math.round(ty - levelAY) % 24 === 0;
        ctx.beginPath();
        ctx.moveTo(flaskCX - stemW / 2, ty);
        ctx.lineTo(flaskCX - stemW / 2 + (major ? 8 : 4.5), ty);
        ctx.stroke();
      }

      // 5. Three Crisp Horizontal Laser Level Pins (A, B, C) with Guaranteed Anti-Overlap Leader Lines
      const minPinGap = 32; // px center-to-center (badge height is 24px -> 8px clear white gap)
      const badgeYA = levelAY;
      const badgeYC = Math.min(levelCY, badgeYA - minPinGap);
      const badgeYB = Math.max(levelBY, badgeYA + minPinGap);

      const drawSmartLaserPin = (
        stemY: number,
        badgeY: number,
        code: string,
        label: string,
        color: string,
        active: boolean
      ) => {
        ctx.save();
        const dotX = flaskCX - stemW / 2 - 4;
        const elbowX = dotX - 24;
        const badgeRightX = dotX - 66;

        ctx.strokeStyle = color;
        ctx.lineWidth = active ? 2 : 1.5;
        ctx.setLineDash(active ? [] : [4, 3]);
        ctx.beginPath();
        ctx.moveTo(dotX, stemY);
        ctx.lineTo(elbowX, stemY);
        ctx.lineTo(badgeRightX + 10, badgeY);
        ctx.lineTo(badgeRightX, badgeY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Laser dot at exact stem height
        ctx.beginPath();
        ctx.arc(dotX, stemY, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        // Crisp pill badge aligned at non-overlapping badgeY
        ctx.font = '700 11.5px "Hind Siliguri", "IBM Plex Mono", sans-serif';
        const fullTxt = `${code}: ${label}`;
        const tw = ctx.measureText(fullTxt).width + 16;
        const bx = Math.max(12, badgeRightX - tw);
        const bh = 24;
        drawRoundedRect(ctx, bx, badgeY - bh / 2, tw, bh, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.fillText(fullTxt, bx + 8, badgeY + 4);
        ctx.restore();
      };

      // Always show Level A
      drawSmartLaserPin(
        levelAY,
        badgeYA,
        'A',
        p.lang === 'bn' ? 'আদি স্তর' : 'Initial',
        '#0284c7',
        true
      );

      // Show Level B when ΔT > 0 and stage >= 1
      if (p.deltaT > 0.1 && p.stage >= 1) {
        drawSmartLaserPin(
          levelBY,
          badgeYB,
          'B',
          p.lang === 'bn' ? 'সর্বনিম্ন পতন' : 'Lowest Dip',
          '#d97706',
          p.stage === 1
        );
      }

      // Show Level C when ΔT > 0 and stage === 2
      if (p.deltaT > 0.1 && p.stage === 2) {
        drawSmartLaserPin(
          levelCY,
          badgeYC,
          'C',
          p.lang === 'bn' ? 'চূড়ান্ত স্তর' : 'Final Level',
          '#059669',
          true
        );
      }

      // Right-Side Vertical Expansion Brackets (ΔVa, ΔVg, ΔVr) with Guaranteed Anti-Overlap Cards
      if (p.deltaT > 0.1 && p.stage >= 1) {
        const brX1 = flaskCX + stemW / 2 + 22;
        const cardW1 = 104;
        const cardH = 34;
        const cardX1 = brX1 + 14;
        const brX2 = cardX1 + cardW1 + 18;

        const drawSmartBracket = (
          x: number,
          y1: number,
          y2: number,
          cardX: number,
          cardCenterY: number,
          color: string,
          bgTint: string,
          title: string,
          valStr: string
        ) => {
          if (Math.abs(y2 - y1) < 2) return;
          ctx.save();
          // Bracket arm at exact stem heights
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x - 6, y1);
          ctx.lineTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.lineTo(x - 6, y2);
          ctx.stroke();

          // Clean angled leader tick from bracket midpoint to non-overlapping label card
          const midY = (y1 + y2) / 2;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x, midY);
          ctx.lineTo(x + 6, midY);
          ctx.lineTo(cardX, cardCenterY);
          ctx.stroke();

          // Crisp mini callout card
          ctx.font = '700 11px "IBM Plex Mono", sans-serif';
          const titleW = ctx.measureText(title).width;
          ctx.font = '600 10.5px "IBM Plex Mono", monospace';
          const valW = ctx.measureText(valStr).width;
          const cw = Math.max(96, Math.max(titleW, valW) + 16);

          drawRoundedRect(ctx, cardX, cardCenterY - cardH / 2, cw, cardH, 7);
          ctx.fillStyle = bgTint;
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.font = '700 11px "IBM Plex Mono", sans-serif';
          ctx.fillText(title, cardX + 8, cardCenterY - 3);
          ctx.fillStyle = '#0f172a';
          ctx.font = '600 10.5px "IBM Plex Mono", monospace';
          ctx.fillText(valStr, cardX + 8, cardCenterY + 11);
          ctx.restore();
        };

        const rawMidG = (levelAY + levelBY) / 2;
        const rawMidA = (levelCY + levelAY) / 2;
        // Guarantee at least 42px center-to-center gap (cardH=34px => 8px crisp breathing room)
        const minCardGap = 42;
        let cardYG = rawMidG;
        let cardYA = rawMidA;
        if (p.stage === 2 && cardYG - cardYA < minCardGap) {
          cardYA = Math.min(rawMidA, levelAY - minCardGap / 2);
          cardYG = Math.max(rawMidG, cardYA + minCardGap);
        }

        // Bracket A -> B (ΔVg)
        drawSmartBracket(
          brX1,
          levelAY,
          levelBY,
          cardX1,
          cardYG,
          '#d97706',
          '#fffbeb',
          'ΔVg (A→B)',
          `${dVg.toFixed(2)} cm³`
        );

        if (p.stage === 2) {
          // Bracket A -> C (ΔVa)
          drawSmartBracket(
            brX1,
            levelCY,
            levelAY,
            cardX1,
            cardYA,
            '#0284c7',
            '#f0f9ff',
            'ΔVa (A→C)',
            `${dVa.toFixed(2)} cm³`
          );

          // Outer Spanning Bracket B -> C (ΔVr = ΔVa + ΔVg)
          if (brX2 + 110 < width) {
            const midR = (levelCY + levelBY) / 2;
            drawSmartBracket(
              brX2,
              levelCY,
              levelBY,
              brX2 + 12,
              midR,
              '#059669',
              '#ecfdf5',
              'ΔVr (B→C)',
              `${dVr.toFixed(2)} cm³`
            );
          }
        }
      }

      // 6. Top-Right Magnified Meniscus Loupe (if canvas wide enough)
      const loupeR = 42;
      const loupeCX = width - loupeR - 22;
      const loupeCY = 96;
      if (loupeCX - loupeR > flaskCX + 180) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(loupeCX, loupeCY, loupeR, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.clip();

        // Zoomed capillary walls inside loupe
        const zW = 46;
        ctx.fillStyle = '#f0f9ff';
        ctx.fillRect(loupeCX - zW / 2, loupeCY - loupeR, zW, loupeR * 2);

        // Zoomed liquid column centered around meniscus
        ctx.fillStyle = liquid.colorMid;
        ctx.beginPath();
        ctx.moveTo(loupeCX - zW / 2, loupeCY + loupeR);
        ctx.lineTo(loupeCX - zW / 2, loupeCY - 4);
        const zCurve = liquid.meniscusType === 'concave' ? 11 : -11;
        ctx.quadraticCurveTo(
          loupeCX,
          loupeCY - 4 + zCurve,
          loupeCX + zW / 2,
          loupeCY - 4
        );
        ctx.lineTo(loupeCX + zW / 2, loupeCY + loupeR);
        ctx.closePath();
        ctx.fill();

        // Scale ticks in loupe
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        for (let dy = -32; dy <= 32; dy += 8) {
          ctx.beginPath();
          ctx.moveTo(loupeCX - zW / 2, loupeCY + dy);
          ctx.lineTo(loupeCX - zW / 2 + (dy % 16 === 0 ? 12 : 6), loupeCY + dy);
          ctx.stroke();
        }

        // Capillary glass walls
        ctx.strokeStyle = container.glassStroke;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(loupeCX - zW / 2, loupeCY - loupeR);
        ctx.lineTo(loupeCX - zW / 2, loupeCY + loupeR);
        ctx.moveTo(loupeCX + zW / 2, loupeCY - loupeR);
        ctx.lineTo(loupeCX + zW / 2, loupeCY + loupeR);
        ctx.stroke();
        ctx.restore();

        // Loupe Ring Frame
        ctx.beginPath();
        ctx.arc(loupeCX, loupeCY, loupeR, 0, Math.PI * 2);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.font = '700 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          p.lang === 'bn'
            ? liquid.meniscusType === 'concave'
              ? 'অবতল মেনিস্কাস (জুম)'
              : 'উত্তল মেনিস্কাস (পারদ)'
            : liquid.meniscusType === 'concave'
            ? 'Concave Meniscus'
            : 'Convex Meniscus (Hg)',
          loupeCX,
          loupeCY + loupeR + 15
        );
        ctx.textAlign = 'left';
      }

      // 7. Bottom Contextual Concept Bar
      const footY = height - 54;
      drawRoundedRect(ctx, 20, footY, width - 40, 38, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const explanation =
        p.stage === 0
          ? p.lang === 'bn'
            ? 'তাপ প্রয়োগের পূর্বে তরলটি আদি স্তর A-তে স্থির আছে। "ধাপে ধাপে পরীক্ষা চালান" বাটনে ক্লিক করুন।'
            : 'Before heating, liquid rests at initial Level A. Press "Step-by-Step Stage Play" to observe the dip-and-rise effect.'
          : p.stage === 1
          ? p.lang === 'bn'
            ? 'ধাপ ১: তাপ প্রথমে পাত্রের দেয়ালে পৌঁছায় → পাত্র প্রসারিত হয় (ΔVg) → তরলের স্তর A থেকে নিচে B-তে নেমে আসে!'
            : 'Stage 1: Heat reaches the flask wall first → container expands (ΔVg) → liquid meniscus dips down from A to B!'
          : p.lang === 'bn'
          ? 'ধাপ ২: তাপ তরলে পৌঁছালে তরল বেশি প্রসারিত হয় → স্তর B থেকে C-তে ওঠে। প্রকৃত প্রসারণ (B→C) = আপাত (A→C) + পাত্র (A→B)।'
          : 'Stage 2: Heat conducts into liquid → meniscus rises from B past A to C. Real Expansion (B→C) = Apparent (A→C) + Container (A→B).';

      ctx.fillStyle = '#0f172a';
      ctx.font = '600 12px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(explanation, 34, footY + 23);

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
      aria-label="Real and apparent thermal expansion of liquids interactive flask canvas"
    />
  );
};
