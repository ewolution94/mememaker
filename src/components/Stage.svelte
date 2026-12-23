<!--
  The meme itself. The canvas shows it as it will be saved, plus a faint hint in every empty text. A
  finger or the mouse moves what it touches; two fingers size and turn it; the frame's corners do the same
  one at a time. In the drawing tool the pointer draws.
-->
<script lang="ts">
  import RotateCw from '@lucide/svelte/icons/rotate-cw';
  import { frame, isText, layerAt, resizeTo, snapMove, snapTurn, type BoxLayer, type TextLayer } from '../lib/doc.ts';
  import { draw, loadFonts } from '../lib/draw.ts';
  import { ed } from '../lib/editor.svelte.ts';
  import { t } from '../lib/i18n.svelte.ts';
  import { allLoaded, loadPictures, picturesOf } from '../lib/pictures.ts';
  import { say } from '../lib/say.ts';

  let room = $state({ w: 0, h: 0 });
  let holder: HTMLDivElement;
  let stage: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let version = $state(0);
  let guides = $state({ vertical: false, horizontal: false });

  $effect(() => {
    const watch = new ResizeObserver(([e]) => (room = { w: e.contentRect.width, h: e.contentRect.height }));
    watch.observe(holder);
    return () => watch.disconnect();
  });

  const f = $derived(frame(ed.doc));
  /** CSS pixels per unit. */
  const k = $derived(Math.max(0.05, Math.min(room.w / f.w, room.h / f.h, 1.1)));

  // Pictures and lettering first arrive, then the canvas draws again.
  $effect(() => {
    const doc = ed.doc;
    if (allLoaded(doc)) return;
    let stale = false;
    void loadPictures(doc).then((all) => {
      if (stale) return;
      version++;
      if (!all) say(t('say.offline'), { tone: 'bad' });
    });
    return () => (stale = true);
  });
  const fonts = $derived([...new Set(ed.texts.map((l) => l.style.font))].sort().join());
  $effect(() => {
    void loadFonts(fonts.split(',').filter(Boolean) as TextLayer['style']['font'][]).then(() => version++);
  });

  let frameId = 0;
  $effect(() => {
    void version;
    const doc = ed.doc;
    const scale = k * Math.min(devicePixelRatio || 1, 3);
    const names = new Map(ed.texts.map((l, i) => [l.id, t('text.n', { n: i + 1 })]));
    const width = Math.round(f.w * scale), height = Math.round(f.h * scale);
    if (!room.w) return;
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(() => {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      draw(canvas.getContext('2d')!, doc, picturesOf(doc), scale, (l) => names.get(l.id) ?? '');
    });
  });
  $effect(() => () => cancelAnimationFrame(frameId));

  // ---- the pointer ------------------------------------------------------------
  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = stage.getBoundingClientRect();
    return [(e.clientX - r.left) / k + f.x, (e.clientY - r.top) / k + f.y];
  };
  type Point = { x: number; y: number };
  const down = new Map<number, Point>();
  let gesture = 0;
  let moved = false;
  let wasSelected = false;
  let drag: { layer: BoxLayer; x: number; y: number } | null = null;
  let pinch: { layer: BoxLayer; dist: number; angle: number } | null = null;
  let inkId: string | null = null;

  const spread = () => {
    const [a, b] = [...down.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  };

  function press(e: PointerEvent) {
    if (e.button || down.size >= 2) return;
    stage.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    down.set(e.pointerId, { x, y });
    if (ed.tool === 'draw') {
      if (down.size === 1) inkId = ed.startInk(Math.round(x), Math.round(y));
      return;
    }
    if (down.size === 2) {
      // The second finger may land anywhere: it sizes what the first one holds, or what's selected.
      if (ed.box) pinch = { layer: ed.box, ...spread() };
      drag = null;
      gesture++;
      moved = true;
      return;
    }
    moved = false;
    gesture++;
    const hit = layerAt(ed.doc, x, y, (e.pointerType === 'mouse' ? 4 : 12) / k);
    wasSelected = !!hit && hit.id === ed.selected;
    if (hit) ed.hold(hit.id);
    else ed.selected = null;
    if (hit) drag = { layer: hit, x, y };
  }

  /** What a mouse would pick up here. */
  let hover = $state.raw<BoxLayer | null>(null);
  const hovered = $derived(hover && hover.id !== ed.selected && ed.tool !== 'draw' ? ed.doc.layers.find((l): l is BoxLayer => l.id === hover!.id && l.kind !== 'ink') : undefined);

  function move(e: PointerEvent) {
    if (!down.size && e.pointerType === 'mouse') hover = layerAt(ed.doc, ...at(e), 4 / k) ?? null;
    if (!down.has(e.pointerId)) return;
    if (inkId) {
      const list = e.getCoalescedEvents?.() ?? [];
      ed.moveInk(inkId, (list.length ? list : [e]).flatMap((p) => at(p).map((v) => Math.round(v * 2) / 2)));
      return;
    }
    const [x, y] = at(e);
    down.set(e.pointerId, { x, y });
    if (pinch && down.size === 2) {
      const now = spread();
      ed.pinch(pinch.layer, now.dist / Math.max(pinch.dist, 1), snapTurn(pinch.layer.turn + now.angle - pinch.angle), `g${gesture}`);
      return;
    }
    if (!drag) return;
    const dx = x - drag.x, dy = y - drag.y;
    if (!moved && Math.hypot(dx, dy) * k < 5) return;
    moved = true;
    const to = snapMove(ed.doc, drag.layer, drag.layer.x + dx, drag.layer.y + dy, 7 / k);
    guides = { vertical: to.vertical, horizontal: to.horizontal };
    ed.patch(drag.layer.id, { x: to.x, y: to.y }, `g${gesture}`);
  }

  function lift(e: PointerEvent) {
    if (!down.delete(e.pointerId)) return;
    pinch = null;
    drag = null;
    inkId = null;
    guides = { vertical: false, horizontal: false };
  }

  // A second tap on a text puts the cursor in its field. On `click`, which iOS lets open the keyboard.
  function click() {
    if (moved || ed.tool === 'draw') return;
    if (wasSelected && ed.box && isText(ed.box)) ed.write(ed.box.id);
  }

  // ---- the frame's corners ------------------------------------------------------
  type Side = 1 | -1;
  const CORNERS: [Side, Side][] = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  let corner: { kind: 'size' | 'turn'; sx: Side; sy: Side; layer: BoxLayer; dx: number; dy: number } | null = null;
  function grab(e: PointerEvent, kind: 'size' | 'turn', sx: Side = 1, sy: Side = 1) {
    if (e.button || !ed.box) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    gesture++;
    const l = ed.box;
    const [x, y] = at(e);
    const a = (l.turn * Math.PI) / 180, ox = (sx * l.w) / 2, oy = (sy * l.h) / 2;
    // From the finger to the corner it holds, so nothing jumps at the first move.
    const cx = l.x + l.w / 2 + ox * Math.cos(a) - oy * Math.sin(a), cy = l.y + l.h / 2 + ox * Math.sin(a) + oy * Math.cos(a);
    corner = kind === 'size' ? { kind, sx, sy, layer: l, dx: cx - x, dy: cy - y } : { kind, sx, sy, layer: l, dx: (Math.atan2(y - l.y - l.h / 2, x - l.x - l.w / 2) * 180) / Math.PI, dy: 0 };
  }
  function pull(e: PointerEvent) {
    if (!corner) return;
    e.stopPropagation();
    const [x, y] = at(e), l = corner.layer;
    if (corner.kind === 'size') ed.patch(l.id, resizeTo(l, x + corner.dx, y + corner.dy, corner.sx, corner.sy), `g${gesture}`);
    else ed.patch(l.id, { turn: snapTurn(l.turn + (Math.atan2(y - l.y - l.h / 2, x - l.x - l.w / 2) * 180) / Math.PI - corner.dx) }, `g${gesture}`);
  }
  const drop = (e: PointerEvent) => {
    e.stopPropagation();
    corner = null;
  };
  /** The corners by keyboard: arrows size or turn. */
  function step(e: KeyboardEvent, kind: 'size' | 'turn') {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by || !ed.box) return;
    e.preventDefault();
    e.stopPropagation();
    if (kind === 'turn') ed.patch(ed.box.id, { turn: snapTurn(ed.box.turn + by * (e.shiftKey ? 15 : 3), 0) }, 'turn');
    else ed.pinch(ed.box, 1 + by * (e.shiftKey ? 0.15 : 0.04), ed.box.turn, 'size');
  }
