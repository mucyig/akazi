import QRCode from 'qrcode';

const BRAND_GREEN = '#174334';
const MINT_BG = '#DCECE3';
const STROKE_SAGE = '#8FB8A7';
const GOLD_FILL = '#EDB718';
const GOLD_STROKE = '#C4A128';

function isFinderCell(row, col, size) {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= size - 7;
  const inBottomLeft = row >= size - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawSquirclePath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  const k = r * 0.14;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.bezierCurveTo(x, y + k, x + k, y, x + r, y);
  ctx.closePath();
}

function drawHandshakeIllustration(ctx, boxX, boxY, boxSize) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(boxX, boxY, boxSize, boxSize);
  ctx.clip();

  const sx = (p) => boxX + p * boxSize;
  const sy = (p) => boxY + p * boxSize;

  // Mint background
  ctx.fillStyle = MINT_BG;
  ctx.fillRect(boxX, boxY, boxSize, boxSize);

  // Subtle background tie / collar lines for left figure
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- Right figure (Golden Amber) ---
  ctx.fillStyle = GOLD_FILL;
  ctx.strokeStyle = GOLD_STROKE;
  ctx.lineWidth = Math.max(2, boxSize * 0.0045);

  // Right person head
  ctx.beginPath();
  ctx.arc(sx(0.685), sy(0.285), boxSize * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Right person torso + extending arm
  ctx.beginPath();
  ctx.moveTo(sx(0.55), sy(0.45));
  ctx.quadraticCurveTo(sx(0.61), sy(0.375), sx(0.70), sy(0.39));
  ctx.quadraticCurveTo(sx(0.81), sy(0.41), sx(0.89), sy(0.53));
  ctx.lineTo(sx(1.03), sy(0.84));
  ctx.quadraticCurveTo(sx(0.95), sy(0.875), sx(0.82), sy(0.875));
  ctx.quadraticCurveTo(sx(0.75), sy(0.875), sx(0.72), sy(0.81));
  ctx.lineTo(sx(0.655), sy(0.65));
  // Arm curving up to handshake center
  ctx.quadraticCurveTo(sx(0.59), sy(0.66), sx(0.51), sy(0.60));
  ctx.quadraticCurveTo(sx(0.44), sy(0.56), sx(0.47), sy(0.525));
  ctx.quadraticCurveTo(sx(0.52), sy(0.50), sx(0.58), sy(0.545));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // --- Left figure (White suit with sage outline) ---
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = STROKE_SAGE;
  ctx.lineWidth = Math.max(2.5, boxSize * 0.006);

  // Left person head
  ctx.beginPath();
  ctx.arc(sx(0.315), sy(0.285), boxSize * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Left person torso + extending arm (continuous jacket silhouette from bottom-left)
  ctx.beginPath();
  ctx.moveTo(sx(-0.02), sy(0.87));
  ctx.lineTo(sx(0.11), sy(0.51));
  ctx.quadraticCurveTo(sx(0.19), sy(0.39), sx(0.31), sy(0.385));
  ctx.quadraticCurveTo(sx(0.41), sy(0.385), sx(0.48), sy(0.47));
  ctx.lineTo(sx(0.57), sy(0.545));
  ctx.quadraticCurveTo(sx(0.60), sy(0.58), sx(0.54), sy(0.625));
  ctx.quadraticCurveTo(sx(0.48), sy(0.665), sx(0.41), sy(0.615));
  ctx.lineTo(sx(0.34), sy(0.555));
  ctx.lineTo(sx(0.285), sy(0.84));
  ctx.quadraticCurveTo(sx(0.25), sy(0.88), sx(0.12), sy(0.88));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Suit lapel / tie detail on left person
  ctx.strokeStyle = STROKE_SAGE;
  ctx.lineWidth = Math.max(2, boxSize * 0.005);
  ctx.beginPath();
  ctx.moveTo(sx(0.255), sy(0.42));
  ctx.lineTo(sx(0.30), sy(0.55));
  ctx.lineTo(sx(0.355), sy(0.42));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sx(0.305), sy(0.45));
  ctx.lineTo(sx(0.29), sy(0.59));
  ctx.lineTo(sx(0.315), sy(0.625));
  ctx.lineTo(sx(0.33), sy(0.59));
  ctx.lineTo(sx(0.315), sy(0.45));
  ctx.stroke();

  // --- Center Handshake Clasp (interlocking white + gold fingers) ---
  // White palm & thumb
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = STROKE_SAGE;
  ctx.lineWidth = Math.max(2, boxSize * 0.005);
  ctx.beginPath();
  ctx.ellipse(sx(0.52), sy(0.605), boxSize * 0.085, boxSize * 0.055, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gold curled fingers over the clasp
  ctx.fillStyle = GOLD_FILL;
  ctx.strokeStyle = GOLD_STROKE;
  ctx.lineWidth = Math.max(1.8, boxSize * 0.0045);
  const fingers = [
    { x: 0.435, y: 0.635, rx: 0.017, ry: 0.024, a: 0.45 },
    { x: 0.460, y: 0.652, rx: 0.017, ry: 0.024, a: 0.45 },
    { x: 0.486, y: 0.665, rx: 0.017, ry: 0.024, a: 0.45 },
    { x: 0.512, y: 0.672, rx: 0.016, ry: 0.022, a: 0.45 },
  ];
  for (const f of fingers) {
    ctx.beginPath();
    ctx.ellipse(sx(f.x), sy(f.y), boxSize * f.rx, boxSize * f.ry, f.a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Gold wrist/thumb wrapping on top
  ctx.beginPath();
  ctx.ellipse(sx(0.505), sy(0.555), boxSize * 0.052, boxSize * 0.024, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawFinderPattern(ctx, x, y, cell) {
  const outerSize = cell * 7;
  const innerWhiteSize = cell * 5;
  const centerSize = cell * 3;

  // Outer dark green rounded square
  ctx.fillStyle = BRAND_GREEN;
  ctx.beginPath();
  ctx.roundRect(x, y, outerSize, outerSize, cell * 1.15);
  ctx.fill();

  // Crisp white inner square
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(x + cell, y + cell, innerWhiteSize, innerWhiteSize, cell * 0.72);
  ctx.fill();

  // Dark green rounded center square
  ctx.fillStyle = BRAND_GREEN;
  ctx.beginPath();
  ctx.roundRect(x + cell * 2, y + cell * 2, centerSize, centerSize, cell * 0.55);
  ctx.fill();
}

/**
 * Draws the Akazi squircle handshake QR emblem onto a square canvas.
 * Matches the forest-green squircle + mint/white/gold handshake + rounded QR modules.
 */
export function drawJobQrEmblem(canvas, targetUrl, size = 1024) {
  const qr = QRCode.create(targetUrl, { errorCorrectionLevel: 'H' });
  const moduleCount = qr.modules.size;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // 1. Thick dark forest-green squircle outer border
  ctx.fillStyle = BRAND_GREEN;
  drawSquirclePath(ctx, 0, 0, size, size, size * 0.245);
  ctx.fill();

  // 2. Inner square mint area + handshake illustration
  const borderPad = Math.round(size * 0.118);
  const boxSize = size - borderPad * 2;
  drawHandshakeIllustration(ctx, borderPad, borderPad, boxSize);

  // 3. Light mint quiet-zone padding & QR module sizing
  const qrInnerPad = Math.round(boxSize * 0.028);
  const qrSpan = boxSize - qrInnerPad * 2;
  const cell = qrSpan / moduleCount;
  const originX = borderPad + qrInnerPad;
  const originY = borderPad + qrInnerPad;

  // 4. Three finder patterns
  drawFinderPattern(ctx, originX, originY, cell);
  drawFinderPattern(ctx, originX + (moduleCount - 7) * cell, originY, cell);
  drawFinderPattern(ctx, originX, originY + (moduleCount - 7) * cell, cell);

  // 5. Data modules (rounded forest-green dots)
  ctx.fillStyle = BRAND_GREEN;
  const inset = cell * 0.032;
  const dotSize = cell - inset * 2;
  const dotRadius = cell * 0.30;

  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (isFinderCell(row, col, moduleCount)) continue;
      if (!qr.modules.get(row, col)) continue;

      ctx.beginPath();
      ctx.roundRect(
        originX + col * cell + inset,
        originY + row * cell + inset,
        dotSize,
        dotSize,
        dotRadius
      );
      ctx.fill();
    }
  }
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines) {
    if (ctx.measureText(current).width > maxWidth) {
      let trimmed = current;
      while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      lines.push(`${trimmed}…`);
    } else {
      lines.push(current);
    }
  }
  return lines;
}

/**
 * Draws a printable "SCAN ME · APPLY NOW" flyer card featuring the Handshake Squircle QR.
 */
export function drawJobQrFlyer(canvas, { targetUrl, title, companyName, location, isVerified, language = 'en' }) {
  const width = 1080;
  const height = 1380;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Card background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Subtle mint header wash
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, '#EBF5EF');
  grad.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 320);

  // Outer subtle border
  ctx.strokeStyle = '#D4E4DC';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Top "WE ARE HIRING" / "TURASHAKA ABAKOZI" badge
  const hiringLabel = language === 'rw' ? 'TURASHAKA ABAKOZI' : 'WE ARE HIRING';
  ctx.fillStyle = BRAND_GREEN;
  ctx.beginPath();
  ctx.roundRect(width / 2 - 190, 62, 380, 52, 26);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hiringLabel, width / 2, 89);

  // Company name
  ctx.fillStyle = '#2A5C4A';
  ctx.font = '700 30px system-ui, -apple-system, Segoe UI, sans-serif';
  const companyDisplay = isVerified ? `${companyName || 'Akazi Employer'} ✓` : (companyName || 'Akazi Employer');
  ctx.fillText(companyDisplay, width / 2, 155);

  // Job title (wrapped up to 2 lines)
  ctx.fillStyle = '#0B1F17';
  ctx.font = '800 50px system-ui, -apple-system, Segoe UI, sans-serif';
  const titleLines = wrapLines(ctx, title || 'Open Position', width - 140, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, 224 + idx * 58);
  });

  // Location subtitle
  if (location) {
    ctx.fillStyle = '#526A60';
    ctx.font = '500 26px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(location, width / 2, 224 + titleLines.length * 58 + 16);
  }

  // Render exact Handshake Squircle QR onto an offscreen canvas and place centered
  const emblemCanvas = document.createElement('canvas');
  const qrSize = 680;
  drawJobQrEmblem(emblemCanvas, targetUrl, qrSize);
  const qrX = (width - qrSize) / 2;
  const qrY = 390;
  ctx.drawImage(emblemCanvas, qrX, qrY);

  // "SCAN ME · APPLY NOW" pill CTA below the QR
  const ctaText = language === 'rw' ? 'SIKANA HANO · SABA AKAZI' : 'SCAN ME · APPLY NOW';
  const pillW = 620;
  const pillH = 88;
  const pillX = (width - pillW) / 2;
  const pillY = qrY + qrSize + 44;

  ctx.fillStyle = BRAND_GREEN;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 44);
  ctx.fill();

  // Golden accent dot on left & right of CTA text
  ctx.fillStyle = GOLD_FILL;
  ctx.beginPath();
  ctx.arc(pillX + 54, pillY + pillH / 2, 10, 0, Math.PI * 2);
  ctx.arc(pillX + pillW - 54, pillY + pillH / 2, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(ctaText, width / 2, pillY + pillH / 2 + 2);

  // Verification / Trust footer
  ctx.fillStyle = '#4B6359';
  ctx.font = '600 24px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(
    language === 'rw'
      ? 'Fungura kamera ya telefoni yawe usikane iyi kode'
      : 'Point your phone camera to apply securely on',
    width / 2,
    pillY + pillH + 54
  );

  ctx.fillStyle = BRAND_GREEN;
  ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('akazi.rw', width / 2, pillY + pillH + 94);
}
