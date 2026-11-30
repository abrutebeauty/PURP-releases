// KILLTOY 2: COMMENT bubbles on the timeline (Eman, 27 Nov 2026).
// A comment-bubble tool sits in the top toolbar next to SLICE. With it on, click the timeline: a bubble
// drops there, connected to the clip above the click. Two kinds, picked with the GENERAL / TIME switch:
//   TIME     a marker line runs from the bubble up through the clip, at that moment of the sound
//   GENERAL  no marker, a comment on the whole sound (just a short stem to the clip)
// Click a bubble to edit (Enter saves, Shift+Enter new line, Esc cancels), drag its top bar to move it,
// the x deletes it (or select it and press Delete). Comments follow their clip when it moves.
// Saved with the song (S.comments, undoable, setComments). window.KT2_COMMENTS_OFF = true: no tool at all.
(function () {
  "use strict";
  if (window.KT2_COMMENTS_OFF) return;
  const css = `
.kt2 .kt-tool[data-tool="comment"] svg { width: 19px; height: 19px; }
.kt2 .k2c-sw { display: none; align-items: center; margin-left: 6px; border: 1px solid rgba(255,255,255,0.12); background: #17151c; }
.kt2.k2c-on .k2c-sw { display: inline-flex; }
.kt2 .k2c-sw button { height: 20px; padding: 0 7px; border: 0; background: transparent; color: rgba(236,235,242,0.5); font: 700 9.5px var(--font, sans-serif); letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; }
.kt2 .k2c-sw button:hover { color: #fff; }
.kt2 .k2c-sw button.on { background: var(--acid, #E4FF3A); color: #141218; }
.k2c-layer { position: absolute; left: 0; top: 0; width: 0; height: 0; overflow: visible; z-index: 35; pointer-events: none; }
.k2c-line { position: absolute; width: 0; border-left: 1.5px solid #8b5cf6; pointer-events: none; }
.k2c-stem { position: absolute; width: 0; border-left: 1px dashed rgba(236,235,242,0.4); pointer-events: none; }
.k2c-b { position: absolute; box-sizing: border-box; min-width: 96px; max-width: 230px; background: #1b1922; border: 1px solid #8b5cf6; color: #ecebf2; font: 500 11px/1.35 var(--font, sans-serif); pointer-events: auto; box-shadow: 0 4px 14px rgba(0,0,0,0.5); }
.k2c-b[data-m="general"] { border-color: rgba(236,235,242,0.35); }
.k2c-b.sel { outline: 1px solid var(--acid, #E4FF3A); outline-offset: 1px; }
.k2c-h { display: flex; align-items: center; gap: 6px; height: 16px; padding: 0 3px 0 6px; background: rgba(139,92,246,0.22); cursor: grab; user-select: none; font: 700 9px var(--font, sans-serif); letter-spacing: 0.1em; text-transform: uppercase; color: rgba(236,235,242,0.7); }
.k2c-b[data-m="general"] .k2c-h { background: rgba(255,255,255,0.07); }
.k2c-h span { flex: 1; white-space: nowrap; }
.k2c-h .k2c-x { width: 14px; height: 14px; border: 0; padding: 0; background: transparent; color: rgba(236,235,242,0.5); cursor: pointer; font-size: 12px; line-height: 14px; }
.k2c-h .k2c-x:hover { color: #fff; background: rgba(255,255,255,0.1); }
.k2c-txt { padding: 4px 6px 5px; white-space: pre-wrap; word-break: break-word; cursor: text; min-height: 15px; }
.k2c-txt.empty { color: rgba(236,235,242,0.35); }
.k2c-b textarea { display: block; width: 100%; box-sizing: border-box; min-height: 40px; resize: none; border: 0; outline: 0; margin: 0; padding: 4px 6px 5px; background: #0f0e13; color: #ecebf2; font: 500 11px/1.35 var(--font, sans-serif); }
.kt2.k2c-on #rows { cursor: crosshair; }
`;
  const st = () => (typeof ui !== "undefined" && ui.state) || {};
  const list = () => (Array.isArray(st().comments) ? st().comments : []);
  const K = () => window.KT2 || {};
  let mode = "time", layer = null, tool = null, sw = null, sel = null, editing = null, pendingEdit = null, drag = null;
  try { const m = localStorage.getItem("kt2CommentMode"); if (m === "general" || m === "time") mode = m; } catch (e) { /* storage blocked */ }
  const els = new Map();   // id -> { b, line, stem, txt, last }
  const send = (arr, drag) => run("setComments", { comments: arr, ...(drag ? { drag: true } : {}) });
  const clipNode = (id) => document.querySelector(`#rows .clip[data-clip-id="${CSS.escape(id)}"]`);
  const clipData = (id) => { for (const t of st().tracks || []) for (const c of t.clips || []) if (c.id === id) return c; return null; };
  const mmss = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60); return m + ":" + (s - m * 60).toFixed(1).padStart(4, "0"); };
  const uid = () => "cm" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const upd = (id, patch, drag) => send(list().map((q) => (q.id === id ? { ...q, ...patch } : q)), drag);

  const ICON = '<path d="M3 4.5 H17 V13.5 H9.5 L5.5 17 V13.5 H3 Z"/>';
  function buildTool() {
    if (tool && tool.isConnected) return;
    const slice = document.querySelector('.kt-tools .kt-tool[data-tool="slice"]');
    if (!slice) return;
    tool = document.createElement("button");
    tool.className = "kt-tool"; tool.dataset.tool = "comment";
    tool.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${ICON}</svg><span class="tip">Comment<em>M</em></span>`;
    tool.onclick = () => K().pickTool(K().tool === "comment" ? "select" : "comment");
    slice.after(tool);
    sw = document.createElement("div"); sw.className = "k2c-sw";
    sw.innerHTML = '<button data-m="general">General</button><button data-m="time">Time</button>';
    sw.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; setMode(b.dataset.m); };
    tool.parentNode.querySelector(".sep").before(sw);
    setMode(mode);
  }
  function setMode(m) {
    mode = m;
    try { localStorage.setItem("kt2CommentMode", m); } catch (e) { /* storage blocked */ }
    if (sw) sw.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
  }

  // the clip above a click: the one under it, else the nearest one straight above
  function clipAt(x, y) {
    for (let yy = y, n = 0; yy > 0 && n < 90; yy -= 8, n++) {
      for (const n2 of document.elementsFromPoint(x, yy)) { const c = n2.closest && n2.closest("#rows .clip"); if (c) return c; }
    }
    return null;
  }
  function onDown(e) {
    if (K().tool !== "comment" || e.button !== 0 || e.target.closest(".k2c-b")) return;
    // only the track area counts: below the ruler, right of the lane names (empty space under the last lane too)
    const rows = document.getElementById("rows"), host = rows && rows.parentNode, lane = rows && rows.querySelector(".lane");
    if (!host || !host.contains(e.target) || e.target.closest(".add-row, .tools, button, input, textarea")) return;
    const hr = host.getBoundingClientRect(), rr = rows.getBoundingClientRect();
    if (e.clientY < rr.top || e.clientY > hr.bottom || (lane && e.clientX < lane.getBoundingClientRect().left)) return;
    const node = clipAt(e.clientX, e.clientY);
    e.preventDefault(); e.stopPropagation();
    if (!node) { if (typeof toast === "function") toast("Click under a clip to comment on it"); return; }
    const r = node.getBoundingClientRect(), c = clipData(node.dataset.clipId);
    const at = Math.max(0, Math.min(c ? c.length : 1e9, toSec(e.clientX - r.left)));
    const dy = Math.max(10, Math.min(400, e.clientY - r.bottom));
    const q = { id: uid(), clipId: node.dataset.clipId, at, dy, mode, text: "" };
    pendingEdit = q.id; sel = q.id;
    send(list().concat([q]));
  }

  function ensureLayer() {
    if (layer && layer.isConnected) return layer;
    const ph = document.getElementById("playhead");
    if (!ph || !ph.parentNode) return null;
    layer = document.createElement("div"); layer.className = "k2c-layer";
    ph.parentNode.append(layer);
    return layer;
  }
  function make(c) {
    const o = { b: document.createElement("div"), line: document.createElement("div"), stem: document.createElement("div"), last: "" };
    o.b.className = "k2c-b"; o.b.dataset.id = c.id;
    o.b.innerHTML = '<div class="k2c-h"><span></span><button class="k2c-x" type="button">\u00d7</button></div><div class="k2c-txt"></div>';
    o.txt = o.b.querySelector(".k2c-txt"); o.tag = o.b.querySelector(".k2c-h span");
    o.line.className = "k2c-line"; o.stem.className = "k2c-stem";
    o.b.addEventListener("mousedown", (e) => down(e, c.id));
    o.b.querySelector(".k2c-x").addEventListener("click", (e) => { e.stopPropagation(); remove(c.id); });
    o.txt.addEventListener("click", () => startEdit(c.id));
    layer.append(o.line, o.stem, o.b);
    return o;
  }
  const remove = (id) => { if (sel === id) sel = null; send(list().filter((q) => q.id !== id)); };
  function down(e, id) {
    e.stopPropagation(); sel = id;
    if (e.target.closest(".k2c-x") || e.target.closest("textarea") || !e.target.closest(".k2c-h")) return;
    const c = list().find((q) => q.id === id), node = c && clipNode(c.clipId);
    if (!c || !node) return;
    drag = { id, x0: e.clientX, y0: e.clientY, at0: c.at, dy0: c.dy, len: (clipData(c.clipId) || {}).length || 1e9, moved: false };
    e.preventDefault();
  }
  window.addEventListener("mousemove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    drag.at = Math.max(0, Math.min(drag.len, drag.at0 + toSec(dx) - toSec(0)));
    drag.dy = Math.max(10, Math.min(600, drag.dy0 + dy));
    const c = list().find((q) => q.id === drag.id); if (c) { c.at = drag.at; c.dy = drag.dy; }   // follows the pointer at once; saved on release
  }, true);
  window.addEventListener("mouseup", () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) upd(d.id, { at: d.at, dy: d.dy });
  }, true);

  function startEdit(id) {
    const o = els.get(id), c = list().find((q) => q.id === id);
    if (!o || !c || editing === id) return;
    editing = id;
    const ta = document.createElement("textarea"); ta.value = c.text || ""; ta.rows = 2;
    o.txt.replaceWith(ta); o.ta = ta;
    const done = (save) => {
      if (editing !== id) return; editing = null;
      const text = ta.value.trim();
      ta.replaceWith(o.txt);
      if (!save) { if (!c.text) remove(id); return; }
      if (!text) remove(id); else if (text !== c.text) upd(id, { text });
    };
    ta.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); done(true); }
      else if (e.key === "Escape") { e.preventDefault(); done(false); }
    });
    ta.addEventListener("blur", () => done(true));
    ta.addEventListener("mousedown", (e) => e.stopPropagation());
    setTimeout(() => { ta.focus(); ta.select(); }, 0);
  }

  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT" || e.target.isContentEditable)) return;
    if ((e.key === "Delete" || e.key === "Backspace") && sel && els.has(sel) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); remove(sel); }
    else if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector("#rows input:focus")) { e.preventDefault(); e.stopImmediatePropagation(); K().pickTool(K().tool === "comment" ? "select" : "comment"); }
  }, true);
  window.addEventListener("mousedown", (e) => { if (!e.target.closest || !e.target.closest(".k2c-b")) sel = null; }, true);

  // keep the bubbles on their clips (scroll, zoom, drags and undo all move clips)
  function sync() {
    requestAnimationFrame(sync);
    buildTool();
    document.documentElement.classList.toggle("k2c-on", K().tool === "comment");
    document.querySelector(".kt2") && document.querySelector(".kt2").classList.toggle("k2c-on", K().tool === "comment");
    if (tool) tool.classList.toggle("on", K().tool === "comment");
    const rows = document.getElementById("rows");
    if (!window.__k2cDown) { window.__k2cDown = 1; document.addEventListener("mousedown", onDown, true); }
    const items = list();
    if (!items.length && !els.size) return;
    if (!ensureLayer()) return;
    const L = layer.getBoundingClientRect(), seen = new Set(), vis = [];
    for (const c of items) {
      const node = clipNode(c.clipId);
      if (!node) continue;
      seen.add(c.id); vis.push([c, node.getBoundingClientRect()]);
    }
    for (const [c, r] of vis) {
      let o = els.get(c.id);
      if (!o) { o = make(c); els.set(c.id, o); }
      const time = c.mode !== "general", cd = clipData(c.clipId);
      const x = r.left + toX(Math.min(c.at, cd ? cd.length : c.at)) - L.left, top = r.bottom - L.top + c.dy, bl = time ? x - 18 : x - 12;
      const key = [Math.round(x), Math.round(top), Math.round(r.top), Math.round(r.bottom), c.mode, c.text, c.id === sel, c.id === editing, Math.round(c.at * 100)].join("|");
      if (o.last === key) continue;
      o.last = key;
      o.b.dataset.m = time ? "time" : "general";
      o.b.classList.toggle("sel", c.id === sel);
      o.tag.textContent = time ? mmss((cd ? cd.start : 0) + c.at) : "General";
      if (o.txt.isConnected) { o.txt.textContent = c.text || "Comment"; o.txt.classList.toggle("empty", !c.text); }
      o.b.style.left = Math.round(bl) + "px"; o.b.style.top = Math.round(top) + "px";
      const bh = o.b.offsetHeight || 40;
      o.line.style.display = time ? "" : "none"; o.stem.style.display = time ? "none" : "";
      o.line.style.left = Math.round(x) + "px"; o.line.style.top = Math.round(r.top - L.top) + "px"; o.line.style.height = Math.round(top + bh + 8 - (r.top - L.top)) + "px";
      o.stem.style.left = Math.round(x) + "px"; o.stem.style.top = Math.round(r.bottom - L.top) + "px"; o.stem.style.height = Math.max(0, Math.round(c.dy)) + "px";
    }
    for (const [id, o] of els) if (!seen.has(id)) { o.b.remove(); o.line.remove(); o.stem.remove(); els.delete(id); }
    if (pendingEdit && els.has(pendingEdit)) { const id = pendingEdit; pendingEdit = null; startEdit(id); }
  }
  const style = document.createElement("style"); style.textContent = css; document.head.append(style);
  requestAnimationFrame(sync);
  window.KT2Comments = { list, setMode, mode: () => mode };
})();