</script>

<div class="holder" bind:this={holder}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
  <div
    class="stage"
    class:drawing={ed.tool === 'draw'}
    class:holding={!!hover && ed.tool !== 'draw'}
    bind:this={stage}
    style:width="{f.w * k}px"
    style:height="{f.h * k}px"
    role="group"
    aria-label={t('edit.stage')}
    tabindex="0"
    onpointerdown={press}
    onpointermove={move}
    onpointerup={lift}
    onpointercancel={lift}
    onpointerleave={() => (hover = null)}
    onclick={click}
  >
    <canvas bind:this={canvas}></canvas>
    {#if guides.vertical}<i class="guide v"></i>{/if}
    {#if guides.horizontal}<i class="guide h"></i>{/if}
    {#if hovered}<i class="hover" style:width="{hovered.w * k}px" style:height="{hovered.h * k}px" style:transform="translate({(hovered.x - f.x) * k}px, {(hovered.y - f.y) * k}px) rotate({hovered.turn}deg)"></i>{/if}
    {#if ed.box && ed.tool !== 'draw'}
      {@const l = ed.box}
      <div
        class="frame"
        style:width="{l.w * k}px"
        style:height="{l.h * k}px"
        style:transform="translate({(l.x - f.x) * k}px, {(l.y - f.y) * k}px) rotate({l.turn}deg)"
      >
        {#each CORNERS as [sx, sy] (`${sx}${sy}`)}
          {@const last = sx === 1 && sy === 1}
          <!-- One of the four answers to the keyboard and screen readers; the others are the same thing again. -->
          <button type="button" class="grip" class:slant={sx !== sy} style:left={sx < 0 ? '0' : '100%'} style:top={sy < 0 ? '0' : '100%'} style:translate="calc(-50% + {sx * 6}px) calc(-50% + {sy * 6}px)" tabindex={last ? 0 : -1} aria-hidden={!last} aria-label={t('edit.size')} onpointerdown={(e) => grab(e, 'size', sx, sy)} onpointermove={pull} onpointerup={drop} onpointercancel={drop} onclick={(e) => e.stopPropagation()} onkeydown={(e) => step(e, 'size')}></button>
        {/each}
        <button type="button" class="grip turn" class:under={(l.y - f.y) * k < 26} aria-label={t('edit.turn')} title={t('edit.turn')} onpointerdown={(e) => grab(e, 'turn')} onpointermove={pull} onpointerup={drop} onpointercancel={drop} onclick={(e) => e.stopPropagation()} onkeydown={(e) => step(e, 'turn')}><RotateCw size={14} strokeWidth={2.4} aria-hidden="true" /></button>
      </div>
    {/if}
  </div>
</div>

<style>
  .holder { display: grid; place-items: center; width: 100%; height: 100%; min-height: 0; }
  .stage {
    position: relative; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; cursor: default;
    border-radius: min(9px, var(--r)); box-shadow: 0 0 0 var(--bw) var(--line), var(--lift); animation: land 0.5s cubic-bezier(0.25, 1.6, 0.45, 1);
  }
  @keyframes land { from { transform: rotate(-6deg) scale(0.88); } }
  .stage:focus-visible { outline-offset: calc(var(--bw) + 3px); }
  .holding { cursor: move; }
  .drawing { cursor: crosshair; }
  canvas { display: block; width: 100%; height: 100%; border-radius: inherit; }
  .frame { position: absolute; left: 0; top: 0; pointer-events: none; }
  /* Black inside white, so the frame shows on any picture. */
  .frame::before { content: ''; position: absolute; inset: -2px; border: 3px solid #141414; border-radius: min(8px, var(--r)); outline: 2px solid #fff; }
  /* Small to look at, large to touch; the touch area leans outwards, so a small text can still be held. */
  .grip {
    position: absolute; display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0;
    background: none; color: #141414; pointer-events: auto; touch-action: none; cursor: nwse-resize;
  }
  .grip.slant { cursor: nesw-resize; }
  .grip::before { content: ''; position: absolute; left: calc(50% - 8px); top: calc(50% - 8px); width: 16px; height: 16px; border-radius: min(5px, var(--r)); background: #fff; border: 3px solid #141414; }
  .grip :global(svg) { position: relative; }
  .grip.turn { left: 50%; top: -30px; translate: -50% -50%; cursor: grab; }
  .grip.turn.under { top: calc(100% + 30px); }
  .turn::before { left: calc(50% - 14px); top: calc(50% - 14px); width: 28px; height: 28px; border-radius: min(50%, var(--r) * 9); }
  .hover { position: absolute; left: 0; top: 0; border: 2px dashed #141414; outline: 1px solid #fff; border-radius: min(8px, var(--r)); opacity: 0.8; pointer-events: none; }
  .guide { position: absolute; background: #141414; box-shadow: 0 0 0 1px #fff; pointer-events: none; }
  .v { left: 50%; top: 0; bottom: 0; width: 1px; }
  .h { top: 50%; left: 0; right: 0; height: 1px; }
</style>
