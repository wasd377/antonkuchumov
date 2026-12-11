(function () {
  "use strict";

  /* --- Inline [copy] links --- */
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

  Array.prototype.slice
    .call(document.querySelectorAll("[data-copy]"))
    .forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-copy") || "";
        copyText(val, function () {
          btn.textContent = "copied";
          window.setTimeout(function () {
            btn.textContent = "copy";
          }, 1500);
        });
      });
    });
})();
