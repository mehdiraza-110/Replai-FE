import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";

interface Pos { right: number; bottom: number }

const MOVE_THRESHOLD = 4; // px of travel before a press counts as a drag rather than a click
const MARGIN = 8;

function load(key: string): Pos | null {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    if (raw && Number.isFinite(raw.right) && Number.isFinite(raw.bottom)) return raw;
  } catch { /* ignore */ }
  return null;
}

/**
 * Makes a fixed-position floating button draggable. Position is measured from the bottom-right corner
 * (matching the CSS default), clamped to the viewport, and remembered per `storageKey`.
 * A drag does not trigger the button's click.
 */
export function useDraggableFab(storageKey: string) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<Pos | null>(() => load(storageKey));
  const drag = useRef<{ x: number; y: number; right: number; bottom: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const clamp = useCallback((p: Pos): Pos => {
    const el = ref.current;
    const w = el?.offsetWidth ?? 0;
    const h = el?.offsetHeight ?? 0;
    return {
      right: Math.min(Math.max(MARGIN, p.right), Math.max(MARGIN, window.innerWidth - w - MARGIN)),
      bottom: Math.min(Math.max(MARGIN, p.bottom), Math.max(MARGIN, window.innerHeight - h - MARGIN)),
    };
  }, []);

  // Keep a saved position on screen when the window shrinks.
  useEffect(() => {
    if (!pos) return;
    const onResize = () => setPos((p) => (p ? clamp(p) : p));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [pos, clamp]);

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      right: window.innerWidth - rect.right,
      bottom: window.innerHeight - rect.bottom,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < MOVE_THRESHOLD) return;
    d.moved = true;
    setPos(clamp({ right: d.right - dx, bottom: d.bottom - dy }));
  }, [clamp]);

  const onPointerUp = useCallback(() => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    justDragged.current = true;
    setTimeout(() => { justDragged.current = false; }, 0);
    setPos((p) => {
      if (p) { try { localStorage.setItem(storageKey, JSON.stringify(p)); } catch { /* ignore */ } }
      return p;
    });
  }, [storageKey]);

  /** Wrap the button's onClick so the click that ends a drag is ignored. */
  const guardClick = useCallback((fn: () => void) => (e: ReactMouseEvent) => {
    if (justDragged.current) { e.preventDefault(); return; }
    fn();
  }, []);

  const style: CSSProperties = {
    touchAction: "none",
    cursor: "grab",
    ...(pos ? { right: pos.right, bottom: pos.bottom } : null),
  };

  return { ref, style, guardClick, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
}
