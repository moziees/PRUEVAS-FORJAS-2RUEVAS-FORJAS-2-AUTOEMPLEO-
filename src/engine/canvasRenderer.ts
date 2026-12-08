import {
  EDITORIAL_PALTES_FALLBACK,
  renderRoundedRect,
  wrapTextLines,
} from "./renderHelpers";
import {
  EDITORIAL_PALETTES,
  SOCIAL_FORMATS,
  type FontStyleId,
  type ImageGrade,
  type MediaAsset,
  type PubliForgeProject,
  type SlideItem,
  type SlideLayer,
  type SocialFormatId,
  type WebtoonActor,
  type WebtoonBubble,
  type WebtoonEpisode,
  type WebtoonFilterId,
  type WebtoonPanel,
} from "../types/studio";

export interface RenderSlideOptions {
  showSafeZones?: boolean;
  showThirdsGrid?: boolean;
  motionProgress?: number; // 0..1 for video playback
  subtitlesText?: string;
  subtitleStyle?: "bar" | "centered" | "minimal";
  bgVideoEl?: HTMLVideoElement | null;
  alpha?: number;
  selectedLayerId?: string | null;
}

function getFontFamily(style: FontStyleId, role: "display" | "body"): string {
  if (role === "body") {
    if (style === "technical" || style === "retro-pixel" || style === "brutalist") {
      return '"JetBrains Mono", monospace';
    }
    if (style === "classic-serif") {
      return 'Georgia, "Times New Roman", serif';
    }
    return '"DM Sans", system-ui, sans-serif';
  }
  switch (style) {
    case "editorial":
      return '"Playfair Display", Georgia, serif';
    case "classic-serif":
      return 'Georgia, "Times New Roman", serif';
    case "technical":
    case "retro-pixel":
    case "brutalist":
      return '"JetBrains Mono", monospace';
    case "comic":
    case "condensed":
    case "humanist":
    case "impact":
    case "geometric":
    default:
      return '"Plus Jakarta Sans", system-ui, sans-serif';
  }
}

function drawArchitecturalBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgStart: string,
  bgEnd: string,
  accent: string,
  seedIndex = 0
) {
  const grad = ctx.createLinearGradient(0, 0, w * 0.9, h);
  grad.addColorStop(0, bgStart);
  grad.addColorStop(0.55, bgEnd);
  grad.addColorStop(1, bgStart);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal studio rim light sweep
  const sweep = ctx.createLinearGradient(0, 0, w, h * 0.85);
  sweep.addColorStop(0, accent + "18");
  sweep.addColorStop(0.45, "transparent");
  sweep.addColorStop(1, accent + "0D");
  ctx.fillStyle = sweep;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural studio lighting glow
  const glow = ctx.createRadialGradient(
    w * (0.72 - (seedIndex % 3) * 0.14),
    h * 0.25,
    w * 0.03,
    w * 0.65,
    h * 0.35,
    w * 0.88
  );
  glow.addColorStop(0, accent + "28");
  glow.addColorStop(0.45, accent + "0C");
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Precision hairline geometry + subtle concentric blueprint arcs
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = Math.max(1, Math.round(w * 0.0014));
  const r = Math.min(w, h) * 0.34;
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.32, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.08;
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.32, r * 1.32, Math.PI * 0.1, Math.PI * 1.65);
  ctx.stroke();

  ctx.globalAlpha = 0.09;
  ctx.beginPath();
  ctx.moveTo(w * 0.075, h * 0.13);
  ctx.lineTo(w * 0.925, h * 0.13);
  ctx.moveTo(w * 0.075, h * 0.885);
  ctx.lineTo(w * 0.925, h * 0.885);
  ctx.stroke();
  ctx.restore();

  // Gentle depth vignette around corners
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.36, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.65);
  vig.addColorStop(0, "transparent");
  vig.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawGradedMedia(
  ctx: CanvasRenderingContext2D,
  source: ImageBitmap | HTMLVideoElement,
  w: number,
  h: number,
  grade: ImageGrade,
  motionTransform?: { zoom: number; panX: number; panY: number },
  clipRect?: { x: number; y: number; w: number; h: number }
) {
  const sw =
    source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const sh =
    source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  if (!sw || !sh) return;

  const box = clipRect ?? { x: 0, y: 0, w, h };

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  const baseScale = Math.max(box.w / sw, box.h / sh);
  const zoom = (grade.scale || 1) * (motionTransform?.zoom ?? 1);
  const drawW = sw * baseScale * zoom;
  const drawH = sh * baseScale * zoom;
  const cx =
    box.x +
    box.w / 2 +
    (grade.offsetX || 0) * box.w * 0.5 +
    (motionTransform?.panX ?? 0) * box.w;
  const cy =
    box.y +
    box.h / 2 +
    (grade.offsetY || 0) * box.h * 0.5 +
    (motionTransform?.panY ?? 0) * box.h;

  ctx.filter = `brightness(${grade.brightness}%) contrast(${grade.contrast}%) saturate(${grade.saturation}%)`;
  ctx.drawImage(source, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  ctx.filter = "none";

  // Color temperature tint
  if (grade.temperature !== 0) {
    ctx.fillStyle =
      grade.temperature > 0
        ? `rgba(255, 168, 92, ${Math.min(0.28, grade.temperature / 140)})`
        : `rgba(92, 165, 255, ${Math.min(0.28, Math.abs(grade.temperature) / 140)})`;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }

  // Contrast scrim for text legibility
  if (grade.scrim > 0) {
    const scrimGrad = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
    scrimGrad.addColorStop(0, `rgba(0,0,0,${grade.scrim * 0.55})`);
    scrimGrad.addColorStop(0.5, `rgba(0,0,0,${grade.scrim * 0.72})`);
    scrimGrad.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, grade.scrim * 1.15)})`);
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }

  ctx.restore();
}

let cachedGrainCanvas: HTMLCanvasElement | null = null;

function getGrainPatternCanvas(): HTMLCanvasElement {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 160;
  const gctx = c.getContext("2d");
  if (gctx) {
    const img = gctx.createImageData(160, 160);
    let seed = 133791;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = (seed >>> 24) & 255;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 48;
    }
    gctx.putImageData(img, 0, 0);
  }
  cachedGrainCanvas = c;
  return c;
}

function drawFilmGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  amount: number
) {
  if (amount <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.min(0.45, amount * 0.42);
  ctx.globalCompositeOperation = "overlay";
  const pat = ctx.createPattern(getGrainPatternCanvas(), "repeat");
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function drawOverlays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options: RenderSlideOptions,
  formatId: SocialFormatId
) {
  if (options.showThirdsGrid) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = Math.max(1, w * 0.0012);
    ctx.setLineDash([6, 6]);
    for (const f of [1 / 3, 2 / 3]) {
      ctx.beginPath();
      ctx.moveTo(w * f, 0);
      ctx.lineTo(w * f, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, h * f);
      ctx.lineTo(w, h * f);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (options.showSafeZones) {
    ctx.save();
    ctx.strokeStyle = "rgba(76, 124, 243, 0.75)";
    ctx.fillStyle = "rgba(76, 124, 243, 0.08)";
    ctx.lineWidth = Math.max(1.5, w * 0.0018);

    if (formatId === "REEL_916") {
      // Reels / TikTok top, bottom caption & right engagement bar zones
      ctx.fillRect(0, 0, w, h * 0.13);
      ctx.fillRect(0, h * 0.76, w, h * 0.24);
      ctx.fillRect(w * 0.84, h * 0.42, w * 0.16, h * 0.34);
      ctx.strokeRect(w * 0.06, h * 0.13, w * 0.78, h * 0.63);
    } else {
      ctx.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88);
    }
    ctx.restore();
  }
}

export function renderGraphicSlide(
  canvas: HTMLCanvasElement,
  project: PubliForgeProject,
  slide: SlideItem,
  mediaMap: Map<string, MediaAsset>,
  options: RenderSlideOptions = {},
  targetFormat?: SocialFormatId
) {
  const formatId = targetFormat ?? project.graphic.format;
  const spec = SOCIAL_FORMATS[formatId] ?? SOCIAL_FORMATS.IG_45;
  if (canvas.width !== spec.width || canvas.height !== spec.height) {
    canvas.width = spec.width;
    canvas.height = spec.height;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  const basePalette =
    EDITORIAL_PALETTES[
      slide.paletteOverride || project.graphic.palette || "obsidiana"
    ] ?? EDITORIAL_PALTES_FALLBACK;

  const bgStart = slide.customBg || basePalette.bgStart;
  const bgEnd = slide.customBg || basePalette.bgEnd;
  const ink = slide.customInk || basePalette.ink;
  const accent = slide.customAccent || basePalette.accent;
  const muted = basePalette.mutedInk;

  ctx.save();
  if (typeof options.alpha === "number") {
    ctx.globalAlpha = options.alpha;
  }

  // Motion calculation for Ken Burns with cubic smoothstep easing
  const rawMp = options.motionProgress ?? 0;
  const mp = rawMp * rawMp * (3 - 2 * rawMp);
  let motionTransform = { zoom: 1, panX: 0, panY: 0 };
  let riseOffsetY = 0;
  if (slide.motion === "zoom-in") {
    motionTransform.zoom = 1 + mp * 0.095;
  } else if (slide.motion === "zoom-out") {
    motionTransform.zoom = 1.095 - mp * 0.095;
  } else if (slide.motion === "pan-right") {
    motionTransform.zoom = 1.07;
    motionTransform.panX = (mp - 0.5) * 0.055;
  } else if (slide.motion === "editorial-rise") {
    riseOffsetY = (1 - Math.min(1, rawMp * 3.2)) * h * 0.022;
  }

  drawArchitecturalBackdrop(ctx, w, h, bgStart, bgEnd, accent);

  const slideMedia = slide.mediaId ? mediaMap.get(slide.mediaId) : undefined;
  const visualSource =
    options.bgVideoEl && options.bgVideoEl.readyState >= 2
      ? options.bgVideoEl
      : slideMedia?.bitmap;

  const isSplit =
    slide.layout === "editorial-split" || slide.layout === "comparison-2col";
  const mediaBox =
    slide.layout === "editorial-split"
      ? { x: w * 0.07, y: h * 0.48, w: w * 0.86, h: h * 0.39 }
      : slide.layout === "comparison-2col"
      ? { x: w * 0.06, y: h * 0.2, w: w * 0.41, h: h * 0.65 }
      : undefined;

  if (visualSource) {
    if (mediaBox) {
      drawGradedMedia(ctx, visualSource, w, h, slide.grade, motionTransform, mediaBox);
      ctx.strokeStyle = accent + "44";
      ctx.lineWidth = Math.max(1, w * 0.0015);
      ctx.strokeRect(mediaBox.x, mediaBox.y, mediaBox.w, mediaBox.h);
    } else {
      drawGradedMedia(ctx, visualSource, w, h, slide.grade, motionTransform);
    }
  } else if (mediaBox) {
    ctx.fillStyle = basePalette.surface;
    ctx.fillRect(mediaBox.x, mediaBox.y, mediaBox.w, mediaBox.h);
    ctx.strokeStyle = accent + "40";
    ctx.lineWidth = Math.max(1, w * 0.0015);
    ctx.strokeRect(mediaBox.x, mediaBox.y, mediaBox.w, mediaBox.h);

    ctx.strokeStyle = accent + "22";
    ctx.beginPath();
    ctx.moveTo(mediaBox.x, mediaBox.y);
    ctx.lineTo(mediaBox.x + mediaBox.w, mediaBox.y + mediaBox.h);
    ctx.moveTo(mediaBox.x + mediaBox.w, mediaBox.y);
    ctx.lineTo(mediaBox.x, mediaBox.y + mediaBox.h);
    ctx.stroke();
  }

  drawFilmGrain(ctx, w, h, slide.grade.grain);

  // Structural layout framing
  const isTwoCol = slide.layout === "comparison-2col";
  const padX = isTwoCol ? w * 0.52 : w * 0.075;
  const contentW = isTwoCol ? w * 0.415 : w - padX * 2;
  const fontStyle = project.graphic.fontStyle;
  const displayFont = getFontFamily(fontStyle, "display");
  const bodyFont = getFontFamily(fontStyle, "body");
  const hasFullBgPhoto = Boolean(visualSource && !isSplit);
  const textInk = hasFullBgPhoto ? "#F8FAFC" : ink;
  const textMuted = hasFullBgPhoto ? "rgba(248, 250, 252, 0.78)" : muted;

  if (slide.layout === "cartel") {
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(2, w * 0.0035);
    ctx.strokeRect(w * 0.045, h * 0.045, w * 0.91, h * 0.91);
  } else if (slide.layout === "ficha-producto") {
    ctx.fillStyle = hasFullBgPhoto ? "rgba(11,12,16,0.72)" : basePalette.surface;
    ctx.fillRect(w * 0.055, h * 0.14, w * 0.89, h * 0.72);
    ctx.strokeStyle = accent + "55";
    ctx.lineWidth = Math.max(1.5, w * 0.0018);
    ctx.strokeRect(w * 0.055, h * 0.14, w * 0.89, h * 0.72);
  } else if (slide.layout === "magazine-cover") {
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(2, w * 0.0028);
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.11);
    ctx.lineTo(w * 0.94, h * 0.11);
    ctx.moveTo(w * 0.06, h * 0.89);
    ctx.lineTo(w * 0.94, h * 0.89);
    ctx.stroke();
    ctx.font = `600 ${Math.round(w * 0.018)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText("EDICIÓN ESPECIAL", w * 0.06, h * 0.098);
    ctx.textAlign = "right";
    ctx.fillText(project.brief.brand ? project.brief.brand.toUpperCase() : "ARCHIVO", w * 0.94, h * 0.098);
    ctx.restore();
  } else if (slide.layout === "data-spec") {
    ctx.save();
    ctx.fillStyle = hasFullBgPhoto ? "rgba(9,10,13,0.78)" : basePalette.surface;
    ctx.fillRect(w * 0.055, h * 0.1, w * 0.89, h * 0.8);
    ctx.strokeStyle = accent + "45";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w * 0.055, h * 0.1, w * 0.89, h * 0.8);
    // Blueprint cross-grid lines inside spec card
    ctx.strokeStyle = accent + "1A";
    ctx.lineWidth = 1;
    for (let g = 1; g <= 4; g++) {
      const gy = h * (0.1 + g * 0.16);
      ctx.beginPath();
      ctx.moveTo(w * 0.055, gy);
      ctx.lineTo(w * 0.945, gy);
      ctx.stroke();
    }
    ctx.restore();
  } else if (slide.layout === "comparison-2col") {
    ctx.save();
    ctx.strokeStyle = accent + "50";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.495, h * 0.12);
    ctx.lineTo(w * 0.495, h * 0.88);
    ctx.stroke();
    ctx.restore();
  } else if (slide.layout === "minimal-poster") {
    ctx.save();
    ctx.strokeStyle = textInk;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = Math.max(1, w * 0.0014);
    ctx.strokeRect(w * 0.075, h * 0.075, w * 0.85, h * 0.85);
    ctx.restore();
  }

  // Kicker
  const align = isTwoCol ? "left" : slide.align || "left";
  const textX = isTwoCol
    ? padX
    : align === "center"
    ? w / 2
    : align === "right"
    ? w - (w * 0.075)
    : padX;
  ctx.textAlign = align;
  ctx.textBaseline = "top";

  let cursorY =
    slide.layout === "editorial-split"
      ? h * 0.09
      : slide.layout === "ficha-producto" || slide.layout === "comparison-2col"
      ? h * 0.2
      : slide.layout === "magazine-cover"
      ? h * 0.15
      : slide.layout === "data-spec"
      ? h * 0.15
      : slide.layout === "minimal-poster"
      ? h * 0.22
      : slide.layout === "foto-pura"
      ? h * 0.68
      : h * 0.15;

  cursorY += riseOffsetY;

  if (slide.kicker.trim()) {
    const kickerSize = Math.round(w * 0.022);
    ctx.font = `600 ${kickerSize}px "JetBrains Mono", monospace`;
    ctx.fillStyle = accent;
    const kLines = wrapTextLines(ctx, slide.kicker.trim().toUpperCase(), contentW);
    if (align === "left") {
      ctx.fillRect(textX, cursorY - Math.max(4, h * 0.008), Math.round(w * 0.036), Math.max(2, Math.round(w * 0.0028)));
    }
    kLines.forEach((line, idx) => {
      ctx.fillText(line, textX, cursorY + idx * kickerSize * 1.3);
    });
    cursorY += kLines.length * kickerSize * 1.3 + h * 0.022;
  }

  // Headline
  const baseHeadlinePx =
    slide.layout === "editorial-split" || slide.layout === "comparison-2col"
      ? w * 0.062
      : slide.layout === "foto-pura"
      ? w * 0.055
      : slide.layout === "magazine-cover"
      ? w * 0.088
      : slide.layout === "cita"
      ? w * 0.064
      : w * 0.078;
  const maxHeadlinePx = Math.round(baseHeadlinePx * (slide.headlineScale || 1));
  const maxHeadlineHeight =
    slide.layout === "editorial-split"
      ? h * 0.22
      : slide.layout === "foto-pura"
      ? h * 0.16
      : h * 0.42;

  let hSize = maxHeadlinePx;
  let hLines: string[] = [];
  const weight = fontStyle === "editorial" ? "600" : "700";
  const italicPrefix = slide.layout === "cita" ? "italic " : "";

  while (hSize >= 18) {
    ctx.font = `${italicPrefix}${weight} ${hSize}px ${displayFont}`;
    hLines = wrapTextLines(ctx, slide.headline, contentW);
    if (hLines.length * hSize * slide.lineHeight <= maxHeadlineHeight) break;
    hSize = Math.floor(hSize * 0.92);
  }

  ctx.save();
  if (hasFullBgPhoto) {
    ctx.shadowColor = "rgba(0,0,0,0.68)";
    ctx.shadowBlur = Math.round(w * 0.018);
    ctx.shadowOffsetY = Math.round(w * 0.004);
  }
  ctx.fillStyle = textInk;
  ctx.font = `${italicPrefix}${weight} ${hSize}px ${displayFont}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, textX, cursorY + idx * hSize * slide.lineHeight);
  });
  ctx.restore();
  cursorY += hLines.length * hSize * slide.lineHeight + h * 0.026;

  // Body Copy (hidden if foto-pura unless very compact)
  if (slide.body.trim() && slide.layout !== "foto-pura") {
    const bodyPx = Math.round(w * 0.029);
    ctx.save();
    if (hasFullBgPhoto) {
      ctx.shadowColor = "rgba(0,0,0,0.65)";
      ctx.shadowBlur = Math.round(w * 0.012);
    }
    ctx.font = `400 ${bodyPx}px ${bodyFont}`;
    ctx.fillStyle = textMuted;
    const bodyMaxW = align === "center" ? contentW * 0.86 : contentW * 0.92;
    const bLines = wrapTextLines(ctx, slide.body.trim(), bodyMaxW);
    const maxBodyLines = slide.layout === "editorial-split" ? 3 : 6;
    bLines.slice(0, maxBodyLines).forEach((line, idx) => {
      ctx.fillText(line, textX, cursorY + idx * bodyPx * 1.42);
    });
    ctx.restore();
    cursorY += Math.min(bLines.length, maxBodyLines) * bodyPx * 1.42 + h * 0.032;
  }

  // Minimalist Architectural CTA Rectangular Block
  if (slide.cta.trim() && slide.layout !== "editorial-split" && slide.layout !== "foto-pura") {
    const ctaPx = Math.round(w * 0.024);
    ctx.font = `600 ${ctaPx}px "Plus Jakarta Sans", sans-serif`;
    const label = slide.cta.trim();
    const tw = ctx.measureText(label).width;
    const btnW = tw + w * 0.07;
    const btnH = ctaPx * 2.15;
    const btnX =
      align === "center"
        ? w / 2 - btnW / 2
        : align === "right"
        ? w - padX - btnW
        : padX;
    const btnY = Math.min(cursorY, h * 0.82 - btnH);

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.38)";
    ctx.shadowBlur = Math.round(w * 0.018);
    ctx.shadowOffsetY = Math.round(w * 0.006);
    ctx.fillStyle = accent;
    renderRoundedRect(ctx, btnX, btnY, btnW, btnH, Math.round(w * 0.006));
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#090A0D";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, btnX + btnW / 2, btnY + btnH / 2 + 1);
  }

  // Footer Brand Signature
  const brandParts = [
    project.brief.brand.trim(),
    project.brief.handle.trim() ? `@${project.brief.handle.trim().replace(/^@/, "")}` : "",
  ].filter(Boolean);

  if (brandParts.length > 0) {
    const footPx = Math.round(w * 0.02);
    ctx.font = `500 ${footPx}px "JetBrains Mono", monospace`;
    ctx.fillStyle = textMuted;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(brandParts.join("  ·  "), padX, h * 0.945);
  }

  // Optional Logo Watermark
  if (project.graphic.logo.mediaId) {
    const logoAsset = mediaMap.get(project.graphic.logo.mediaId);
    if (logoAsset?.bitmap) {
      const lb = logoAsset.bitmap;
      const targetW = w * 0.11 * (project.graphic.logo.scale || 1);
      const targetH = targetW * (lb.height / lb.width);
      const margin = w * 0.055;
      const pos = project.graphic.logo.position;
      const lx = pos.includes("right") ? w - margin - targetW : margin;
      const ly = pos.includes("bottom") ? h - margin - targetH : margin;

      ctx.save();
      ctx.globalAlpha = project.graphic.logo.opacity ?? 0.9;
      ctx.drawImage(lb, lx, ly, targetW, targetH);
      ctx.restore();
    }
  }

  // Freeform vector & image layers (Forja Gráfica + Reels + Kit 4 Formatos)
  if (Array.isArray(slide.layers) && slide.layers.length > 0) {
    const baseAlpha = typeof options.alpha === "number" ? options.alpha : 1;
    slide.layers.forEach((layer: SlideLayer) => {
      if (layer.hidden) return;
      const cx = layer.x * w;
      const cy = layer.y * h;
      const bw = Math.max(10, layer.w * w);
      const bh = Math.max(layer.kind === "line" ? 2 : 10, layer.h * h);

      ctx.save();
      ctx.globalAlpha = baseAlpha * Math.max(0, Math.min(1, layer.opacity ?? 1));
      ctx.translate(cx, cy);
      if (layer.rotation) {
        ctx.rotate((layer.rotation * Math.PI) / 180);
      }

      const strokeW = Math.max(0, (layer.strokeWidth ?? 0) * (w / 1080));
      const fillCol = layer.fill;
      const strokeCol = layer.stroke;

      if (layer.kind === "rect") {
        const rad = Math.min(bw, bh) * Math.max(0, Math.min(0.5, layer.borderRadius ?? 0.08));
        renderRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, rad);
        if (fillCol && fillCol !== "transparent") {
          ctx.fillStyle = fillCol;
          ctx.fill();
        }
        if (strokeCol && strokeW > 0) {
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = strokeW;
          ctx.stroke();
        }
      } else if (layer.kind === "circle") {
        ctx.beginPath();
        ctx.ellipse(0, 0, bw / 2, bh / 2, 0, 0, Math.PI * 2);
        if (fillCol && fillCol !== "transparent") {
          ctx.fillStyle = fillCol;
          ctx.fill();
        }
        if (strokeCol && strokeW > 0) {
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = strokeW;
          ctx.stroke();
        }
      } else if (layer.kind === "line") {
        ctx.fillStyle = fillCol && fillCol !== "transparent" ? fillCol : accent;
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      } else if (layer.kind === "badge") {
        const rad = Math.min(bw, bh) * Math.max(0, Math.min(0.5, layer.borderRadius ?? 0.14));
        renderRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, rad);
        ctx.fillStyle = fillCol && fillCol !== "transparent" ? fillCol : accent;
        ctx.fill();
        if (strokeCol && strokeW > 0) {
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = strokeW;
          ctx.stroke();
        }
        const fontPx = Math.max(12, Math.round((layer.fontSize ?? 0.026) * w));
        ctx.font = `${layer.fontWeight || "800"} ${fontPx}px ${displayFont}`;
        ctx.fillStyle = layer.textColor || "#090A0D";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText((layer.text || "ETIQUETA").toUpperCase(), 0, 1, bw * 0.9);
      } else if (layer.kind === "text") {
        if (fillCol && fillCol !== "transparent") {
          const rad = Math.min(bw, bh) * Math.max(0, Math.min(0.5, layer.borderRadius ?? 0.08));
          renderRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, rad);
          ctx.fillStyle = fillCol;
          ctx.fill();
        }
        if (strokeCol && strokeW > 0) {
          const rad = Math.min(bw, bh) * Math.max(0, Math.min(0.5, layer.borderRadius ?? 0.08));
          renderRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, rad);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = strokeW;
          ctx.stroke();
        }
        const fontPx = Math.max(12, Math.round((layer.fontSize ?? 0.042) * w));
        ctx.font = `${layer.fontWeight || "700"} ${fontPx}px ${displayFont}`;
        ctx.fillStyle = layer.textColor || textInk;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lines = wrapTextLines(ctx, layer.text || "Texto libre", Math.max(20, bw * 0.92));
        const lh = fontPx * 1.2;
        const startY = -((lines.length - 1) * lh) / 2;
        lines.forEach((line, li) => {
          ctx.fillText(line, 0, startY + li * lh);
        });
      } else if (layer.kind === "image") {
        const asset = layer.mediaId ? mediaMap.get(layer.mediaId) : undefined;
        const rad = Math.min(bw, bh) * Math.max(0, Math.min(0.5, layer.borderRadius ?? 0.04));
        if (asset?.bitmap) {
          const img = asset.bitmap;
          const sc = Math.min(bw / Math.max(1, img.width), bh / Math.max(1, img.height));
          const dw = img.width * sc;
          const dh = img.height * sc;
          ctx.save();
          renderRoundedRect(ctx, -dw / 2, -dh / 2, dw, dh, rad);
          ctx.clip();
          ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
          if (strokeCol && strokeW > 0) {
            renderRoundedRect(ctx, -dw / 2, -dh / 2, dw, dh, rad);
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = strokeW;
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = "rgba(15,23,42,0.45)";
          renderRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, rad);
          ctx.fill();
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = accent;
          ctx.lineWidth = Math.max(1.5, w * 0.002);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = textInk;
          ctx.font = `600 ${Math.round(w * 0.02)}px "JetBrains Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("IMAGEN / STICKER", 0, 0);
        }
      }

      // Editor-only selection gizmo (never drawn during exports where selectedLayerId is omitted)
      if (options.selectedLayerId && options.selectedLayerId === layer.id) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#38BDF8";
        ctx.lineWidth = Math.max(2, w * 0.0022);
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
        ctx.setLineDash([]);

        const hs = Math.max(11, Math.round(w * 0.015));
        const corners: [number, number][] = [
          [-bw / 2, -bh / 2],
          [bw / 2, -bh / 2],
          [-bw / 2, bh / 2],
          [bw / 2, bh / 2],
        ];
        corners.forEach(([hx, hy], ci) => {
          ctx.fillStyle = ci === 3 ? "#38BDF8" : "#FFFFFF";
          ctx.strokeStyle = "#090A0D";
          ctx.lineWidth = Math.max(1.5, w * 0.0018);
          ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
          ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
        });
      }

      ctx.restore();
    });
  }

  // Video burned-in subtitle overlay
  if (options.subtitlesText && options.subtitlesText.trim()) {
    const subPx = Math.round(w * 0.032);
    ctx.font = `600 ${subPx}px "DM Sans", sans-serif`;
    const subLines = wrapTextLines(ctx, options.subtitlesText.trim(), w * 0.82);
    const lineH = subPx * 1.28;
    const blockH = subLines.length * lineH + w * 0.026;
    const subY =
      options.subtitleStyle === "centered"
        ? h * 0.52 - blockH / 2
        : h * 0.83 - blockH;

    if (options.subtitleStyle !== "minimal") {
      ctx.fillStyle = "rgba(9, 10, 13, 0.84)";
      const boxW = Math.min(
        w * 0.88,
        Math.max(...subLines.map((l) => ctx.measureText(l).width)) + w * 0.06
      );
      renderRoundedRect(
        ctx,
        w / 2 - boxW / 2,
        subY,
        boxW,
        blockH,
        Math.round(w * 0.008)
      );
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFFFFF";
    subLines.forEach((line, idx) => {
      if (options.subtitleStyle === "minimal") {
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 10;
      }
      ctx.fillText(line, w / 2, subY + w * 0.013 + idx * lineH);
      ctx.shadowBlur = 0;
    });
  }

  drawOverlays(ctx, w, h, options, formatId);
  ctx.restore();
}

