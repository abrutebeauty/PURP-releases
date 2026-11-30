// KILLTOY 2 VOICE: the talking guide's mouth and ears. One file, one global: window.KT2Voice.
//
//   await KT2Voice.speak("Nice. Now hit record.", { mood: "happy" })   // resolves when the last word is out
//   KT2Voice.stop()                                                      // cut the voice now
//   const off = KT2Voice.onHeard(({ text, final, source }) => {...})   // what Eman just said (also window event "kt2-voice-heard")
//   KT2Voice.listen.start() / .stop() / .toggle()                       // the mic (press the avatar)
//   await KT2Voice.explain({ say: "This is the loop button.", show: ".loop-btn", mood: "calm" })   // say it + glow the thing
//   KT2Voice.status()                                                    // { speak: "chatterbox"|"kokoro"|"browser"|"none", listen: "whisper"|"webspeech"|"none", ... }
//   KT2Voice.RecognitionClass()   // a drop-in for window.SpeechRecognition (assistant.js uses it on the desktop app)
//
// Mouth, best first (the first that works wins, checked once and re-checked after a failure):
//   1 chatterbox  Chatterbox Turbo on this computer: the desktop app starts sidecar/voice (kt-voice-server.py) on
//                 http://127.0.0.1:8787. Character voice = voice/character.wav cloned by that server. Moods change the delivery.
//   2 kokoro      Kokoro 82M running in the page (WASM), for the web page where a local server can't run. Its files must be
//                 in the artifact's asset store: window.KT2_VOICE_FILES (see VOICE-API.md). Off until they are there.
//   3 browser     the browser's own speechSynthesis (always there, plainest voice).
// Ears: on the desktop app a local Whisper (same server, /stt) with a silence detector; on the web the browser's Web Speech.
//   Note: a claude.ai artifact page gets no microphone at all, so on the artifact the avatar takes typing only.
//
// Everything fails quietly into the next choice; with no sound at all speak() still resolves (after the words'
// reading time) so a quest step never hangs. window.ktAvatar.mode / .word are driven so the head's mouth bounces.
// Plain browser JS, no libraries, ASCII only. KT2_VOICE_OFF = window.KT2Voice is not set.
(function () {
  "use strict";
  if (window.KT2_VOICE_OFF) return;

  // 30 Nov (publish thread): on the web page the sidecar probe is skipped (it logged a CORS error on every load and could raise a local-network prompt).
  // Only the desktop app (window.killtoyDesktop) or a set KT2_VOICE_URL looks for the sidecar. KT2_VOICE_WEBPROBE_OLD = true probes everywhere, as before.
  const PROBE_OK = () => !!(window.killtoyDesktop || window.KT2_VOICE_URL || window.KT2_VOICE_WEBPROBE_OLD);
  const SERVER = () => String(window.KT2_VOICE_URL || "http://127.0.0.1:8787").replace(/\/+$/, "");
  const now = () => Date.now();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

  // ---- moods ---------------------------------------------------------------------------------
  // exaggeration / cfg go to Chatterbox (the server only passes the ones the loaded model accepts);
  // tag is a Chatterbox Turbo paralinguistic tag put before the first sentence; rate/pitch are for the browser voice.
  const MOODS = {
    neutral: { exaggeration: 0.5, cfg: 0.5, tag: "", rate: 1.05, pitch: 1.0 },
    happy: { exaggeration: 0.65, cfg: 0.45, tag: "", rate: 1.1, pitch: 1.08 },
    excited: { exaggeration: 0.85, cfg: 0.35, tag: "", rate: 1.18, pitch: 1.15 },
    calm: { exaggeration: 0.35, cfg: 0.6, tag: "", rate: 0.95, pitch: 0.97 },
    serious: { exaggeration: 0.4, cfg: 0.6, tag: "", rate: 0.98, pitch: 0.9 },
    sassy: { exaggeration: 0.7, cfg: 0.4, tag: "[chuckle]", rate: 1.08, pitch: 1.04 },
    amused: { exaggeration: 0.7, cfg: 0.4, tag: "[laugh]", rate: 1.08, pitch: 1.06 },
    tired: { exaggeration: 0.3, cfg: 0.6, tag: "[sigh]", rate: 0.9, pitch: 0.92 },
  };
  const moodOf = (m) => MOODS[String(m || "neutral").toLowerCase()] || MOODS.neutral;

  // what the voice reads for words that are not words
  function speakable(text) {
    return String(text || "")
      .replace(/\bKILLTOY\b/g, "kill toy").replace(/\bKILLDRUM\b/g, "kill drum").replace(/\bKILLCHAIN\b/g, "kill chain")
      .replace(/\bTOY MACHINE\b/g, "toy machine").replace(/\b808\b/g, "eight oh eight")
      .replace(/https?:\/\/\S+/g, "").replace(/[*_`#>]+/g, "").replace(/\s+/g, " ").trim();
  }
  // short pieces so the first one starts sooner and the next is made while this one plays
  function pieces(text) {
    const out = [];
    for (const s of String(text).match(/[^.!?\n]+[.!?]*/g) || []) {
      const t = s.trim();
      if (!t) continue;
      if (out.length && (out[out.length - 1].length < 25 || t.length < 12)) out[out.length - 1] += " " + t; else out.push(t);
    }
    return out;
  }

  // ---- avatar --------------------------------------------------------------------------------
  const av = {
    ownMode: true, last: "idle",
    set(m, own) { if (own && window.ktAvatar && window.ktAvatar.mode) { try { window.ktAvatar.mode(m); } catch (e) {} } },
    word() { if (window.ktAvatar && window.ktAvatar.word) { try { window.ktAvatar.word(); } catch (e) {} } },
  };

  // ---- audio out (Chatterbox and Kokoro both give us audio we play ourselves) ---------------------
  let actx = null;
  function ctx() {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
    if (actx.state === "suspended") actx.resume().catch(() => {});
    return actx;
  }
  // Plays one decoded buffer; a mouth pulse each time the loudness jumps. Resolves when done or stopped.
  function playBuffer(buf, run) {
    return new Promise((done) => {
      const c = ctx();
      if (!c) { done(); return; }
      const src = c.createBufferSource(); src.buffer = buf;
      const an = c.createAnalyser(); an.fftSize = 512;
      src.connect(an); an.connect(c.destination);
      run.src = src;
      const data = new Uint8Array(an.fftSize);
      let prev = 0, timer = null;
      const tick = () => {
        an.getByteTimeDomainData(data);
        let s = 0; for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; s += v * v; }
        const lvl = Math.sqrt(s / data.length);
        if (lvl > 0.06 && lvl > prev * 1.35) av.word();
        prev = lvl * 0.7 + prev * 0.3;
      };
      timer = setInterval(tick, 70);
      src.onended = () => { clearInterval(timer); run.src = null; done(); };
      src.start();
    });
  }
  async function decode(bytes) {
    const c = ctx();
    if (!c) return null;
    return await new Promise((ok, no) => { const p = c.decodeAudioData(bytes.slice(0), ok, no); if (p && p.catch) p.catch(no); });
  }

  // ---- engine 1: Chatterbox Turbo (local server) --------------------------------------------------
  const chatter = {
    name: "chatterbox", ok: null, info: null, checkedAt: 0,
    async probe() {
      if (this.ok && now() - this.checkedAt < 60000) return true;
      if (this.ok === false && now() - this.checkedAt < 15000) return false;
      this.checkedAt = now();
      try {
        if (!PROBE_OK()) throw new Error("no sidecar on the web");
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
        const r = await fetch(SERVER() + "/health", { signal: ctl.signal }); clearTimeout(t);
        this.info = await r.json(); this.ok = !!(r.ok && this.info && this.info.tts);
      } catch (e) { this.ok = false; }
      return this.ok;
    },
    async make(text, mood) {
      const m = moodOf(mood);
      const body = { text: (m.tag ? m.tag + " " : "") + text, exaggeration: m.exaggeration, cfg_weight: m.cfg, mood: String(mood || "neutral") };
      const r = await fetch(SERVER() + "/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: run && run.ctl ? run.ctl.signal : undefined });
      if (!r.ok) throw new Error("tts " + r.status);
      return await decode(await r.arrayBuffer());
    },
  };

  // ---- engine 2: Kokoro 82M in the page ------------------------------------------------------------
  // Files come from the artifact asset store: window.KT2_VOICE_FILES = { "kokoro.min.js": url, "config.json": url,
  // "tokenizer.json": url, "tokenizer_config.json": url, "onnx/model_quantized.onnx": url or {png,bytes}, "ort-wasm-simd-threaded.jsep.wasm": ...,
  // "voices/af_heart.bin": url }  (or the URL of a JSON file with that map). Big files are packed as grey PNG parts like toymachine-ears.js
  // ("<name>.0.png", "<name>.1.png"...; tools: voice/tools/pack_assets.py). Without the map, Kokoro stays off.
  const kokoro = {
    name: "kokoro", ok: null, tts: null, loading: null, failed: null, voice: "af_heart",
    async files() {
      let m = window.KT2_VOICE_FILES;
      if (typeof m === "string") m = await (await fetch(m)).json();
      if (!m || typeof m !== "object") throw new Error("KT2_VOICE_FILES not set");
      const abs = {}, full = (u) => new URL(u, location.href).href;
      for (const k in m) abs[k] = typeof m[k] === "string" ? full(m[k]) : { png: full(m[k].png), bytes: m[k].bytes };
      return abs;
    },
    async load() {
      if (this.loading) return this.loading;
      this.loading = (async () => {
        try {
          const map = await this.files();
          const partsOf = (file) => {
            if (map[file]) return [file];
            const base = file.replace(/[.]/g, "\\.");
            const re = new RegExp("^" + base + "\\.(\\d+)\\.(png|bin)$"), ps = [];
            for (const k in map) { const q = re.exec(k); if (q) ps[+q[1]] = k; }
            if (!ps.length || ps.includes(undefined)) throw new Error("missing parts for " + file);
            return ps;
          };
          const getRaw = async (url) => {
            const keep = /\/_blob\//.test(url) && typeof caches !== "undefined";
            let cache = null;
            if (keep) { try { cache = await caches.open("kt2-voice-v1"); const hit = await cache.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (e) { cache = null; } }
            const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
            const b = new Uint8Array(await r.arrayBuffer());
            if (cache) { try { await cache.put(url, new Response(b)); } catch (e) {} }
            return b;
          };
          const getPart = async (name) => { const a = map[name]; return typeof a === "object" ? pngBytes(await getRaw(a.png), a.bytes) : getRaw(a); };
          const getFile = async (file) => {
            const bufs = await Promise.all(partsOf(file).map(getPart));
            if (bufs.length === 1) return bufs[0];
            let n = 0; for (const b of bufs) n += b.length;
            const all = new Uint8Array(n); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; }
            return all;
          };
          const lib = await import(URL.createObjectURL(new Blob([await getFile("kokoro.min.js")], { type: "text/javascript" })));
          const T = lib.env ? lib : (lib.default || lib);
          const env = (T.env) || (lib.env);
          if (env) {
            env.allowLocalModels = false; env.allowRemoteModels = true; env.useBrowserCache = false; env.useFSCache = false; env.useCustomCache = true;
            const held = {};
            const fileOf = (u) => {
              u = String(u && u.url ? u.url : u).split("?")[0];
              for (const f of ["config.json", "tokenizer.json", "tokenizer_config.json", "onnx/model_quantized.onnx"]) if (u.endsWith("/" + f) || u === f) return f;
              const v = /voices\/([a-z0-9_]+\.bin)$/.exec(u); return v ? "voices/" + v[1] : null;
            };
            env.customCache = {
              match: async (req) => { const f = fileOf(req); if (!f || !(map[f] || Object.keys(map).some((k) => k.indexOf(f + ".") === 0))) return undefined; if (!held[f]) held[f] = getFile(f); const b = await held[f]; return new Response(b, { headers: { "content-length": String(b.length) } }); },
              put: async () => {},
            };
            const onnx = env.backends && env.backends.onnx;
            if (onnx && onnx.wasm && (map["ort-wasm-simd-threaded.jsep.wasm"] || partsOf("ort-wasm-simd-threaded.jsep.wasm"))) {
              const wasm = await getFile("ort-wasm-simd-threaded.jsep.wasm");
              onnx.wasm.wasmBinary = wasm.buffer; onnx.wasm.wasmPaths = { wasm: URL.createObjectURL(new Blob([wasm], { type: "application/wasm" })) }; onnx.wasm.proxy = false;
            }
          }
          this.tts = await lib.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "wasm" });
          this.ok = true;
          return true;
        } catch (e) { this.failed = e; this.ok = false; console.warn("[KT2Voice] kokoro not available", e); return false; }
      })();
      return this.loading;
    },
    async probe() { if (!window.KT2_VOICE_FILES) return false; if (this.ok == null) { this.load(); return false; } return !!this.ok; },   // first call starts the download, speech uses the browser voice meanwhile
    async make(text, mood) {
      const m = moodOf(mood);
      const a = await this.tts.generate(text, { voice: window.KT2_KOKORO_VOICE || this.voice, speed: Math.max(0.8, Math.min(1.3, m.rate)) });
      const c = ctx();
      const buf = c.createBuffer(1, a.audio.length, a.sampling_rate);
      buf.copyToChannel(a.audio, 0);
      return buf;
    },
  };
  // 8-bit grey PNG (filter 0 rows) -> the first `length` raw bytes; same packing as toymachine-ears.js
  async function pngBytes(png, length) {
    const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
    let p = 8, W = 0, H = 0; const idat = [];
    while (p < png.length) {
      const len = dv.getUint32(p), type = String.fromCharCode(png[p + 4], png[p + 5], png[p + 6], png[p + 7]);
      if (type === "IHDR") { W = dv.getUint32(p + 8); H = dv.getUint32(p + 12); }
      if (type === "IDAT") idat.push(png.subarray(p + 8, p + 8 + len));
      p += 12 + len;
    }
    const z = idat.length === 1 ? idat[0] : new Uint8Array(await new Blob(idat).arrayBuffer());
    const rows = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    const out = new Uint8Array(length);
    for (let y = 0, o = 0; y < H && o < length; y++, o += W) out.set(rows.subarray(y * (W + 1) + 1, y * (W + 1) + 1 + Math.min(W, length - o)), o);
    return out;
  }

  // ---- engine 3: the browser's voice ---------------------------------------------------------------
  const browser = {
    name: "browser", voice: null,
    async probe() { return !!window.speechSynthesis; },
    pick() {
      const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
      const en = vs.filter((v) => /^en(-|_|$)/i.test(v.lang));
      const pref = ["Samantha (Enhanced)", "Ava (Premium)", "Zoe (Premium)", "Evan (Enhanced)", "Samantha", "Google US English", "Microsoft Aria Online (Natural) - English (United States)", "Daniel"];
      this.voice = pref.map((n) => en.find((v) => v.name === n)).find(Boolean) || en.find((v) => /natural|premium|enhanced/i.test(v.name)) || en[0] || null;
    },
    say(text, mood, run) {
      return new Promise((done) => {
        if (!window.speechSynthesis) { done(); return; }
        if (!this.voice) this.pick();
        const m = moodOf(mood);
        const u = new SpeechSynthesisUtterance(text);
        if (this.voice) u.voice = this.voice;
        u.rate = m.rate; u.pitch = m.pitch;
        u.onboundary = () => av.word();
        u.onend = u.onerror = () => { run.utter = null; done(); };
        run.utter = u;
        speechSynthesis.speak(u);
      });
    },
  };
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => browser.pick(); } catch (e) {} }

  // ---- speak / stop ------------------------------------------------------------------------------
  let run = null, speakSeq = 0, speakingNow = false, lastEnd = 0;
  const speakListeners = new Set();
  const emit = (set, ev) => set.forEach((f) => { try { f(ev); } catch (e) {} });

  function stop() {
    const r = run; run = null;
    if (!r) return;
    r.stopped = true;
    try { r.ctl && r.ctl.abort(); } catch (e) {}
    try { r.src && r.src.stop(); } catch (e) {}
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
    if (r.finish) r.finish();
  }

  /** speak(text, { mood, avatar:true, queue:false, engine }) -> Promise<{ engine, ms, stopped }> */
  function speak(text, opts) {
    opts = opts || {};
    const said = speakable(text);
    if (!opts.queue) stop();
    const mine = { ctl: new AbortController(), stopped: false, engine: "none", started: now() };
    const go = async () => {
      if (opts.queue && run) { const prev = run; await new Promise((r) => { const iv = setInterval(() => { if (run !== prev) { clearInterval(iv); r(); } }, 60); }); }
      run = mine;
      mine.finish = () => {};
      const own = opts.avatar !== false && av.ownMode;
      speakingNow = true; av.set("speaking", own);
      emit(speakListeners, { type: "start", text: said, mood: opts.mood || "neutral" });
      try {
        if (!said) return;
        const want = opts.engine || window.KT2_VOICE_ENGINE || "auto";
        let used = null;
        for (const eng of [chatter, kokoro, browser]) {
          if (want !== "auto" && eng.name !== want) continue;
          if (mine.stopped) break;
          if (!(await eng.probe())) continue;
          try {
            if (eng === browser) { mine.engine = "browser"; await browser.say(said, opts.mood, mine); used = eng; break; }
            // audio engines: make piece 1, then play it while piece 2 is made
            const ps = pieces(said); mine.engine = eng.name;
            let next = eng.make(ps[0], opts.mood);
            for (let i = 0; i < ps.length && !mine.stopped; i++) {
              const buf = await next;
              next = i + 1 < ps.length ? eng.make(ps[i + 1], opts.mood) : null;
              if (next) next.catch(() => {});
              if (mine.stopped) break;
              if (buf) await playBuffer(buf, mine);
            }
            used = eng; break;
          } catch (e) {
            if (mine.stopped) break;
            mine.engine = "none"; eng.ok = false; eng.checkedAt = now();   // try the next voice, and look again later
            console.warn("[KT2Voice] " + eng.name + " failed, using the next voice", e);
          }
        }
        if (!used && !mine.stopped) await sleep(Math.min(8000, 250 + said.length * 55));   // silent: keep the quest's timing
      } finally {
        if (run === mine) run = null;
        speakingNow = false; lastEnd = now();
        av.set(opts.after || "idle", own && !run);
        emit(speakListeners, { type: "end", stopped: mine.stopped });
      }
      return { engine: mine.engine, ms: now() - mine.started, stopped: mine.stopped };
    };
    return go();
  }

  // ---- explain / show -------------------------------------------------------------------------------
  const spot = { el: null, timer: null };
  function show(sel, ms) {
    try {
      if (spot.el) spot.el.classList.remove("kt2-voice-spot");
      clearTimeout(spot.timer); spot.el = null;
      const el = typeof sel === "string" ? document.querySelector(sel) : sel;
      if (!el) return false;
      if (!document.getElementById("kt2-voice-css")) {
        const s = document.createElement("style"); s.id = "kt2-voice-css";
        s.textContent = "@keyframes kt2VoiceGlow{0%,100%{box-shadow:0 0 0 2px #e4ff3a,0 0 14px 2px rgba(228,255,58,.55)}50%{box-shadow:0 0 0 3px #e4ff3a,0 0 28px 8px rgba(228,255,58,.8)}}.kt2-voice-spot{animation:kt2VoiceGlow 1s ease-in-out infinite;outline:none;position:relative;z-index:50}";
        document.head.append(s);
      }
      el.classList.add("kt2-voice-spot"); spot.el = el;
      try { el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }); } catch (e) {}
      if (ms !== 0) spot.timer = setTimeout(() => { el.classList.remove("kt2-voice-spot"); if (spot.el === el) spot.el = null; }, ms || 6000);
      return true;
    } catch (e) { return false; }
  }
  /** explain({ say, show, mood, hold }): glows `show` (a selector or element) while `say` is spoken; resolves when the words end. */
  async function explain(o) {
    o = o || {};
    const found = o.show ? show(o.show, 0) : false;
    try { return await speak(o.say || "", { mood: o.mood, queue: !!o.queue }); }
    finally { if (found && !o.hold) show(null); }
  }

  // ---- ears: heard events + a recogniser the assistant can use -----------------------------------------
  const heardListeners = new Set();
  function heard(ev) {
    emit(heardListeners, ev);
    try { window.dispatchEvent(new CustomEvent("kt2-voice-heard", { detail: ev })); } catch (e) {}
  }
  function onHeard(fn) { heardListeners.add(fn); return () => heardListeners.delete(fn); }

  const whisper = { ok: null, checkedAt: 0, info: null,
    async probe() {
      if (this.ok && now() - this.checkedAt < 60000) return true;
      if (this.ok === false && now() - this.checkedAt < 15000) return false;
      this.checkedAt = now();
      try { if (!PROBE_OK()) throw new Error("no sidecar on the web"); const r = await fetch(SERVER() + "/health", { signal: AbortSignal.timeout ? AbortSignal.timeout(1500) : undefined }); this.info = await r.json(); this.ok = !!(r.ok && this.info && this.info.stt); }
      catch (e) { this.ok = false; }
      return this.ok;
    } };

  // Same shape as webkitSpeechRecognition (continuous, onresult with a growing results list, onend, onerror),
  // fed by the microphone and the local Whisper. Each spoken stretch ends at about 0.7 s of quiet and arrives as one final result.
  function WhisperRecognition() {
    const self = this;
    self.lang = "en-US"; self.continuous = true; self.interimResults = true; self.maxAlternatives = 1;
    self.onresult = self.onerror = self.onend = self.onstart = null;
    let stream = null, ac = null, node = null, src = null, alive = false, results = [], chunks = [], voiced = false, quietSince = 0, startedAt = 0, busy = 0;
    const RATE = 16000;
    function wav(parts, sr) {   // 16-bit mono WAV of Float32 chunks
      let n = 0; for (const p of parts) n += p.length;
      const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
      w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
      let o = 44; for (const p of parts) for (let i = 0; i < p.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, p[i])) * 32767, true);
      return new Blob([buf], { type: "audio/wav" });
    }
    async function flush() {
      const parts = chunks; chunks = []; voiced = false;
      if (!parts.length) return;
      busy++;
      try {
        const r = await fetch(SERVER() + "/stt", { method: "POST", headers: { "content-type": "audio/wav" }, body: wav(parts, ac.sampleRate) });
        const j = await r.json();
        const text = String((j && j.text) || "").trim();
        if (text && alive) {
          const item = [{ transcript: text, confidence: 0.9 }]; item.isFinal = true;
          results.push(item);
          const ev = { resultIndex: results.length - 1, results: results.slice() };
          heard({ text, final: true, source: "whisper" });
          if (self.onresult) self.onresult(ev);
        }
      } catch (e) { if (self.onerror) self.onerror({ error: "network" }); }
      finally { busy--; }
    }
    self.start = function () {
      if (alive) throw new Error("already started");
      alive = true; results = []; chunks = []; voiced = false;
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((s) => {
        if (!alive) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        const AC = window.AudioContext || window.webkitAudioContext;
        ac = new AC();
        src = ac.createMediaStreamSource(s);
        node = ac.createScriptProcessor(4096, 1, 1);
        const mute = ac.createGain(); mute.gain.value = 0;
        node.onaudioprocess = (e) => {
          if (!alive) return;
          const d = e.inputBuffer.getChannelData(0);
          let sum = 0; for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
          const rms = Math.sqrt(sum / d.length), t = now();
          // not while the guide itself is talking (and half a second after): its voice would come back in
          if (speakingNow || t - lastEnd < 500) { chunks = []; voiced = false; return; }
          const loud = rms > (window.KT2_VOICE_GATE || 0.015);
          if (loud) { if (!voiced) { voiced = true; startedAt = t; } quietSince = 0; }
          else if (voiced && !quietSince) quietSince = t;
          if (voiced) {
            chunks.push(new Float32Array(d));
            if (quietSince && t - quietSince > 700) flush();
            else if (t - startedAt > 25000) flush();
          } else { chunks.push(new Float32Array(d)); if (chunks.length > 3) chunks.shift(); }   // a little lead-in so the first word is whole
        };
        src.connect(node); node.connect(mute); mute.connect(ac.destination);
        if (self.onstart) self.onstart();
      }).catch((e) => {
        alive = false;
        if (self.onerror) self.onerror({ error: "not-allowed", message: String(e && e.message || e) });
        if (self.onend) self.onend();
      });
    };
    self.stop = self.abort = function () {
      if (!alive) { if (self.onend) setTimeout(self.onend, 0); return; }
      const had = voiced && chunks.length;
      const fin = () => { alive = false; try { node && node.disconnect(); src && src.disconnect(); ac && ac.close(); stream && stream.getTracks().forEach((t) => t.stop()); } catch (e) {} if (self.onend) self.onend(); };
      if (had) { const keep = alive; flush().then(() => { alive = keep; fin(); }); } else fin();
    };
  }

  /** The recogniser class the assistant should use: Whisper when the local server has it, the browser's otherwise, null if neither. */
  function RecognitionClass() {
    const web = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    if (window.KT2_VOICE_STT === "web") return web;
    // The desktop app (Electron) has the Web Speech API object but no speech service behind it, so it must use Whisper.
    const desktop = !!(window.__JUCE__ || /Electron\//.test(navigator.userAgent) || window.KT2_DESKTOP);
    if (window.KT2_VOICE_STT === "whisper" || desktop) return WhisperRecognition;
    return web;
  }

  // the listen controller (what pressing the avatar does)
  const listen = {
    rec: null, on: false,
    start() {
      if (this.on) return true;
      const C = RecognitionClass();
      if (!C) return false;
      const rec = new C();
      rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true;
      rec.onresult = (e) => {
        if (C === WhisperRecognition) return;   // already announced by the class
        const r = e.results[e.results.length - 1];
        if (r) heard({ text: r[0].transcript, final: !!r.isFinal, source: "webspeech" });
      };
      rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") this.on = false; };
      rec.onend = () => { if (this.on) setTimeout(() => { try { rec.start(); } catch (e) {} }, 60); };
      try { rec.start(); } catch (e) { return false; }
      this.rec = rec; this.on = true; return true;
    },
    stop() { this.on = false; const r = this.rec; this.rec = null; try { r && r.stop(); } catch (e) {} },
    toggle() { return this.on ? (this.stop(), false) : this.start(); },
  };

  function status() {
    return {
      speak: run && run.engine !== "none" ? run.engine : chatter.ok ? "chatterbox" : kokoro.ok ? "kokoro" : window.speechSynthesis ? "browser" : "none",
      listen: RecognitionClass() === WhisperRecognition ? "whisper" : RecognitionClass() ? "webspeech" : "none",
      server: SERVER(), chatterbox: chatter.ok, kokoro: kokoro.ok, kokoroConfigured: !!window.KT2_VOICE_FILES, whisper: whisper.ok,
      speaking: speakingNow, listening: listen.on,
    };
  }
  // look for the local server early so the first sentence already comes in the character voice
  function warm() { return Promise.all([chatter.probe(), whisper.probe(), kokoro.probe()]).then(status); }

  window.KT2Voice = {
    speak, stop, explain, show, onHeard, listen, status, warm, RecognitionClass, WhisperRecognition, moods: Object.keys(MOODS),
    onSpeak(fn) { speakListeners.add(fn); return () => speakListeners.delete(fn); },
    get speaking() { return speakingNow; },
    avatarMode(on) { av.ownMode = !!on; },
    version: 1,
  };
  setTimeout(() => warm().catch(() => {}), 1200);
})();
