(function () {
  "use strict";

  function copyText(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, fallbackCopy);
    } else {
      fallbackCopy();
    }

    function fallbackCopy() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        onDone();
      } catch (_) {
        // Ignore clipboard errors
      }
      document.body.removeChild(ta);
    }
  }

  function flashButton(btn) {
    var defaultLabel = btn.getAttribute("data-label") || "copy";
    var copiedLabel = btn.getAttribute("data-copied") || "copied";
    btn.textContent = copiedLabel;
    window.setTimeout(function () {
      btn.textContent = defaultLabel;
    }, 1500);
  }

  /* --- Inline [ copy ] links (direct value) --- */
  Array.prototype.slice
    .call(document.querySelectorAll("[data-copy]"))
    .forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-copy") || "";
        copyText(val, function () {
          flashButton(btn);
        });
      });
    });

  /* --- Target-based [ copy ] buttons (citation code blocks) --- */
  Array.prototype.slice
    .call(document.querySelectorAll("[data-copy-target]"))
    .forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-copy-target") || "";
        var el = targetId ? document.getElementById(targetId) : null;
        if (!el) return;
        copyText(el.textContent || "", function () {
          flashButton(btn);
        });
      });
    });

  /* --- Citation format tabs (APA / BibTeX / RIS / GOST) --- */
  Array.prototype.slice
    .call(document.querySelectorAll("[data-cite-widget]"))
    .forEach(function (widget) {
      var tabs = Array.prototype.slice.call(widget.querySelectorAll("[data-cite-tab]"));
      var panels = Array.prototype.slice.call(widget.querySelectorAll("[data-cite-panel]"));
      var copyBtn = widget.querySelector("[data-copy-target]");

      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          var fmt = tab.getAttribute("data-cite-tab");
          tabs.forEach(function (t) {
            var active = t === tab;
            t.classList.toggle("is-active", active);
            t.setAttribute("aria-selected", active ? "true" : "false");
          });
          panels.forEach(function (p) {
            var active = p.getAttribute("data-cite-panel") === fmt;
            p.classList.toggle("is-active", active);
            p.hidden = !active;
          });
          if (copyBtn) copyBtn.setAttribute("data-copy-target", "cite-" + fmt);
        });
      });
    });
})();
