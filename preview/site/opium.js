/* OPIUM look (Eman 24 Nov 2026). A second full-site look on top of the normal (OG) one.
   Switch: admin top bar "LOOK  OG | OPIUM", or ?look=opium / ?look=og on any page (remembered in localStorage "ck-look").
   Customers keep OG unless they have the switch set. OPIUM_PUBLIC = true would make OPIUM the default for everyone.
   Everything lives in this file + opium.css + img/op/ + fonts/op-*. Remove the <script src="/opium.js"> line = OG only. */
/* PREVIEW PRICE (Eman 25 Nov): every paid pack shows $24 on the preview only (pages.dev hosts). Never runs on corekult.com. Set PREVIEW_PRICE = 0 to remove. */
(function () {
  const PREVIEW_PRICE = 24;
  try {
    if (!PREVIEW_PRICE || !/\.pages\.dev$/.test(location.hostname) || !window.__ckP) return;
    const fix = (d) => { try { ((d && d.products) || []).forEach((p) => { if (+p.price > 0) { p.price = PREVIEW_PRICE; p.priceUsd = PREVIEW_PRICE; p.priceEur = PREVIEW_PRICE; } }); } catch (e) {} return d; };
    try { if (!sessionStorage.getItem('ck-pp')) { localStorage.removeItem('ck-cur'); sessionStorage.setItem('ck-pp', '1'); } } catch (e) {}   /* a leftover display currency (USD/SEK) made 24 show as ~25.92 or ~270 */
    window.__ckP = window.__ckP.then(fix);
    const f0 = window.fetch; window.fetch = function (u) { const r = f0.apply(this, arguments); return /products\.json/.test(String(u)) ? r.then((res) => res.clone().json().then((d) => new Response(JSON.stringify(fix(d)), { status: 200, headers: { "content-type": "application/json" } }))) : r; };
  } catch (e) {}
})();
(function () {
  const OPIUM_PUBLIC = false;
  let look = OPIUM_PUBLIC ? "opium" : "og";
  try {
    const q = new URLSearchParams(location.search).get("look");
    if (q === "og" || q === "opium" || q === "opium2") localStorage.setItem("ck-look", q);
    look = localStorage.getItem("ck-look") || look;
  } catch (e) {}
  const ON = look === "opium" || look === "opium2";
  const O2 = look === "opium2";   // OPIUM 2 (Eman 24 Nov 19:48): version 9 look + version 6 black film background, ref waveforms, vector logo
  /* OPIUM versions 1-10 (Eman 24 Nov 04:47: "make 10 different versions ... skip the randomness"). ?opv=N or the admin bar V buttons. */
  let OPV = 1;
  try { const q2 = +new URLSearchParams(location.search).get("opv"); if (q2 >= 1 && q2 <= 10) localStorage.setItem("ck-opv", q2); OPV = +localStorage.getItem("ck-opv") || 1; } catch (e) {}
  if (!(OPV >= 1 && OPV <= 10)) OPV = 1;
  if (O2) OPV = 9;
  window.OPIUM = ON;
  const H = document.documentElement;
  if (ON) {
    H.classList.add("opium", "opv-" + OPV); if (O2) H.classList.add("opium2");
    /* speed 27 Nov: written into the page while it is still loading, so the OPIUM styles apply before the first paint (a late stylesheet made the hero jump) */ if (document.readyState === "loading") document.write('<link rel="stylesheet" href="/opium.css?v=7">'); else { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/opium.css?v=7"; document.head.appendChild(l); }
  }

  /* ---------- admin switch (in the outlined top line of admin mode) ---------- */
  function admSwitch() {
    const top = document.querySelector(".adm-top"); if (!top || top.querySelector(".op-sw")) return;
    const g = document.createElement("div"); g.className = "mt op-sw";
    g.innerHTML = `<button data-look="og"${ON ? "" : ' class="on"'}>OG</button><button data-look="opium" class="op-b${ON && !O2 ? " on" : ""}">OPIUM</button><button data-look="opium2" class="op-b${O2 ? " on" : ""}">OPIUM 2</button>`;
    top.insertBefore(g, top.children[1] || null);
    if (ON && !O2) { const v = document.createElement("div"); v.className = "mt op-sw op-vs"; v.innerHTML = Array.from({ length: 10 }, (_, i) => `<button data-opv="${i + 1}"${i + 1 === OPV ? ' class="on"' : ""}>${i + 1}</button>`).join(""); g.after(v); }
  }
  /* OP_ADM_OBS (speed 16 Dec): the admin-switch watcher ran on every page change for every visitor. Now it only runs where the admin tools can appear (admin device or ?mode=admin). false = watch for everyone like before */
  const OP_ADM_OBS = true; let admDev = !OP_ADM_OBS; try { admDev = admDev || !!localStorage.getItem("ck-adm") || /[?&]mode=admin\b/.test(location.search); } catch (e) { admDev = true; }
  if (admDev) new MutationObserver(admSwitch).observe(H, { childList: true, subtree: true });
  // one listener on the page (the admin bar can redraw itself, so a listener on the buttons could get lost)
  document.addEventListener("click", (e) => { const v = e.target.closest && e.target.closest(".op-vs [data-opv]"); if (v) { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem("ck-opv", v.dataset.opv); } catch (x) {} location.reload(); return; } }, true);
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest(".op-sw [data-look]"); if (!b) return; e.preventDefault(); e.stopPropagation(); try { localStorage.setItem("ck-look", b.dataset.look); } catch (x) {} location.reload(); }, true);
  if (!ON) return;
  /* OP_SPLIT (speed 16 Dec): the OPIUM-only code (~60 KB) moved to /opium-look.js and only downloads when the OPIUM look is on.
     Customers on the normal look skip it, so the page starts drawing sooner. To undo: paste opium-look.js back here (it is the old body). */
  window.__ckOp = { O2: O2, OPV: OPV };
  if (document.readyState === "loading") document.write('<script src="/opium-look.js?v=1"><\/script>'); else { const s = document.createElement("script"); s.src = "/opium-look.js?v=1"; document.head.appendChild(s); }
})();

/* SOUND REVIEW (Eman 25 Nov): admin only. Once the admin tools are up, load the review rows (admin/review.js). Customers never get it: it needs the admin login. Remove = old strip only */
(function () {
  let n = 0; const t = setInterval(() => {
    if (++n > 80) return clearInterval(t);
    if (window.ADM && document.querySelector(".adm-top") && !window.__rvLoaded) { clearInterval(t); const s = document.createElement("script"); s.src = "/admin/review.js?v=17"; document.head.appendChild(s); }
  }, 250);
})();

/* PLAY AGAIN = FROM THE START (Eman 26 Nov): pause a sound, press play again -> it starts at the beginning, in every look and in admin too.
   (Admin tools keep their own Space-bar pause/resume.) Remove this block = old "resume where it stopped". shop.js loads after this file, so wait for it. */
(function () {
  let n = 0; const t = setInterval(() => {
    if (++n > 80) return clearInterval(t);
    try {
      if (typeof tapPause !== "function" || typeof tapResume === "undefined" || window.__ckRestart) return; window.__ckRestart = 1; clearInterval(t);
      tapPause = function () { const b = curBtn; if (!b) return; audio.pause(); tapResume.delete(b.dataset.src); stopCur(); };
      document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest(".pv button"); if (!b || !curBtn || curBtn === b) return; const prev = curBtn.dataset.src; setTimeout(() => { try { tapResume.delete(prev); } catch (x) {} }, 0); }, true);
    } catch (e) {}
  }, 250);
})();
