// TOY MACHINE V4 in the KILLTOY 2 DAW (30 Nov): the V3 engine behind the V4 window (PLAY dish + ENGINE tab).
// The window is the page tm4/v4.html in an iframe (?daw=1). The page has no engine of its own: every knob, note and preset
// goes to the lane through this file (toyMachineSetParam / toyMachineNote / toyMachineSetPreset, the same commands the V3
// window uses), so MIDI clips, automation, undo, saving and reloading work exactly as for V3. A V4 lane is a V3 lane with
// another name: its preset is { engine: "tm3", name, data } (playground/playground.js matches "toy machine v[34]").
// The page's sounds: CASTLE I + II (tm4/data/castle-*.json.gz, window.KT2_TM4_URLS = { file: url } points them at the asset store)
// and PLAYBOI (the DAW's own tm3-presets*.json + tm4/data/playboi-notes.json for the demo MIDI).
// Right-click a knob on the ENGINE tab = Automate, the same "tm3.<key>" lines as the V3 window's knobs.
// window.KT2_TM4_OFF = true hides the card and does nothing here. ASCII only.
(function () {
  if (window.KT2_TM4_OFF || window.KT2_TM3_OFF) return;
  const PAGE = "tm4/v4.html?daw=1";
  const TM3_PACKS = ["tm3-presets.json", "tm3-presets-2.json", "tm3-presets-3.json", "tm3-presets-4.json", "tm3-presets-5.json"];
  const CSS = `
.tm4w { position: relative; display: block; width: 100%; background: #0b0a0e; overflow: auto; }
.iw-tm > .tm4w .x { display: none; }
.tm-host > .tm4w { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(1180px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.6); }
.tm-host > .tm4w.fit { width: 1180px; height: auto; max-height: none; overflow: hidden; }   /* KT2_TM4_FIT_OLD off: the window shrinks to fit the screen instead of scrolling */
.tm4w iframe { display: block; width: 100%; height: 760px; border: 0; background: #0b0a0e; }
.tm4w .x { position: absolute; right: 8px; top: 8px; z-index: 2; appearance: none; border: 0; background: #1f1d27; color: #8d8a99; font: 700 11px "JetBrains Mono", monospace; width: 26px; height: 26px; cursor: pointer; }
`;
  const style = () => { if (document.getElementById("tm4w-css")) return; const s = document.createElement("style"); s.id = "tm4w-css"; s.textContent = CSS; document.head.append(s); };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const copy = (x) => JSON.parse(JSON.stringify(x));

  // ---------- automation of the dish controls (right-click a marker, a right-hand display or an ON row's amount) ----------
  // "tm4.<id>" lines carry the control's own 0..1 value; the engine gets the same keys the dish writes (playground.js tmAutoSet calls applyAuto).
  const DISH = { space: "Space", analog: "Analog", motion: "Motion", filter: "Filter", tape: "Tape", clip: "Clip", rel: "Release", cut: "Cutoff", pan: "Pan" };
  (function () {
    const A = window.KillToyAuto; if (!A || !A.SYNTH) return;
    for (const id in DISH) { const path = "tm4." + id; A.SYNTH[path] = { name: "Dish " + DISH[id], fields: (n) => [[path, Math.min(1, Math.max(0, n))]], text: (n) => (id === "pan" ? (Math.abs(n - 0.5) < 0.01 ? "Centre" : (n < 0.5 ? "L " : "R ") + Math.round(Math.abs(n - 0.5) * 200)) : Math.round(n * 100) + "%") }; }
  })();
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function applyAuto(s, id, n, base) {
    const S = (base && base.data && base.data.settings) || {}, P = (k, v) => s.setParam(k, v), on = n > 0.01 ? 1 : 0;
    if (id === "space") { P("reverb_dry_wet", n); P("reverb_on", on); if (on && !(S.reverb_size > 0)) P("reverb_size", 0.6); }
    else if (id === "analog") { for (const k of [1, 2, 3]) { const b = typeof S["osc_" + k + "_unison_detune"] === "number" ? S["osc_" + k + "_unison_detune"] : 4.4; P("osc_" + k + "_unison_detune", cl(b * n * 2, 0, 10)); } }
    else if (id === "motion") { P("phaser_dry_wet", n * 0.8); P("phaser_on", on); if (on) { P("phaser_frequency", -1.6); P("phaser_mod_depth", 24); P("phaser_feedback", 0.55); } }
    else if (id === "filter" || id === "cut") { P("filter_1_cutoff", 8 + n * 128); P("filter_1_on", 1); }
    else if (id === "tape") { P("chorus_dry_wet", n * 0.7); P("chorus_on", on); if (on) { P("chorus_frequency", -3.4); P("chorus_mod_depth", 0.32); } }
    else if (id === "clip") { P("distortion_drive", n * 24); P("distortion_on", on); if (on) { P("distortion_type", 1); P("distortion_mix", 1); } }
    else if (id === "rel") P("env_1_release", n * 2.3784);
    else if (id === "pan") { for (const k of [1, 2, 3]) P("osc_" + k + "_pan", cl((typeof S["osc_" + k + "_pan"] === "number" ? S["osc_" + k + "_pan"] : 0) + (n - 0.5) * 2, -1, 1)); }
  }

  async function open(p, into, wanted = () => true) {
    const pid = p.id;
    const got = await run("toyMachineGetPreset", { pluginId: pid });
    if (!got || got.error || !wanted()) return;
    if (typeof closeToyMachine === "function") closeToyMachine();
    try { const D = window.purpPlaygroundDebug; if (D && D.ctx) window.TM3Web.load(D.ctx); } catch (e) { /* the engine loads on first sound instead */ }
    style();
    const host = el("div", into ? "iw-tm" : "tm-host");
    if (!into) host.addEventListener("mousedown", (e) => { if (e.target === host) closeToyMachine(); });
    (into || document.body).append(host);
    const root = el("div", "tm4w"); host.append(root);
    let preset = got.preset && window.TM3Web.isTm3(got.preset) ? got.preset : window.TM3Web.preset(window.TM3Web.DEFAULT);
    let closed = false, ready = false;
    const frame = el("iframe"); frame.setAttribute("allow", "autoplay"); frame.title = "TOY MACHINE V4";
    const x = el("button", "x", "X"); x.setAttribute("aria-label", "Close");
    x.onclick = () => (into ? typeof tmWin !== "undefined" && tmWin && tmWin.pid === pid && closeLaneWindow() : closeToyMachine());
    root.append(frame, x);
    const abs = (u) => new URL(u, document.baseURI).href;
    const toPage = (m) => { try { frame.contentWindow.postMessage(Object.assign({ tm4: 1 }, m), "*"); } catch (e) { /* frame gone */ } };

    // knob changes: batched once per frame, one undo step per gesture (the page numbers its gestures)
    const pending = new Map(); let raf = 0;
    const flush = () => { raf = 0; for (const [k, m] of pending) run("toyMachineSetParam", { pluginId: pid, key: k, value: m.value, step: "tm4k" + m.step + ":" + k }); pending.clear(); };
    const setParam = (m) => { (preset.data.settings || (preset.data.settings = {}))[m.key] = m.value; pending.set(m.key, m); if (!raf) raf = requestAnimationFrame(flush); };
    const rectPoint = (m) => { const r = frame.getBoundingClientRect(); return { clientX: r.left + m.x, clientY: r.top + m.y }; };
    const autoInfo = (m) => { const A = (window.TM3UI && window.TM3UI.autok) || {}, key = m.key || String(m.param || "").replace(/^tm3\./, ""); return { param: m.param || "tm3." + m.key, label: (/^tm4\./.test(m.param || "") ? "Dish " + m.label : (A[key] && A[key].label) || m.label || key), value: Math.max(0, Math.min(1, m.value)) }; };

    const onMsg = (ev) => {
      if (closed || ev.source !== frame.contentWindow) return;
      const m = ev.data; if (!m || !m.tm4) return;
      if (m.t === "hello") {
        const urls = Object.assign({}, window.KT2_TM4_URLS || {});
        toPage({ t: "init", preset, cfg: { tm3: (window.KT2_TM4_TM3 || TM3_PACKS).map(abs), urls } });   // KT2_TM4_TM3: where the live page serves the V3 packs (asset store)
      } else if (m.t === "ready") { ready = true; }
      else if (m.t === "param") setParam(m);
      else if (m.t === "note") booth("toyMachineNote", { pluginId: pid, pitch: m.pitch, velocity: m.vel || 100, on: !!m.on });
      else if (m.t === "preset") {
        preset = { engine: "tm3", name: m.name, data: copy(m.data) };
        run("toyMachineSetPreset", { pluginId: pid, preset: copy(preset) });
      } else if (m.t === "size") { if (m.h > 200) { frame.style.height = Math.min(m.h, 2400) + "px"; fit(Math.min(m.h, 2400)); } }
      else if (m.t === "auto") {
        try { const h = findPlugin(pid), i = autoInfo(m); if (h && h.t && ui.state.canAutomate) automateItemMenu(atMouse(rectPoint(m)), h.t, { type: "synth", param: i.param }, i.label + " \u00b7 TOY MACHINE", i.value); } catch (err) { console.warn("[TM4] automate", err); }
      } else if (m.t === "touch") {
        try { const h = findPlugin(pid), i = autoInfo(m); if (h && h.t) autoTouch(h.t, { type: "synth", param: i.param }, i.value, i.label, !!m.end); } catch (err) { /* host has no automation */ }
      }
    };
    window.addEventListener("message", onMsg);
    // floating window: shrink (CSS zoom) so the whole window fits the screen with no scrollbars; the lane-embedded one is untouched
    let lastH = 760;
    const fit = (h) => {
      if (h) lastH = h;
      if (window.KT2_TM4_FIT_OLD || into) return;
      const z = Math.min(1, (window.innerHeight - 24) / lastH, (window.innerWidth - 24) / 1180);
      root.classList.add("fit"); root.style.zoom = z < 1 ? String(Math.max(0.4, z)) : "";
    };
    const onResize = () => fit();
    window.addEventListener("resize", onResize);
    frame.src = PAGE;

    // the lane's level drives the dish when a MIDI clip plays
    const meter = setInterval(async () => { if (closed || !ready) return; try { const r = await booth("toyMachineMeter", { pluginId: pid }); if (r && r.ok) toPage({ t: "level", peak: r.peak || 0 }); } catch (e) { /* no meter */ } }, 70);

    const win = {
      root,
      setPreset: (np) => { if (np && window.TM3Web.isTm3(np)) { preset = np; toPage({ t: "preset", preset: np }); } },   // undo/redo reloads the sound
    };
    tmWin = { pid, host, win, meterTimer: 0 };   // eslint-disable-line no-global-assign
    const obs = new MutationObserver(() => { if (!root.isConnected) { closed = true; clearInterval(meter); window.removeEventListener("message", onMsg); window.removeEventListener("resize", onResize); obs.disconnect(); } });
    obs.observe(into || document.body, { childList: true, subtree: true });
  }
  window.TM4UI = { open, applyAuto, version: 2 };
})();
