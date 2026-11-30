// KILLTOY 2: DEBUG RECORDER (Eman, 30 Nov 2026). A start / stop button at the far right of the top toolbar.
// ON: a red frame + a small panel show everything Eman does (keys and modifiers held, click / double-click / right-click,
// drag start to end, scroll), burned into the screen recording. In the background a trace records every input, the
// target it hit (element, clip / track ids), every DAW command it caused (with the code that called it), every change of
// app state (clip / track / colour / selection / drag / undo depth), errors, toasts and freezes.
// OFF (click again): everything is saved into ONE dated folder: video (screen + DAW audio + mic), daw-audio, mic,
// report.json (the full trace), summary.md (auto-written: markers, anomalies, timeline), state-start / state-end.json.
//   Desktop app: <KILLTOY.studio>/debug-sessions/<date time - song>/   (needs the desktop patch: main.js + preload.js)
//   Web page:    the same files download one by one (the browser asks which screen / tab to share).
// F8 or Option+Shift+B drops a "BUG HERE" marker (shown in the video and listed first in summary.md).
// window.KT2_DEBUGREC_OFF = true: no button at all. window.KT2DebugRec = { start, stop, marker, isOn } for tests.
(function () {
  "use strict";
  if (window.KT2_DEBUGREC_OFF || window.__kt2dbg) return;
  window.__kt2dbg = true;
  const VERSION = 1;

  // ------------------------------------------------------------------ small helpers
  const now = () => performance.now();
  const r1 = (x) => Math.round(x * 10) / 10;
  const trunc = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n) + "\u2026" : s; };
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const SK = () => (typeof ui !== "undefined" && ui) || null;
  const st = () => (SK() && SK().state) || null;
  const K = () => window.KT2 || {};
  const desk = () => (window.killtoyDesktop && window.killtoyDesktop.debug) || null;
  const stampOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  const mmss = (ms) => { ms = Math.max(0, ms); const s = ms / 1000, m = Math.floor(s / 60); return pad(m) + ":" + (s - m * 60).toFixed(3).padStart(6, "0"); };
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };
  const isHud = (t) => !!(t && t.closest && t.closest(".k2dbg"));

  let R = null;            // the running session (null = off)
  let starting = false;
  let tool = null, btnTimer = 0;

  // ------------------------------------------------------------------ CSS (the button copies the other toolbar tools)
  const css = `
.kt2 .kt-tool[data-tool="debugrec"] svg { width: 19px; height: 19px; }
.kt2 .kt-tool[data-tool="debugrec"].k2dbg-on { color: #ff4d5e; }
.kt2 .kt-tool[data-tool="debugrec"].k2dbg-on svg { animation: k2dbgp 1.2s ease-in-out infinite; }
.kt2 .kt-tool[data-tool="debugrec"].k2dbg-busy { opacity: 0.55; }
@keyframes k2dbgp { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }
.k2dbg { position: fixed; z-index: 2147483000; font: 600 11px/1.3 -apple-system, "SF Pro Text", system-ui, sans-serif; color: #ecebf2; pointer-events: none; }
.k2dbg-frame { inset: 0; box-shadow: inset 0 0 0 3px rgba(255,77,94,0.85); }
.k2dbg-frame.flash { animation: k2dbgf 1.1s ease-out; }
@keyframes k2dbgf { 0% { box-shadow: inset 0 0 0 14px rgba(255,200,40,0.95); } 100% { box-shadow: inset 0 0 0 3px rgba(255,77,94,0.85); } }
.k2dbg-hud { width: 318px; padding: 8px 9px 9px; background: rgba(14,13,18,0.92); border: 1px solid rgba(255,255,255,0.18); box-shadow: 0 6px 24px rgba(0,0,0,0.6); }
.k2dbg-hud[data-c="br"] { right: 12px; bottom: 12px; } .k2dbg-hud[data-c="bl"] { left: 12px; bottom: 12px; }
.k2dbg-hud[data-c="tr"] { right: 12px; top: 56px; } .k2dbg-hud[data-c="tl"] { left: 12px; top: 56px; }
.k2dbg-r1 { display: flex; align-items: center; gap: 7px; margin-bottom: 6px; }
.k2dbg-dot { width: 9px; height: 9px; border-radius: 50%; background: #ff4d5e; animation: k2dbgp 1s ease-in-out infinite; }
.k2dbg-tc { font: 700 13px ui-monospace, "SF Mono", Menlo, monospace; letter-spacing: 0.02em; }
.k2dbg-tc i { font-style: normal; color: rgba(236,235,242,0.45); font-size: 10px; margin-right: 3px; }
.k2dbg-sp { flex: 1; }
.k2dbg .k2dbg-btn { pointer-events: auto; height: 20px; padding: 0 7px; border: 1px solid rgba(255,255,255,0.22); background: #1d1b25; color: #ecebf2; font: 700 9.5px -apple-system, system-ui, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer; }
.k2dbg .k2dbg-btn:hover { background: #2b2838; }
.k2dbg .k2dbg-btn.mk { border-color: #ffc828; color: #ffc828; }
.k2dbg .k2dbg-btn.stop { border-color: #ff4d5e; color: #ff4d5e; }
.k2dbg-row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-top: 4px; min-height: 19px; }
.k2dbg-lab { width: 34px; font-size: 8.5px; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(236,235,242,0.4); }
.k2dbg-chip { padding: 1px 6px; border: 1px solid rgba(255,255,255,0.14); color: rgba(236,235,242,0.32); font-size: 10.5px; }
.k2dbg-chip.on { background: #E4FF3A; border-color: #E4FF3A; color: #141218; }
.k2dbg-chip.kk { background: #8b5cf6; border-color: #8b5cf6; color: #fff; }
.k2dbg-chip.mb.on.r { background: #ff4d5e; border-color: #ff4d5e; color: #fff; }
.k2dbg-chip.mb.on.m { background: #4db3ff; border-color: #4db3ff; color: #08121c; }
.k2dbg-last { margin-top: 4px; font-size: 11px; color: #ecebf2; min-height: 15px; word-break: break-word; }
.k2dbg-log { margin-top: 5px; padding-top: 5px; border-top: 1px solid rgba(255,255,255,0.1); font: 500 9.5px/1.45 ui-monospace, "SF Mono", Menlo, monospace; color: rgba(236,235,242,0.62); max-height: 86px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.k2dbg-log div { overflow: hidden; text-overflow: ellipsis; }
.k2dbg-cur { left: 0; top: 0; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.75); box-sizing: border-box; display: none; will-change: transform; }
.k2dbg-cur.l { background: rgba(228,255,58,0.35); border-color: #E4FF3A; } .k2dbg-cur.r { background: rgba(255,77,94,0.35); border-color: #ff4d5e; } .k2dbg-cur.m { background: rgba(77,179,255,0.35); border-color: #4db3ff; }
.k2dbg-cur b { position: absolute; left: 38px; top: 2px; padding: 1px 5px; background: rgba(14,13,18,0.9); color: #E4FF3A; font: 700 11px -apple-system, system-ui, sans-serif; white-space: nowrap; }
.k2dbg-rip { width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; border: 3px solid #E4FF3A; animation: k2dbgr 0.7s ease-out forwards; }
.k2dbg-rip.r { border-color: #ff4d5e; } .k2dbg-rip.d { border-color: #8b5cf6; animation-duration: 0.9s; }
@keyframes k2dbgr { 0% { transform: scale(0.4); opacity: 1; } 100% { transform: scale(4.2); opacity: 0; } }
.k2dbg-tag { padding: 2px 7px; background: rgba(14,13,18,0.94); border: 1px solid #E4FF3A; color: #E4FF3A; font: 800 12px -apple-system, system-ui, sans-serif; letter-spacing: 0.06em; white-space: nowrap; animation: k2dbgt 1.1s ease-out forwards; }
.k2dbg-tag.r { border-color: #ff4d5e; color: #ff4d5e; } .k2dbg-tag.d { border-color: #8b5cf6; color: #c9b4ff; } .k2dbg-tag.w { border-color: #4db3ff; color: #4db3ff; }
@keyframes k2dbgt { 0%,70% { opacity: 1; } 100% { opacity: 0; } }
.k2dbg-svg { left: 0; top: 0; width: 100vw; height: 100vh; }
.k2dbg-keys { left: 50%; bottom: 18px; transform: translateX(-50%); display: flex; gap: 8px; }
.k2dbg-key { padding: 6px 12px; background: rgba(14,13,18,0.94); border: 1px solid rgba(255,255,255,0.35); border-bottom-width: 3px; color: #fff; font: 700 20px -apple-system, "SF Pro Display", system-ui, sans-serif; animation: k2dbgt 1.5s ease-out forwards; }
.k2dbg-mark { left: 50%; top: 26%; transform: translateX(-50%); padding: 12px 26px; background: rgba(255,200,40,0.96); color: #141218; font: 900 30px -apple-system, system-ui, sans-serif; letter-spacing: 0.08em; animation: k2dbgt 1.6s ease-out forwards; }
.k2dbg-mrow canvas { width: 150px; height: 22px; background: #0a0a0e; border: 1px solid rgba(255,255,255,0.12); }
.k2dbg-st { font: 700 10px ui-monospace, "SF Mono", Menlo, monospace; color: rgba(236,235,242,0.5); min-width: 64px; }
.k2dbg-st.live { color: #6dff9b; } .k2dbg-st.off { color: #ff4d5e; }
.k2dbgrv-bg { position: fixed; inset: 0; z-index: 2147483100; background: rgba(6,6,9,0.78); display: flex; align-items: center; justify-content: center; font: 500 12px/1.4 -apple-system, "SF Pro Text", system-ui, sans-serif; color: #ecebf2; }
.k2dbgrv { width: min(1040px, 94vw); max-height: 94vh; overflow: auto; display: flex; flex-direction: column; background: #121117; border: 1px solid rgba(139,92,246,0.7); box-shadow: 0 20px 60px rgba(0,0,0,0.7); }
.k2dbgrv-top { padding: 6px 12px; background: #0b0a0f; border-bottom: 1px solid rgba(255,255,255,0.08); font: 500 10.5px/1.45 ui-monospace, "SF Mono", Menlo, monospace; color: rgba(236,235,242,0.55); word-break: break-all; user-select: text; }
.k2dbgrv-top b { color: #E4FF3A; font-weight: 600; }
.k2dbgrv-h { padding: 10px 12px 4px; font: 800 13px -apple-system, system-ui, sans-serif; letter-spacing: 0.1em; text-transform: uppercase; }
.k2dbgrv-main { display: flex; gap: 12px; padding: 8px 12px 12px; min-height: 0; flex: 1; }
.k2dbgrv-vid { flex: 1 1 62%; min-width: 0; }
.k2dbgrv video { display: block; width: 100%; max-height: 52vh; background: #000; outline: 0; }
.k2dbgrv-trim { position: relative; height: 34px; margin: 12px 5px 0; background: #0a0a0e; border: 1px solid rgba(255,255,255,0.15); touch-action: none; user-select: none; cursor: pointer; }
.k2dbgrv-trim .sel { position: absolute; top: 0; bottom: 0; background: rgba(139,92,246,0.35); border-top: 2px solid #8b5cf6; border-bottom: 2px solid #8b5cf6; pointer-events: none; }
.k2dbgrv-trim .h { position: absolute; top: -4px; bottom: -4px; width: 10px; margin-left: -5px; background: #E4FF3A; cursor: ew-resize; border-radius: 1px; }
.k2dbgrv-trim .ph { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; pointer-events: none; }
.k2dbgrv-trim .cm { position: absolute; bottom: 0; width: 2px; height: 9px; background: #ffc828; pointer-events: none; }
.k2dbgrv-trimt { margin: 6px 5px 0; font: 600 10.5px ui-monospace, "SF Mono", Menlo, monospace; color: rgba(236,235,242,0.6); }
.k2dbgrv-side { flex: 0 0 300px; display: flex; flex-direction: column; min-height: 0; }
.k2dbgrv-list { flex: 1; overflow: auto; min-height: 120px; max-height: 46vh; border: 1px solid rgba(255,255,255,0.1); background: #0e0d12; }
.k2dbgrv-empty { padding: 10px; color: rgba(236,235,242,0.4); }
.k2dbgrv-c { display: flex; gap: 8px; padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,0.06); align-items: flex-start; }
.k2dbgrv-c button.t { flex: none; padding: 1px 6px; border: 1px solid #8b5cf6; background: transparent; color: #c9b4ff; font: 700 11px ui-monospace, Menlo, monospace; cursor: pointer; }
.k2dbgrv-c span { flex: 1; word-break: break-word; white-space: pre-wrap; }
.k2dbgrv-c button.x { flex: none; border: 0; background: transparent; color: rgba(236,235,242,0.4); cursor: pointer; font-size: 14px; }
.k2dbgrv-c button.x:hover { color: #fff; }
.k2dbgrv-add { display: flex; gap: 6px; margin-top: 8px; }
.k2dbgrv-add input { flex: 1; min-width: 0; height: 28px; padding: 0 8px; background: #0a0a0e; border: 1px solid rgba(255,255,255,0.2); color: #ecebf2; font: 500 12px -apple-system, system-ui, sans-serif; outline: 0; }
.k2dbgrv-add input:focus { border-color: #E4FF3A; }
.k2dbgrv-hint { margin-top: 5px; font-size: 10.5px; color: rgba(236,235,242,0.45); }
.k2dbgrv-foot { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-top: 1px solid rgba(255,255,255,0.08); }
.k2dbgrv-foot .sp { flex: 1; color: rgba(236,235,242,0.5); font-size: 11px; }
.k2dbgrv button.b { height: 28px; padding: 0 12px; border: 1px solid rgba(255,255,255,0.25); background: #1d1b25; color: #ecebf2; font: 700 10.5px -apple-system, system-ui, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer; }
.k2dbgrv button.b:hover { background: #2b2838; }
.k2dbgrv button.b[disabled] { opacity: 0.4; cursor: default; }
.k2dbgrv button.b.save { background: #E4FF3A; border-color: #E4FF3A; color: #141218; padding: 0 22px; }
.k2dbg-note { right: 16px; top: 58px; max-width: 460px; padding: 10px 12px; background: rgba(14,13,18,0.96); border: 1px solid #E4FF3A; color: #ecebf2; font: 600 12px/1.45 -apple-system, system-ui, sans-serif; word-break: break-all; animation: k2dbgt 9s ease-out forwards; }
`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // ------------------------------------------------------------------ describing things (what was hit)
  const classOf = (el) => (typeof el.className === "string" ? el.className : (el.getAttribute && el.getAttribute("class")) || "").trim().split(/\s+/).filter((c) => c && !/^(hover|hov|k2dbg)/.test(c));
  const selOf = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    const cl = classOf(el).slice(0, 3); if (cl.length) s += "." + cl.join(".");
    return s;
  };
  const pathOf = (el, n = 4) => { const out = []; for (let e = el, i = 0; e && e.nodeType === 1 && i < n && e !== document.documentElement; e = e.parentElement, i++) out.unshift(selOf(e)); return out.join(" > "); };
  const dataOf = (el) => { const o = {}; let n = 0; if (el.dataset) for (const k of Object.keys(el.dataset)) { if (n++ >= 8) break; o[k] = trunc(el.dataset[k], 60); } return o; };
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  function clipInfo(id) {
    const s = st(); if (!s || !s.tracks) return null;
    for (const t of s.tracks) for (const c of t.clips || []) if (String(c.id) === String(id)) {
      const o = { id: c.id, trackId: t.id, trackName: t.name };
      let n = 0; for (const k of Object.keys(c)) { const v = c[k]; if (n < 14 && (v == null || ["string", "number", "boolean"].includes(typeof v)) && k !== "id") { o[k] = typeof v === "string" ? trunc(v, 50) : v; n++; } }
      return o;
    }
    return null;
  }
  function describe(el, e) {
    if (!el || el.nodeType !== 1) return null;
    const d = { sel: selOf(el), path: pathOf(el) };
    const dat = dataOf(el); if (Object.keys(dat).length) d.data = dat;
    const txt = (el.getAttribute("aria-label") || el.title || (el.children.length < 3 ? el.textContent : "") || "").trim(); if (txt) d.text = trunc(txt, 40);
    d.rect = rectOf(el);
    const clip = el.closest && el.closest(".clip");
    if (clip && clip.dataset.clipId) {
      d.clipId = clip.dataset.clipId; d.clip = clipInfo(d.clipId);
      const r = clip.getBoundingClientRect();
      if (e && e.clientX != null) { const x = e.clientX - r.left, y = e.clientY - r.top; d.clipRel = { x: Math.round(x), y: Math.round(y), fx: r.width ? Math.round(x / r.width * 100) / 100 : 0, fy: r.height ? Math.round(y / r.height * 100) / 100 : 0, zone: x < 8 ? "left-edge" : r.width - x < 8 ? "right-edge" : "body" }; }
      d.clipCls = classOf(clip).slice(0, 6);
    }
    const row = el.closest && el.closest("[data-track-id]"); if (row) d.trackId = row.dataset.trackId;
    const named = el.closest && el.closest("[id]"); if (named) d.inId = named.id;
    return d;
  }
  const brief = (d) => {
    if (!d) return "(nothing)";
    if (d.clipId) return `clip ${d.clipId}${d.clip && d.clip.name ? ' "' + trunc(d.clip.name, 24) + '"' : ""}${d.clipRel ? " (" + d.clipRel.zone + ")" : ""}`;
    return d.sel + (d.text ? ' "' + trunc(d.text, 20) + '"' : "") + (d.inId && !d.sel.includes("#") ? " in #" + d.inId : "");
  };

  // ------------------------------------------------------------------ modifiers / keys
  const modStr = (e) => [e.shiftKey && "shift", e.altKey && "alt", e.ctrlKey && "ctrl", e.metaKey && "cmd"].filter(Boolean).join("+");
  const SYM = { Meta: "\u2318", Alt: "\u2325", Control: "\u2303", Shift: "\u21e7", " ": "Space", ArrowUp: "\u2191", ArrowDown: "\u2193", ArrowLeft: "\u2190", ArrowRight: "\u2192", Backspace: "\u232b", Delete: "\u2326", Enter: "\u23ce", Escape: "esc", Tab: "\u21e5", CapsLock: "\u21ea" };
  const keyName = (e) => SYM[e.key] || (e.key && e.key.length === 1 ? e.key.toUpperCase() : e.key) || e.code;
  const chordOf = (e) => [e.metaKey && "\u2318", e.ctrlKey && "\u2303", e.altKey && "\u2325", e.shiftKey && "\u21e7"].filter(Boolean).join("") + (/^(Meta|Alt|Control|Shift)$/.test(e.key) ? "" : keyName(e));
  const curMods = () => (R ? R.mods : "");
  const heldNames = () => (R ? [...R.held.values()].map((h) => h.name) : []);

  // ------------------------------------------------------------------ the log
  function log(type, o) {
    if (!R) return null;
    const ev = Object.assign({ n: ++R.n, t: r1(now() - R.t0), type }, o);
    if (R.events.length < 60000) R.events.push(ev); else R.dropped++;
    R.byN.set(ev.n, ev);
    hudLine(ev);
    return ev;
  }

  // ------------------------------------------------------------------ app state snapshots (flat paths, so diffs are exact)
  const BIGKEY = /^(peaks?|waveform|wave|samples?|buffer|dataUrl|dataURI|image|img|cover|thumb|spectrum|fft|notes|events|points|curve|automation|pcm|audio|bytes)$/i;
  const TOPSKIP = /^(transport|levels?|meters?|position|pos|time|playhead|now|clock|elapsed|projects|cpu|stats?)$/i;
  function flat(p, v, d, out, lab, ctr) {
    if (ctr.n > 9000) return;
    if (v == null || typeof v === "boolean") { out[p] = v; ctr.n++; return; }
    if (typeof v === "number") { out[p] = Number.isFinite(v) ? Math.round(v * 1000) / 1000 : String(v); ctr.n++; return; }
    if (typeof v === "string") { out[p] = trunc(v, 60); ctr.n++; return; }
    if (typeof v === "function" || typeof v === "symbol") return;
    if (typeof Node !== "undefined" && v instanceof Node) { out[p] = "<" + (v.tagName || "node").toLowerCase() + (v.id ? "#" + v.id : "") + ">"; ctr.n++; return; }
    if (v instanceof Set) { out[p + ".size"] = v.size; if (v.size <= 20) out[p] = [...v].map((x) => trunc(x, 30)).join(","); ctr.n += 2; return; }
    if (v instanceof Map) { out[p + ".size"] = v.size; ctr.n++; return; }
    if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) { out[p + ".len"] = v.length || v.byteLength; ctr.n++; return; }
    if (d >= 8) { out[p] = "{...}"; ctr.n++; return; }
    if (Array.isArray(v)) {
      out[p + ".length"] = v.length; ctr.n++;
      if (BIGKEY.test(p.slice(p.lastIndexOf(".") + 1))) return;
      if (v.length > 300 || (v.length > 16 && typeof v[0] !== "object")) return;
      for (let i = 0; i < v.length; i++) {
        const it = v[i];
        if (it && typeof it === "object" && !Array.isArray(it) && it.id != null && !(it instanceof Node)) {
          const k = p + "[" + it.id + "]";
          if (typeof it.name === "string") lab[k] = it.name;
          flat(k, it, d + 1, out, lab, ctr);
        } else if (it && typeof it === "object" && v.length > 40) { return; } else flat(p + "[" + i + "]", it, d + 1, out, lab, ctr);
      }
      return;
    }
    let keys; try { keys = Object.keys(v); } catch (e) { return; }
    for (const k of keys) { if (d === 0 && TOPSKIP.test(k)) continue; if (BIGKEY.test(k) && d > 0) { const x = v[k]; if (Array.isArray(x)) out[p + "." + k + ".length"] = x.length; continue; } let x; try { x = v[k]; } catch (e) { continue; } flat(p + "." + k, x, d + 1, out, lab, ctr); }
  }
  function flatShallow(p, obj, out, skip) {
    let keys; try { keys = Object.keys(obj); } catch (e) { return; }
    let n = 0;
    for (const k of keys) {
      if (skip && skip.includes(k)) continue;
      let v; try { v = obj[k]; } catch (e) { continue; }
      if (typeof v === "function" || typeof v === "symbol" || v === undefined) continue;
      if (++n > 90) break;
      const key = p + "." + k;
      if (v === null || ["string", "number", "boolean"].includes(typeof v)) out[key] = typeof v === "string" ? trunc(v, 50) : typeof v === "number" ? Math.round(v * 1000) / 1000 : v;
      else if (typeof Node !== "undefined" && v instanceof Node) out[key] = "<" + v.tagName.toLowerCase() + (v.id ? "#" + v.id : "") + ">";
      else if (v instanceof Set) { out[key + ".size"] = v.size; if (v.size <= 12) out[key] = [...v].map((x) => trunc(x, 24)).join(","); }
      else if (v instanceof Map) out[key + ".size"] = v.size;
      else if (Array.isArray(v)) { out[key + ".length"] = v.length; if (v.length <= 12 && v.every((x) => x == null || typeof x !== "object")) out[key] = v.join(","); }
      else if (typeof v === "object") { let m = 0; for (const k2 of Object.keys(v)) { let w; try { w = v[k2]; } catch (e) { continue; } if (m >= 20) break; if (w === null || ["string", "number", "boolean"].includes(typeof w)) { out[key + "." + k2] = typeof w === "string" ? trunc(w, 40) : typeof w === "number" ? Math.round(w * 1000) / 1000 : w; m++; } } if (!m) out[key] = "{}"; }
    }
  }
  function snapState() {
    const out = Object.create(null), lab = Object.create(null), ctr = { n: 0 };
    const s = st(); if (s) flat("s", s, 0, out, lab, ctr);
    const u = SK(); if (u) { flatShallow("ui", u, out, ["state", "transport", "veil", "update", "kdWin"]); const tr = u.transport; if (tr && typeof tr === "object") for (const k of Object.keys(tr)) if (typeof tr[k] === "boolean") out["transport." + k] = tr[k]; }
    flatShallow("app", K(), out, ["tabsOff", "extraTabs"]);
    const dbg = window.purpPlaygroundDebug; try { if (dbg && dbg.undoDepth) { const ud = dbg.undoDepth(); out["undo.depth"] = ud[0]; out["redo.depth"] = ud[1]; } } catch (e) { /* none */ }
    return { out, lab };
  }
  const entityOf = (p) => { const m = /^(.*\[[^\]]+\])(\.|$)/.exec(p); return m ? m[1] : null; };
  const kindOf = (ent) => { const m = /([A-Za-z]+)\[[^\]]+\]$/.exec(ent); return m ? m[1] : "item"; };
  function diffSnap(a, b, labA, labB) {
    const added = [], removed = [], changes = [], addSet = new Set(), remSet = new Set();
    for (const k in b) if (k.endsWith(".id") && !(k in a)) addSet.add(k.slice(0, -3));
    for (const k in a) if (k.endsWith(".id") && !(k in b)) remSet.add(k.slice(0, -3));
    const fields = (snap, ent) => { const o = {}; let n = 0; const pre = ent + "."; for (const k in snap) if (k.startsWith(pre) && k.indexOf(".", pre.length) < 0 && n < 12) { o[k.slice(pre.length)] = snap[k]; n++; } return o; };
    for (const e of addSet) added.push({ entity: e, kind: kindOf(e), label: labB[e], fields: fields(b, e) });
    for (const e of remSet) removed.push({ entity: e, kind: kindOf(e), label: labA[e], fields: fields(a, e) });
    const under = (p) => { for (const e of addSet) if (p.startsWith(e + ".") || p.startsWith(e + "[")) return true; for (const e of remSet) if (p.startsWith(e + ".") || p.startsWith(e + "[")) return true; return false; };
    for (const k in b) { if (k in a ? a[k] !== b[k] : true) { if (under(k)) continue; changes.push({ p: k, from: k in a ? a[k] : undefined, to: b[k] }); } }
    for (const k in a) if (!(k in b) && !under(k)) changes.push({ p: k, from: a[k], to: undefined });
    return { added, removed, changes };
  }

  // the clips as the screen shows them (colour, classes, place): catches a wrong colour even when the state looks right
  function snapDom() {
    const m = {}; const nodes = document.querySelectorAll("#rows .clip"); const heavy = nodes.length <= 500;
    nodes.forEach((c) => {
      const id = c.dataset.clipId; if (!id) return;
      const r = c.getBoundingClientRect();
      const o = { cls: classOf(c).join(" "), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
      if (heavy) { const cs = getComputedStyle(c); o.bg = cs.backgroundColor; o.bd = cs.borderTopColor; o.op = cs.opacity; }
      m[id] = o;
    });
    return m;
  }
  function diffDom(a, b) {
    const added = [], removed = [], changed = [];
    for (const id in b) if (!(id in a)) added.push(id);
    for (const id in a) if (!(id in b)) removed.push(id);
    for (const id in b) if (id in a) {
      const x = a[id], y = b[id], w = {};
      for (const f of ["cls", "bg", "bd", "op"]) if (x[f] !== y[f]) w[f] = [x[f], y[f]];
      for (const f of ["x", "y", "w", "h"]) if (Math.abs(x[f] - y[f]) >= 2) w[f] = [x[f], y[f]];
      if (Object.keys(w).length) changed.push({ id, what: w });
    }
    return { added, removed, changed };
  }
  const noisy = new Map();   // paths that change too often (a playhead leaking into the state): counted, then muted
  function rate(key) {
    const t = now(), q = noisy.get(key) || { n: 0, t0: t, muted: false };
    if (t - q.t0 > 2000) { q.n = 0; q.t0 = t; }
    q.n++; noisy.set(key, q);
    if (q.n > 10 && !q.muted) { q.muted = true; if (R) (R.noisy[key] = true); }
    return !q.muted;
  }

  const idsIn = (s) => String(s || "");
  function scan(reason) {
    if (!R || R.scanning) return;
    R.scanning = true;
    try {
      const snap = snapState();
      const d = diffSnap(R.prev.out, snap.out, R.prev.lab, snap.lab);
      const pend = R.pending.splice(0), cmdsP = pend.filter((c) => c.kind === "cmd");
      const cause = cmdsP.length ? cmdsP[cmdsP.length - 1] : pend.length ? pend[pend.length - 1] : R.cause;   // a command beats the input that started it
      const after = cause ? { n: cause.n, kind: cause.kind, dt: r1(now() - R.t0 - cause.t), cmds: cmdsP.map((c) => c.n).slice(-6) } : null;
      d.changes = d.changes.filter((c) => rate("s:" + c.p.replace(/\[[^\]]*\]/g, "[]")));
      if (d.added.length || d.removed.length || d.changes.length) {
        const ev = log("state", { reason, after, added: d.added.slice(0, 20), removed: d.removed.slice(0, 20), changes: d.changes.slice(0, 60), more: Math.max(0, d.changes.length - 60) });
        if (ev && R.lastStateChangeT) R.lastStateChangeT = ev.t; else if (ev) R.lastStateChangeT = ev.t;
      }
      R.prev = snap;
      // a drag that is still alive after the mouse was let go
      const dragKeys = Object.keys(snap.out).filter((k) => /^app\.[^.]*drag/i.test(k) && snap.out[k] && snap.out[k] !== "{}" && snap.out[k] !== 0 && !/\.(length|size)$/.test(k));
      if (dragKeys.length && R.buttons === 0 && R.lastUp && now() - R.lastUp > 600) {
        if (!R.dragFlag) { R.dragFlag = true; log("flag", { code: "drag-state-after-release", detail: "app drag state still set " + Math.round(now() - R.lastUp) + " ms after the mouse was released: " + dragKeys.slice(0, 4).join(", ") }); }
      } else if (!dragKeys.length) R.dragFlag = false;
      if (R.domDirty || reason === "stop" || reason === "sweep") {
        const dom = snapDom();
        const dd = diffDom(R.prevDom, dom);
        dd.changed = dd.changed.filter((c) => { for (const f of Object.keys(c.what)) if (rate("d:" + c.id + ":" + f)) return true; return false; });
        if (dd.added.length || dd.removed.length || dd.changed.length) log("dom", { reason, after, added: dd.added.slice(0, 20), removed: dd.removed.slice(0, 20), changed: dd.changed.slice(0, 30).map((c) => ({ id: c.id, label: (clipInfo(c.id) || {}).name, what: c.what })), clips: Object.keys(dom).length });
        R.prevDom = dom;
        if (R.domDirty && now() > R.domDirty) R.domDirty = 0;
      }
    } catch (err) { log("note", { text: "scan failed: " + (err && err.message) }); }
    R.scanning = false;
  }
  const dirty = (cause) => { if (!R) return; R.domDirty = now() + 900; if (cause) { R.cause = cause; if (cause.n) R.pending.push(cause); } clearTimeout(R.t1); clearTimeout(R.t2); R.t1 = setTimeout(() => scan("after-event"), 60); R.t2 = setTimeout(() => scan("settled"), 450); };

  // ------------------------------------------------------------------ commands: every run(...) the UI makes
  const argBrief = (a) => { try { const s = JSON.stringify(a, (k, v) => (typeof v === "string" && v.length > 80 ? v.slice(0, 80) + "\u2026" : Array.isArray(v) && v.length > 24 ? "[" + v.length + " items]" : typeof v === "function" ? "[fn]" : v)); return s && s.length > 600 ? s.slice(0, 600) + "\u2026" : s; } catch (e) { return "[unreadable]"; } };
  const resBrief = (r) => {
    if (r == null) return null;
    if (typeof r !== "object") return trunc(r, 80);
    if (r.error) return { error: trunc(r.error, 200) };
    const o = { ok: true }; if (r.warning) o.warning = trunc(r.warning, 160);
    const k = Object.keys(r).slice(0, 8); if (k.length) o.keys = k; return o;
  };
  const callerOf = (stack) => {
    const out = [];
    for (const line of String(stack || "").split("\n").slice(1)) {
      if (/kt2-debugrec/.test(line)) continue;
      const m = /at (?:(.*?) \()?(.*?):(\d+):(\d+)\)?$/.exec(line.trim()); if (!m) continue;
      const file = m[2].split("/").pop();
      out.push((m[1] ? m[1] + " " : "") + "(" + file + ":" + m[3] + ")");
      if (out.length >= 4) break;
    }
    return out.join(" < ");
  };
  function wrapRun() {
    if (typeof window.run !== "function" || window.run.__k2dbg) return;
    const orig = window.run;
    const w = function (cmd, args) {
      if (!R) return orig.apply(this, arguments);
      const t = now(); let caller = ""; try { caller = callerOf(new Error().stack); } catch (e) { /* none */ }
      const g = R.curG ? R.curG.id : null;
      const ev = log("cmd", { cmd, args: argBrief(args), caller, mods: curMods(), held: heldNames(), tool: K().tool, gesture: g, input: R.lastInput });
      if (ev) R.cause = { n: ev.n, kind: "cmd", t: ev.t };
      let p;
      try { p = orig.apply(this, arguments); } catch (e) { if (ev) { ev.threw = trunc(e && e.message, 200); ev.ms = r1(now() - t); } throw e; }
      Promise.resolve(p).then((res) => { if (ev) { ev.ms = r1(now() - t); ev.result = resBrief(res); } dirty({ n: ev ? ev.n : 0, kind: "cmd", t: ev ? ev.t : 0 }); }, (err) => { if (ev) { ev.ms = r1(now() - t); ev.threw = trunc(err && err.message, 200); } dirty(); });
      return p;
    };
    w.__k2dbg = true; w.__orig = orig; window.run = w;
  }

  // ------------------------------------------------------------------ input capture
  const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); R.off.push(() => t.removeEventListener(ev, fn, opt)); };
  function gestureStart(e) {
    const g = { id: ++R.gid, startN: 0, t0: r1(now() - R.t0), button: e.button, x0: Math.round(e.clientX), y0: Math.round(e.clientY), mods0: modStr(e), tool: K().tool, target0: describe(e.target, e), path: [], maxDist: 0, modChanges: [], pointerType: e.pointerType };
    R.g.set(e.pointerId, g); R.curG = g; return g;
  }
  function onDown(e) {
    if (isHud(e.target)) return;
    R.buttons = e.buttons; R.lastInput = null;
    const g = gestureStart(e);
    const ev = log("pointerdown", { x: g.x0, y: g.y0, button: e.button, buttons: e.buttons, mods: g.mods0, held: heldNames(), pointerType: e.pointerType, target: g.target0, tool: g.tool });
    g.startN = ev.n; R.lastInput = ev.n; R.cause = { n: ev.n, kind: "pointerdown", t: ev.t };
    hudBtn(e.buttons); curShow(e, e.buttons);
    dragStart(e);
    dirty({ n: ev.n, kind: "pointerdown", t: ev.t });
  }
  let lastMoveLog = 0;
  function onMove(e) {
    if (!R) return;
    const t = r1(now() - R.t0), x = Math.round(e.clientX), y = Math.round(e.clientY);
    R.mouse = { x, y };
    const g = R.g.get(e.pointerId);
    if (R.cursor.length < 40000 && (!R.lastCur || t - R.lastCur.t >= 16 || g)) { const c = [t, x, y]; R.cursor.push(c); R.lastCur = { t }; }
    curMove(e);
    if (g) {
      const dist = Math.hypot(x - g.x0, y - g.y0); if (dist > g.maxDist) g.maxDist = dist;
      if (g.path.length < 400) g.path.push([t, x, y]);
      const m = modStr(e); if (m !== (g.modChanges.length ? g.modChanges[g.modChanges.length - 1].mods : g.mods0)) g.modChanges.push({ t, mods: m });
      dragMove(g, x, y);
    }
    if (e.buttons !== R.buttons) { R.buttons = e.buttons; hudBtn(e.buttons); }
  }
  function onUp(e) {
    if (isHud(e.target)) return;
    const g = R.g.get(e.pointerId); R.buttons = e.buttons; R.lastUp = now(); hudBtn(e.buttons); curShow(e, e.buttons);
    const tgt = describe(e.target, e);
    const ev = log("pointerup", { x: Math.round(e.clientX), y: Math.round(e.clientY), button: e.button, buttons: e.buttons, mods: modStr(e), target: tgt });
    if (R.cursor.length < 40000) R.cursor.push([ev.t, Math.round(e.clientX), Math.round(e.clientY)]);
    if (g) {
      R.g.delete(e.pointerId); if (R.curG === g) R.curG = null;
      const x1 = Math.round(e.clientX), y1 = Math.round(e.clientY), dist = Math.hypot(x1 - g.x0, y1 - g.y0);
      const dragged = g.maxDist >= 4;
      const gev = log("gesture", { id: g.id, startN: g.startN, kind: dragged ? "drag" : g.button === 2 ? "right-click" : g.button === 1 ? "middle-click" : "click", button: ["left", "middle", "right"][g.button] || "b" + g.button, from: { x: g.x0, y: g.y0, target: g.target0 }, to: { x: x1, y: y1, target: tgt }, dx: x1 - g.x0, dy: y1 - g.y0, dist: Math.round(dist), maxDist: Math.round(g.maxDist), ms: r1(ev.t - g.t0), modsDown: g.mods0, modsUp: modStr(e), modChanges: g.modChanges, tool: g.tool, samples: g.path.length, path: downsample(g.path, 40), clicks: 1 });
      R.gestures.push(gev); R.lastGesture = gev;
      if (dragged) dragEnd(g, x1, y1, e, gev);
      R.lastInput = gev.n; R.cause = { n: gev.n, kind: "gesture", t: gev.t };
    } else R.lastInput = ev.n;
    dirty(R.cause);
  }
  const downsample = (a, n) => { if (a.length <= n) return a; const o = []; for (let i = 0; i < n; i++) o.push(a[Math.round(i * (a.length - 1) / (n - 1))]); return o; };
  function onClick(e) {
    if (isHud(e.target)) return;
    const g = R.lastGesture; if (g && g.kind === "click" && now() - R.t0 - g.t < 600) g.clicks = e.detail || 1;
    log("click", { x: Math.round(e.clientX), y: Math.round(e.clientY), detail: e.detail, mods: modStr(e), target: describe(e.target, e) });
    ripple(e.clientX, e.clientY, e.detail >= 2 ? "\u00d7" + e.detail : "CLICK", e.detail >= 2 ? "d" : "");
  }
  function onDbl(e) {
    if (isHud(e.target)) return;
    const g = R.lastGesture; if (g && g.kind === "click") { g.kind = "double-click"; g.clicks = 2; }
    log("dblclick", { x: Math.round(e.clientX), y: Math.round(e.clientY), mods: modStr(e), target: describe(e.target, e) });
    ripple(e.clientX, e.clientY, "DOUBLE-CLICK", "d"); hudLast("DOUBLE-CLICK on " + brief(describe(e.target, e)) + (modStr(e) ? "  [" + modStr(e) + "]" : ""));
  }
  function onCtx(e) {
    if (isHud(e.target)) return;
    const g = R.lastGesture; if (g && g.kind === "click") g.kind = "right-click";
    log("contextmenu", { x: Math.round(e.clientX), y: Math.round(e.clientY), mods: modStr(e), target: describe(e.target, e), defaultPrevented: e.defaultPrevented });
    ripple(e.clientX, e.clientY, "RIGHT-CLICK", "r"); hudLast("RIGHT-CLICK on " + brief(describe(e.target, e)) + (modStr(e) ? "  [" + modStr(e) + "]" : ""));
  }
  function onAux(e) { if (isHud(e.target) || e.button !== 1) return; log("auxclick", { button: e.button, x: Math.round(e.clientX), y: Math.round(e.clientY), target: describe(e.target, e) }); ripple(e.clientX, e.clientY, "MIDDLE", "w"); }
  function onWheel(e) {
    if (isHud(e.target)) return;
    const t = now(); const w = R.wheel;
    const dir = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? (e.deltaY < 0 ? "up" : "down") : (e.deltaX < 0 ? "left" : "right");
    if (w && t - w.last < 180 && w.mods === modStr(e)) { w.ev.dx = Math.round(w.ev.dx + e.deltaX); w.ev.dy = Math.round(w.ev.dy + e.deltaY); w.ev.events++; w.ev.ms = r1(now() - R.t0 - w.ev.t); w.last = t; }
    else {
      const ev = log("wheel", { x: Math.round(e.clientX), y: Math.round(e.clientY), dx: Math.round(e.deltaX), dy: Math.round(e.deltaY), events: 1, ms: 0, mods: modStr(e), pinch: e.ctrlKey && e.deltaMode === 0 && !R.mods.includes("ctrl"), mode: e.deltaMode, target: describe(e.target, e) });
      R.wheel = { ev, last: t, mods: modStr(e) }; R.lastInput = ev.n; R.cause = { n: ev.n, kind: "wheel", t: ev.t };
    }
    const wev = R.wheel.ev; const zoom = e.ctrlKey || e.metaKey;
    hudLast((zoom ? "ZOOM/SCROLL " : "SCROLL ") + dir + "  \u0394y " + wev.dy + (wev.dx ? " \u0394x " + wev.dx : "") + (modStr(e) ? "  [" + modStr(e) + "]" : ""));
    if (!R.wheelTag || t - R.wheelTag > 120) { R.wheelTag = t; tag(e.clientX + 22, e.clientY - 28, (dir === "up" ? "\u2191" : dir === "down" ? "\u2193" : dir === "left" ? "\u2190" : "\u2192") + (zoom ? " ZOOM" : " SCROLL"), "w"); }
    dirty({ n: R.wheel.ev.n, kind: "wheel", t: R.wheel.ev.t });
  }
  function onKeyDown(e) {
    const hudKeyOk = true; void hudKeyOk;
    if (!e.repeat) {
      R.held.set(e.code || e.key, { name: keyName(e), t: now(), code: e.code });
      R.mods = modStr(e);
    }
    // F8 / Option+Shift+B = marker
    if (e.key === "F8" || (e.altKey && e.shiftKey && e.code === "KeyB")) { e.preventDefault(); e.stopPropagation(); marker("key"); return; }
    if (e.repeat) { const h = R.held.get(e.code || e.key); if (h) { h.repeats = (h.repeats || 0) + 1; } return; }
    const ed = !!(e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)));
    const ev = log("keydown", { key: e.key, code: e.code, chord: chordOf(e), mods: modStr(e), held: heldNames(), editable: ed, target: describe(e.target, null), prevented: false });
    R.keyEv.set(e.code || e.key, ev); R.lastInput = ev.n; R.cause = { n: ev.n, kind: "key", t: ev.t };
    // did the page handle it? (checked after its own handlers ran)
    setTimeout(() => { if (ev) ev.prevented = !!e.defaultPrevented; }, 0);
    hudKeys(); if (!/^(Meta|Alt|Control|Shift|CapsLock)$/.test(e.key)) keycap(chordOf(e));
    hudLast("KEY " + chordOf(e) + (ed ? "  (typing in a box)" : ""));
    dirty({ n: ev.n, kind: "key", t: ev.t });
  }
  function onKeyUp(e) {
    const k = e.code || e.key, h = R.held.get(k); R.held.delete(k); R.mods = modStr(e);
    const kd = R.keyEv.get(k); R.keyEv.delete(k);
    if (kd && h) kd.heldMs = Math.round(now() - h.t);
    log("keyup", { key: e.key, code: e.code, mods: modStr(e), heldMs: h ? Math.round(now() - h.t) : null, orphan: !h });
    hudKeys();
  }
  function clearHeld(why) {
    if (!R) return;
    if (R.held.size || R.g.size) log("flag", { code: why === "blur" ? "window-lost-focus" : why, detail: "keys down: " + (heldNames().join(" ") || "none") + "; mouse gestures open: " + R.g.size });
    R.held.clear(); R.keyEv.clear(); R.mods = ""; R.buttons = 0; R.g.clear(); R.curG = null; hudKeys(); hudBtn(0); dragClear();
  }

  // ------------------------------------------------------------------ errors, console, toasts, freezes
  function installProbes() {
    on(window, "error", (e) => {
      if (e.target && e.target !== window && (e.target.src || e.target.href)) { log("resource-error", { tag: e.target.tagName, url: trunc(e.target.src || e.target.href, 160) }); return; }
      log("error", { message: trunc(e.message, 300), at: trunc((e.filename || "").split("/").pop() + ":" + e.lineno + ":" + e.colno, 80), stack: e.error && e.error.stack ? trunc(e.error.stack, 900) : "" });
    }, true);
    on(window, "unhandledrejection", (e) => { const r = e.reason; log("error", { message: "unhandled promise rejection: " + trunc(r && r.message ? r.message : r, 300), stack: r && r.stack ? trunc(r.stack, 900) : "" }); });
    on(window, "blur", () => { log("window", { what: "blur" }); clearHeld("blur"); });
    on(window, "focus", () => log("window", { what: "focus" }));
    on(document, "visibilitychange", () => log("window", { what: "visibility:" + document.visibilityState }));
    on(window, "resize", () => log("window", { what: "resize", w: innerWidth, h: innerHeight }));
    for (const ev of ["copy", "cut", "paste"]) on(document, ev, () => log("clipboard", { what: ev, target: describe(document.activeElement, null) }), true);
    on(document, "dragstart", (e) => { if (!isHud(e.target)) log("htmldrag", { what: "dragstart", target: describe(e.target, e) }); }, true);
    on(document, "drop", (e) => { if (!isHud(e.target)) log("htmldrag", { what: "drop", target: describe(e.target, e), files: e.dataTransfer ? e.dataTransfer.files.length : 0 }); }, true);
    on(document, "focusin", (e) => { if (!isHud(e.target)) log("focus", { target: describe(e.target, null) }); }, true);
    for (const lvl of ["warn", "error"]) {
      const o = console[lvl];
      console[lvl] = function () { try { if (R) log("console", { level: lvl, msg: trunc([].map.call(arguments, (a) => (a && a.stack ? a.stack.split("\n")[0] : typeof a === "object" ? argBrief(a) : String(a))).join(" "), 500), caller: callerOf(new Error().stack) }); } catch (e) { /* never break the app's own logging */ } return o.apply(this, arguments); };
      R.off.push(() => { console[lvl] = o; });
    }
    const toastEl = document.getElementById("toast");
    if (toastEl) {
      let last = "";
      const mo = new MutationObserver(() => { const tx = toastEl.textContent.trim(); if (!toastEl.hidden && tx && tx !== last) { log("toast", { text: trunc(tx, 300), error: /error/.test(toastEl.className) }); } last = toastEl.hidden ? "" : tx; });
      mo.observe(toastEl, { attributes: true, childList: true, characterData: true, subtree: true }); R.off.push(() => mo.disconnect());
    }
    let last = now(), raf = 0;
    const loop = () => { const t = now(); if (document.visibilityState === "visible" && t - last > 140 && R) log("stall", { ms: Math.round(t - last), note: "no animation frame for this long (the page was busy or frozen)" }); last = t; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); R.off.push(() => cancelAnimationFrame(raf));
    try { const po = new PerformanceObserver((l) => { for (const en of l.getEntries()) if (en.duration >= 120) log("longtask", { ms: Math.round(en.duration), startedAt: r1(en.startTime - R.t0) }); }); po.observe({ entryTypes: ["longtask"] }); R.off.push(() => po.disconnect()); } catch (e) { /* not supported */ }
  }

  // ------------------------------------------------------------------ the overlay (this is what the screen recording shows)
  let hud = null, frame = null, cur = null, svg = null, keys = null, hudEl = {};
  function buildOverlay() {
    frame = document.createElement("div"); frame.className = "k2dbg k2dbg-frame";
    hud = document.createElement("div"); hud.className = "k2dbg k2dbg-hud"; hud.dataset.c = lsGet("kt2dbgCorner") || "br";
    hud.innerHTML = `<div class="k2dbg-r1"><i class="k2dbg-dot"></i><span class="k2dbg-tc"><i>T+</i><b data-r="tc">0.000</b></span><span class="k2dbg-sp"></span><button class="k2dbg-btn" data-a="corner" title="Move this panel">\u21f1</button><button class="k2dbg-btn mk" data-a="mark" title="F8">\u2691 Mark</button><button class="k2dbg-btn stop" data-a="stop">\u25a0 Stop</button></div>
<div class="k2dbg-row"><span class="k2dbg-lab">mods</span><span class="k2dbg-chip" data-m="shift">\u21e7 shift</span><span class="k2dbg-chip" data-m="alt">\u2325 opt</span><span class="k2dbg-chip" data-m="ctrl">\u2303 ctrl</span><span class="k2dbg-chip" data-m="cmd">\u2318 cmd</span></div>
<div class="k2dbg-row"><span class="k2dbg-lab">keys</span><span data-r="keys"></span></div>
<div class="k2dbg-row"><span class="k2dbg-lab">mouse</span><span class="k2dbg-chip mb" data-b="1">L</span><span class="k2dbg-chip mb m" data-b="4">M</span><span class="k2dbg-chip mb r" data-b="2">R</span><span class="k2dbg-chip" data-r="mk">0 marks</span></div>
<div class="k2dbg-row k2dbg-mrow"><span class="k2dbg-lab">daw</span><canvas data-r="cd" width="150" height="22"></canvas><span class="k2dbg-st" data-r="sd">\u2026</span></div>
<div class="k2dbg-row k2dbg-mrow"><span class="k2dbg-lab">mic</span><canvas data-r="cm" width="150" height="22"></canvas><span class="k2dbg-st" data-r="sm">\u2026</span></div>
<div class="k2dbg-last" data-r="last">waiting for input\u2026</div><div class="k2dbg-log" data-r="log"></div>`;
    cur = document.createElement("div"); cur.className = "k2dbg k2dbg-cur"; cur.innerHTML = "<b></b>";
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "k2dbg k2dbg-svg");
    keys = document.createElement("div"); keys.className = "k2dbg k2dbg-keys";
    for (const n of [frame, hud, cur, svg, keys]) document.body.appendChild(n);
    hudEl = { cd: hud.querySelector('[data-r="cd"]'), cm: hud.querySelector('[data-r="cm"]'), sd: hud.querySelector('[data-r="sd"]'), sm: hud.querySelector('[data-r="sm"]'), tc: hud.querySelector('[data-r="tc"]'), keys: hud.querySelector('[data-r="keys"]'), last: hud.querySelector('[data-r="last"]'), log: hud.querySelector('[data-r="log"]'), mk: hud.querySelector('[data-r="mk"]') };
    hud.addEventListener("pointerdown", (e) => e.stopPropagation()); hud.addEventListener("mousedown", (e) => e.stopPropagation());
    hud.addEventListener("click", (e) => {
      e.stopPropagation(); const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "stop") stop(); else if (b.dataset.a === "mark") marker("button");
      else { const order = ["br", "bl", "tl", "tr"], c = order[(order.indexOf(hud.dataset.c) + 1) % 4]; hud.dataset.c = c; lsSet("kt2dbgCorner", c); }
    });
    R.tcTimer = setInterval(() => { if (R && hudEl.tc) hudEl.tc.textContent = ((now() - R.t0) / 1000).toFixed(3); }, 50);
    R.off.push(() => { for (const n of [frame, hud, cur, svg, keys]) n.remove(); clearInterval(R.tcTimer); document.querySelectorAll(".k2dbg-tag,.k2dbg-rip,.k2dbg-mark").forEach((n) => n.remove()); });
  }
  function hudBtn(b) { if (!hud) return; for (const c of hud.querySelectorAll("[data-b]")) c.classList.toggle("on", !!(b & +c.dataset.b)); if (cur) { cur.className = "k2dbg k2dbg-cur " + (b & 1 ? "l" : b & 2 ? "r" : b & 4 ? "m" : ""); } }
  function hudMods(e) { if (!hud) return; const m = modStr(e); for (const c of hud.querySelectorAll("[data-m]")) c.classList.toggle("on", m.split("+").includes(c.dataset.m)); }
  function hudKeys() { if (!hudEl.keys) return; hudEl.keys.innerHTML = [...R.held.values()].filter((h) => !/^(Meta|Alt|Control|Shift)$/.test(h.name) && !/^[\u2318\u2325\u2303\u21e7]$/.test(h.name)).map((h) => `<span class="k2dbg-chip kk">${esc(h.name)}</span>`).join("") || '<span class="k2dbg-chip">none</span>'; }
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  function hudLast(t) { if (hudEl.last) hudEl.last.textContent = t; }
  function hudLine(ev) {
    if (!hudEl.log) return;
    const t = ev.type; if (!/^(gesture|keydown|cmd|state|dom|error|console|toast|marker|flag|stall|wheel)$/.test(t)) return;
    const d = document.createElement("div"); d.textContent = "T+" + (ev.t / 1000).toFixed(2) + " " + shortLine(ev);
    hudEl.log.appendChild(d); while (hudEl.log.children.length > 6) hudEl.log.firstChild.remove();
  }
  function shortLine(ev) {
    switch (ev.type) {
      case "gesture": return ev.kind.toUpperCase() + (ev.modsDown ? " [" + ev.modsDown + "]" : "") + " " + brief(ev.from.target) + (ev.kind === "drag" ? " \u2192 " + ev.dx + "," + ev.dy : "");
      case "keydown": return "KEY " + ev.chord;
      case "cmd": return "cmd " + ev.cmd;
      case "state": return "state \u0394" + (ev.changes.length + ev.added.length + ev.removed.length) + (ev.added.length ? " +" + ev.added.length : "") + (ev.removed.length ? " -" + ev.removed.length : "");
      case "dom": return "screen: " + (ev.added.length ? "+" + ev.added.length + " clips " : "") + (ev.removed.length ? "-" + ev.removed.length + " clips " : "") + (ev.changed.length ? ev.changed.length + " changed" : "");
      case "error": return "ERROR " + ev.message; case "console": return "console." + ev.level + " " + ev.msg; case "toast": return "toast: " + ev.text;
      case "marker": return "\u2691 MARKER " + ev.id; case "flag": return "FLAG " + ev.code; case "stall": return "FREEZE " + ev.ms + "ms"; case "wheel": return "SCROLL " + ev.dy;
      default: return ev.type;
    }
  }
  function curShow(e, b) { if (!cur) return; cur.style.display = "block"; cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; hudMods(e); }
  let curRaf = 0, curLast = null;
  function curMove(e) {
    curLast = e; if (curRaf) return;
    curRaf = requestAnimationFrame(() => { curRaf = 0; if (!R || !curLast) return; const e2 = curLast; cur.style.display = "block"; cur.style.transform = `translate(${e2.clientX}px,${e2.clientY}px)`; hudMods(e2); const m = modStr(e2); const b = cur.querySelector("b"); b.textContent = m ? m.replace(/shift/, "\u21e7").replace(/alt/, "\u2325").replace(/ctrl/, "\u2303").replace(/cmd/, "\u2318").replace(/\+/g, "") : ""; b.style.display = m ? "block" : "none"; });
  }
  function tag(x, y, text, cls) { const n = document.createElement("div"); n.className = "k2dbg k2dbg-tag " + (cls || ""); n.textContent = text; n.style.left = Math.min(innerWidth - 150, Math.max(4, x)) + "px"; n.style.top = Math.max(4, y) + "px"; document.body.appendChild(n); setTimeout(() => n.remove(), 1150); }
  function ripple(x, y, text, cls) {
    const n = document.createElement("div"); n.className = "k2dbg k2dbg-rip " + cls; n.style.left = x + "px"; n.style.top = y + "px"; document.body.appendChild(n); setTimeout(() => n.remove(), 950);
    const m = modStr({ shiftKey: R.mods.includes("shift"), altKey: R.mods.includes("alt"), ctrlKey: R.mods.includes("ctrl"), metaKey: R.mods.includes("cmd") });
    tag(x + 22, y - 30, text + (m ? "  " + m : ""), cls);
  }
  function keycap(text) { const k = document.createElement("div"); k.className = "k2dbg-key"; k.textContent = text; keys.appendChild(k); while (keys.children.length > 4) keys.firstChild.remove(); setTimeout(() => k.remove(), 1500); }
  // drag drawing: a start dot, the trail, an end dot with the distance
  let dLine = null, dDot0 = null, dTrail = null;
  const sv = (name, attrs) => { const n = document.createElementNS("http://www.w3.org/2000/svg", name); for (const k in attrs) n.setAttribute(k, attrs[k]); svg.appendChild(n); return n; };
  function dragStart(e) { dragClear(); dDot0 = sv("circle", { cx: e.clientX, cy: e.clientY, r: 6, fill: "#E4FF3A", stroke: "#141218", "stroke-width": 2 }); dTrail = sv("polyline", { points: e.clientX + "," + e.clientY, fill: "none", stroke: "#E4FF3A", "stroke-width": 2.5, "stroke-dasharray": "6 4", opacity: 0 }); }
  function dragMove(g, x, y) { if (!dTrail) return; if (g.maxDist >= 4) { dTrail.setAttribute("opacity", 0.9); dTrail.setAttribute("points", g.path.map((p) => p[1] + "," + p[2]).join(" ")); } }
  function dragEnd(g, x, y, e, gev) {
    if (!svg) return;
    const end = sv("circle", { cx: x, cy: y, r: 6, fill: "#ff4d5e", stroke: "#141218", "stroke-width": 2 });
    const lbl = sv("text", { x: x + 12, y: y + 22, fill: "#fff", "font-size": 12, "font-weight": 800, "paint-order": "stroke", stroke: "#141218", "stroke-width": 4 }); lbl.textContent = "DRAG " + gev.dx + "," + gev.dy + (gev.modsDown ? " [" + gev.modsDown + (gev.modsUp !== gev.modsDown ? " \u2192 " + (gev.modsUp || "none") : "") + "]" : "") + " " + Math.round(gev.ms) + "ms";
    const dot0 = dDot0, trail = dTrail; dDot0 = dTrail = null;
    hudLast("DRAG " + brief(g.target0) + " \u2192 " + gev.dx + "," + gev.dy + "  [" + (gev.modsDown || "no modifier") + (gev.modsUp !== gev.modsDown ? " \u2192 " + (gev.modsUp || "none") : "") + "]");
    setTimeout(() => { for (const n of [dot0, trail, end, lbl]) n && n.remove(); }, 1600);
  }
  function dragClear() { if (!svg) return; if (dDot0) dDot0.remove(); if (dTrail) dTrail.remove(); dDot0 = dTrail = null; }

  // live level meters: scrolling waveform + status for the DAW's own audio and the mic (is it on, is anything coming in)
  const MH = 75;
  function setupMeters() {
    const c = R.cap;
    R.meters = [
      { key: "daw", an: c.dawAn, cv: hudEl.cd, st: hudEl.sd, off: c.dawAn ? "" : "not found", hist: [], ticks: 0, live: 0, max: 0, recent: 0 },
      { key: "mic", an: c.micAn, cv: hudEl.cm, st: hudEl.sm, off: c.micAn ? "" : "off", hist: [], ticks: 0, live: 0, max: 0, recent: 0 },
    ];
    for (const m of R.meters) m.buf = m.an ? new Float32Array(m.an.fftSize) : null;
    R.meterTimer = setInterval(meterTick, 50); R.off.push(() => clearInterval(R.meterTimer));
  }
  function meterTick() {
    if (!R || !R.meters) return;
    for (const m of R.meters) {
      let peak = 0;
      if (m.an) { try { m.an.getFloatTimeDomainData(m.buf); } catch (e) { m.buf.fill(0); } for (let i = 0; i < m.buf.length; i++) { const a = Math.abs(m.buf[i]); if (a > peak) peak = a; } }
      m.hist.push(peak); if (m.hist.length > MH) m.hist.shift();
      m.ticks++; if (peak > 0.003) { m.live++; m.recent = m.ticks; } if (peak > m.max) m.max = peak;
      const cv = m.cv; if (!cv) continue;
      const g = cv.getContext("2d"), w = cv.width, h = cv.height; g.clearRect(0, 0, w, h);
      const sig = m.ticks - m.recent < 20;
      g.fillStyle = m.off ? "#3a3a44" : sig ? "#6dff9b" : "#555562";
      for (let i = 0; i < m.hist.length; i++) { const v = Math.min(1, Math.sqrt(m.hist[i])) * (h / 2 - 1); g.fillRect(i * 2, h / 2 - v - 0.5, 1.6, v * 2 + 1); }
      g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, h / 2, w, 1);
      m.st.className = "k2dbg-st " + (m.off ? "off" : sig ? "live" : "");
      m.st.textContent = m.off ? m.off : sig ? "\u25cf " + (20 * Math.log10(Math.max(peak, 1e-4))).toFixed(0) + " dB" : "\u25cb silent";
    }
  }
  const levelsOf = (S) => { const o = {}; for (const m of S.meters || []) o[m.key] = { present: !m.off, maxDb: m.max > 0 ? Math.round(20 * Math.log10(m.max)) : null, signalPct: m.ticks ? Math.round(m.live / m.ticks * 100) : 0 }; return o; };

  // ------------------------------------------------------------------ markers
  function marker(from) {
    if (!R) return;
    const id = R.markers.length + 1;
    const ev = log("marker", { id, from, held: heldNames(), tool: K().tool });
    R.markers.push({ id, n: ev.n, t: ev.t });
    if (hudEl.mk) hudEl.mk.textContent = id + " mark" + (id > 1 ? "s" : "");
    const m = document.createElement("div"); m.className = "k2dbg k2dbg-mark"; m.textContent = "\u2691 MARKER " + id; document.body.appendChild(m); setTimeout(() => m.remove(), 1700);
    frame.classList.remove("flash"); void frame.offsetWidth; frame.classList.add("flash");
    dirty({ n: ev.n, kind: "marker", t: ev.t });
  }

  // ------------------------------------------------------------------ capture: screen video, DAW audio, mic
  const VIDEO_MIMES = window.KT2_DEBUGREC_WEBM ? ["video/webm;codecs=vp8,opus", "video/webm"] : ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  const AUDIO_MIMES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  async function openOutput(folder) {
    const d = desk();
    if (d) { try { const r = await d.start(folder); return { native: true, dir: r.dir, path: r.path }; } catch (e) { return { native: false, err: String(e && e.message || e) }; } }
    return { native: false };
  }
  function startRecorder(R2, stream, file, mimes, bps, label) {
    const mime = mimes.find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } });
    if (!mime) throw new Error("no recording format for " + label);
    const ext = /mp4/.test(mime) ? "mp4" : "webm";
    const rec = new MediaRecorder(stream, { mimeType: mime, ...(bps.v ? { videoBitsPerSecond: bps.v } : {}), ...(bps.a ? { audioBitsPerSecond: bps.a } : {}) });
    const o = { rec, file: file + "." + ext, mime, bytes: 0, chunks: [], label, done: null, startedT: null };
    rec.ondataavailable = (e) => {
      if (!e.data || !e.data.size) return; o.bytes += e.data.size;
      if (label === "screen" && o.bytes < 700e6) o.chunks.push(e.data);   // kept for the review window (preview + cutting) as well as written to disk
      if (R2.out.native) R2.wq = R2.wq.then(() => e.data.arrayBuffer()).then((buf) => desk().write(R2.out.dir, o.file, new Uint8Array(buf), true)).catch((err) => { R2.writeErrors.push(o.file + ": " + (err && err.message)); });
      else if (label !== "screen") o.chunks.push(e.data);
    };
    o.done = new Promise((res) => { rec.onstop = res; });
    rec.onstart = () => { o.startedT = r1(now() - R2.t0); };
    rec.start(1000);
    return o;
  }
  async function getCapture() {
    const cap = { video: null, vStream: null, dawTap: null, mic: null, notes: {} };
    // screen
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        cap.vStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false, preferCurrentTab: true, selfBrowserSurface: "include", surfaceSwitching: "exclude", monitorTypeSurfaces: "exclude" });
        cap.notes.video = "ok";
      } else cap.notes.video = "this browser can't capture the screen";
    } catch (e) { cap.notes.video = "not available: " + (e && (e.name + " " + e.message)); }
    // DAW audio: tapped from the DAW's own output, so it is clean and needs no permission
    try {
      const d = window.purpPlaygroundDebug, src = d && (d.masterOut || d.master);
      if (d && d.ctx && src && src.connect) {
        const only = d.ctx.createMediaStreamDestination(), mix = d.ctx.createMediaStreamDestination(), an = d.ctx.createAnalyser(); an.fftSize = 1024;
        src.connect(only); src.connect(mix); src.connect(an);
        cap.dawAn = an;
        cap.dawTap = { ctx: d.ctx, src, only, mix, nodes: [only, mix, an] }; cap.notes.dawAudio = "ok (tapped after the master)";
        if (d.ctx.state === "suspended") cap.notes.dawAudioState = "the audio engine is suspended until something plays";
      } else cap.notes.dawAudio = "the DAW's audio output was not found";
    } catch (e) { cap.notes.dawAudio = "failed: " + (e && e.message); }
    // mic
    try {
      cap.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      cap.notes.mic = "ok";
      const mctx = cap.dawTap ? cap.dawTap.ctx : (cap.ownCtx = new (window.AudioContext || window.webkitAudioContext)());
      const ms = mctx.createMediaStreamSource(cap.mic), man = mctx.createAnalyser(); man.fftSize = 1024; ms.connect(man); cap.micAn = man; cap.micNodes = [ms, man];
      if (cap.dawTap) { const g = mctx.createGain(); g.gain.value = 1; ms.connect(g); g.connect(cap.dawTap.mix); cap.micNodes.push(g); }
    } catch (e) { cap.notes.mic = "not available: " + (e && (e.name + " " + e.message)); }
    return cap;
  }

  // ------------------------------------------------------------------ start / stop
  async function start() {
    if (R || starting) return;
    starting = true; setBtn("busy");
    try {
      wrapRun();
      const d = new Date(), song = (st() && st().session) || "";
      const folder = stampOf(d) + (song ? " - " + String(song).replace(/[^A-Za-z0-9 ._-]/g, "").trim().slice(0, 40) : "");
      const out = await openOutput(folder);
      const cap = await getCapture();           // the browser may ask which screen to share: the trace only starts after that
      R = { id: folder, folder, started: d, t0: now(), n: 0, events: [], byN: new Map(), cursor: [], gestures: [], markers: [], g: new Map(), gid: 0, held: new Map(), keyEv: new Map(), mods: "", buttons: 0, off: [], dropped: 0, noisy: {}, out, cap, wq: Promise.resolve(), pending: [], writeErrors: [], rec: [], cause: null, lastInput: null, wheel: null, domDirty: 0, mouse: null };
      R.prev = snapState(); R.prevDom = snapDom(); R.stateStart = safeState();
      buildOverlay(); hudKeys(); hudBtn(0); setupMeters();
      installProbes();
      on(window, "pointerdown", onDown, true); on(window, "pointermove", onMove, true); on(window, "pointerup", onUp, true); on(window, "pointercancel", onUp, true);
      on(window, "click", onClick, true); on(window, "dblclick", onDbl, true); on(window, "contextmenu", onCtx, true); on(window, "auxclick", onAux, true);
      on(window, "wheel", onWheel, { capture: true, passive: true }); on(window, "keydown", onKeyDown, true); on(window, "keyup", onKeyUp, true);
      R.sweep = setInterval(() => scan("sweep"), 500); R.off.push(() => clearInterval(R.sweep));
      if (out.native) { R.autosave = setInterval(() => { saveText(R, "report.partial.json", JSON.stringify(buildReport(true))); }, 30000); R.off.push(() => clearInterval(R.autosave)); }
      // recorders
      const rr = R.rec;
      try {
        if (cap.vStream) {
          const tracks = [...cap.vStream.getVideoTracks()];
          if (cap.dawTap) tracks.push(...cap.dawTap.mix.stream.getAudioTracks()); else if (cap.mic) tracks.push(...cap.mic.getAudioTracks());
          const o = startRecorder(R, new MediaStream(tracks), "video", VIDEO_MIMES, { v: 4000000, a: 128000 }, "screen"); rr.push(o);
          const vt = cap.vStream.getVideoTracks()[0]; if (vt) { vt.addEventListener("ended", () => { if (R) stop(); }); const s = vt.getSettings ? vt.getSettings() : {}; cap.settings = { w: s.width, h: s.height, fps: s.frameRate, surface: s.displaySurface }; }
        }
      } catch (e) { cap.notes.video = "recorder failed: " + (e && e.message); }
      try { if (cap.dawTap) rr.push(startRecorder(R, cap.dawTap.only.stream, "daw-audio", AUDIO_MIMES, { a: 192000 }, "daw")); } catch (e) { cap.notes.dawAudio += "; recorder failed: " + (e && e.message); }
      try { if (cap.mic) rr.push(startRecorder(R, cap.mic, "mic", AUDIO_MIMES, { a: 128000 }, "mic")); } catch (e) { cap.notes.mic += "; recorder failed: " + (e && e.message); }
      log("session", { what: "start", folder, native: out.native, capture: cap.notes, env: envInfo() });
      if (window.killtoyDesktop && window.killtoyDesktop.is && !desk()) flashNote("This KILLTOY app is older than the recorder update, so it can't save straight into the DEBUG folder. Quit and open the rebuilt KILLTOY.app. Until then SAVE asks where to put each file.");
      R.versionP = (window.killtoyDesktop && window.killtoyDesktop.info) ? window.killtoyDesktop.info().then((i) => { R.appInfo = i; }).catch(() => {}) : Promise.resolve();
      hudLast(cap.vStream ? "recording\u2026 (video + trace)" : "recording trace only. " + (cap.notes.video || ""));
      setBtn("on");
    } catch (e) { console.error(e); R = null; setBtn("off"); flashNote("Debug recorder could not start: " + (e && e.message)); }
    starting = false;
  }
  function safeState() { try { return JSON.stringify(st(), (k, v) => (BIGKEY.test(k) && Array.isArray(v) && v.length > 20 ? "[" + v.length + " items]" : typeof v === "string" && v.length > 400 ? v.slice(0, 400) + "\u2026" : v)); } catch (e) { return JSON.stringify({ error: "state not readable" }); } }
  function envInfo() {
    const flags = []; for (const k of Object.keys(window)) if (/^KT2_[A-Z0-9_]+$/.test(k) && window[k] === true) flags.push(k);
    const dbg = window.purpPlaygroundDebug; let audio = null; try { if (dbg && dbg.ctx) audio = { state: dbg.ctx.state, sampleRate: dbg.ctx.sampleRate, baseLatency: dbg.ctx.baseLatency }; } catch (e) { /* none */ }
    const s = st() || {};
    return { ua: navigator.userAgent, platform: navigator.platform, lang: navigator.language, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, screen: { w: screen.width, h: screen.height, availW: screen.availWidth, availH: screen.availHeight, dpr: devicePixelRatio }, window: { w: innerWidth, h: innerHeight, outerW: outerWidth, outerH: outerHeight }, desktop: !!window.killtoyDesktop, flagsOn: flags, audio, song: s.session, bpm: s.bpm, tracks: (s.tracks || []).length, scripts: [...document.scripts].map((x) => (x.src || "").split("/").pop()).filter(Boolean).slice(-8), memoryMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
  }

  function saveText(S, file, text) {
    if (!S) return Promise.resolve();
    if (S.out.native) return desk().write(S.out.dir, file, new TextEncoder().encode(text), false).catch((e) => S.writeErrors.push(file + ": " + (e && e.message)));
    (S.texts = S.texts || {})[file] = text; return Promise.resolve();   // web page: kept until SAVE, then downloaded
  }
  function download(name, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 4000); }

  async function stop() {
    if (!R || R.stopping) return; const S = R; S.stopping = true; setBtn("busy");
    try {
      clearTimeout(S.t1); clearTimeout(S.t2); S.scanning = false; scan("stop");
      for (const k of [...S.held.keys()]) { const h = S.held.get(k); if (now() - h.t > 4000) log("flag", { code: "key-held-long", detail: h.name + " was still down at the end (" + Math.round((now() - h.t) / 1000) + " s)" }); }
      log("session", { what: "stop" });
      const stateEnd = safeState();
      for (const o of S.rec) { try { if (o.rec.state !== "inactive") o.rec.stop(); } catch (e) { /* already stopped */ } }
      await Promise.race([Promise.all(S.rec.map((o) => o.done)), new Promise((r) => setTimeout(r, 6000))]);
      const c = S.cap;
      if (c.vStream) c.vStream.getTracks().forEach((t) => t.stop());
      if (c.mic) c.mic.getTracks().forEach((t) => t.stop());
      if (c.dawTap) { for (const n of c.dawTap.nodes) { try { c.dawTap.src.disconnect(n); } catch (e) { /* gone */ } } }
      for (const n of c.micNodes || []) { try { n.disconnect(); } catch (e) { /* gone */ } }
      if (c.ownCtx) { try { c.ownCtx.close(); } catch (e) { /* fine */ } }
      await S.versionP;
      S.duration = r1(now() - S.t0); S.levels = levelsOf(S); S.stateEnd = stateEnd; S.comments = [];
      const report = buildReport(false, S.duration, S);
      for (const f of S.off.splice(0)) { try { f(); } catch (e) { /* fine */ } }
      // written now (so a crash loses nothing); SAVE in the review window adds the comments and the trim
      await Promise.all([saveText(S, "report.json", JSON.stringify(report)), saveText(S, "summary.md", buildSummary(report)), saveText(S, "state-start.json", S.stateStart), saveText(S, "state-end.json", stateEnd)]);
      await S.wq;
      if (S.out.native) { try { if (desk().remove) await desk().remove(S.out.dir, "report.partial.json"); } catch (e) { /* fine */ } }
      R = null; setBtn("off");
      openReview(S, report);
    } catch (e) { console.error(e); R = null; setBtn("off"); flashNote("Debug recorder: saving failed: " + (e && e.message)); }
  }

  // ------------------------------------------------------------------ the review window (after STOP): play, trim, comment, open in Finder, SAVE
  let review = null;
  const fmtT = (sec) => { sec = Math.max(0, sec); const m = Math.floor(sec / 60); return m + ":" + (sec - m * 60).toFixed(1).padStart(4, "0"); };
  function openReview(S, report) {
    if (review) closeReview();
    const vrec = S.rec.find((o) => /^video\./.test(o.file));
    const vBytes = vrec ? vrec.chunks.reduce((n, b) => n + b.size, 0) : 0;
    const url = vrec && vrec.chunks.length && vBytes < 700e6 ? URL.createObjectURL(new Blob(vrec.chunks, { type: vrec.mime })) : null;
    const off = report.videoOffsetMs || 0;
    const bg = document.createElement("div"); bg.className = "k2dbgrv-bg";
    const where = S.out.native ? S.out.path : "Downloads folder, files start with \"" + S.folder + "__\" (they appear when you press SAVE)";
    const names = [...S.rec.map((o) => o.file), "report.json", "summary.md", "state-start.json", "state-end.json", "comments.json"];
    bg.innerHTML = `<div class="k2dbgrv"><div class="k2dbgrv-top"><b>Saved in:</b> <span data-r="path"></span><br><b>Name:</b> ${esc(S.folder)} &nbsp;\u00b7&nbsp; ${esc(names.join("  \u00b7  "))}</div>
<div class="k2dbgrv-h">Debug session ready</div>
<div class="k2dbgrv-main"><div class="k2dbgrv-vid"><video controls playsinline></video><div class="k2dbgrv-trim" data-r="trim"><div class="sel"></div><div class="h" data-h="a"></div><div class="h" data-h="b"></div><div class="ph"></div></div><div class="k2dbgrv-trimt" data-r="trimt"></div></div>
<div class="k2dbgrv-side"><div class="k2dbgrv-list" data-r="list"></div>
<div class="k2dbgrv-add"><input type="text" placeholder="Write a comment at this moment\u2026" data-r="in"><button class="b" data-a="add">Add</button></div>
<div class="k2dbgrv-hint">Each comment saves with the video time it was written at. Click a time to jump there.</div></div></div>
<div class="k2dbgrv-foot"><button class="b" data-a="reveal">Open in Finder</button><span class="sp" data-r="info"></span><button class="b save" data-a="save">Save</button></div></div>`;
    bg.querySelector('[data-r="path"]').textContent = where;
    document.body.appendChild(bg);
    const vidBox = bg.querySelector(".k2dbgrv-vid"), v = bg.querySelector("video"), list = bg.querySelector('[data-r="list"]'), input = bg.querySelector('[data-r="in"]'), info = bg.querySelector('[data-r="info"]');
    const bar = bg.querySelector('[data-r="trim"]'), trimT = bg.querySelector('[data-r="trimt"]'), selEl = bar.querySelector(".sel"), hA = bar.querySelector('[data-h="a"]'), hB = bar.querySelector('[data-h="b"]'), ph = bar.querySelector(".ph");
    const revealBtn = bg.querySelector('[data-a="reveal"]');
    if (!(S.out.native && desk() && desk().reveal)) { revealBtn.disabled = true; revealBtn.title = S.out.native ? "Needs the next app update" : "Only in the desktop app"; }
    const comments = S.comments;
    const fallbackDur = Math.max(1, (S.duration - off) / 1000);
    const trim = { a: 0, b: fallbackDur, dur: fallbackDur };
    const durNow = () => (v && isFinite(v.duration) && v.duration > 0 ? v.duration : fallbackDur);
    const layout = () => {
      const d = trim.dur;
      selEl.style.left = trim.a / d * 100 + "%"; selEl.style.width = (trim.b - trim.a) / d * 100 + "%";
      hA.style.left = trim.a / d * 100 + "%"; hB.style.left = trim.b / d * 100 + "%";
      bar.querySelectorAll(".cm").forEach((n) => n.remove());
      for (const c of comments) { const m = document.createElement("div"); m.className = "cm"; m.style.left = c.vt / d * 100 + "%"; bar.appendChild(m); }
      const cut = trim.a > 0.15 || trim.b < d - 0.15;
      trimT.textContent = cut ? `Keeping ${fmtT(trim.a)} \u2013 ${fmtT(trim.b)}  (${fmtT(trim.b - trim.a)} of ${fmtT(d)}). The front and back are cut when you press Save.` : `Whole recording, ${fmtT(d)}. Drag the yellow edges to cut the front or back.`;
    };
    const noVideo = !url;
    if (url) {
      v.src = url;
      v.addEventListener("loadedmetadata", () => {
        if (!isFinite(v.duration)) { v.currentTime = 1e101; v.addEventListener("timeupdate", function f() { v.removeEventListener("timeupdate", f); v.currentTime = 0; trim.dur = trim.b = durNow(); layout(); }); }
        else { const was = trim.b >= trim.dur - 0.01; trim.dur = durNow(); if (was) trim.b = trim.dur; layout(); }
      });
      v.addEventListener("timeupdate", () => { ph.style.left = v.currentTime / trim.dur * 100 + "%"; if (!v.paused && v.currentTime >= trim.b) v.pause(); });
      v.addEventListener("play", () => { if (v.currentTime < trim.a || v.currentTime >= trim.b - 0.05) v.currentTime = trim.a; });
    } else {
      vidBox.innerHTML = '<div class="k2dbgrv-empty"></div>'; vidBox.firstChild.textContent = vrec ? "Video is too big to preview here, it is saved in the folder." : "No video in this session (" + (S.cap.notes.video || "not recorded") + "). Trace and audio are saved.";
    }
    // drag the yellow edges
    const timeAt = (clientX) => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * trim.dur; };
    for (const h of [hA, hB]) {
      h.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); h.setPointerCapture(e.pointerId); h._drag = true; });
      h.addEventListener("pointermove", (e) => {
        if (!h._drag) return; const t = timeAt(e.clientX);
        if (h === hA) trim.a = Math.min(Math.max(0, t), trim.b - 0.5); else trim.b = Math.max(Math.min(trim.dur, t), trim.a + 0.5);
        layout(); if (v && v.tagName === "VIDEO") { v.pause(); v.currentTime = h === hA ? trim.a : Math.max(trim.a, trim.b - 0.05); }
      });
      h.addEventListener("pointerup", (e) => { h._drag = false; try { h.releasePointerCapture(e.pointerId); } catch (err) { /* fine */ } });
    }
    bar.addEventListener("pointerdown", (e) => { if (e.target.closest(".h")) return; if (v && v.tagName === "VIDEO") v.currentTime = timeAt(e.clientX); });
    const draw = () => {
      comments.sort((a, b) => a.vt - b.vt);
      list.innerHTML = comments.length ? "" : '<div class="k2dbgrv-empty">No comments yet.</div>';
      for (const c of comments) {
        const row = document.createElement("div"); row.className = "k2dbgrv-c";
        const t = document.createElement("button"); t.className = "t"; t.textContent = fmtT(c.vt); t.onclick = () => { if (v && v.tagName === "VIDEO") v.currentTime = Math.max(0, c.vt); };
        const tx = document.createElement("span"); tx.textContent = c.text;
        const x = document.createElement("button"); x.className = "x"; x.textContent = "\u00d7"; x.title = "Remove"; x.onclick = () => { comments.splice(comments.indexOf(c), 1); draw(); layout(); };
        row.append(t, tx, x); list.appendChild(row);
      }
      info.textContent = comments.length + " comment" + (comments.length === 1 ? "" : "s") + " \u00b7 " + report.anomalies.length + " things flagged automatically";
    };
    const add = () => {
      const text = input.value.trim(); if (!text) return;
      const vt = v && v.tagName === "VIDEO" && isFinite(v.currentTime) ? Math.round(v.currentTime * 1000) / 1000 : 0;
      comments.push({ id: comments.length + 1, vt, t: r1(vt * 1000 + off), text, wroteAt: new Date().toISOString() });
      input.value = ""; draw(); layout(); list.scrollTop = list.scrollHeight;
    };
    input.addEventListener("focus", () => { if (v && v.tagName === "VIDEO" && !v.paused) v.pause(); });   // typing pauses the video at that moment
    input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); add(); } });
    input.addEventListener("keyup", (e) => e.stopPropagation()); input.addEventListener("keypress", (e) => e.stopPropagation());
    bg.addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "add") add();
      else if (a.dataset.a === "reveal") { try { await desk().reveal(S.out.dir); } catch (err) { info.textContent = "Could not open Finder: " + (err && err.message); } }
      else if (a.dataset.a === "save") { a.disabled = true; try { await finishSave(S, report, comments, trim, noVideo ? null : url, vrec, (txt) => { a.textContent = txt; }); } finally { closeReview(); } }
    });
    review = { bg, url };
    draw(); layout();
  }
  function closeReview() { if (!review) return; try { if (review.url) URL.revokeObjectURL(review.url); } catch (e) { /* fine */ } review.bg.remove(); review = null; }

  // cuts a time range out of a recorded video by playing it into a new recorder (no extra tools needed)
  function cutVideo(url, a, b, mime, onProg) {
    return new Promise((resolve, reject) => {
      const v = document.createElement("video"); v.src = url; v.preload = "auto"; v.playsInline = true; v.muted = true; v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px";
      document.body.appendChild(v);
      const fail = (e) => { v.remove(); reject(e instanceof Error ? e : new Error(String(e))); };
      const go = () => {
        v.currentTime = a;
        v.onseeked = () => {
          v.onseeked = null;
          let stream; try { stream = v.captureStream ? v.captureStream() : null; } catch (e) { return fail(e); }
          if (!stream) return fail("this browser can't cut video");
          const chunks = []; let rec;
          try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000, audioBitsPerSecond: 128000 }); } catch (e) { return fail(e); }
          rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = () => { v.pause(); v.remove(); resolve(new Blob(chunks, { type: mime })); };
          const done = () => { if (rec.state !== "inactive") rec.stop(); };
          v.ontimeupdate = () => { if (onProg) onProg(Math.min(1, (v.currentTime - a) / Math.max(0.1, b - a))); if (v.currentTime >= b) { v.ontimeupdate = null; done(); } };
          v.onended = done;
          rec.start(500);
          v.play().catch(fail);
        };
      };
      v.onerror = () => fail("the video could not be read");
      v.onloadedmetadata = () => { if (!isFinite(v.duration)) { v.currentTime = 1e101; v.ontimeupdate = () => { v.ontimeupdate = null; go(); }; } else go(); };
    });
  }
  // the trace, cut to the same range: events outside it go, the clock (t) stays, and the video offset moves so video time = t - offset still holds
  function trimmedSession(S, t0, t1) {
    const inR = (e) => e.t >= t0 && e.t <= t1;
    const events = S.events.filter(inR), byN = new Map(); for (const e of events) byN.set(e.n, e);
    return { ...S, events, byN, gestures: S.gestures.filter(inR), markers: S.markers.filter(inR), cursor: S.cursor.filter((c) => c[0] >= t0 && c[0] <= t1) };
  }
  async function writeBlob(S, file, blob) {
    if (S.out.native) { const CH = 4 * 1024 * 1024; await desk().write(S.out.dir, file, new Uint8Array(0), false); for (let i = 0; i < blob.size; i += CH) { const buf = await blob.slice(i, i + CH).arrayBuffer(); await desk().write(S.out.dir, file, new Uint8Array(buf), true); } }
    else (S.extraBlobs = S.extraBlobs || {})[file] = blob;
  }
  async function finishSave(S, report, comments, trim, url, vrec, say) {
    try {
      const off = report.videoOffsetMs || 0, cut = !!url && (trim.a > 0.15 || trim.b < trim.dur - 0.15);
      let rep = report, kept = comments.map((c) => ({ ...c }));
      if (cut) {
        say("Cutting video\u2026 0%");
        const blob = await cutVideo(url, trim.a, trim.b, vrec.mime, (p) => say("Cutting video\u2026 " + Math.round(p * 100) + "%"));
        const file = "video-trimmed." + (/mp4/.test(vrec.mime) ? "mp4" : "webm");
        say("Writing\u2026"); await writeBlob(S, file, blob);
        const t0 = r1(off + trim.a * 1000), t1 = r1(off + trim.b * 1000);
        const S2 = trimmedSession(S, t0, t1);
        rep = buildReport(false, S.duration, S2);
        rep.videoOffsetMs = t0; rep.session.durationMs = r1((trim.b - trim.a) * 1000);
        rep.capture.files.push({ file, mime: vrec.mime, bytes: blob.size, startedAtT: t0, note: "the cut video: video time = t - videoOffsetMs. video.* is the untouched original." });
        rep.trim = { originalVideoSeconds: r1(trim.dur), keptFromVideoSeconds: r1(trim.a), keptToVideoSeconds: r1(trim.b), keptTraceFromT: t0, keptTraceToT: t1, droppedEvents: S.events.length - S2.events.length };
        kept = kept.filter((c) => c.vt >= trim.a && c.vt <= trim.b).map((c) => ({ ...c, originalVt: c.vt, vt: r1((c.vt - trim.a) * 1000) / 1000 }));
        if (kept.length < comments.length) rep.trim.commentsOutsideTheCut = comments.length - kept.length;
      }
      say("Saving\u2026");
      rep.comments = kept; S.comments = comments;
      await Promise.all([saveText(S, "report.json", JSON.stringify(rep)), saveText(S, "summary.md", buildSummary(rep)), saveText(S, "comments.json", JSON.stringify({ session: S.folder, videoOffsetMs: rep.videoOffsetMs, trim: rep.trim || null, comments: kept }, null, 1))]);
      await S.wq;
      if (!S.out.native) {
        const base = S.folder + "__";
        for (const f of Object.keys(S.texts || {})) download(base + f, new Blob([S.texts[f]], { type: "text/plain" }));
        for (const f of Object.keys(S.extraBlobs || {})) download(base + f, S.extraBlobs[f]);
        for (const o of S.rec) if (o.chunks.length) download(base + o.file, new Blob(o.chunks, { type: o.mime }));
      }
      lastSaved = { path: S.out.native ? S.out.path : null, folder: S.folder, comments: kept.length, cut };
      flashNote("Saved \u2192 " + (S.out.native ? S.out.path : "Downloads (" + S.folder + "__\u2026)") + (S.writeErrors.length ? "\nProblems: " + S.writeErrors.slice(0, 3).join("; ") : ""));
      try { if (typeof toast === "function") toast("Debug session saved"); } catch (e) { /* no toast */ }
    } catch (e) { console.error(e); flashNote("Saving failed: " + (e && e.message)); }
  }
  let lastSaved = null;
  function flashNote(text) { const n = document.createElement("div"); n.className = "k2dbg k2dbg-note"; n.textContent = text; document.body.appendChild(n); setTimeout(() => n.remove(), 9200); }

  // ------------------------------------------------------------------ the report and the summary
  function buildReport(partial, duration, SS) {
    const S = SS || R, dur = duration != null ? duration : r1(now() - S.t0);
    const video = S.rec.find((o) => /^video\./.test(o.file));
    return {
      tool: "KILLTOY debug recorder", version: VERSION, partial: !!partial,
      session: { id: S.id, song: (S.prev && S.prev.out && S.prev.out["s.session"]) || null, startedAt: S.started.toISOString(), durationMs: dur, folder: S.out.path || null },
      read_me: "t / startedAt are milliseconds since the recording began (trace clock). The video's burned-in 'T+' clock in the panel shows the same clock, so any video frame maps to events with the same t. videoOffsetMs = how many ms after t=0 the video file's first frame was taken (video time = t - videoOffsetMs). Event types: pointerdown/up, click, dblclick, contextmenu, gesture (a whole click/drag with start+end target and modifiers), wheel, keydown/keyup, cmd (a DAW command the UI ran, with caller code location), state (diff of app state after an event), dom (clips as drawn on screen: colour/class/place), error, console, toast, stall, flag, marker. Paths like s.tracks[t3].clips[c12].start are exact state paths.",
      env: envInfo(), app: S.appInfo || null,
      capture: { notes: S.cap.notes, levels: levelsOf(S), settings: S.cap.settings || null, files: S.rec.map((o) => ({ file: o.file, mime: o.mime, bytes: o.bytes, startedAtT: o.startedT })), writeErrors: S.writeErrors },
      videoOffsetMs: video ? video.startedT : null,
      markers: S.markers, comments: S.comments || [], noisyPaths: Object.keys(S.noisy), droppedEvents: S.dropped,
      counts: countBy(S.events, "type"),
      anomalies: partial ? [] : analyse(S),
      gestures: S.gestures.map((g) => ({ id: g.id, t: g.t, kind: g.kind, clicks: g.clicks, button: g.button, modsDown: g.modsDown, modsUp: g.modsUp })),
      events: S.events,
      replay: { viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio }, cursor: S.cursor },
    };
  }
  const countBy = (a, k) => { const o = {}; for (const e of a) o[e[k]] = (o[e[k]] || 0) + 1; return o; };

  const CREATES = /dup|copy|paste|split|add|draw|import|record|take|create|new|compound|slice|undo|redo|open|load|apply|drop|join|make|break|bounce|render|comp|layer|insert/i;
  const DELETES = /delete|remove|cut|undo|redo|open|load|clear|consolidate|join|flatten|merge|new|replace|compound|break|time/i;
  const BULK = /undo|redo|open|load|import|bpm|tempo|key|time|snap|zoom|align|quantize|warp/i;
  function recentInput(S, t, window_ = 1500) {
    for (let i = S.events.length - 1; i >= 0; i--) { const e = S.events[i]; if (e.t > t) continue; if (t - e.t > window_) break; if (e.type === "gesture" || e.type === "keydown" || e.type === "wheel") return e; }
    return null;
  }
  const inputText = (e) => !e ? "no input just before (not caused by the mouse or keyboard)" : e.type === "gesture" ? `${e.kind} (${e.button}) with ${e.modsDown || "no modifier"}${e.modsUp !== e.modsDown ? " \u2192 " + (e.modsUp || "none") + " at release" : ""} on ${brief(e.from.target)} at t=${e.t}` : e.type === "keydown" ? `key ${e.chord} at t=${e.t}` : `scroll at t=${e.t}`;
  const causeEv = (S, ev) => (ev.after && S.byN.get(ev.after.n)) || null;
  const causeCmds = (S, ev) => ((ev.after && ev.after.cmds) || []).map((n) => S.byN.get(n)).filter(Boolean);
  function analyse(S) {
    const A = [];
    const add = (sev, code, ev, title, detail) => A.push({ sev, code, t: ev.t, n: ev.n, title, detail: detail || "" });
    const evs = S.events;
    // errors
    const seenErr = {};
    for (const e of evs) {
      if (e.type === "error") { const k = e.message; if (seenErr[k]) { seenErr[k].count++; continue; } const a = { sev: "high", code: "js-error", t: e.t, n: e.n, title: "JavaScript error: " + e.message, detail: (e.at ? "at " + e.at + "\n" : "") + (e.stack || ""), count: 1 }; seenErr[k] = a; A.push(a); }
      else if (e.type === "console" && e.level === "error") add("high", "console-error", e, "console.error: " + e.msg, e.caller ? "logged from " + e.caller : "");
      else if (e.type === "console") add("low", "console-warn", e, "console.warn: " + e.msg, e.caller ? "logged from " + e.caller : "");
      else if (e.type === "resource-error") add("med", "resource-error", e, "A file failed to load: " + e.url);
      else if (e.type === "toast" && e.error) add("med", "error-toast", e, "The app showed an error message: " + e.text);
      else if (e.type === "stall" && e.ms >= 250) add("med", "freeze", e, "The page froze for " + e.ms + " ms", recentInput(S, e.t) ? "right after: " + inputText(recentInput(S, e.t)) : "");
      else if (e.type === "longtask" && e.ms >= 250) add("low", "long-task", e, "Main thread busy for " + e.ms + " ms");
      else if (e.type === "flag") add(e.code === "drag-state-after-release" ? "high" : "med", e.code, e, e.code.replace(/-/g, " "), e.detail);
      else if (e.type === "cmd") {
        if (e.result && e.result.error) add("high", "command-error", e, `Command ${e.cmd} answered with an error: ${e.result.error}`, `args ${e.args || ""}\ncalled from ${e.caller || "?"}\n${inputText(recentInput(S, e.t))}`);
        if (e.threw) add("high", "command-threw", e, `Command ${e.cmd} threw: ${e.threw}`, `called from ${e.caller || "?"}`);
      }
    }
    // the same command twice in a blink (a double handler: one click, two clips)
    const cmds = evs.filter((e) => e.type === "cmd");
    for (let i = 1; i < cmds.length; i++) { const a = cmds[i - 1], b = cmds[i]; if (a.cmd === b.cmd && a.args === b.args && b.t - a.t < 40 && !/drag":true/.test(b.args || "") && !/^(getState|undo|redo|togglePlay|seek|setPlayhead)/.test(b.cmd)) add("med", "double-command", b, `${b.cmd} ran twice within ${r1(b.t - a.t)} ms with the same arguments`, `args ${b.args}\nfirst caller ${a.caller}\nsecond caller ${b.caller}\nIf this made two of something, two handlers are firing for one input.`); }
    // drag steps after the mouse was let go
    const downs = [], ups = [];
    for (const e of evs) { if (e.type === "pointerdown") downs.push(e.t); if (e.type === "pointerup") ups.push(e.t); }
    for (const c of cmds) if (/"drag":true/.test(c.args || "")) { const lastUp = ups.filter((u) => u <= c.t).pop(), lastDown = downs.filter((d) => d <= c.t).pop(); if (lastUp != null && (lastDown == null || lastUp > lastDown) && c.t - lastUp > 250) add("high", "drag-after-release", c, `A drag step (${c.cmd}) ran ${Math.round(c.t - lastUp)} ms after the mouse was released`, `mouse was released at t=${lastUp}; args ${c.args}\ncalled from ${c.caller}`); }
    // state and screen changes without a matching command
    for (const e of evs) {
      if (e.type === "state") {
        const cs = causeCmds(S, e), cause = cs.find((c) => /dup/i.test(c.cmd)) || cs.find((c) => CREATES.test(c.cmd) || DELETES.test(c.cmd)) || cs[cs.length - 1] || causeEv(S, e), cname = cause && cause.type === "cmd" ? cause.cmd : null, argsTxt = cs.map((c) => c.args || "").join(" ") || (cause && cause.args) || "";
        const inp = recentInput(S, e.t);
        for (const a of e.added) if (/^(clips|tracks|sections)$/.test(a.kind)) {
          const id = (a.fields || {}).id;
          if (cname && /dup/i.test(cname)) add("med", "duplicate-check", e, `${a.kind.slice(0, -1)} ${id}${a.label ? ' "' + a.label + '"' : ""} was created by ${cname}`, `${inputText(inp)}\nmodifiers held when the command ran: ${cause.mods || "none"}; keys down: ${(cause.held || []).join(" ") || "none"}\ncalled from ${cause.caller}\nCheck: was a duplicate really asked for?`);
          else if (!cname || !CREATES.test(cname)) add("high", "appeared-unasked", e, `A ${a.kind.slice(0, -1)} ${id}${a.label ? ' "' + a.label + '"' : ""} appeared, but no command that creates things ran (${cname || "no command at all"})`, `${inputText(inp)}\nfields: ${JSON.stringify(a.fields)}`);
        }
        for (const r of e.removed) if (/^(clips|tracks|sections)$/.test(r.kind)) {
          const id = (r.fields || {}).id;
          if (!cname || !DELETES.test(cname)) add("high", "vanished-unasked", e, `A ${r.kind.slice(0, -1)} ${id}${r.label ? ' "' + r.label + '"' : ""} disappeared, but no delete-type command ran (${cname || "no command at all"})`, `${inputText(inp)}\nfields it had: ${JSON.stringify(r.fields)}`);
        }
        if (cname && !BULK.test(cname)) for (const c of e.changes) {
          const m = /^(.*clips\[([^\]]+)\])\.(.+)$/.exec(c.p); if (!m) continue;
          if (!/(color|colour|hue|start|offset|length|end|track|lane|mute|gain|name|role|pitch)/i.test(m[3]) || m[3].includes(".")) continue;
          if (argsTxt.includes(m[2])) continue;
          add("med", "untouched-clip-changed", e, `Clip ${m[2]}${e.changes.length ? "" : ""} changed ${m[3]}: ${c.from} \u2192 ${c.to}, but ${cname} did not name this clip`, `args ${argsTxt}\n${inputText(inp)}\n(May be fine if ${cname} works on the selection.)`);
        }
      } else if (e.type === "dom") {
        const cs = causeCmds(S, e), cause = cs[cs.length - 1] || causeEv(S, e), cname = cause && cause.type === "cmd" ? cause.cmd : null, argsTxt = cs.map((c) => c.args || "").join(" ") || (cause && cause.args) || "";
        for (const c of e.changed) if (c.what.bg || c.what.bd) {
          if (c.what.cls) continue;      // a class changed too (selected, playing): that tint is expected
          if (argsTxt.includes(c.id)) continue;
          add("med", "colour-changed-on-screen", e, `Clip ${c.id}${c.label ? ' "' + c.label + '"' : ""} changed colour on screen: ${(c.what.bg || c.what.bd)[0]} \u2192 ${(c.what.bg || c.what.bd)[1]}`, `command: ${cname || "none"}; ${inputText(recentInput(S, e.t))}\nNo class change and the command did not name this clip.`);
        }
        if (e.removed.length && !(cause && cname && DELETES.test(cname))) { const st0 = S.events.find((x) => x.type === "state" && Math.abs(x.t - e.t) < 300 && x.removed.some((r) => r.kind === "clips")); if (!st0) add("med", "clip-vanished-from-screen", e, `${e.removed.length} clip(s) left the screen without leaving the state: ${e.removed.slice(0, 5).join(", ")}`, "They may only be scrolled out of view.");}
      }
    }
    // inputs that did nothing
    let dead = 0;
    const reacted = (t, ms) => evs.some((x) => x.t > t && x.t <= t + ms && (x.type === "cmd" || x.type === "state" || x.type === "dom" || x.type === "toast"));
    for (const g of S.gestures) {
      if (dead >= 20) break; if (g.kind === "drag" && g.dist < 4) continue;
      const tg = g.from.target; if (!tg || /debugrec|k2dbg/.test(tg.sel + tg.path)) continue;
      const interesting = tg.clipId || /button|^a\b|\[data-|kt-tool|\.btn/.test(tg.sel) || (tg.path || "").includes("button");
      if (interesting && !reacted(g.t0 || g.t - g.ms, g.ms + 700)) { dead++; A.push({ sev: "low", code: "dead-input", t: g.t, n: g.n, title: `${g.kind} on ${brief(tg)} had no visible effect`, detail: `no command, state or screen change within 700 ms. tool=${g.tool}, modifiers ${g.modsDown || "none"}` }); }
    }
    for (const e of evs) if (e.type === "keydown" && /[\u2318\u2303\u2325]/.test(e.chord) && !e.editable && dead < 30 && !reacted(e.t, 700)) { dead++; A.push({ sev: "low", code: "dead-shortcut", t: e.t, n: e.n, title: `shortcut ${e.chord} had no visible effect`, detail: `defaultPrevented=${e.prevented}` }); }
    const order = { high: 0, med: 1, low: 2 };
    A.sort((x, y) => order[x.sev] - order[y.sev] || x.t - y.t);
    return A;
  }

  function tl(ev, off) {
    const vt = mmss(ev.t - (off || 0)), head = `[${vt} | t=${ev.t} #${ev.n}]`;
    switch (ev.type) {
      case "gesture": { const m = ev.modsDown ? ev.modsDown : "no modifier"; return `${head} **${ev.kind.toUpperCase()}** (${ev.button}${ev.clicks > 1 ? " \u00d7" + ev.clicks : ""}) [${m}${ev.modsUp !== ev.modsDown ? " \u2192 " + (ev.modsUp || "none") : ""}] on ${brief(ev.from.target)}${ev.kind === "drag" ? ` \u2192 ${brief(ev.to.target)} (\u0394${ev.dx},${ev.dy}px, ${Math.round(ev.ms)} ms${ev.modChanges.length ? ", modifiers changed mid-drag" : ""})` : ""} tool=${ev.tool}`; }
      case "keydown": return `${head} KEY ${ev.chord}${ev.heldMs ? " (held " + ev.heldMs + " ms)" : ""}${ev.editable ? " [typing in a box]" : ""}${ev.prevented ? " [page handled it]" : ""}`;
      case "wheel": return `${head} SCROLL \u0394y ${ev.dy} \u0394x ${ev.dx} over ${Math.round(ev.ms)} ms [${ev.mods || "no modifier"}]${ev.pinch ? " (pinch/zoom)" : ""} on ${brief(ev.target)}`;
      case "cmd": return `${head} CMD ${ev.cmd} ${ev.args || ""} \u2192 ${ev.threw ? "THREW " + ev.threw : ev.result ? JSON.stringify(ev.result) : "(pending)"} ${ev.ms != null ? ev.ms + " ms" : ""}  \u2190 ${ev.caller || "?"}`;
      case "state": return `${head} STATE${ev.after ? " after #" + ev.after.n + " " + ev.after.kind : ""}: ${[...ev.added.map((a) => "+" + a.kind + " " + (a.fields.id || "") + (a.label ? ' "' + a.label + '"' : "")), ...ev.removed.map((a) => "\u2212" + a.kind + " " + (a.fields.id || "") + (a.label ? ' "' + a.label + '"' : "")), ...ev.changes.slice(0, 6).map((c) => `${c.p.replace(/^s\./, "")}: ${c.from} \u2192 ${c.to}`)].join("; ")}${ev.changes.length > 6 ? " \u2026+" + (ev.changes.length - 6) + " more" : ""}`;
      case "dom": return `${head} SCREEN: ${[ev.added.length && "+" + ev.added.length + " clip(s) " + ev.added.slice(0, 4).join(","), ev.removed.length && "\u2212" + ev.removed.length + " clip(s) " + ev.removed.slice(0, 4).join(","), ...ev.changed.slice(0, 4).map((c) => `${c.id}${c.label ? ' "' + c.label + '"' : ""} ${Object.entries(c.what).map(([k, v]) => k + " " + v[0] + "\u2192" + v[1]).join(", ")}`)].filter(Boolean).join("; ")}`;
      case "error": return `${head} **ERROR** ${ev.message} ${ev.at || ""}`;
      case "console": return `${head} console.${ev.level}: ${ev.msg}`;
      case "toast": return `${head} TOAST${ev.error ? " (error)" : ""}: ${ev.text}`;
      case "marker": return `${head} \u2691 **MARKER ${ev.id}** (${ev.from})`;
      case "flag": return `${head} FLAG ${ev.code}: ${ev.detail}`;
      case "stall": return `${head} FREEZE ${ev.ms} ms`;
      case "window": return `${head} window ${ev.what}`;
      case "clipboard": return `${head} clipboard ${ev.what}`;
      case "htmldrag": return `${head} html ${ev.what} ${brief(ev.target)}`;
      case "session": return `${head} session ${ev.what}`;
      default: return null;
    }
  }
  function buildSummary(rep) {
    const off = rep.videoOffsetMs || 0, S = R, evs = rep.events, L = [];
    const hasV = rep.capture.files.some((f) => /^video\./.test(f.file));
    L.push(`# KILLTOY debug session ${rep.session.id}`, "");
    L.push(`- Song: ${rep.session.song || "?"} \u00b7 length ${mmss(rep.session.durationMs)} \u00b7 started ${rep.session.startedAt}`);
    L.push(`- App: ${rep.app ? "desktop v" + rep.app.version + " (" + rep.app.platform + ")" : rep.env.desktop ? "desktop" : "web page"} \u00b7 ${rep.env.platform} \u00b7 window ${rep.env.window.w}\u00d7${rep.env.window.h} @${rep.env.screen.dpr}x \u00b7 flags on: ${rep.env.flagsOn.join(", ") || "none"}`);
    L.push(`- Capture: video ${rep.capture.notes.video || "?"} \u00b7 DAW audio ${rep.capture.notes.dawAudio || "?"} \u00b7 mic ${rep.capture.notes.mic || "?"}`);
    L.push(`- Time: ${hasV ? `the video's first frame is trace time t=${off} ms; video time = t \u2212 ${off} ms. The on-screen panel also burns the trace clock ("T+") into the video.` : "no video in this session."} Lines below show [video time | trace t | event #].`);
    L.push(`- Files: ${rep.capture.files.map((f) => f.file).join(", ") || "(no media)"}, report.json (full trace), state-start.json, state-end.json`, "");
    const lv = rep.capture.levels || {};
    L.splice(5, 0, `- Levels: DAW audio ${lv.daw ? (lv.daw.present ? "present, peak " + lv.daw.maxDb + " dB, signal " + lv.daw.signalPct + "% of the time" : "NOT captured") : "?"} \u00b7 mic ${lv.mic ? (lv.mic.present ? "present, peak " + lv.mic.maxDb + " dB, signal " + lv.mic.signalPct + "% of the time" : "NOT captured") : "?"}`);
    if (rep.trim) L.splice(6, 0, `- CUT: Eman trimmed the recording. video-trimmed.* keeps video seconds ${rep.trim.keptFromVideoSeconds}\u2013${rep.trim.keptToVideoSeconds} of ${rep.trim.originalVideoSeconds}. This report only holds events inside that range (${rep.trim.droppedEvents} dropped); trace time t is unchanged, the video offset above already accounts for the cut. video.* is the untouched original.`);
    const cm = rep.comments || [];
    if (cm.length) {
      L.push("## Eman's comments on the video (written while watching it back)", "");
      for (const c of cm) {
        L.push(`### Comment ${c.id} at video ${mmss(c.vt * 1000)} (t=${c.t}): "${c.text}"`, "What the app was doing around that moment (4 s before to 2 s after):");
        for (const e of evs) if (e.t >= c.t - 4000 && e.t <= c.t + 2000) { const l = tl(e, off); if (l) L.push("- " + l); }
        const near = rep.anomalies.filter((a) => a.t >= c.t - 4000 && a.t <= c.t + 2000);
        if (near.length) { L.push("", "Anomalies close to this comment:"); for (const a of near) L.push(`- (${a.sev}) ${a.title} [t=${a.t}]`); }
        L.push("");
      }
    }
    const mk = rep.markers;
    if (mk.length) {
      L.push("## Markers (Eman pressed MARK here: start with these)", "");
      for (const m of mk) {
        L.push(`### \u2691 Marker ${m.id} at ${mmss(m.t - off)} (t=${m.t})`, "What happened in the 6 seconds before:");
        for (const e of evs) if (e.t >= m.t - 6000 && e.t <= m.t + 1500 && e.n !== m.n) { const l = tl(e, off); if (l) L.push("- " + l); }
        const near = rep.anomalies.filter((a) => a.t >= m.t - 6000 && a.t <= m.t + 1500);
        if (near.length) { L.push("", "Anomalies close to this marker:"); for (const a of near) L.push(`- (${a.sev}) ${a.title} [t=${a.t}]`); }
        L.push("");
      }
    }
    L.push("## Anomalies (the recorder's own findings, most serious first)", "");
    if (!rep.anomalies.length) L.push("None found by the rules. The bug may be visual or audible: use the video and markers.");
    for (const a of rep.anomalies.slice(0, 40)) { L.push(`- **${a.sev.toUpperCase()}** \`${a.code}\` at ${mmss(a.t - off)} (t=${a.t}, #${a.n}): ${a.title}${a.count > 1 ? " (\u00d7" + a.count + ")" : ""}`); if (a.detail) for (const d of a.detail.split("\n").slice(0, 6)) L.push("    " + d); }
    if (rep.anomalies.length > 40) L.push(`- \u2026 and ${rep.anomalies.length - 40} more in report.json`);
    L.push("", "## Timeline (inputs, commands, state and screen changes)", "");
    let n = 0;
    for (const e of evs) { const l = tl(e, off); if (!l) continue; if (e.type === "window" && /resize/.test(e.what)) continue; if (++n > 600) { L.push("- \u2026 timeline cut at 600 lines; the rest is in report.json"); break; } L.push("- " + l); }
    L.push("", "## Counts", "", "```", JSON.stringify(rep.counts), "```");
    if (rep.noisyPaths.length) L.push("", "Muted because they changed constantly (probably playhead or meters): " + rep.noisyPaths.slice(0, 12).join(", "));
    L.push("", "## How to use this", "", "1. Read Eman's comments and Markers, then Anomalies, then the timeline around them. 2. A `cmd` line names the exact UI command and the code location that called it (`\u2190 fn (file:line)`): open that file at that line. 3. `state` lines show what changed in the app's data after an input, `SCREEN` lines what changed on screen. If state is right but the screen is wrong, the bug is drawing; if both change without a matching command, something else wrote to the state. 4. report.json has everything raw, incl. `replay.cursor` ([t,x,y] mouse path) and each gesture's exact modifiers at press and release.");
    void S;
    return L.join("\n");
  }

  // ------------------------------------------------------------------ the toolbar button
  const ICON = '<circle cx="10" cy="10" r="6.5"/><circle cx="10" cy="10" r="2.6" fill="currentColor" stroke="none"/>';
  function setBtn(state) { if (!tool) return; tool.classList.toggle("k2dbg-on", state === "on"); tool.classList.toggle("k2dbg-busy", state === "busy"); tool.classList.toggle("on", state === "on"); const tip = tool.querySelector(".tip"); if (tip) tip.innerHTML = (state === "on" ? "Stop debug recording" : "Debug recorder") + "<em>F8 marks</em>"; }
  function buildTool() {
    if (tool && tool.isConnected) return;
    const bar = document.querySelector(".kt-tools"); if (!bar) return;
    tool = document.createElement("button");
    tool.className = "kt-tool"; tool.dataset.tool = "debugrec";
    tool.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${ICON}</svg><span class="tip">Debug recorder<em>F8 marks</em></span>`;
    tool.onclick = (e) => { e.stopPropagation(); if (R) stop(); else start(); };
    const sep = document.createElement("i"); sep.className = "sep"; sep.dataset.dbgsep = "1";
    document.querySelectorAll('.kt-tools [data-dbgsep]').forEach((n) => n.remove());
    bar.append(sep, tool);
    setBtn(R ? "on" : "off");
  }
  wrapRun();
  btnTimer = setInterval(() => { buildTool(); if (!(typeof window.run === "function" && window.run.__k2dbg)) wrapRun(); }, 800);
  buildTool();
  window.KT2DebugRec = { start, stop, marker: () => marker("api"), isOn: () => !!R, last: () => lastSaved, session: () => R, review: () => review, version: VERSION };
  void btnTimer;
})();
