/* Kontrola vybavovania sťažností – vyhodnotenie prebieha len v prehliadači, nič sa neodosiela. */
(function () {
  "use strict";
  var form = document.getElementById("quiz");
  if (!form) return;
  var TOTAL = 12;
  var AREAS = {
    A: { name: "Prijatie sťažnosti", step: "Zverejnite jednoduchý postup podania sťažnosti na webe a na každom oddelení a zaveďte potvrdenie prijatia s menom zodpovednej osoby a termínom vybavenia." },
    B: { name: "Prešetrenie", step: "Určte pre každú sťažnosť jednu zodpovednú osobu a internú lehotu a zabezpečte, aby sťažnosť neprešetroval ten, koho sa týka." },
    C: { name: "Odpoveď", step: "Pripravte vzor odpovede: čo ste zistili, čo sa zmení, ospravedlnenie tam, kde je namieste, a kam sa sťažovateľ môže obrátiť, ak s vybavením nesúhlasí." },
    D: { name: "Učenie sa zo sťažností", step: "Raz za štvrťrok predložte vedeniu prehľad sťažností podľa príčin a ku každej opakujúcej sa príčine určte jedno opatrenie, zodpovednú osobu a termín." }
  };
  var ORDER = ["A", "B", "C", "D"];
  var progressText = document.getElementById("progress-text");
  var progressBar = document.getElementById("progress-bar");
  var msg = document.getElementById("quiz-msg");
  var result = document.getElementById("result");

  function answered() {
    var c = 0;
    for (var i = 1; i <= TOTAL; i++) if (form.querySelector('input[name="q' + i + '"]:checked')) c++;
    return c;
  }
  function updateProgress() {
    var c = answered();
    progressText.textContent = "Zodpovedané " + c + " z " + TOTAL;
    progressBar.style.width = Math.round(c / TOTAL * 100) + "%";
    if (c === TOTAL) msg.textContent = "";
  }
  form.addEventListener("change", updateProgress);

  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = answered();
    if (c < TOTAL) {
      msg.textContent = "Nezodpovedané otázky: " + (TOTAL - c) + ". Presúvame vás na prvú z nich.";
      for (var i = 1; i <= TOTAL; i++) {
        if (!form.querySelector('input[name="q' + i + '"]:checked')) {
          var first = form.querySelector('input[name="q' + i + '"]');
          first.closest("fieldset").scrollIntoView({ behavior: "smooth", block: "center" });
          first.focus({ preventScroll: true });
          break;
        }
      }
      return;
    }
    var sums = {}, max = {}, gaps = [], total = 0;
    ORDER.forEach(function (k) { sums[k] = 0; max[k] = 0; });
    var sets = form.querySelectorAll("fieldset.q");
    for (var j = 0; j < sets.length; j++) {
      var fs = sets[j], area = fs.getAttribute("data-area");
      var val = parseInt(fs.querySelector("input:checked").value, 10);
      sums[area] += val; max[area] += 2; total += val;
      if (val < 2) gaps.push({ n: j + 1, text: fs.querySelector("legend span").textContent, val: val });
    }
    var pct = Math.round(total / (TOTAL * 2) * 100);
    var weak = ORDER[0], weakPct = 101;
    ORDER.forEach(function (k) { var p = sums[k] / max[k] * 100; if (p < weakPct) { weakPct = p; weak = k; } });

    var title, band;
    if (pct < 50) { title = "Vybavovanie bez systému"; band = "Sťažnosti sa riešia náhodne a hrozí ich opakovanie."; }
    else if (pct < 80) { title = "Funkčný základ"; band = "Základ funguje, ale chýba prepojenie so zlepšovaním."; }
    else { title = "Dobrá prax"; band = "Vybavovanie sťažností funguje. Oplatí sa ho pravidelne vyhodnocovať, aby to tak ostalo."; }

    document.getElementById("result-score").textContent = pct + " %";
    document.getElementById("result-title").textContent = title;
    document.getElementById("result-band").textContent = band;

    var html = "";
    ORDER.forEach(function (k) {
      var p = Math.round(sums[k] / max[k] * 100);
      html += '<div' + (k === weak && pct < 100 ? ' class="weak"' : "") + '><strong>' + k + ". " + esc(AREAS[k].name) + "</strong><em>" + p + ' %</em><div class="mini"><i style="width:' + p + '%"></i></div></div>';
    });
    document.getElementById("result-areas").innerHTML = html;

    var stepBox = document.querySelector(".result-step");
    if (pct === 100) {
      stepBox.hidden = true;
    } else {
      stepBox.hidden = false;
      document.getElementById("step-title").textContent = "Najslabšia oblasť: " + AREAS[weak].name;
      document.getElementById("step-text").textContent = "Čím začať: " + AREAS[weak].step;
    }

    var g = document.getElementById("result-gaps");
    if (gaps.length) {
      g.innerHTML = "<h3>Otázky, kde vám chýbajú body</h3><ul>" + gaps.map(function (x) {
        return "<li>" + x.n + ". " + esc(x.text) + " <b>(" + (x.val === 1 ? "čiastočne" : "nie") + ")</b></li>";
      }).join("") + "</ul>";
    } else { g.innerHTML = ""; }

    var body = "Dobrý deň,\r\n\r\nposielame výsledok kontroly vybavovania sťažností z aweltia.sk a radi by sme ho prebrali.\r\n\r\n" +
      "Celkový výsledok: " + pct + " %\r\n" +
      ORDER.map(function (k) { return k + ". " + AREAS[k].name + ": " + Math.round(sums[k] / max[k] * 100) + " %"; }).join("\r\n") +
      "\r\n\r\nZariadenie:\r\nKontaktná osoba a telefón:\r\n";
    document.getElementById("mail-result").href = "mailto:pavel.valtos@aweltia.sk?subject=" +
      encodeURIComponent("Kontrola vybavovania sťažností – výsledok " + pct + " %") + "&body=" + encodeURIComponent(body);

    result.hidden = false;
    result.scrollIntoView({ behavior: "smooth", block: "start" });
    result.focus({ preventScroll: true });
  });

  document.getElementById("print-result").addEventListener("click", function () { window.print(); });
  document.getElementById("reset-quiz").addEventListener("click", function () {
    form.reset(); result.hidden = true; updateProgress();
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  updateProgress();
})();