export function getVideoTimeline(slides: SlideItem[]) {
  let cursor = 0;
  return slides.map((s) => {
    const dur = Math.max(0.5, Number(s.durationSec) || 3);
    const start = cursor;
    cursor += dur;
    return { slide: s, start, end: cursor, duration: dur };
  });
}

let cachedFadeCanvas: HTMLCanvasElement | null = null;

export function renderVideoFrame(
  canvas: HTMLCanvasElement,
  project: PubliForgeProject,
  timeSec: number,
  mediaMap: Map<string, MediaAsset>,
  options: {
    showSafeZones?: boolean;
    bgVideoEl?: HTMLVideoElement | null;
  } = {}
) {
  const timeline = getVideoTimeline(project.graphic.slides);
  if (timeline.length === 0) return;

  const total = timeline[timeline.length - 1].end;
  const t = Math.max(0, Math.min(total - 0.001, timeSec));
  const idx = Math.max(
    0,
    timeline.findIndex((seg) => t >= seg.start && t < seg.end)
  );
  const seg = timeline[idx];
  const progress = Math.max(0, Math.min(1, (t - seg.start) / seg.duration));
  const subText = project.video.burnSubtitles
    ? seg.slide.subtitle || seg.slide.headline
    : "";

  // Smoothstep crossfade into next scene during final 0.45s without allocating per-frame canvases
  const fadeDur = 0.45;
  const timeLeft = seg.end - t;
  const nextSeg = timeline[idx + 1];

  renderGraphicSlide(
    canvas,
    project,
    seg.slide,
    mediaMap,
    {
      showSafeZones: options.showSafeZones,
      motionProgress: progress,
      subtitlesText: subText,
      subtitleStyle: project.video.subtitleStyle,
      bgVideoEl: options.bgVideoEl,
    },
    project.video.format
  );

  if (seg.slide.transition === "fade" && nextSeg && timeLeft < fadeDur) {
    const u = Math.max(0, Math.min(1, 1 - timeLeft / fadeDur));
    const nextAlpha = u * u * (3 - 2 * u);
    if (!cachedFadeCanvas) cachedFadeCanvas = document.createElement("canvas");
    if (
      cachedFadeCanvas.width !== canvas.width ||
      cachedFadeCanvas.height !== canvas.height
    ) {
      cachedFadeCanvas.width = canvas.width;
      cachedFadeCanvas.height = canvas.height;
    }
    renderGraphicSlide(
      cachedFadeCanvas,
      project,
      nextSeg.slide,
      mediaMap,
      {
        motionProgress: 0,
        subtitlesText: project.video.burnSubtitles
          ? nextSeg.slide.subtitle || nextSeg.slide.headline
          : "",
        subtitleStyle: project.video.subtitleStyle,
        bgVideoEl: options.bgVideoEl,
      },
      project.video.format
    );
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.save();
      ctx.globalAlpha = nextAlpha;
      ctx.drawImage(cachedFadeCanvas, 0, 0);
      ctx.restore();
    }
  }
}

