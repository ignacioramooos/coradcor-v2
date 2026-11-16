import { useEffect, useId, useState } from "react";
import { Award, Check, Download, FileCode2, FileBadge2 } from "lucide-react";
import { toast } from "sonner";
import {
  buildOpenBadgeCredential,
  computeListenerTier,
  type ListenerTierInfo,
} from "@/lib/listener-tiers";

export interface CertificateGeneratorProps {
  userId: string;
  defaultName?: string;
  score: number;
  maxPoints: number;
  certifiedAt?: string | null;
  compact?: boolean;
  tierTitle?: string;
  specializations?: string[];
  serviceHours?: number;
  tierInfo?: ListenerTierInfo;
}

const CITATION_LINES = [
  "has successfully completed the nine-stage Cor ad Cor Active Listening Formation —",
  "covering Active Listening, Affective Reflection, Labeling Emotions, Open Questions,",
  "Empathy, Lived Experience, Identifying Strengths, Chat Protocol, and the Live Empathy Simulation.",
] as const;

const SEAL_TEXT = "COR AD COR · CERTIFIED LISTENER · ●";

/**
 * Generates a deterministic verification code from a user identifier.
 */
export function generateCertificateCode(userId: string): string {
  return `CAC-${(userId || "LISTENER")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 8)
    .toUpperCase()
    .padEnd(8, "0")}`;
}

/**
 * Formats an ISO timestamp in English (e.g., "November 16, 2026"),
 * falling back to the current date when null or invalid.
 */
export function formatCertificateDate(isoOrNull?: string | null): string {
  const fallback = new Date();
  let date = fallback;

  if (isoOrNull && isoOrNull.trim()) {
    const parsed = new Date(isoOrNull);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    }
  }

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Escapes XML special characters for safe SVG embedding.
 */
export function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Builds a complete, self-contained 1600×1130 vector SVG certificate.
 */
