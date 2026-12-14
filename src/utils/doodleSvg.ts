import { DoodleStroke } from '../types/yello';

export const DOODLE_VIEWBOX_W = 300;
export const DOODLE_VIEWBOX_H = 220;

export function pointsToSvgPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${(p.y + 0.1).toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

/**
 * Generates a standalone SVG XML document string from doodle strokes so the
 * native Android Home Screen Widget (SvgWidget) renders the exact same vector drawing.
 */
export function buildDoodleSvgMarkup(
  strokes: DoodleStroke[],
  backgroundColor = 'transparent'
): string {
  const paths = strokes
    .map((stroke) => {
      const d = pointsToSvgPath(stroke.points);
      if (!d) return '';
      const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(stroke.color) ? stroke.color : '#26211A';
      const safeWidth = Number.isFinite(stroke.width) ? Math.max(1, Math.min(20, stroke.width)) : 4;
      return `<path d="${d}" stroke="${safeColor}" stroke-width="${safeWidth}" stroke-linecap="round" stroke-linejoin="round" fill="none" />`;
    })
    .filter(Boolean)
    .join('');

  const bgRect =
    backgroundColor && backgroundColor !== 'transparent'
      ? `<rect width="${DOODLE_VIEWBOX_W}" height="${DOODLE_VIEWBOX_H}" rx="14" fill="${backgroundColor}" />`
      : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${DOODLE_VIEWBOX_W}" height="${DOODLE_VIEWBOX_H}" viewBox="0 0 ${DOODLE_VIEWBOX_W} ${DOODLE_VIEWBOX_H}" fill="none">${bgRect}${paths}</svg>`;
}
