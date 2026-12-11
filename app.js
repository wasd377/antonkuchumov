(function () {
  "use strict";

  var THEME_STORAGE_KEY = "sg_kuchumov_theme_v1";

  var QUOTES = [
    {
      text: "«Кто не сворачивает, тот дойдёт.»",
      author: "— (c) DoXoD / жизненное кредо",
    },
    {
      text: "«Знания — это НЕ товар!»",
      author: "— Принцип открытых программ",
    },
    {
      text: "«Сегодня — единственный день, который есть в твоём распоряжении.»",
      author: "— Миссия бренда «СЕГОДНЯ»",
    },
  ];

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  /* --- Dark / Light theme toggle --- */
  var themeToggle = document.getElementById("theme-toggle");
  var currentTheme = storageGet(THEME_STORAGE_KEY) === "light" ? "light" : "dark";

  function applyTheme(theme) {
    currentTheme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", currentTheme);
    if (themeToggle) {
      themeToggle.textContent = currentTheme === "dark" ? "Light" : "Dark";
      themeToggle.title =
        currentTheme === "dark"
          ? "Переключить на светлую тему"
          : "Переключить на тёмную тему";
    }
    storageSet(THEME_STORAGE_KEY, currentTheme);
  }

  applyTheme(currentTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyTheme(currentTheme === "dark" ? "light" : "dark");
    });
  }

  /* --- Speaker's Corner quote switcher --- */
  var quoteIndex = 0;
  var quoteTextEl = document.getElementById("quote-text");
  var quoteAuthorEl = document.getElementById("quote-author");
  var quoteNextBtn = document.getElementById("quote-next");

  if (quoteNextBtn && quoteTextEl && quoteAuthorEl) {
    quoteNextBtn.addEventListener("click", function () {
      quoteIndex = (quoteIndex + 1) % QUOTES.length;
      quoteTextEl.textContent = QUOTES[quoteIndex].text;
      quoteAuthorEl.textContent = QUOTES[quoteIndex].author;
    });
  }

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