export function buildCertificateSvg(params: {
  recipientName: string;
  score: number;
  maxPoints: number;
  certifiedDate: string;
  certificateCode: string;
  tierLabel?: string;
}): string {
  const safeName = escapeXml(params.recipientName.trim() || "Certified Listener");
  const safeDate = escapeXml(params.certifiedDate);
  const safeCode = escapeXml(params.certificateCode);
  const scoreText = escapeXml(`${params.score} / ${params.maxPoints} pts`);
  const safeTierLine = params.tierLabel ? escapeXml(params.tierLabel) : "";

  const nameLen = params.recipientName.trim().length;
  const nameFontSize = nameLen > 38 ? 42 : nameLen > 28 ? 52 : 64;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1130" viewBox="0 0 1600 1130" role="img" aria-label="Cor ad Cor Certificate of Completion for ${safeName}">
  <defs>
    <radialGradient id="cacParchmentGlow" cx="50%" cy="42%" r="65%">
      <stop offset="0%" stop-color="#FFFDF9" stop-opacity="0.95" />
      <stop offset="65%" stop-color="#FAF7F2" stop-opacity="1" />
      <stop offset="100%" stop-color="#EFE7DA" stop-opacity="1" />
    </radialGradient>
    <linearGradient id="cacForestAccent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#2B4434" stop-opacity="0.06" />
      <stop offset="50%" stop-color="#2B4434" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#2B4434" stop-opacity="0.06" />
    </linearGradient>
    <radialGradient id="cacSealFill" cx="40%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#FDFBF7" />
      <stop offset="100%" stop-color="#EBE3D5" />
    </radialGradient>
    <path id="cacSealArc" d="M 800,859 A 55,55 0 1,1 799.9,859" />
    <style>
      .cac-display { font-family: 'Cormorant Garamond', Georgia, 'Times New Roman', serif; }
      .cac-mono { font-family: 'DM Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    </style>
  </defs>

  <!-- Parchment Background -->
  <rect x="0" y="0" width="1600" height="1130" fill="#FAF7F2" />
  <rect x="0" y="0" width="1600" height="1130" fill="url(#cacParchmentGlow)" />

  <!-- Subtle editorial top and bottom accent bands -->
  <rect x="60" y="60" width="1480" height="6" fill="url(#cacForestAccent)" />
  <rect x="60" y="1064" width="1480" height="6" fill="url(#cacForestAccent)" />

  <!-- Double Forest Green Frame -->
  <rect x="44" y="44" width="1512" height="1042" rx="8" fill="none" stroke="#2B4434" stroke-width="2.5" />
  <rect x="60" y="60" width="1480" height="1010" rx="4" fill="none" stroke="#2B4434" stroke-width="1" stroke-opacity="0.55" />

  <!-- Corner Ornament Ticks -->
  <g stroke="#2B4434" stroke-width="1.5" stroke-opacity="0.7" fill="none">
    <path d="M 76,102 L 76,76 L 102,76" />
    <path d="M 1498,76 L 1524,76 L 1524,102" />
    <path d="M 76,1028 L 76,1054 L 102,1054" />
    <path d="M 1498,1054 L 1524,1054 L 1524,1028" />
  </g>
  <g fill="#2B4434" fill-opacity="0.65">
    <circle cx="84" cy="84" r="2.5" />
    <circle cx="1516" cy="84" r="2.5" />
    <circle cx="84" cy="1046" r="2.5" />
    <circle cx="1516" cy="1046" r="2.5" />
  </g>

  <!-- Official Cor ad Cor Logo Lockup -->
  <g transform="translate(800, 146)">
    <circle cx="-86" cy="-10" r="8.5" fill="#2B4434" />
    <text x="-66" y="0" class="cac-display" font-style="italic" font-weight="500" font-size="38" fill="#1E2E24" text-anchor="start">Cor ad Cor</text>
  </g>
  <text x="800" y="182" class="cac-mono" font-size="12" letter-spacing="4.2" fill="#4E6154" text-anchor="middle">PEER SUPPORT &amp; ACTIVE LISTENING</text>
  <line x1="700" y1="208" x2="900" y2="208" stroke="#2B4434" stroke-width="1" stroke-opacity="0.28" />

  <!-- Certificate Heading -->
  <text x="800" y="294" class="cac-display" font-style="italic" font-weight="500" font-size="68" fill="#1A2920" text-anchor="middle">Certificate of Completion</text>
  <text x="800" y="336" class="cac-mono" font-size="14" letter-spacing="5.5" fill="#2B4434" text-anchor="middle">ACTIVE LISTENING FORMATION</text>

  <!-- Recipient -->
  <text x="800" y="422" class="cac-mono" font-size="13" letter-spacing="4" fill="#54665A" text-anchor="middle">THIS CERTIFIES THAT</text>
  <text x="800" y="504" class="cac-display" font-style="italic" font-weight="600" font-size="${nameFontSize}" fill="#142219" text-anchor="middle">${safeName}</text>
  <line x1="430" y1="530" x2="1170" y2="530" stroke="#2B4434" stroke-width="1.25" stroke-opacity="0.45" />

  <!-- Citation -->
  <text x="800" y="596" class="cac-mono" font-size="16.5" fill="#2E3F34" text-anchor="middle">
    <tspan x="800" dy="0">${escapeXml(CITATION_LINES[0])}</tspan>
    <tspan x="800" dy="32">${escapeXml(CITATION_LINES[1])}</tspan>
    <tspan x="800" dy="32">${escapeXml(CITATION_LINES[2])}</tspan>
  </text>${
    safeTierLine
      ? `\n  <text x="800" y="698" class="cac-mono" font-size="13.5" letter-spacing="2" fill="#2B4434" text-anchor="middle">${safeTierLine}</text>`
      : ""
  }

  <!-- Circular Embossed Seal -->
  <g>
    <circle cx="800" cy="804" r="76" fill="none" stroke="#2B4434" stroke-width="1" stroke-dasharray="3 4" stroke-opacity="0.55" />
    <circle cx="800" cy="804" r="70" fill="url(#cacSealFill)" stroke="#2B4434" stroke-width="1.8" />
    <circle cx="800" cy="804" r="64" fill="none" stroke="#2B4434" stroke-width="0.7" stroke-opacity="0.35" />
    <circle cx="800" cy="804" r="41" fill="#FAF7F2" stroke="#2B4434" stroke-width="1.1" stroke-opacity="0.75" />
    <circle cx="800" cy="804" r="24" fill="none" stroke="#2B4434" stroke-width="0.7" stroke-opacity="0.35" />
    <circle cx="800" cy="804" r="10.5" fill="#2B4434" />
    <text class="cac-mono" font-size="8.8" letter-spacing="2.3" fill="#2B4434">
      <textPath href="#cacSealArc" startOffset="50%" text-anchor="middle">${SEAL_TEXT}</textPath>
    </text>
  </g>

  <!-- Footer Metadata and Signatory -->
  <line x1="140" y1="922" x2="1460" y2="922" stroke="#2B4434" stroke-width="0.8" stroke-opacity="0.2" />

  <g text-anchor="middle">
    <text x="275" y="958" class="cac-mono" font-size="11" letter-spacing="2.8" fill="#5A6C60">DATE ISSUED</text>
    <text x="275" y="990" class="cac-mono" font-size="15.5" fill="#1C2C22">${safeDate}</text>

    <text x="615" y="958" class="cac-mono" font-size="11" letter-spacing="2.8" fill="#5A6C60">CURRICULUM SCORE</text>
    <text x="615" y="990" class="cac-mono" font-size="15.5" fill="#1C2C22">${scoreText}</text>

    <text x="970" y="958" class="cac-mono" font-size="11" letter-spacing="2.8" fill="#5A6C60">VERIFICATION ID</text>
    <text x="970" y="990" class="cac-mono" font-size="15.5" fill="#1C2C22">${safeCode}</text>

    <text x="1315" y="958" class="cac-mono" font-size="11" letter-spacing="2.8" fill="#5A6C60">SIGNATORY</text>
    <text x="1315" y="991" class="cac-display" font-style="italic" font-size="24" fill="#1C2C22">Cor ad Cor Formation Council</text>
    <line x1="1185" y1="1005" x2="1445" y2="1005" stroke="#2B4434" stroke-width="0.8" stroke-opacity="0.4" />
  </g>
</svg>`;
}

/**
 * Builds a rounded rectangle path compatible with all Canvas 2D contexts.
 */
function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draws centered text with explicit character tracking onto Canvas 2D.
 */
function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacing: number
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * letterSpacing;

  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
}

/**
 * Renders the certificate onto a 2400×1700 offscreen canvas and triggers PNG download.
 */
async function renderCertificatePng(params: {
  recipientName: string;
  score: number;
  maxPoints: number;
  certifiedDate: string;
  certificateCode: string;
  tierLabel?: string;
}): Promise<Blob> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fall back to system serif/monospace metrics if fonts API rejects
    }
  }

  const width = 2400;
  const height = 1700;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize canvas context.");
  }

  const serifFamily = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
  const monoFamily = '"DM Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  const displayName = params.recipientName.trim() || "Certified Listener";

  // 1. Parchment background + radial glow
  ctx.fillStyle = "#FAF7F2";
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.42, 80, width / 2, height * 0.42, width * 0.62);
  glow.addColorStop(0, "rgba(255, 253, 249, 0.95)");
  glow.addColorStop(0.65, "rgba(250, 247, 242, 0.95)");
  glow.addColorStop(1, "rgba(239, 231, 218, 1)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle top/bottom accent strips
  const band = ctx.createLinearGradient(90, 0, width - 90, 0);
  band.addColorStop(0, "rgba(43, 68, 52, 0.06)");
  band.addColorStop(0.5, "rgba(43, 68, 52, 0.22)");
  band.addColorStop(1, "rgba(43, 68, 52, 0.06)");
  ctx.fillStyle = band;
  ctx.fillRect(90, 90, width - 180, 9);
  ctx.fillRect(90, height - 99, width - 180, 9);

  // 2. Double forest green frame
  ctx.strokeStyle = "#2B4434";
  ctx.lineWidth = 3.75;
  roundedRectPath(ctx, 66, 66, width - 132, height - 132, 12);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = "rgba(43, 68, 52, 0.55)";
  ctx.lineWidth = 1.5;
  roundedRectPath(ctx, 90, 90, width - 180, height - 180, 6);
  ctx.stroke();
  ctx.restore();

  // Corner ornament ticks & dots
  ctx.save();
  ctx.strokeStyle = "rgba(43, 68, 52, 0.7)";
  ctx.lineWidth = 2.25;
  const cornerLen = 38;
  const inset = 114;
  const corners: [number, number, number, number][] = [
    [inset, inset, 1, 1],
    [width - inset, inset, -1, 1],
    [inset, height - inset, 1, -1],
    [width - inset, height - inset, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * cornerLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * cornerLen, cy);
    ctx.stroke();

    ctx.fillStyle = "rgba(43, 68, 52, 0.65)";
    ctx.beginPath();
    ctx.arc(cx + dx * 12, cy + dy * 12, 3.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Official ● Cor ad Cor logo at top center
  ctx.save();
  ctx.font = `italic 500 57px ${serifFamily}`;
  const logoWord = "Cor ad Cor";
  const logoWordWidth = ctx.measureText(logoWord).width;
  const dotRadius = 13;
  const gap = 20;
  const totalLogoWidth = dotRadius * 2 + gap + logoWordWidth;
  const startX = width / 2 - totalLogoWidth / 2;

  ctx.fillStyle = "#2B4434";
  ctx.beginPath();
  ctx.arc(startX + dotRadius, 206, dotRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1E2E24";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(logoWord, startX + dotRadius * 2 + gap, 222);

  ctx.font = `500 18px ${monoFamily}`;
  ctx.fillStyle = "#4E6154";
  drawTrackedText(ctx, "PEER SUPPORT & ACTIVE LISTENING", width / 2, 274, 6.2);

  ctx.strokeStyle = "rgba(43, 68, 52, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 150, 314);
  ctx.lineTo(width / 2 + 150, 314);
  ctx.stroke();
  ctx.restore();

  // 4. Certificate Heading
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `italic 500 102px ${serifFamily}`;
  ctx.fillStyle = "#1A2920";
  ctx.fillText("Certificate of Completion", width / 2, 442);

  ctx.font = `500 21px ${monoFamily}`;
  ctx.fillStyle = "#2B4434";
  drawTrackedText(ctx, "ACTIVE LISTENING FORMATION", width / 2, 504, 8.2);
  ctx.restore();

  // 5. Recipient
  ctx.save();
  ctx.font = `400 19.5px ${monoFamily}`;
  ctx.fillStyle = "#54665A";
  drawTrackedText(ctx, "THIS CERTIFIES THAT", width / 2, 634, 6);

  const nameLen = displayName.length;
  const nameSize = nameLen > 38 ? 64 : nameLen > 28 ? 78 : 96;
  ctx.font = `italic 600 ${nameSize}px ${serifFamily}`;
  ctx.fillStyle = "#142219";
  ctx.textAlign = "center";
  ctx.fillText(displayName, width / 2, 756, 1600);

  ctx.strokeStyle = "rgba(43, 68, 52, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(645, 796);
  ctx.lineTo(1755, 796);
  ctx.stroke();
  ctx.restore();

  // 6. Citation
  ctx.save();
  ctx.font = `400 24.5px ${monoFamily}`;
  ctx.fillStyle = "#2E3F34";
  ctx.textAlign = "center";
  ctx.fillText(CITATION_LINES[0], width / 2, 896);
  ctx.fillText(CITATION_LINES[1], width / 2, 944);
  ctx.fillText(CITATION_LINES[2], width / 2, 992);
  if (params.tierLabel) {
    ctx.font = `500 20px ${monoFamily}`;
    ctx.fillStyle = "#2B4434";
    ctx.fillText(params.tierLabel, width / 2, 1052);
  }
  ctx.restore();

  // 7. Circular Embossed Seal
  const sealX = width / 2;
  const sealY = 1210;
  ctx.save();

  ctx.setLineDash([4.5, 6]);
  ctx.strokeStyle = "rgba(43, 68, 52, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const sealGrad = ctx.createRadialGradient(sealX - 18, sealY - 22, 12, sealX, sealY, 105);
  sealGrad.addColorStop(0, "#FDFBF7");
  sealGrad.addColorStop(1, "#EBE3D5");
  ctx.fillStyle = sealGrad;
  ctx.strokeStyle = "#2B4434";
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 105, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(43, 68, 52, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#FAF7F2";
  ctx.strokeStyle = "rgba(43, 68, 52, 0.75)";
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 61.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(43, 68, 52, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#2B4434";
  ctx.beginPath();
  ctx.arc(sealX, sealY, 15.75, 0, Math.PI * 2);
  ctx.fill();

  // Circular seal text centered over top arc
  ctx.font = `500 13.5px ${monoFamily}`;
  ctx.fillStyle = "#2B4434";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const textRadius = 81;
  const sealChars = Array.from(SEAL_TEXT);
  const charAdvances = sealChars.map((ch) => ctx.measureText(ch).width + 3.4);
  const totalArcLen = charAdvances.reduce((s, w) => s + w, 0);
  const totalAngle = totalArcLen / textRadius;
  let currentAngle = -Math.PI / 2 - totalAngle / 2;

  for (let i = 0; i < sealChars.length; i++) {
    const stepAngle = charAdvances[i] / textRadius;
    const midAngle = currentAngle + stepAngle / 2;
    ctx.save();
    ctx.translate(
      sealX + Math.cos(midAngle) * textRadius,
      sealY + Math.sin(midAngle) * textRadius
    );
    ctx.rotate(midAngle + Math.PI / 2);
    ctx.fillText(sealChars[i], 0, 0);
    ctx.restore();
    currentAngle += stepAngle;
  }
  ctx.restore();

  // 8. Footer row
  ctx.save();
  ctx.strokeStyle = "rgba(43, 68, 52, 0.2)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(210, 1388);
  ctx.lineTo(width - 210, 1388);
  ctx.stroke();

  const labelY = 1442;
  const valueY = 1490;
  const cols = [
    { x: 412, label: "DATE ISSUED", value: params.certifiedDate, kind: "mono" as const },
    {
      x: 922,
      label: "CURRICULUM SCORE",
      value: `${params.score} / ${params.maxPoints} pts`,
      kind: "mono" as const,
    },
    { x: 1455, label: "VERIFICATION ID", value: params.certificateCode, kind: "mono" as const },
    {
      x: 1972,
      label: "SIGNATORY",
      value: "Cor ad Cor Formation Council",
      kind: "serif" as const,
    },
  ];

  for (const col of cols) {
    ctx.font = `500 16.5px ${monoFamily}`;
    ctx.fillStyle = "#5A6C60";
    drawTrackedText(ctx, col.label, col.x, labelY, 4.2);

    ctx.textAlign = "center";
    ctx.fillStyle = "#1C2C22";
    if (col.kind === "serif") {
      ctx.font = `italic 500 36px ${serifFamily}`;
      ctx.fillText(col.value, col.x, valueY + 2);
      ctx.strokeStyle = "rgba(43, 68, 52, 0.4)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(col.x - 195, valueY + 22);
      ctx.lineTo(col.x + 195, valueY + 22);
      ctx.stroke();
    } else {
      ctx.font = `400 23px ${monoFamily}`;
      ctx.fillText(col.value, col.x, valueY);
    }
  }
  ctx.restore();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not encode certificate PNG."));
      }
    }, "image/png");
  });
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => {
    if (typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(url);
    }
  }, 1000);
}

const CertificateGenerator = ({
  userId,
  defaultName = "",
  score,
  maxPoints,
  certifiedAt,
  compact = false,
  tierTitle,
  specializations = [],
  serviceHours,
  tierInfo: providedTierInfo,
}: CertificateGeneratorProps) => {
  const sealPathId = useId();
  const [recipientName, setRecipientName] = useState(defaultName);
  const [hasEditedName, setHasEditedName] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);

  useEffect(() => {
    if (!hasEditedName) {
      setRecipientName(defaultName);
    }
  }, [defaultName, hasEditedName]);

  const certificateCode = generateCertificateCode(userId);
  const certifiedDate = formatCertificateDate(certifiedAt);
  const displayName = recipientName.trim() || "Certified Listener";
  const resolvedTierInfo =
    providedTierInfo ??
    computeListenerTier({
      sessionsCompleted: 0,
      specializations,
    });
  const effectiveTierTitle = tierTitle || resolvedTierInfo.title;
  const effectiveServiceHours = serviceHours ?? resolvedTierInfo.serviceHours;
  const tierLineForExport = `${effectiveTierTitle} · ${effectiveServiceHours} hrs verified service${
    specializations.length > 0 ? ` · ${specializations.join(", ")}` : ""
  }`;

  const handleDownloadPng = async () => {
    if (downloadingPng) return;
    setDownloadingPng(true);
    try {
      const blob = await renderCertificatePng({
        recipientName: displayName,
        score,
        maxPoints,
        certifiedDate,
        certificateCode,
        tierLabel: tierLineForExport,
      });
      triggerFileDownload(blob, "cor-ad-cor-active-listening-certificate.png");
      toast.success("Certificate PNG downloaded.");
    } catch (err) {
      console.error("Certificate PNG export failed:", err);
      toast.error("Could not generate PNG certificate. Please try SVG export.");
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleDownloadSvg = () => {
    try {
      const svg = buildCertificateSvg({
        recipientName: displayName,
        score,
        maxPoints,
        certifiedDate,
        certificateCode,
        tierLabel: tierLineForExport,
      });
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      triggerFileDownload(blob, "cor-ad-cor-active-listening-certificate.svg");
      toast.success("Certificate SVG downloaded.");
    } catch (err) {
      console.error("Certificate SVG export failed:", err);
      toast.error("Could not generate SVG certificate.");
    }
  };

  const handleDownloadOpenBadge = () => {
    try {
      const credential = buildOpenBadgeCredential({
        userId,
        recipientName: displayName,
        score,
        maxPoints,
        certifiedAt,
        certificateCode,
        tierInfo: {
          ...resolvedTierInfo,
          title: effectiveTierTitle,
          serviceHours: effectiveServiceHours,
          specializations,
        },
      });
      const blob = new Blob([JSON.stringify(credential, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      triggerFileDownload(blob, "cor-ad-cor-open-badge.json");
      toast.success("Verifiable Open Badge JSON exported.");
    } catch (err) {
      console.error("Open Badge export failed:", err);
      toast.error("Could not export Open Badge credential.");
    }
  };

  return (
    <section
      aria-label="Official Certificate of Completion"
      className={`w-full ${compact ? "max-w-[720px]" : "max-w-[820px]"} mx-auto`}
    >
      {/* Controls Bar */}
      <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-4 sm:p-5 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1 min-w-0">
          <label
            htmlFor={`cert-name-${sealPathId}`}
            className="block font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-1.5"
          >
            Name on certificate
          </label>
          <input
            id={`cert-name-${sealPathId}`}
            type="text"
            value={recipientName}
            onChange={(e) => {
              setHasEditedName(true);
              setRecipientName(e.target.value);
            }}
            placeholder="Your full name"
            maxLength={64}
            className="w-full rounded-[10px] border border-input bg-background px-3 py-2 font-body text-[13px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloadingPng}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-primary bg-primary text-primary-foreground px-4 py-2 font-body text-[12px] tracking-[0.04em] echo-fade disabled:opacity-50"
          >
            <Download size={14} strokeWidth={1.6} />
            {downloadingPng ? "Preparing PNG…" : "Download PNG"}
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-border/80 bg-background/80 text-foreground px-4 py-2 font-body text-[12px] tracking-[0.04em] hover:border-primary/50 echo-fade"
          >
            <FileCode2 size={14} strokeWidth={1.6} />
            Download SVG
          </button>
          <button
            type="button"
            onClick={handleDownloadOpenBadge}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-primary/35 bg-primary/10 text-primary px-4 py-2 font-body text-[12px] tracking-[0.04em] hover:bg-primary hover:text-primary-foreground echo-fade"
          >
            <FileBadge2 size={14} strokeWidth={1.6} />
            Export Open Badge (.json)
          </button>
        </div>
      </div>

      {/* Live Editorial Certificate Preview */}
      <div
        className="echo-paper relative rounded-[16px] border border-primary/40 shadow-[0_18px_46px_-22px_rgba(43,68,52,0.22)] overflow-hidden"
        style={{ backgroundColor: "#FAF7F2", color: "#1E2E24" }}
      >
        {/* Outer & inner parchment border frame */}
        <div
          className={`relative m-2.5 sm:m-4 rounded-[10px] border border-[#2B4434]/45 ${
            compact ? "px-5 py-6 sm:px-8 sm:py-8" : "px-5 py-8 sm:px-10 sm:py-10"
          }`}
          style={{
            background:
              "radial-gradient(circle at 50% 40%, rgba(255,253,249,0.92) 0%, rgba(250,247,242,0.96) 66%, rgba(239,231,218,0.85) 100%)",
          }}
        >
          {/* Corner ornament ticks */}
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 border-t border-l border-[#2B4434]/60" />
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 h-3.5 w-3.5 border-t border-r border-[#2B4434]/60" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b border-l border-[#2B4434]/60" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b border-r border-[#2B4434]/60" />

          {/* Official Cor ad Cor Logo */}
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 font-display italic text-[24px] sm:text-[28px] text-[#1E2E24]">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-full bg-[#2B4434]"
              />
              <span>Cor ad Cor</span>
            </div>
            <p className="mt-0.5 font-body text-[9px] sm:text-[10px] uppercase tracking-[0.28em] text-[#4E6154]">
              Peer Support &amp; Active Listening
            </p>
            <div className="mt-3 h-px w-28 bg-[#2B4434]/25" />
          </div>

          {/* Heading */}
          <div className="mt-5 sm:mt-6 text-center">
            <h2
              className={`font-display italic leading-[1.08] text-[#1A2920] ${
                compact ? "text-[32px] sm:text-[40px]" : "text-[34px] sm:text-[46px]"
              }`}
            >
              Certificate of Completion
            </h2>
            <p className="mt-1.5 font-body text-[10px] sm:text-[11px] uppercase tracking-[0.28em] text-[#2B4434]">
              Active Listening Formation
            </p>
          </div>

          {/* Recipient */}
          <div className="mt-6 sm:mt-7 text-center">
            <p className="font-body text-[10px] uppercase tracking-[0.24em] text-[#54665A]">
              This certifies that
            </p>
            <p
              className={`mt-2 font-display italic font-semibold leading-tight text-[#142219] break-words ${
                displayName.length > 32
                  ? "text-[26px] sm:text-[34px]"
                  : "text-[32px] sm:text-[44px]"
              }`}
            >
              {displayName}
            </p>
            <div className="mx-auto mt-2.5 h-px w-full max-w-[360px] bg-[#2B4434]/40" />
          </div>

          {/* Citation */}
          <p className="mx-auto mt-5 max-w-[62ch] text-center font-body text-[11px] sm:text-[12px] leading-6 text-[#2E3F34]">
            has successfully completed the nine-stage Cor ad Cor Active Listening Formation — covering Active Listening, Affective Reflection, Labeling Emotions, Open Questions, Empathy, Lived Experience, Identifying Strengths, Chat Protocol, and the Live Empathy Simulation.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-[#2B4434]/35 bg-[#2B4434]/10 px-3 py-0.5 font-body text-[10px] uppercase tracking-[0.16em] text-[#2B4434]">
              {effectiveTierTitle}
            </span>
            <span className="rounded-full border border-[#2B4434]/25 px-3 py-0.5 font-body text-[10px] text-[#4E6154] tabular-nums">
              {effectiveServiceHours} hrs verified service credit
            </span>
            {specializations.map((spec) => (
              <span
                key={spec}
                className="rounded-full border border-[#2B4434]/25 bg-white/60 px-2.5 py-0.5 font-body text-[10px] text-[#2B4434]"
              >
                Track: {spec}
              </span>
            ))}
          </div>

          {/* Circular Embossed Seal */}
          <div className="mt-6 flex justify-center">
            <svg
              width="108"
              height="108"
              viewBox="0 0 160 160"
              role="img"
              aria-label="Cor ad Cor Certified Listener Seal"
            >
              <defs>
                <path
                  id={sealPathId}
                  d="M 80,135 A 55,55 0 1,1 79.9,135"
                />
              </defs>
              <circle
                cx="80"
                cy="80"
                r="75"
                fill="none"
                stroke="#2B4434"
                strokeWidth="1"
                strokeDasharray="3 4"
                strokeOpacity="0.5"
              />
              <circle
                cx="80"
                cy="80"
                r="69"
                fill="#F2ECE0"
                stroke="#2B4434"
                strokeWidth="1.6"
              />
              <circle
                cx="80"
                cy="80"
                r="63"
                fill="none"
                stroke="#2B4434"
                strokeWidth="0.6"
                strokeOpacity="0.35"
              />
              <circle
                cx="80"
                cy="80"
                r="40"
                fill="#FAF7F2"
                stroke="#2B4434"
                strokeWidth="1"
                strokeOpacity="0.7"
              />
              <circle
                cx="80"
                cy="80"
                r="23"
                fill="none"
                stroke="#2B4434"
                strokeWidth="0.7"
                strokeOpacity="0.35"
              />
              <circle cx="80" cy="80" r="10" fill="#2B4434" />
              <text
                fontFamily="'DM Mono', ui-monospace, monospace"
                fontSize="8.8"
                letterSpacing="2.2"
                fill="#2B4434"
              >
                <textPath href={`#${sealPathId}`} startOffset="50%" textAnchor="middle">
                  {SEAL_TEXT}
                </textPath>
              </text>
            </svg>
          </div>

          {/* Footer Metadata Row */}
          <div className="mt-6 pt-4 border-t border-[#2B4434]/20 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div>
              <p className="font-body text-[9px] uppercase tracking-[0.2em] text-[#5A6C60]">
                Date Issued
              </p>
              <p className="mt-1 font-body text-[11px] sm:text-[12px] text-[#1C2C22]">
                {certifiedDate}
              </p>
            </div>
            <div>
              <p className="font-body text-[9px] uppercase tracking-[0.2em] text-[#5A6C60]">
                Curriculum Score
              </p>
              <p className="mt-1 font-body text-[11px] sm:text-[12px] text-[#1C2C22] inline-flex items-center gap-1 justify-center">
                <Award size={12} strokeWidth={1.6} className="text-[#2B4434]" />
                {score} / {maxPoints} pts
              </p>
            </div>
            <div>
              <p className="font-body text-[9px] uppercase tracking-[0.2em] text-[#5A6C60]">
                Verification ID
              </p>
              <p className="mt-1 font-body text-[11px] sm:text-[12px] text-[#1C2C22] inline-flex items-center gap-1 justify-center">
                <Check size={12} strokeWidth={1.6} className="text-[#2B4434]" />
                {certificateCode}
              </p>
            </div>
            <div>
              <p className="font-body text-[9px] uppercase tracking-[0.2em] text-[#5A6C60]">
                Signatory
              </p>
              <p className="mt-0.5 font-display italic text-[17px] sm:text-[19px] text-[#1C2C22] leading-tight">
                Cor ad Cor Formation Council
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export { CertificateGenerator };
export default CertificateGenerator;
