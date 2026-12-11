(function () {
  "use strict";

  var SKIN_STORAGE_KEY = "sg_wasd_skin_v1";
  var POLL_STORAGE_KEY = "sg_wasd_poll_vote_v1";

  var SKINS = [
    { id: "red", label: "SoGamed Classic Red" },
    { id: "green", label: "Matrix / GeekBoys Green" },
    { id: "blue", label: "Ice Blue" },
    { id: "amber", label: "CRT Amber" },
  ];

  var SECTION_LABELS = {
    all: "ВСЕ",
    profile: "ПРОФИЛЬ",
    projects: "ПРОЕКТЫ",
    publications: "СТАТЬИ",
    awards: "НАГРАДЫ",
    contacts: "КОНТАКТЫ",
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

  var POLL_OPTIONS = [
    { id: "0-5", label: "0–5 подтягиваний", baseVotes: 24 },
    { id: "6-15", label: "6–15 подтягиваний", baseVotes: 51 },
    { id: "16-25", label: "16–25 подтягиваний", baseVotes: 32 },
    { id: "26+", label: "26+ (машина!)", baseVotes: 13 },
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
      // Ignore storage failures in restricted contexts
    }
  }

  /* --- Skins --- */
  var skinButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-skin-btn]")
  );
  var skinLabelEl = document.getElementById("skin-label");
  var currentSkin = "red";

  function applySkin(skinId) {
    var meta = SKINS.find(function (s) {
      return s.id === skinId;
    });
    if (!meta) meta = SKINS[0];
    currentSkin = meta.id;
    document.documentElement.setAttribute("data-skin", currentSkin);
    if (skinLabelEl) skinLabelEl.textContent = meta.label;
    skinButtons.forEach(function (btn) {
      btn.classList.toggle(
        "sg-btn-active",
        btn.getAttribute("data-skin-btn") === currentSkin
      );
    });
    storageSet(SKIN_STORAGE_KEY, currentSkin);
  }

  skinButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applySkin(btn.getAttribute("data-skin-btn"));
    });
  });

  var savedSkin = storageGet(SKIN_STORAGE_KEY);
  applySkin(savedSkin || "red");

  /* --- CRT toggle --- */
  var crtToggle = document.getElementById("crt-toggle");
  var crtOverlay = document.getElementById("crt-overlay");
  var crtEnabled = false;

  if (crtToggle && crtOverlay) {
    crtToggle.addEventListener("click", function () {
      crtEnabled = !crtEnabled;
      crtOverlay.hidden = !crtEnabled;
      crtToggle.textContent = crtEnabled ? "[CRT:ON]" : "[CRT:OFF]";
      crtToggle.classList.toggle("sg-btn-active", crtEnabled);
    });
  }

  /* --- Moscow clock --- */
  var clockEl = document.getElementById("msk-clock");
  function updateClock() {
    if (!clockEl) return;
    try {
      clockEl.textContent = new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Europe/Moscow",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(new Date());
    } catch (_) {
      clockEl.textContent = "--:--:--";
    }
  }
  updateClock();
  window.setInterval(updateClock, 1000);

  /* --- Section navigation --- */
  var navButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-nav]")
  );
  var sectionEls = Array.prototype.slice.call(
    document.querySelectorAll("[data-section]")
  );
  var filterBar = document.getElementById("filter-bar");
  var filterName = document.getElementById("filter-name");

  function setSection(sectionId) {
    sectionEls.forEach(function (sec) {
      var id = sec.getAttribute("data-section");
      sec.hidden = sectionId !== "all" && id !== sectionId;
    });

    navButtons.forEach(function (btn) {
      if (btn.closest(".sg-nav")) {
        btn.classList.toggle(
          "sg-btn-active",
          btn.getAttribute("data-nav") === sectionId
        );
      }
    });

    if (filterBar && filterName) {
      filterBar.hidden = sectionId === "all";
      filterName.textContent = "[" + (SECTION_LABELS[sectionId] || sectionId) + "]";
    }
  }

  navButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setSection(btn.getAttribute("data-nav") || "all");
    });
  });

  /* --- Speaker's Corner --- */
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

  /* --- ASCII Poll --- */
  var pollContainer = document.getElementById("poll-options");
  var pollStatus = document.getElementById("poll-status");
  var selectedVote = storageGet(POLL_STORAGE_KEY);

  function renderAsciiBar(percent, width) {
    var filled = Math.round((percent / 100) * width);
    var empty = Math.max(0, width - filled);
    return "█".repeat(filled) + "░".repeat(empty);
  }

  function renderPoll() {
    if (!pollContainer || !pollStatus) return;

    var total = POLL_OPTIONS.reduce(function (sum, opt) {
      return sum + opt.baseVotes + (selectedVote === opt.id ? 1 : 0);
    }, 0);

    pollContainer.textContent = "";

    POLL_OPTIONS.forEach(function (opt) {
      var isPicked = selectedVote === opt.id;
      var votes = opt.baseVotes + (isPicked ? 1 : 0);
      var pct = total > 0 ? Math.round((votes / total) * 100) : 0;

      var wrap = document.createElement("div");

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sg-poll-btn" + (isPicked ? " is-picked" : "");

      var left = document.createElement("span");
      left.textContent = (isPicked ? "[*] " : "[ ] ") + opt.label;
      btn.appendChild(left);

      if (selectedVote) {
        var right = document.createElement("span");
        right.className = "sg-muted";
        right.textContent = pct + "%";
        btn.appendChild(right);
      }

      btn.addEventListener("click", function () {
        selectedVote = opt.id;
        storageSet(POLL_STORAGE_KEY, opt.id);
        renderPoll();
      });

      wrap.appendChild(btn);

      if (selectedVote) {
        var bar = document.createElement("div");
        bar.className = "sg-poll-bar" + (isPicked ? " is-picked" : "");
        bar.textContent = "[" + renderAsciiBar(pct, 12) + "] (" + votes + ")";
        wrap.appendChild(bar);
      }

      pollContainer.appendChild(wrap);
    });

    pollStatus.textContent =
      (selectedVote ? "Голос учтён · всего: " : "Кликни вариант · всего: ") + total;
  }

  renderPoll();

  /* --- Copy helper --- */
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
        // Ignore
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
          btn.textContent = "[COPIED!]";
          window.setTimeout(function () {
            btn.textContent = "[COPY]";
          }, 1600);
        });
      });
    });

  /* --- wasd.cfg dialog --- */
  var cfgDialog = document.getElementById("cfg-dialog");
  var cfgContent = document.getElementById("cfg-content");
  var cfgMeta = document.getElementById("cfg-meta");
  var cfgCopyBtn = document.getElementById("cfg-copy");
  var cfgCloseBtn = document.getElementById("cfg-close");
  var cfgCloseX = document.getElementById("cfg-close-x");

  if (cfgContent && cfgMeta) {
    cfgMeta.textContent =
      "size: " + cfgContent.textContent.length + " bytes · ascii plain text";
  }

  function openCfg() {
    if (!cfgDialog) return;
    if (typeof cfgDialog.showModal === "function") {
      if (!cfgDialog.open) cfgDialog.showModal();
    } else {
      cfgDialog.setAttribute("open", "");
    }
  }

  function closeCfg() {
    if (!cfgDialog) return;
    if (typeof cfgDialog.close === "function" && cfgDialog.open) {
      cfgDialog.close();
    } else {
      cfgDialog.removeAttribute("open");
    }
  }

  Array.prototype.slice
    .call(document.querySelectorAll("[data-open-cfg]"))
    .forEach(function (btn) {
      btn.addEventListener("click", openCfg);
    });

  if (cfgCloseBtn) cfgCloseBtn.addEventListener("click", closeCfg);
  if (cfgCloseX) cfgCloseX.addEventListener("click", closeCfg);

  if (cfgDialog) {
    cfgDialog.addEventListener("click", function (event) {
      if (event.target === cfgDialog) closeCfg();
    });
  }

  if (cfgCopyBtn && cfgContent) {
    cfgCopyBtn.addEventListener("click", function () {
      copyText(cfgContent.textContent, function () {
        cfgCopyBtn.textContent = "[COPIED!]";
        window.setTimeout(function () {
          cfgCopyBtn.textContent = "[COPY CFG]";
        }, 1600);
      });
    });
  }

  /* --- Keyboard hotkeys --- */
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

    var key = event.key.toLowerCase();
    if (SECTION_BY_KEY[key]) {
      setSection(SECTION_BY_KEY[key]);
      return;
    }

    if (key === "t") {
      var idx = SKINS.findIndex(function (s) {
        return s.id === currentSkin;
      });
      applySkin(SKINS[(idx + 1) % SKINS.length].id);
    } else if (key === "c") {
      if (cfgDialog && cfgDialog.open) {
        closeCfg();
      } else {
        openCfg();
      }
    }
  });
})();
