// Where to put the tour's tooltip so it sits beside the highlighted element and stays fully on screen.

export interface Box { top: number; left: number; width: number; height: number }
export type Side = "right" | "bottom" | "left" | "top";

const OPPOSITE: Record<Side, Side> = { right: "left", left: "right", bottom: "top", top: "bottom" };

/**
 * @param target the highlighted element's box, or null to center the card
 * @param card   the tooltip's size
 * @returns the card's top-left corner
 */
export function placeCard(target: Box | null, card: { w: number; h: number }, preferred: Side = "bottom", vw: number, vh: number, gap = 16, margin = 12) {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  if (!target) return { top: Math.max(margin, (vh - card.h) / 2), left: Math.max(margin, (vw - card.w) / 2), side: "center" as const };

  const at = (side: Side) => {
    switch (side) {
      case "right": return { left: target.left + target.width + gap, top: target.top + target.height / 2 - card.h / 2 };
      case "left": return { left: target.left - gap - card.w, top: target.top + target.height / 2 - card.h / 2 };
      case "bottom": return { left: target.left + target.width / 2 - card.w / 2, top: target.top + target.height + gap };
      default: return { left: target.left + target.width / 2 - card.w / 2, top: target.top - gap - card.h };
    }
  };
  const fits = (p: { left: number; top: number }, side: Side) => {
    // Along the side it opens toward the card must fit whole; across, it may be nudged back on screen.
    if (side === "right" || side === "left") return p.left >= margin && p.left + card.w <= vw - margin;
    return p.top >= margin && p.top + card.h <= vh - margin;
  };

  const order = [preferred, OPPOSITE[preferred], "bottom", "top", "right", "left"].filter((s, i, a) => a.indexOf(s) === i) as Side[];
  const side = order.find((s) => fits(at(s), s)) ?? preferred;
  const p = at(side);
  return { top: clamp(p.top, margin, Math.max(margin, vh - card.h - margin)), left: clamp(p.left, margin, Math.max(margin, vw - card.w - margin)), side };
}
