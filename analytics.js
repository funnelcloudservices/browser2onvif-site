/* Browser2ONVIF site analytics — zero dependencies, no cookies of its own.
 * Sends GA4 events through the existing Google Tag Manager container (GTM-5N6BZJG5),
 * which already loads the GA4 Google tag (G-ZE0W5TB7FJ) and fires the one page_view.
 * We never call gtag('config') here, so pageviews are not double-counted.
 * Every event is also pushed to window.dataLayer as {event: 'b2o_<name>', ...} for future GTM triggers. */
(function () {
  "use strict";

  var w = window;
  w.dataLayer = w.dataLayer || [];
  // Standard gtag shim: commands queue in dataLayer and are processed by GTM's Google tag.
  if (typeof w.gtag !== "function") { w.gtag = function () { w.dataLayer.push(arguments); }; }

  var HOST = location.hostname;
  var MAX = 100;

  function clean(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, MAX); }

  function track(name, params) {
    params = params || {};
    try {
      w.gtag("event", name, params);
      var o = { event: "b2o_" + name };
      for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) o[k] = params[k];
      w.dataLayer.push(o);
    } catch (e) { /* analytics must never break the page */ }
  }
  w.b2oTrack = track;

  function slug(s) { return clean(s).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60); }

  // ---- where on the page an element lives ----
  function sectionOf(el) {
    if (el.closest("header.nav, .nav")) return "nav";
    if (el.closest("footer")) return "footer";
    if (el.closest(".hero")) return "hero";
    var s = el.closest("section[id], section");
    if (s) return s.id || (s.classList.contains("hero") ? "hero" : "section");
    return "page";
  }

  function labelOf(el) {
    return clean(el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || el.getAttribute("alt"));
  }

  function toURL(a) { try { return new URL(a.getAttribute("href"), location.href); } catch (e) { return null; } }

  // ---- download classification ----
  function downloadPlatform(a, u) {
    if (!u) return "";
    var plat = (a.getAttribute("data-platform") || "").toLowerCase();
    var href = u.href.toLowerCase();
    if (/\.dmg($|\?)/.test(href)) return "macos";
    if (/\.exe($|\?)/.test(href)) return "windows";
    if (/ghcr\.io/.test(href) || /docker\.md($|\?|#)/.test(href)) return "docker";
    if (/unraid.*\.xml($|\?)/.test(href) || /browser2onvif\.xml($|\?)/.test(href)) return "unraid";
    if (/\/releases(\/|$)/.test(u.pathname)) return plat === "mac" ? "macos" : plat === "windows" ? "windows" : plat || "release";
    return "";
  }

  var downloadSeen = 0;

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    // FAQ accordion toggle
    var sum = t.closest("summary");
    if (sum) {
      var det = sum.parentElement;
      track("cta_click", {
        cta_name: "faq_toggle", cta_location: "faq", cta_label: labelOf(sum),
        link_url: location.pathname + (det && det.id ? "#" + det.id : ""),
        faq_state: det && det.open ? "closing" : "opening"
      });
      return;
    }

    var a = t.closest("a[href]");
    var btn = t.closest("button");

    // Copy buttons (any element opting in, or a button labelled copy)
    var cp = t.closest("[data-copy],[data-clipboard-text],.copy-btn,.copy-button");
    if (!cp && btn && /\bcopy\b/i.test((btn.getAttribute("aria-label") || "") + " " + btn.textContent)) cp = btn;
    if (cp) {
      var tgt = cp.getAttribute("data-copy-target") || cp.getAttribute("data-copy") || cp.getAttribute("aria-label") || cp.id || "";
      if (!tgt) { var prev = cp.previousElementSibling || cp.parentElement; tgt = prev ? prev.textContent : cp.textContent; }
      track("copy_command", { copy_target: clean(tgt), cta_location: sectionOf(cp) });
      return;
    }

    // Theme toggle / screenshot switchers / tabs
    if (btn) {
      if (btn.id === "themeToggle") {
        track("cta_click", { cta_name: "theme_toggle", cta_location: "nav", cta_label: "Toggle theme", link_url: location.pathname,
          theme_after: document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light" });
        return;
      }
      if (btn.hasAttribute("data-shot") || btn.getAttribute("role") === "tab") {
        var grp = btn.closest("[data-group]");
        track("cta_click", {
          cta_name: btn.hasAttribute("data-shot") ? "hero_shot_switch" : "tab_" + (grp ? grp.getAttribute("data-group") : "tab"),
          cta_location: sectionOf(btn), cta_label: labelOf(btn), link_url: location.pathname
        });
        return;
      }
    }

    if (!a) return;
    var u = toURL(a);
    if (!u) return;
    var label = labelOf(a);
    var loc = sectionOf(a);
    var external = /^https?:$/.test(u.protocol) && u.hostname !== HOST;
    var plat = downloadPlatform(a, u);

    if (plat) {
      track("download_click", { platform: plat, cta_location: loc, cta_label: label, link_url: u.href });
    }

    if (external) {
      track("outbound_click", { link_domain: u.hostname, link_url: u.href, cta_label: label, cta_location: loc });
    }

    // Downloads already produce download_click (+ outbound_click); don't triple-count them as cta_click too
    if (plat) return;

    // cta_click: buttons, nav/footer links, hero hotlinks and in-page anchors
    var isHash = !external && u.pathname === location.pathname && !!u.hash;
    var isBtn = a.classList.contains("btn") || a.classList.contains("btn-pill");
    var isHotlink = isHash && u.hash === "#example-feeds" && !!a.closest(".lead");
    if (isBtn || isHotlink || (isHash && (loc === "nav" || loc === "footer" || loc === "hero")) || a.hasAttribute("data-download") || a.closest("nav, .brand")) {
      var name = isHotlink ? "hero_hotlink_" + slug(label)
        : a.classList.contains("brand") ? "brand_logo"
        : a.hasAttribute("data-download") && !plat ? "download_" + (loc === "nav" ? "nav" : loc)
        : (loc === "nav" ? "nav_" : loc === "footer" ? "footer_" : "") + (slug(label) || "link");
      track("cta_click", { cta_name: name, cta_location: loc, cta_label: label, link_url: u.href });
    }
  }, true);

  // ---- manual copy of text inside code blocks (Docker / Unraid commands, URLs, checksums) ----
  document.addEventListener("copy", function () {
    try {
      var sel = w.getSelection && w.getSelection();
      var txt = sel ? String(sel) : "";
      if (!txt || !sel.anchorNode) return;
      var n = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
      var code = n && n.closest ? n.closest("code, pre, .fine, td, li") : null;
      track("copy_command", { copy_target: clean(txt), cta_location: n ? sectionOf(n) : "page", copy_method: "selection" });
    } catch (e) {}
  });

  // ---- section_view: once per load per section at >=35% visible ----
  function startSections() {
    if (!("IntersectionObserver" in w)) return;
    var seen = {};
    var thresholds = []; for (var i = 0; i <= 20; i++) thresholds.push(i / 20);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var name = en.target.getAttribute("data-b2o-section");
        if (!en.isIntersecting || seen[name]) return;
        // "35% visible": 35% of the section itself, or 35% of the viewport for sections taller than the screen
        var vh = en.rootBounds ? en.rootBounds.height : w.innerHeight;
        if (en.intersectionRatio >= 0.35 || en.intersectionRect.height >= 0.35 * vh) {
          seen[name] = 1; io.unobserve(en.target); track("section_view", { section_name: name });
        }
      });
    }, { threshold: thresholds });
    var els = Array.prototype.slice.call(document.querySelectorAll("section.hero, section[id], .downloads"));
    els.forEach(function (el) {
      var name = el.classList.contains("hero") ? "hero" : el.classList.contains("downloads") ? "downloads" : el.id;
      if (!name) return;
      el.setAttribute("data-b2o-section", name);
      io.observe(el);
    });
  }

  // ---- scroll_depth: once at 25/50/75/90 ----
  function startScroll() {
    var marks = [25, 50, 75, 90], fired = {}, ticking = false;
    function check() {
      ticking = false;
      var d = document.documentElement;
      var total = Math.max(d.scrollHeight, document.body.scrollHeight) - w.innerHeight;
      if (total <= 0) return;
      var pct = ((w.pageYOffset || d.scrollTop) / total) * 100;
      marks.forEach(function (m) { if (pct >= m && !fired[m]) { fired[m] = 1; track("scroll_depth", { percent_scrolled: m }); } });
    }
    w.addEventListener("scroll", function () { if (!ticking) { ticking = true; w.requestAnimationFrame(check); } }, { passive: true });
  }

  function init() { startSections(); startScroll(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
