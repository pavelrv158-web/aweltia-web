/* Aweltia Consulting – jemné animácie pri skrolovaní: vynáranie sekcií a načítanie cien.
   3D príbeh v úvode je v súbore scena.js.
   Pri zapnutom obmedzení pohybu v systéme sa nič nehýbe. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (!root.classList.contains("anim")) return;

  /* ---------- pomocné funkcie ---------- */
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function lp(a, b, t) { return a + (b - a) * t; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, t) { return "rgb(" + Math.round(lp(a[0], b[0], t)) + "," + Math.round(lp(a[1], b[1], t)) + "," + Math.round(lp(a[2], b[2], t)) + ")"; }
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---------- 2) Vynáranie sekcií ---------- */
  var sel = [".section-head", ".situations article", ".service", ".price-row", ".price-notes > div", ".steps li", ".assure", ".about-card", ".about-text", ".faq details", ".contact .wrap > *", ".section-band .wrap"];
  var items = document.querySelectorAll(sel.join(","));
  var rvObs = new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rvObs.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
  Array.prototype.forEach.call(items, function (el) {
    var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.transitionDelay = Math.min(sib, 5) * 70 + "ms";
    el.classList.add("rv");
    rvObs.observe(el);
  });

  /* ---------- 3) Ceny sa načítajú ---------- */
  function fmt(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); }
  var nums = document.querySelectorAll(".price .num");
  var nObs = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      nObs.unobserve(e.target);
      var el = e.target, to = parseInt(el.getAttribute("data-to"), 10), t0 = performance.now(), dur = 900;
      (function tick(now) {
        var k = cl((now - t0) / dur); k = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(Math.round(to * k / (to >= 100 ? 10 : 1)) * (to >= 100 ? 10 : 1));
        if (k < 1) requestAnimationFrame(tick); else el.textContent = fmt(to);
      })(t0);
    });
  }, { threshold: .6 });
  Array.prototype.forEach.call(nums, function (el) { el.textContent = "0"; nObs.observe(el); });
})();
