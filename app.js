(function () {
  "use strict";

  var SECTION_LABELS = {
    all: "Main",
    profile: "Профиль",
    projects: "Проекты",
    publications: "Публикации",
    awards: "Награды",
    contacts: "Контакты",
  };

  var SECTION_BY_KEY = {
    "0": "all",
    "1": "profile",
    "2": "projects",
    "3": "publications",
    "4": "awards",
    "5": "contacts",
  };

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

  /* --- Section navigation --- */
  var navButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-nav]")
  );
  var sectionEls = Array.prototype.slice.call(
    document.querySelectorAll("[data-section]")
  );
  var columnsEl = document.getElementById("sg-columns");
  var filterNotice = document.getElementById("filter-notice");
  var filterLabel = document.getElementById("filter-label");

  function setSection(sectionId) {
    var showAll = sectionId === "all";

    sectionEls.forEach(function (sec) {
      var id = sec.getAttribute("data-section");
      sec.hidden = !showAll && id !== sectionId;
    });

    if (columnsEl) {
      columnsEl.classList.toggle("is-single", !showAll);
    }

    navButtons.forEach(function (btn) {
      if (btn.classList.contains("sg-nav-btn")) {
        btn.classList.toggle(
          "is-active",
          btn.getAttribute("data-nav") === sectionId
        );
      }
    });

    if (filterNotice && filterLabel) {
      filterNotice.hidden = showAll;
      filterLabel.textContent = SECTION_LABELS[sectionId] || sectionId;
    }
  }

  navButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setSection(btn.getAttribute("data-nav") || "all");
    });
  });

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

  /* --- Keyboard shortcuts (0-5) --- */
  window.addEventListener("keydown", function (event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    var target = event.target;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }

    var targetSection = SECTION_BY_KEY[event.key];
    if (targetSection) {
      setSection(targetSection);
    }
  });
})();