function getFilterCss(filter: WebtoonFilterId): string {
  switch (filter) {
    case "bw-contrast":
      return "grayscale(100%) contrast(132%) brightness(102%)";
    case "manga-ink":
      return "grayscale(100%) contrast(175%) brightness(106%)";
    case "horror-ink":
      return "grayscale(100%) contrast(215%) brightness(88%)";
    case "noir-cold":
      return "saturate(42%) contrast(118%) brightness(94%)";
    case "sepia-editorial":
      return "sepia(42%) contrast(112%) brightness(98%)";
    case "calico-cyber":
      return "contrast(124%) saturate(132%) brightness(98%)";
    case "comic-vibrant":
      return "contrast(118%) saturate(148%) brightness(104%)";
    case "linea-clara":
      return "contrast(110%) saturate(92%) brightness(103%)";
    default:
      return "none";
  }
}

function resolveBubbleColors(bubble: WebtoonBubble) {
  switch (bubble.theme) {
    case "dark":
      return {
        bg: "#111318",
        border: "rgba(255,255,255,0.28)",
        text: "#F4F4F5",
      };
    case "translucent":
      return {
        bg: "rgba(17, 19, 24, 0.80)",
        border: "rgba(255,255,255,0.28)",
        text: "#F4F4F5",
      };
    case "comic-yellow":
      return {
        bg: "#F6DF6D",
        border: "#18181B",
        text: "#111318",
      };
    case "cyber-cyan":
      return {
        bg: "#091724",
        border: "#38BDF8",
        text: "#E0F2FE",
      };
    case "light":
    default:
      return {
        bg: "#FAF9F6",
        border: "#18181B",
        text: "#111318",
      };
  }
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bubble: WebtoonBubble,
  selected: boolean
) {
  const maxW = w * bubble.widthRatio;
  const padX = 20;
  const padY = 14;
  const fontSize = bubble.fontSize || 22;
  const colors = resolveBubbleColors(bubble);

  ctx.save();
  if (bubble.type === "sfx") {
    const cx = w * bubble.x;
    const cy = h * bubble.y;
    ctx.translate(cx, cy);
    if (bubble.rotation) {
      ctx.rotate((bubble.rotation * Math.PI) / 180);
    }
    ctx.font = `800 ${Math.round(fontSize * 1.28)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.strokeStyle = bubble.theme === "cyber-cyan" ? "#082F49" : "#090A0D";
    ctx.strokeText(bubble.text.toUpperCase(), 0, 0);
    ctx.fillStyle =
      bubble.theme === "cyber-cyan"
        ? "#38BDF8"
        : bubble.theme === "comic-yellow"
        ? "#FACC15"
        : bubble.theme === "light"
        ? "#F4F4F5"
        : "#E4E4E7";
    ctx.fillText(bubble.text.toUpperCase(), 0, 0);

    if (selected) {
      const tw = ctx.measureText(bubble.text.toUpperCase()).width;
      ctx.strokeStyle = "#4C7CF3";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(-tw / 2 - 12, -fontSize * 0.9, tw + 24, fontSize * 1.8);
    }
    ctx.restore();
    return;
  }

  const isNarration = bubble.type === "narration";
  const isElectronic = bubble.type === "electronic";
  const isShout = bubble.type === "shout";
  const isWhisper = bubble.type === "whisper";

  ctx.font = isElectronic
    ? `600 ${Math.round(fontSize * 0.92)}px "JetBrains Mono", monospace`
    : isNarration
    ? `500 ${fontSize}px "Playfair Display", Georgia, serif`
    : isShout
    ? `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`
    : `600 ${fontSize}px "DM Sans", sans-serif`;

  const displayText =
    bubble.speaker && (bubble.type === "dialogue" || isElectronic)
      ? `${bubble.speaker.toUpperCase()}: ${bubble.text}`
      : bubble.text;

  const lines = wrapTextLines(ctx, displayText, maxW - padX * 2);
  const lineH = fontSize * 1.32;
  const longest = Math.max(80, ...lines.map((l) => ctx.measureText(l).width));
  const boxW = Math.min(maxW, longest + padX * 2);
  const boxH = lines.length * lineH + padY * 2;
  const bx = Math.max(16, Math.min(w - boxW - 16, w * bubble.x - boxW / 2));
  const by = Math.max(16, Math.min(h - boxH - 16, h * bubble.y - boxH / 2));

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.42)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = colors.bg;
  ctx.strokeStyle = selected ? "#4C7CF3" : colors.border;
  ctx.lineWidth = selected ? 2.5 : isNarration ? 1.5 : isShout ? 2.6 : 2;

  if (isShout) {
    // Jagged comic action burst polygon
    const cx = bx + boxW / 2;
    const cy = by + boxH / 2;
    const rx = boxW * 0.56;
    const ry = boxH * 0.62;
    const spikes = 16;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * Math.PI * 2;
      const mult = i % 2 === 0 ? 1.14 : 0.92;
      const px = cx + Math.cos(ang) * rx * mult;
      const py = cy + Math.sin(ang) * ry * mult;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.stroke();
  } else if (isElectronic) {
    // Beveled cyber / Calico HUD frame
    const cut = 12;
    ctx.beginPath();
    ctx.moveTo(bx + cut, by);
    ctx.lineTo(bx + boxW - cut, by);
    ctx.lineTo(bx + boxW, by + cut);
    ctx.lineTo(bx + boxW, by + boxH - cut);
    ctx.lineTo(bx + boxW - cut, by + boxH);
    ctx.lineTo(bx + cut, by + boxH);
    ctx.lineTo(bx, by + boxH - cut);
    ctx.lineTo(bx, by + cut);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.stroke();

    // Inner HUD corner accent bar
    ctx.fillStyle = colors.border;
    ctx.fillRect(bx + cut, by + 3, 28, 3);
    ctx.fillStyle = colors.bg;
  } else {
    const radius = isNarration ? 4 : bubble.type === "thought" ? 26 : 16;
    renderRoundedRect(ctx, bx, by, boxW, boxH, radius);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    if (bubble.type === "thought" || isWhisper) {
      ctx.setLineDash([6, 5]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Tail pointer
  if (bubble.tail !== "none" && !isNarration && !isShout) {
    const isBottom = bubble.tail.startsWith("bottom");
    const isRight = bubble.tail.endsWith("right");
    const anchorX = bx + (isRight ? boxW * 0.72 : boxW * 0.28);
    const anchorY = isBottom ? by + boxH - 1 : by + 1;
    const tipX = anchorX + (isRight ? 18 : -18);
    const tipY = isBottom ? anchorY + 22 : anchorY - 22;

    if (bubble.type === "thought") {
      ctx.fillStyle = colors.bg;
      ctx.strokeStyle = selected ? "#4C7CF3" : colors.border;
      for (const [step, rad] of [
        [0.35, 6],
        [0.75, 4],
      ] as const) {
        ctx.beginPath();
        ctx.arc(
          anchorX + (tipX - anchorX) * step,
          anchorY + (tipY - anchorY) * step,
          rad,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(anchorX - 9, anchorY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(anchorX + 9, anchorY);
      ctx.closePath();
      ctx.fillStyle = colors.bg;
      ctx.fill();
      ctx.strokeStyle = selected ? "#4C7CF3" : colors.border;
      ctx.stroke();
    }
  }

  ctx.fillStyle = colors.text;
  ctx.textAlign = isNarration ? "left" : "center";
  ctx.textBaseline = "top";
  const tx = isNarration ? bx + padX : bx + boxW / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, tx, by + padY + idx * lineH);
  });

  ctx.restore();
}

interface FramePolyRegion {
  points: [number, number][]; // normalized 0..1 inside frame box
}

function getPanelRegions(layout: WebtoonPanel["panelLayout"]): FramePolyRegion[] {
  switch (layout) {
    case "two-horizontal":
      return [
        { points: [[0, 0], [1, 0], [1, 0.485], [0, 0.485]] },
        { points: [[0, 0.515], [1, 0.515], [1, 1], [0, 1]] },
      ];
    case "two-vertical":
      return [
        { points: [[0, 0], [0.485, 0], [0.485, 1], [0, 1]] },
        { points: [[0.515, 0], [1, 0], [1, 1], [0.515, 1]] },
      ];
    case "three-strip":
      return [
        { points: [[0, 0], [1, 0], [1, 0.315], [0, 0.315]] },
        { points: [[0, 0.342], [1, 0.342], [1, 0.658], [0, 0.658]] },
        { points: [[0, 0.685], [1, 0.685], [1, 1], [0, 1]] },
      ];
    case "manga-l":
      return [
        { points: [[0, 0], [1, 0], [1, 0.55], [0, 0.55]] },
        { points: [[0, 0.58], [0.44, 0.58], [0.44, 1], [0, 1]] },
        { points: [[0.47, 0.58], [1, 0.58], [1, 1], [0.47, 1]] },
      ];
    case "calico-split":
      return [
        { points: [[0, 0], [0.58, 0], [0.38, 1], [0, 1]] },
        { points: [[0.61, 0], [1, 0], [1, 1], [0.41, 1]] },
      ];
    case "four-grid":
      return [
        { points: [[0, 0], [0.485, 0], [0.485, 0.485], [0, 0.485]] },
        { points: [[0.515, 0], [1, 0], [1, 0.485], [0.515, 0.485]] },
        { points: [[0, 0.515], [0.485, 0.515], [0.485, 1], [0, 1]] },
        { points: [[0.515, 0.515], [1, 0.515], [1, 1], [0.515, 1]] },
      ];
    case "splash":
    case "single":
    default:
      return [{ points: [[0, 0], [1, 0], [1, 1], [0, 1]] }];
  }
}

function drawComicMoodArt(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  mood: NonNullable<WebtoonPanel["comicMood"]>,
  slotIdx: number,
  isLightPaper: boolean
) {
  const g = ctx.createLinearGradient(bx, by, bx, by + bh);
  if (mood === "cyber") {
    g.addColorStop(0, "#050A14");
    g.addColorStop(0.55, slotIdx % 2 === 0 ? "#0D1A30" : "#141D36");
    g.addColorStop(1, "#04070D");
  } else if (mood === "duel") {
    g.addColorStop(0, slotIdx % 2 === 0 ? "#2D120F" : "#111A2E");
    g.addColorStop(0.6, "#141016");
    g.addColorStop(1, "#08090C");
  } else if (mood === "cosmos") {
    g.addColorStop(0, "#03050F");
    g.addColorStop(0.55, "#0B1633");
    g.addColorStop(1, "#162547");
  } else if (mood === "fantasy") {
    g.addColorStop(0, isLightPaper ? "#F2E9DA" : "#161B33");
    g.addColorStop(0.55, isLightPaper ? "#DDD3BC" : "#2D2347");
    g.addColorStop(1, isLightPaper ? "#C4B89B" : "#141A24");
  } else if (mood === "horror") {
    g.addColorStop(0, "#070709");
    g.addColorStop(0.6, "#140A0D");
    g.addColorStop(1, "#040406");
  } else if (mood === "comedy") {
    g.addColorStop(0, isLightPaper ? "#FFF8DB" : "#1E293B");
    g.addColorStop(0.6, isLightPaper ? "#FDE68A" : "#334155");
    g.addColorStop(1, isLightPaper ? "#FCD34D" : "#0F172A");
  } else if (mood === "interior") {
    g.addColorStop(0, isLightPaper ? "#E6DEC8" : "#181A22");
    g.addColorStop(1, isLightPaper ? "#BFB298" : "#08090C");
  } else {
    g.addColorStop(0, isLightPaper ? "#ECE5D5" : "#151D2E");
    g.addColorStop(0.65, isLightPaper ? "#D8CEB8" : "#1C2436");
    g.addColorStop(1, isLightPaper ? "#C2B69E" : "#090B10");
  }
  ctx.fillStyle = g;
  ctx.fillRect(bx, by, bw, bh);

  ctx.save();
  if (mood === "cyber") {
    // Horizon neon atmospheric bloom + megastructure skyline + perspective grid
    const horizon = by + bh * 0.62;
    const horGlow = ctx.createRadialGradient(bx + bw * 0.5, horizon, 6, bx + bw * 0.5, horizon, bw * 0.55);
    horGlow.addColorStop(0, "rgba(56, 189, 248, 0.34)");
    horGlow.addColorStop(0.5, "rgba(56, 189, 248, 0.08)");
    horGlow.addColorStop(1, "transparent");
    ctx.fillStyle = horGlow;
    ctx.fillRect(bx, by, bw, bh);

    // Distant megatowers
    ctx.fillStyle = "rgba(8, 15, 28, 0.9)";
    for (let i = 0; i < 8; i++) {
      const tw = bw / 8;
      const th = bh * (0.2 + ((i * 29 + slotIdx * 11) % 28) * 0.01);
      ctx.fillRect(bx + i * tw, horizon - th, tw + 1, th);
      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      ctx.fillRect(bx + i * tw + tw * 0.25, horizon - th + 8, 2, th * 0.6);
      ctx.fillStyle = "rgba(8, 15, 28, 0.9)";
    }

    // Perspective cyber grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
    ctx.lineWidth = 1.4;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2 + i * bw * 0.075, horizon);
      ctx.lineTo(bx + bw / 2 + i * bw * 0.36, by + bh);
      ctx.stroke();
    }
    for (let r = 1; r <= 4; r++) {
      const yRow = horizon + Math.pow(r / 4, 1.7) * (bh * 0.38);
      ctx.beginPath();
      ctx.moveTo(bx, yRow);
      ctx.lineTo(bx + bw, yRow);
      ctx.stroke();
    }
  } else if (mood === "duel") {
    // Dramatic rim-lit clash aura + diagonal energy arc
    const cx = bx + bw * 0.5;
    const cy = by + bh * 0.48;
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(bw, bh) * 0.58);
    glow.addColorStop(0, "rgba(245, 158, 11, 0.42)");
    glow.addColorStop(0.5, "rgba(225, 29, 72, 0.16)");
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(bx, by, bw, bh);

    // Dynamic slash shockwave arc
    ctx.strokeStyle = "rgba(253, 224, 71, 0.48)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(bw, bh) * 0.36, -0.7, 1.2);
    ctx.stroke();

    // Distant jagged rocks
    ctx.fillStyle = "#08090C";
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw * 0.18, by + bh * 0.68);
    ctx.lineTo(bx + bw * 0.34, by + bh * 0.85);
    ctx.lineTo(bx + bw * 0.72, by + bh * 0.72);
    ctx.lineTo(bx + bw, by + bh * 0.88);
    ctx.lineTo(bx + bw, by + bh);
    ctx.closePath();
    ctx.fill();
  } else if (mood === "cosmos") {
    // Nebula cloud glow + varied stars + ringed gas giant
    const neb = ctx.createRadialGradient(bx + bw * 0.35, by + bh * 0.4, 8, bx + bw * 0.4, by + bh * 0.45, bw * 0.65);
    neb.addColorStop(0, "rgba(96, 165, 250, 0.24)");
    neb.addColorStop(0.55, "rgba(167, 139, 250, 0.12)");
    neb.addColorStop(1, "transparent");
    ctx.fillStyle = neb;
    ctx.fillRect(bx, by, bw, bh);

    for (let i = 0; i < 42; i++) {
      const sx = bx + ((i * 73 + slotIdx * 31) % 98) * 0.01 * bw;
      const sy = by + ((i * 47 + slotIdx * 19) % 92) * 0.01 * bh;
      const sz = i % 5 === 0 ? 2.4 : 1.3;
      ctx.fillStyle = i % 6 === 0 ? "rgba(186, 230, 253, 0.9)" : "rgba(248, 250, 252, 0.72)";
      ctx.fillRect(sx, sy, sz, sz);
    }
    const px = bx + bw * 0.68;
    const py = by + bh * 0.36;
    const pr = Math.min(bw, bh) * 0.16;
    const pGrad = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.1, px, py, pr);
    pGrad.addColorStop(0, "#64748B");
    pGrad.addColorStop(0.65, "#1E293B");
    pGrad.addColorStop(1, "#090D16");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(203, 213, 225, 0.6)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.9, pr * 0.42, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mood === "interior") {
    // Warm overhead lamp cone + Noir Venetian window light shafts
    const lamp = ctx.createLinearGradient(bx + bw * 0.5, by, bx + bw * 0.5, by + bh);
    lamp.addColorStop(0, isLightPaper ? "rgba(180,140,80,0.22)" : "rgba(251, 191, 36, 0.16)");
    lamp.addColorStop(1, "transparent");
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.42, by);
    ctx.lineTo(bx + bw * 0.58, by);
    ctx.lineTo(bx + bw * 0.85, by + bh);
    ctx.lineTo(bx + bw * 0.15, by + bh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isLightPaper ? "rgba(20,20,19,0.11)" : "rgba(248,250,252,0.08)";
    for (let i = 0; i < 6; i++) {
      const y0 = by + bh * (0.1 + i * 0.14);
      ctx.beginPath();
      ctx.moveTo(bx, y0);
      ctx.lineTo(bx + bw, y0 + bh * 0.08);
      ctx.lineTo(bx + bw, y0 + bh * 0.12);
      ctx.lineTo(bx, y0 + bh * 0.04);
      ctx.closePath();
      ctx.fill();
    }
  } else if (mood === "fantasy") {
    // Mystical aurora + twin castle/mountain spires + floating runes
    const aura = ctx.createRadialGradient(bx + bw * 0.5, by + bh * 0.35, 10, bx + bw * 0.5, by + bh * 0.4, bw * 0.6);
    aura.addColorStop(0, "rgba(250, 204, 21, 0.25)");
    aura.addColorStop(0.5, "rgba(168, 85, 247, 0.15)");
    aura.addColorStop(1, "transparent");
    ctx.fillStyle = aura;
    ctx.fillRect(bx, by, bw, bh);

    ctx.fillStyle = isLightPaper ? "rgba(40,35,30,0.22)" : "rgba(11, 13, 24, 0.88)";
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw * 0.2, by + bh * 0.55);
    ctx.lineTo(bx + bw * 0.35, by + bh * 0.72);
    ctx.lineTo(bx + bw * 0.5, by + bh * 0.34);
    ctx.lineTo(bx + bw * 0.65, by + bh * 0.72);
    ctx.lineTo(bx + bw * 0.82, by + bh * 0.5);
    ctx.lineTo(bx + bw, by + bh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(253, 224, 71, 0.7)";
    for (let i = 0; i < 12; i++) {
      const rx = bx + ((i * 59 + slotIdx * 17) % 90) * 0.01 * bw + bw * 0.05;
      const ry = by + ((i * 41 + slotIdx * 23) % 70) * 0.01 * bh + bh * 0.1;
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mood === "horror") {
    // Eerie vignette + twisted dead branches + eerie fog streaks
    const bloodGlow = ctx.createRadialGradient(bx + bw * 0.5, by + bh * 0.3, 6, bx + bw * 0.5, by + bh * 0.4, bw * 0.55);
    bloodGlow.addColorStop(0, "rgba(220, 38, 38, 0.22)");
    bloodGlow.addColorStop(1, "transparent");
    ctx.fillStyle = bloodGlow;
    ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      const yLine = by + ((i * 31 + slotIdx * 11) % 90) * 0.01 * bh;
      ctx.beginPath();
      ctx.moveTo(bx, yLine);
      ctx.lineTo(bx + bw, yLine + (i % 2 === 0 ? 14 : -14));
      ctx.stroke();
    }
    ctx.fillStyle = "#030304";
    for (let i = 0; i < 5; i++) {
      const tx = bx + bw * (0.12 + i * 0.2);
      ctx.fillRect(tx, by + bh * 0.45, 5, bh * 0.55);
    }
  } else if (mood === "comedy") {
    // Sunburst comic stripes + joyful pop dots
    const cx = bx + bw * 0.5;
    const cy = by + bh * 0.48;
    ctx.fillStyle = isLightPaper ? "rgba(245, 158, 11, 0.16)" : "rgba(56, 189, 248, 0.12)";
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = a0 + 0.14;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * bw, cy + Math.sin(a0) * bw);
      ctx.lineTo(cx + Math.cos(a1) * bw, cy + Math.sin(a1) * bw);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Urban moonlit skyline + layered depth buildings + lit windows
    const moonX = bx + bw * 0.22;
    const moonY = by + bh * 0.24;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, bw * 0.28);
    moonGlow.addColorStop(0, isLightPaper ? "rgba(255,255,255,0.65)" : "rgba(226, 232, 240, 0.28)");
    moonGlow.addColorStop(1, "transparent");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(bx, by, bw, bh);

    // Far skyline silhouette
    ctx.fillStyle = isLightPaper ? "rgba(45,42,36,0.14)" : "rgba(15, 23, 42, 0.72)";
    for (let i = 0; i < 11; i++) {
      const tw = bw / 11;
      const th = bh * (0.34 + ((i * 23 + slotIdx * 17) % 35) * 0.01);
      ctx.fillRect(bx + i * tw, by + bh - th, tw + 1, th);
    }

    // Near architectural skyline with lit windows
    ctx.fillStyle = isLightPaper ? "rgba(25,24,22,0.26)" : "rgba(9, 11, 16, 0.92)";
    const bars = 8;
    const barW = bw / bars;
    for (let i = 0; i < bars; i++) {
      const hFactor = 0.24 + ((i * 37 + slotIdx * 13) % 42) * 0.01;
      const bHeight = bh * hFactor;
      const rx = bx + i * barW;
      const ry = by + bh - bHeight;
      ctx.fillRect(rx, ry, barW + 1, bHeight);

      ctx.fillStyle = isLightPaper
        ? "rgba(255,255,255,0.52)"
        : "rgba(234, 179, 8, 0.42)";
      for (let wy = ry + 12; wy < by + bh - 14; wy += 16) {
        if ((i + Math.round(wy)) % 2 === 0) {
          ctx.fillRect(rx + barW * 0.24, wy, barW * 0.16, 7);
        }
        if ((i * 3 + Math.round(wy)) % 3 === 0) {
          ctx.fillRect(rx + barW * 0.56, wy, barW * 0.16, 7);
        }
      }
      ctx.fillStyle = isLightPaper ? "rgba(25,24,22,0.26)" : "rgba(9, 11, 16, 0.92)";
    }
  }
  ctx.restore();
}

function drawScreentoneOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tone: NonNullable<WebtoonPanel["screentone"]>,
  isLightPaper: boolean
) {
  if (tone === "none") return;
  ctx.save();
  ctx.fillStyle = isLightPaper ? "rgba(18,18,18,0.16)" : "rgba(248,250,252,0.12)";
  ctx.strokeStyle = isLightPaper ? "rgba(18,18,18,0.16)" : "rgba(248,250,252,0.11)";

  if (tone === "halftone") {
    const step = 12;
    for (let py = y + 4; py < y + h; py += step) {
      const rowShift = ((Math.floor(py / step) % 2) * step) / 2;
      for (let px = x + rowShift; px < x + w; px += step) {
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (tone === "lines" || tone === "crosshatch") {
    ctx.lineWidth = 1;
    const step = 10;
    ctx.beginPath();
    for (let d = -h; d < w + h; d += step) {
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d - h, y + h);
      if (tone === "crosshatch") {
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d + h, y + h);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpeedLinesOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: NonNullable<WebtoonPanel["speedLines"]>,
  isLightPaper: boolean
) {
  if (mode === "none") return;
  ctx.save();
  ctx.strokeStyle = isLightPaper
    ? "rgba(15, 15, 15, 0.24)"
    : "rgba(248, 250, 252, 0.22)";

  if (mode === "radial") {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const outer = Math.hypot(w, h) * 0.6;
    const count = 44;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const inner = Math.min(w, h) * (0.26 + (i % 3) * 0.05);
      ctx.lineWidth = (i % 4) + 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
      ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
      ctx.stroke();
    }
  } else if (mode === "horizontal") {
    for (let i = 0; i < 24; i++) {
      const ly = y + ((i + 0.5) / 24) * h;
      const startX = x + ((i * 53) % 45) * 0.01 * w;
      const len = w * (0.22 + ((i * 19) % 35) * 0.01);
      ctx.lineWidth = (i % 3) + 1;
      ctx.beginPath();
      ctx.moveTo(startX, ly);
      ctx.lineTo(Math.min(x + w, startX + len), ly);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWebtoonActor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  actor: WebtoonActor,
  selected: boolean,
  timeSec = 0,
  animProgress = 1
) {
  const baseH = h * 0.42 * (actor.scale || 1);
  let ax = w * actor.x;
  let ay = h * actor.y;
  let extraScale = 1;

  if (actor.anim === "bob") {
    ay += Math.sin(timeSec * 5.2) * 5;
  } else if (actor.anim === "shake") {
    ax += Math.sin(timeSec * 36) * 3.5;
    ay += Math.cos(timeSec * 29) * 2;
  } else if (actor.anim === "slide-left") {
    const t = Math.min(1, animProgress * 2.2);
    const ease = t * (2 - t);
    ax -= (1 - ease) * w * 0.25;
  } else if (actor.anim === "slide-right") {
    const t = Math.min(1, animProgress * 2.2);
    const ease = t * (2 - t);
    ax += (1 - ease) * w * 0.25;
  } else if (actor.anim === "zoom") {
    extraScale = 0.88 + Math.min(1, animProgress * 1.4) * 0.14;
  }

  const s = (baseH / 160) * extraScale;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.scale(actor.flipX ? -s : s, s);

  const primary = actor.primaryColor || "#1E293B";
  const accent = actor.accentColor || "#38BDF8";
  const skin = actor.skinColor || "#E5C1A1";
  const isSil = actor.archetype === "silhouette";

  // Contact shadow
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 75, 36, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dynamic cape / coat tail for hero-visor or detective
  if (actor.archetype === "hero-visor" || actor.archetype === "detective") {
    ctx.fillStyle = actor.archetype === "hero-visor" ? accent : primary;
    ctx.strokeStyle = "#090A0D";
    ctx.lineWidth = 3.2;
    const wave = Math.sin(timeSec * 4.5) * 4;
    ctx.beginPath();
    ctx.moveTo(-20, -24);
    ctx.quadraticCurveTo(-40, 12, -36 + wave, 60);
    ctx.lineTo(-14, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Tapered legs & boots
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#090A0D";
  ctx.lineWidth = 3.6;

  const drawLeg = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.fillStyle = isSil ? "#090A0D" : "#131722";
    ctx.beginPath();
    ctx.moveTo(x1 - 7, y1);
    ctx.lineTo(x1 + 7, y1);
    ctx.lineTo(x2 + 5.5, y2);
    ctx.lineTo(x2 - 5.5, y2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Boot cuff
    ctx.fillStyle = "#0B0D12";
    ctx.beginPath();
    ctx.roundRect(x2 - 8, y2 - 8, 18, 11, 3);
    ctx.fill();
    ctx.stroke();
  };

  if (actor.pose === "action") {
    drawLeg(-10, 22, -25, 70);
    drawLeg(11, 22, 26, 70);
  } else if (actor.pose === "fall") {
    ctx.rotate(-0.28);
    drawLeg(-10, 20, -22, 64);
    drawLeg(10, 20, 24, 56);
  } else if (actor.pose === "sit") {
    ctx.fillStyle = "#131722";
    ctx.beginPath();
    ctx.roundRect(-20, 22, 42, 16, 6);
    ctx.fill();
    ctx.stroke();
    drawLeg(12, 34, 14, 70);
  } else {
    drawLeg(-10, 22, -12, 70);
    drawLeg(10, 22, 12, 70);
  }

  // Torso / Jacket with comic cel-shading shadow & belt
  ctx.fillStyle = isSil ? "#090A0D" : primary;
  ctx.strokeStyle = "#090A0D";
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-25, -28);
  ctx.lineTo(25, -28);
  ctx.lineTo(18, 25);
  ctx.lineTo(-18, 25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!isSil) {
    // Cel-shading shadow wedge on right torso
    ctx.fillStyle = "rgba(0,0,0,0.26)";
    ctx.beginPath();
    ctx.moveTo(4, -27);
    ctx.lineTo(24, -27);
    ctx.lineTo(17, 24);
    ctx.lineTo(2, 24);
    ctx.closePath();
    ctx.fill();

    // Rim specular highlight on left shoulder
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-21, -24);
    ctx.lineTo(-16, 16);
    ctx.stroke();
  }

  // Chest detail / tie / core
  ctx.fillStyle = accent;
  if (actor.archetype === "executive" || actor.archetype === "detective") {
    ctx.beginPath();
    ctx.moveTo(-5, -26);
    ctx.lineTo(5, -26);
    ctx.lineTo(3, 14);
    ctx.lineTo(0, 20);
    ctx.lineTo(-3, 14);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(-15, -18, 30, 6);
    ctx.fillRect(-3.5, -26, 7, 42);
  }

  // Belt & metallic buckle
  ctx.fillStyle = "#0B0D12";
  ctx.fillRect(-18, 17, 36, 7);
  ctx.fillStyle = accent;
  ctx.fillRect(-5, 17, 10, 7);

  // Coat lapels
  if (actor.archetype === "detective" || actor.archetype === "hero-visor") {
    ctx.fillStyle = isSil ? "#090A0D" : primary;
    ctx.strokeStyle = "#090A0D";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -28);
    ctx.lineTo(-33, -40);
    ctx.lineTo(-13, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, -28);
    ctx.lineTo(33, -40);
    ctx.lineTo(13, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Articulated tapered arms
  const drawArm = (sx: number, sy: number, ex: number, ey: number, showHand = true) => {
    ctx.strokeStyle = "#090A0D";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = isSil ? "#090A0D" : primary;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    if (showHand) {
      ctx.fillStyle = isSil ? "#090A0D" : skin;
      ctx.strokeStyle = "#090A0D";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  if (actor.pose === "point") {
    drawArm(-24, -22, -31, 14);
    drawArm(22, -22, 62, -19);
  } else if (actor.pose === "crossed") {
    ctx.fillStyle = isSil ? "#090A0D" : primary;
    ctx.strokeStyle = "#090A0D";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-27, -13, 54, 14, 6);
    ctx.fill();
    ctx.stroke();
  } else if (actor.pose === "action") {
    drawArm(-23, -22, -40, 2);
    drawArm(23, -22, 42, -38);
  } else {
    drawArm(-24, -22, -29, 14);
    drawArm(24, -22, 29, 14);
  }

  // Neck + Jawline Head with subtle cel shadow
  ctx.fillStyle = isSil ? "#090A0D" : skin;
  ctx.strokeStyle = "#090A0D";
  ctx.lineWidth = 3.4;
  ctx.fillRect(-6, -36, 12, 10);

  const headFill = isSil
    ? "#090A0D"
    : actor.archetype === "cyborg"
    ? "#CBD5E1"
    : skin;
  ctx.fillStyle = headFill;
  ctx.beginPath();
  ctx.arc(0, -54, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!isSil) {
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.beginPath();
    ctx.arc(0, -54, 22, -Math.PI * 0.2, Math.PI * 0.55);
    ctx.fill();
  }

  // Helmet / Hat / Hair
  if (actor.archetype === "hero-visor") {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, -58, 25, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(24, -45);
    ctx.lineTo(-24, -45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Visor slit + bright specular flare
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(-19, -60, 38, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-13, -57, 14, 3);
  } else if (actor.archetype === "detective") {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.roundRect(-33, -75, 66, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-21, -74);
    ctx.lineTo(-14, -93);
    ctx.lineTo(14, -93);
    ctx.lineTo(21, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (!isSil) {
    ctx.fillStyle = "#18181B";
    ctx.beginPath();
    ctx.arc(0, -61, 24.5, Math.PI, Math.PI * 2);
    ctx.lineTo(23, -55);
    ctx.lineTo(10, -67);
    ctx.lineTo(-2, -57);
    ctx.lineTo(-14, -67);
    ctx.lineTo(-24, -55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Expressive Eyes & Mouth
  if (actor.archetype !== "hero-visor" && !isSil) {
    if (actor.expression === "visor-glow") {
      ctx.fillStyle = accent;
      ctx.fillRect(-15, -59, 11, 6);
      ctx.fillRect(4, -59, 11, 6);
    } else if (actor.expression === "shocked") {
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-9, -56, 5.2, 0, Math.PI * 2);
      ctx.arc(9, -56, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#090A0D";
      ctx.beginPath();
      ctx.arc(-9, -56, 2.2, 0, Math.PI * 2);
      ctx.arc(9, -56, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -40, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sclera + pupil + highlight glint
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.ellipse(-8.5, -56, 4.5, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(8.5, -56, 4.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090A0D";
      ctx.beginPath();
      ctx.arc(-8, -56, 2.5, 0, Math.PI * 2);
      ctx.arc(8, -56, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(-9.2, -57.5, 1.4, 1.4);
      ctx.fillRect(6.8, -57.5, 1.4, 1.4);

      ctx.strokeStyle = "#090A0D";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (actor.expression === "angry") {
        ctx.moveTo(-14, -63);
        ctx.lineTo(-4, -59);
        ctx.moveTo(14, -63);
        ctx.lineTo(4, -59);
      } else {
        ctx.moveTo(-13, -62);
        ctx.lineTo(-4, -62);
        ctx.moveTo(4, -62);
        ctx.lineTo(13, -62);
      }
      ctx.stroke();

      ctx.beginPath();
      if (actor.expression === "smirk") {
        ctx.moveTo(-6, -42);
        ctx.quadraticCurveTo(3, -38, 10, -44);
      } else if (actor.expression === "angry") {
        ctx.moveTo(-8, -39);
        ctx.lineTo(8, -42);
      } else {
        ctx.moveTo(-6, -41);
        ctx.lineTo(6, -41);
      }
      ctx.stroke();
    }
  }

  if (selected) {
    ctx.strokeStyle = "#4C7CF3";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(-42, -96, 84, 178);
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function renderWebtoonPanel(
  canvas: HTMLCanvasElement,
  episode: WebtoonEpisode,
  panel: WebtoonPanel,
  mediaMap: Map<string, MediaAsset>,
  selectedBubbleId?: string | null,
  animOptions?: {
    timeSec?: number;
    animProgress?: number;
    selectedActorId?: string | null;
  }
) {
  const w = episode.width || 720;
  const h = Math.round(w * (panel.heightRatio || 1.1));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const tSec = animOptions?.timeSec ?? 0;
  const prog = animOptions?.animProgress ?? 1;

  ctx.fillStyle = episode.backdropColor || "#090A0D";
  ctx.fillRect(0, 0, w, h);

  if (panel.frameStyle === "spacer") {
    for (const b of panel.bubbles) {
      drawBubble(ctx, w, h, b, b.id === selectedBubbleId);
    }
    return;
  }

  const isSplash = panel.panelLayout === "splash";
  const pad =
    panel.frameStyle === "full-bleed" || isSplash
      ? 0
      : panel.frameStyle === "cinema-219"
      ? 24
      : 20;
  const frameX = pad;
  const frameY = panel.frameStyle === "cinema-219" && !isSplash ? h * 0.14 : pad;
  const frameW = w - pad * 2;
  const frameH =
    panel.frameStyle === "cinema-219" && !isSplash ? h * 0.72 : h - pad * 2;

  const isLightPaper = episode.backdropColor.toLowerCase().startsWith("#f");
  const regions = getPanelRegions(panel.panelLayout);
  const episodeFilter = getFilterCss(episode.filter);

  const camMotion = panel.cameraMotion || "static";
  const camScale = camMotion === "zoom-in" ? 1 + prog * 0.08 : 1;
  const camOffsetX =
    camMotion === "pan-left"
      ? (0.5 - prog) * 0.05
      : camMotion === "pan-right"
      ? (prog - 0.5) * 0.05
      : 0;

  regions.forEach((reg, idx) => {
    const absPts = reg.points.map(
      ([nx, ny]) => [frameX + nx * frameW, frameY + ny * frameH] as [number, number]
    );
    const xs = absPts.map((p) => p[0]);
    const ys = absPts.map((p) => p[1]);
    const rx = Math.min(...xs);
    const ry = Math.min(...ys);
    const rw = Math.max(...xs) - rx;
    const rh = Math.max(...ys) - ry;

    ctx.save();
    ctx.beginPath();
    absPts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.clip();

    const slotAssetId = panel.subMediaIds?.[idx] || panel.mediaId;
    const media = slotAssetId ? mediaMap.get(slotAssetId) : undefined;

    if (media?.bitmap) {
      const sw = media.bitmap.width;
      const sh = media.bitmap.height;
      const baseScale = Math.max(rw / sw, rh / sh);
      const zoom = (panel.grade.scale || 1) * camScale;
      const dw = sw * baseScale * zoom;
      const dh = sh * baseScale * zoom;
      const cx = rx + rw / 2 + (panel.grade.offsetX + camOffsetX) * rw * 0.5;
      const cy = ry + rh / 2 + panel.grade.offsetY * rh * 0.5;

      ctx.filter = `${
        episodeFilter === "none" ? "" : episodeFilter + " "
      }brightness(${panel.grade.brightness}%) contrast(${
        panel.grade.contrast
      }%) saturate(${panel.grade.saturation}%)`;
      ctx.drawImage(media.bitmap, cx - dw / 2, cy - dh / 2, dw, dh);
      ctx.filter = "none";
    } else {
      drawComicMoodArt(
        ctx,
        rx,
        ry,
        rw,
        rh,
        panel.comicMood && panel.comicMood !== "none" ? panel.comicMood : "urban",
        idx,
        isLightPaper
      );
    }

    if (panel.screentone && panel.screentone !== "none") {
      drawScreentoneOverlay(ctx, rx, ry, rw, rh, panel.screentone, isLightPaper);
    }
    if (panel.speedLines && panel.speedLines !== "none") {
      drawSpeedLinesOverlay(ctx, rx, ry, rw, rh, panel.speedLines, isLightPaper);
    }

    ctx.restore();

    if (panel.frameStyle !== "full-bleed") {
      ctx.save();
      ctx.strokeStyle = isLightPaper ? "#141413" : "#E4E4E7";
      ctx.lineWidth = panel.frameStyle === "ink-brush" ? 4.2 : 2.2;
      ctx.beginPath();
      absPts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();

      if (panel.frameStyle === "double-border" && regions.length === 1) {
        ctx.lineWidth = 1;
        ctx.strokeRect(frameX + 6, frameY + 6, frameW - 12, frameH - 12);
      } else if (panel.frameStyle === "ink-brush") {
        ctx.strokeStyle = isLightPaper
          ? "rgba(20,20,19,0.55)"
          : "rgba(228,228,231,0.45)";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(rx + 3, ry + 3, rw - 6, rh - 6);
      }
      ctx.restore();
    }
  });

  if (episode.paperGrain && episode.paperGrain > 0.01) {
    drawFilmGrain(ctx, w, h, episode.paperGrain);
  }

  // Draw articulated Flash/Calico vector actors
  if (panel.actors && panel.actors.length > 0) {
    for (const actor of panel.actors) {
      drawWebtoonActor(
        ctx,
        w,
        h,
        actor,
        actor.id === animOptions?.selectedActorId,
        tSec,
        prog
      );
    }
  }

  for (let i = 0; i < panel.bubbles.length; i++) {
    const b = panel.bubbles[i];
    // During playback animation, stagger bubbles sequentially
    if (animOptions?.animProgress !== undefined && animOptions.animProgress < 1) {
      const threshold = (i / Math.max(1, panel.bubbles.length)) * 0.55;
      if (animOptions.animProgress < threshold) continue;
    }
    drawBubble(ctx, w, h, b, b.id === selectedBubbleId);
  }
}
