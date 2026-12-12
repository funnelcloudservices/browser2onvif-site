/* Browser2ONVIF site — tiny vanilla JS, no dependencies, no cookies, no network calls. */
(function () {
  "use strict";

  // ---- Configure these when links go live (all in one place) ----
  var CONFIG = {
    repo: "https://github.com/funnelcloudservices/browser2onvif",
    // Where "Download" buttons point. Leave "" to use <repo>/releases/latest.
    downloadUrl: ""
  };

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Configurable links
  var dl = CONFIG.downloadUrl || CONFIG.repo + "/releases/latest";
  $$("[data-download]").forEach(function (a) {
    // Hero/nav buttons scroll to the beta banner; the banner button itself opens the release.
    if (a.closest(".downloads")) a.href = dl;
  });
  $$("[data-github]").forEach(function (a) { a.href = CONFIG.repo; });
  $$("[data-issues]").forEach(function (a) { a.href = CONFIG.repo + "/issues"; });
  $$("[data-security]").forEach(function (a) { a.href = CONFIG.repo + "/security/policy"; });
  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();

  // ---- Theme toggle (stored in localStorage only; no cookies) ----
  var shotMode = null; // null = follow theme
  function currentTheme() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function applyTheme(t, persist) {
    root.setAttribute("data-theme", t);
    var meta = $('meta[name="theme-color"]'); if (meta) meta.content = t === "light" ? "#f6f9fb" : "#0b1120";
    var btn = $("#themeToggle");
    if (btn) btn.setAttribute("aria-label", t === "light" ? "Switch to dark theme" : "Switch to light theme");
    if (persist) { try { localStorage.setItem("b2o-theme", t); } catch (e) {} }
    if (!shotMode) setShot(t, false);
  }

  // ---- Hero screenshot switcher ----
  function setShot(mode, manual) {
    if (manual) shotMode = mode;
    var img = $("#heroImg"), webp = $("#heroWebp");
    if (!img) return;
    webp.srcset = "assets/cameras-" + mode + ".webp";
    img.src = "assets/cameras-" + mode + ".gif";
    $$("[data-shot]").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-shot") === mode)); });
  }

  var toggle = $("#themeToggle");
  if (toggle) toggle.addEventListener("click", function () { applyTheme(currentTheme() === "dark" ? "light" : "dark", true); });
  $$("[data-shot]").forEach(function (b) { b.addEventListener("click", function () { setShot(b.getAttribute("data-shot"), true); }); });
  applyTheme(currentTheme(), false);

  // ---- Screenshot tab groups (gallery + NVRs) ----
  $$('[role="tablist"][data-group]').forEach(function (list) {
    var tabs = $$("[data-tab]", list);
    var scope = list.parentElement;
    function selectTab(name) {
      tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t.getAttribute("data-tab") === name)); });
      tabs.forEach(function (t) {
        var p = $('[data-panel="' + t.getAttribute("data-tab") + '"]', scope);
        if (p) p.hidden = t.getAttribute("data-tab") !== name;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { selectTab(t.getAttribute("data-tab")); });
      t.addEventListener("keydown", function (e) {
        var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!n) return;
        var next = tabs[(i + n + tabs.length) % tabs.length]; next.focus(); selectTab(next.getAttribute("data-tab"));
      });
    });
  });

  // Open the relevant FAQ item if linked via hash
  if (location.hash.indexOf("#faq-") === 0) { var d = $(location.hash); if (d && d.tagName === "DETAILS") d.open = true; }
})();
