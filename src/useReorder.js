import { useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

// Reihenfolge per Ziehen ändern (Übungen eines Trainingstags, auch in der Handy-Vorschau).
// - Nur der Griff startet das Ziehen. Er hat touch-action: none, der Rest der Zeile scrollt ganz normal.
//   So zieht man beim Wischen durch die Liste nie aus Versehen eine Übung mit.
// - Maus, Stift und Finger laufen über Pointer Events. Erst ab 4 px Bewegung gilt es als Ziehen,
//   ein Tippen auf den Griff verschiebt also nichts.
// - Am Rand des Bildschirms (oder des scrollenden Containers) scrollt die Seite mit.
// - Tastatur: Griff fokussieren, Pfeil hoch/runter.
// Die Zeilen werden während des Ziehens nur per transform verschoben (kein React-Render pro Bewegung),
// beim Loslassen kommt genau ein onMove(von, nach).

const START_PX = 4;
const EDGE = 64;

function scrollParent(el) {
  for (let p = el?.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p).overflowY;
    if ((s === "auto" || s === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

// mode "swap": nur Ziel und gezogene Zeile tauschen die Plätze (Wochentage), die anderen bleiben stehen.
export function useReorder({ onMove, announce, mode = "insert" }) {
  const listRef = useRef(null);
  const drag = useRef(null);
  const cb = useRef({ onMove, announce });
  useLayoutEffect(() => { cb.current = { onMove, announce }; });
  const swap = mode === "swap";

  const rows = () => (listRef.current ? [...listRef.current.children].filter((n) => n.tagName === "LI") : []);

  const clear = (animate) => {
    for (const r of rows()) {
      r.style.transition = animate ? "" : "none";
      r.style.transform = "";
      r.classList.remove("is-dragging", "is-shifting", "is-target");
    }
    listRef.current?.classList.remove("is-sorting");
    document.documentElement.classList.remove("ub-sorting");
  };

  const scrollTop = (d) => (d.sc ? d.sc.scrollTop : window.scrollY);

  const layout = () => {
    const d = drag.current;
    if (!d?.started) return;
    const { rects, from } = d;
    // Bildschirm-Pixel -> CSS-Pixel (die Handy-Vorschau ist skaliert)
    let dy = d.y - d.y0 + (scrollTop(d) - d.s0) * d.k;
    const minDy = rects[0].top - rects[from].top;
    const maxDy = rects[rects.length - 1].bottom - rects[from].bottom;
    dy = Math.max(minDy, Math.min(maxDy, dy));
    const mid = (r) => r.top + r.height / 2;
    const c = mid(rects[from]) + dy;
    let to = from;
    for (let j = from + 1; j < rects.length; j++) if (c > mid(rects[j])) to = j;
    for (let j = from - 1; j >= 0; j--) if (c < mid(rects[j])) to = j;
    const shift = (rects[from].height + d.gap) / d.k;
    d.rows.forEach((r, j) => {
      if (j === from) { r.style.transform = `translate3d(0, ${dy / d.k}px, 0)`; return; }
      if (swap) {
        r.style.transform = j === to && to !== from ? `translate3d(0, ${(rects[from].top - rects[to].top) / d.k}px, 0)` : "";
        r.classList.toggle("is-target", j === to && to !== from);
        return;
      }
      const s = to > from && j > from && j <= to ? -shift : to < from && j >= to && j < from ? shift : 0;
      r.style.transform = s ? `translate3d(0, ${s}px, 0)` : "";
    });
    d.dy = dy;
    d.to = to;
  };

  const tick = () => {
    const d = drag.current;
    if (!d?.started) return;
    const box = d.sc ? d.sc.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    const top = box.top + (d.sc ? EDGE / 2 : EDGE + 40); // oben liegt die feste Kopfzeile
    const bottom = box.bottom - EDGE;
    let v = 0;
    if (d.y < top) v = -Math.min(18, (top - d.y) / 3);
    else if (d.y > bottom) v = Math.min(18, (d.y - bottom) / 3);
    if (v) {
      if (d.sc) d.sc.scrollTop += v; else window.scrollBy(0, v);
      layout();
    }
    d.raf = requestAnimationFrame(tick);
  };

  const end = (commit) => {
    const d = drag.current;
    drag.current = null;
    window.removeEventListener("pointermove", d.move);
    window.removeEventListener("pointerup", d.up);
    window.removeEventListener("pointercancel", d.cancel);
    cancelAnimationFrame(d.raf);
    if (!d.started) return;
    const { from, to, rects } = d;
    if (!commit || to === from) {
      // zurückgleiten lassen
      for (const r of d.rows) { r.style.transition = ""; r.classList.add("is-shifting"); r.style.transform = ""; }
      d.rows[from].classList.remove("is-dragging");
      setTimeout(() => clear(true), 220);
      listRef.current?.classList.remove("is-sorting");
      document.documentElement.classList.remove("ub-sorting");
      return;
    }
    // Abstand zwischen der losgelassenen Position und dem neuen Platz -> sanft einrasten
    const offset = swap ? rects[to].top - rects[from].top : to > from ? rects[to].bottom - rects[from].bottom : rects[to].top - rects[from].top;
    const rest = (d.dy - offset) / d.k;
    clear(false);
    flushSync(() => cb.current.onMove(from, to));
    const row = rows()[to];
    if (row) {
      row.style.transform = `translate3d(0, ${rest}px, 0)`;
      row.classList.add("is-dropping");
      void row.offsetHeight;
      row.style.transition = "";
      row.style.transform = "";
      setTimeout(() => row.classList.remove("is-dropping"), 260);
    }
    requestAnimationFrame(() => { for (const r of rows()) if (r !== row) r.style.transition = ""; });
    cb.current.announce?.(from, to);
  };

  const onPointerDown = (i) => (e) => {
    if (drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    const list = rows();
    if (list.length < 2) return;
    e.preventDefault();
    e.currentTarget.focus?.({ preventScroll: true });
    const rects = list.map((r) => r.getBoundingClientRect());
    const sc = scrollParent(listRef.current);
    const d = {
      from: i, to: i, rows: list, rects, sc, y: e.clientY, y0: e.clientY, dy: 0, started: false,
      gap: rects[1].top - rects[0].bottom,
      k: list[i].offsetHeight ? rects[i].height / list[i].offsetHeight : 1,
    };
    d.s0 = scrollTop(d);
    d.move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      d.y = ev.clientY;
      if (!d.started) {
        if (Math.abs(d.y - d.y0) < START_PX) return;
        d.started = true;
        list.forEach((r, j) => { r.style.transition = j === i ? "none" : ""; r.classList.add(j === i ? "is-dragging" : "is-shifting"); });
        listRef.current.classList.add("is-sorting");
        document.documentElement.classList.add("ub-sorting");
        navigator.vibrate?.(8);
        d.raf = requestAnimationFrame(tick);
      }
      ev.preventDefault();
      layout();
    };
    d.up = (ev) => { if (ev.pointerId === e.pointerId) end(true); };
    d.cancel = (ev) => { if (ev.pointerId === e.pointerId) end(false); };
    window.addEventListener("pointermove", d.move, { passive: false });
    window.addEventListener("pointerup", d.up);
    window.addEventListener("pointercancel", d.cancel);
    drag.current = d;
  };

  const onKeyDown = (i, n) => (e) => {
    const dir = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!dir || drag.current) return;
    e.preventDefault();
    const to = i + dir;
    if (to < 0 || to >= n) return;
    flushSync(() => cb.current.onMove(i, to));
    rows()[to]?.querySelector("[data-reorder-handle]")?.focus();
    cb.current.announce?.(i, to);
  };

  // Liste verschwindet mitten im Ziehen (Tag gewechselt): aufräumen
  useEffect(() => () => { if (drag.current) end(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleProps = (i, n) => ({
    "data-reorder-handle": "",
    onPointerDown: onPointerDown(i),
    onKeyDown: onKeyDown(i, n),
    onClick: (e) => e.stopPropagation(),
  });

  return { listRef, handleProps };
}

// Liste neu anordnen: Element von Platz `from` nach `to`
export const moveItem = (xs, from, to) => {
  const ys = [...xs];
  const [m] = ys.splice(from, 1);
  ys.splice(to, 0, m);
  return ys;
};

// Aufgeklappte Zeile wandert mit
export const followIndex = (open, from, to) => {
  if (open === null || open === undefined) return open;
  if (open === from) return to;
  if (from < open && open <= to) return open - 1;
  if (to <= open && open < from) return open + 1;
  return open;
};
