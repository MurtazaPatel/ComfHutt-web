export interface Box { x: number; y: number; w: number; h: number }

const MARGIN = 12;
const GAP = 14;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, Math.max(low, high)));

export const cardWidth = (wanted: number, view: Box): number => Math.min(wanted, view.w - 2 * MARGIN);

/** Where the card goes: under what it points at, else above, else beside it, else at the far end of the screen. */
export function placeCard(target: Box | null, size: { w: number; h: number }, view: Box): Box {
  const w = cardWidth(size.w, view);
  const h = Math.min(size.h, view.h - 2 * MARGIN);
  const left = view.x + MARGIN, right = view.x + view.w - MARGIN - w;
  const top = view.y + MARGIN, bottom = view.y + view.h - MARGIN - h;
  if (!target) return { x: view.x + (view.w - w) / 2, y: view.y + (view.h - h) / 2, w, h };
  const x = clamp(target.x + target.w / 2 - w / 2, left, right);
  const y = clamp(target.y + target.h / 2 - h / 2, top, bottom);
  const under = target.y + target.h + GAP, over = target.y - GAP - h;
  if (under <= bottom) return { x, y: Math.max(under, top), w, h };
  if (over >= top) return { x, y: Math.min(over, bottom), w, h };
  const after = target.x + target.w + GAP, before = target.x - GAP - w;
  if (after <= right) return { x: after, y, w, h };
  if (before >= left) return { x: before, y, w, h };
  return {
    x: target.x + target.w / 2 < view.x + view.w / 2 ? right : left,
    y: target.y + target.h / 2 < view.y + view.h / 2 ? bottom : top,
    w, h,
  };
}

/** Far past any screen, so turning the phone does not change the outer edge. */
const FAR = 9999;
/** Always the same commands, so one box can glide and grow into the next. */
function rounded({ x, y, w, h }: Box, radius: number): string {
  const r = Math.min(radius, w / 2, h / 2), k = r * 0.4477;
  const n = (...values: number[]) => values.map((value) => value.toFixed(1)).join(" ");
  const x2 = x + w, y2 = y + h;
  return `M${n(x + r, y)} L${n(x2 - r, y)} C${n(x2 - k, y, x2, y + k, x2, y + r)} L${n(x2, y2 - r)} C${n(x2, y2 - k, x2 - k, y2, x2 - r, y2)} L${n(x + r, y2)} C${n(x + k, y2, x, y2 - k, x, y2 - r)} L${n(x, y + r)} C${n(x, y + k, x + k, y, x + r, y)}Z`;
}
/** The whole screen with one rounded hole. */
export const holePath = (box: Box, radius: number): string => `path(evenodd, "M0 0H${FAR}V${FAR}H0Z ${rounded(box, radius)}")`;
/** The line around that hole. It is cut the same way, so the browser moves both as one, even while it is busy. */
export function linePath(box: Box, radius: number): string {
  const line = box.w > 0 ? 2.5 : 0;
  const outer = { x: box.x - line, y: box.y - line, w: box.w + 2 * line, h: box.h + 2 * line };
  return `path(evenodd, "${rounded(outer, Math.min(radius, box.h / 2) + line)} ${rounded(box, radius)}")`;
}
