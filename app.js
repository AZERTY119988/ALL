/* =========================================================
   Ataraxie — Multi-Module Interactive QCM Application
   ========================================================= */
(function () {
  "use strict";

  const MODULE_STORAGE_KEY = "ataraxie_active_module";
  const LAYERS_STORAGE_KEY = "ataraxie_layers_v1";
  const THEME_KEY = "ataraxie_ophtalmo_theme";

  const MODULES = {
    ophtalmo: {
      key: "ophtalmo",
      title: "Ataraxie Ophtalmologie",
      docTitle: "Ataraxie Ophtalmologie — QCM CPC & Tapé",
      sub: "CPC & Tapé · Cours V6",
      coursBtnLabel: "Cours V6",
      coursDrawerTitle: "Cours d'Ophtalmologie V6",
      coursDrawerSub: "Source de référence officielle · Fès",
      coursDefaultLabel: "Ophtalmologie V6",
      coursShortLabel: "V6",
      gridSubDomain: "Ophtalmologie",
      storageKey: "ataraxie_ophtalmo_state_v1",
      getData: () => window.ATARAXIE_DATA,
      getCours: () => window.COURS_V6 || [],
    },
    gynob: {
      key: "gynob",
      title: "Ataraxie Gynéco-Obstétrique",
      docTitle: "Ataraxie Gynéco-Obstétrique — QCM CPC & Tapé",
      sub: "CPC & Tapé · Cours V9 & Fès",
      coursBtnLabel: "Cours V9 & Fès",
      coursDrawerTitle: "Cours Gynéco-Obstétrique (V9 & Fès)",
      coursDrawerSub: "Gynécologie V9, Obstétrique V9 & 23 Diapos CHU Fès",
      coursDefaultLabel: "Cours V9 & CHU Fès",
      coursShortLabel: "V9 / Fès",
      gridSubDomain: "Gynécologie-Obstétrique",
      storageKey: "ataraxie_gynob_state_v1",
      getData: () => window.ATARAXIE_GYNOB_DATA,
      getCours: () => window.ATARAXIE_GYNOB_COURS || [],
    },
    rea: {
      key: "rea",
      title: "Ataraxie Urgences & Réa",
      docTitle: "Ataraxie Urgences & Réanimation — QCM CPC & Tapé",
      sub: "CPC & Tapé · Cours Fès",
      coursBtnLabel: "Cours Réa",
      coursDrawerTitle: "Cours Urgences & Réanimation (CHU Fès)",
      coursDrawerSub: "34 cours, fiches et diaporamas CHU Fès",
      coursDefaultLabel: "Cours CHU Fès",
      coursShortLabel: "Fès",
      gridSubDomain: "Urgences-Réanimation",
      storageKey: "ataraxie_rea_state_v1",
      getData: () => window.ATARAXIE_REA_DATA,
      getCours: () => window.ATARAXIE_REA_COURS || [],
    },
    orl: {
      key: "orl",
      title: "Ataraxie ORL",
      docTitle: "Ataraxie ORL — QCM CPC & Tapé",
      sub: "CPC & Tapé · Cours Fès",
      coursBtnLabel: "Cours ORL",
      coursDrawerTitle: "Cours d'ORL & Chirurgie Cervico-Faciale (CHU Fès)",
      coursDrawerSub: "13 cours et diaporamas CHU Fès",
      coursDefaultLabel: "Cours CHU Fès",
      coursShortLabel: "Fès",
      gridSubDomain: "ORL",
      storageKey: "ataraxie_orl_state_v1",
      getData: () => window.ATARAXIE_ORL_DATA,
      getCours: () => window.ATARAXIE_ORL_COURS || [],
    },
  };

  function getInitialModuleKey() {
    try {
      const savedMod = localStorage.getItem(MODULE_STORAGE_KEY);
      if (savedMod && MODULES[savedMod] && MODULES[savedMod].getData()) {
        return savedMod;
      }
    } catch (_) {}
    if (MODULES.ophtalmo.getData()) return "ophtalmo";
    if (MODULES.gynob.getData()) return "gynob";
    if (MODULES.rea.getData()) return "rea";
    if (MODULES.orl.getData()) return "orl";
    return "ophtalmo";
  }

  let activeModuleKey = getInitialModuleKey();

  function modCfg() {
    return MODULES[activeModuleKey] || MODULES.ophtalmo;
  }

  let DATA = modCfg().getData();
  let COURS = modCfg().getCours();

  if (!DATA) {
    document.getElementById("stageTitle").textContent =
      "Données QCM introuvables";
    return;
  }

  function getChapId(ch) {
    return ch && ch.key != null ? ch.key : ch.num;
  }

  function getQChapId(q) {
    return q && q.chapterKey != null ? q.chapterKey : q.chapterNum;
  }

  function hasDisciplines() {
    return ((DATA && DATA.cpcChapters) || []).some((ch) => Boolean(ch.discipline));
  }

  function loadLayerConfig() {
    try {
      const raw = localStorage.getItem(LAYERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.layers) && parsed.layers.length > 0) {
          const validLayers = parsed.layers
            .filter((l) => l && l.id != null && l.label)
            .map((l) => ({ id: String(l.id), label: String(l.label) }));
          if (validLayers.length > 0) {
            const active = validLayers.some((l) => l.id === String(parsed.activeLayer))
              ? String(parsed.activeLayer)
              : validLayers[0].id;
            const maxNum = validLayers.reduce((mx, l) => {
              const n = parseInt(l.id, 10);
              return !isNaN(n) && n > mx ? n : mx;
            }, 0);
            return {
              activeLayer: active,
              layers: validLayers,
              nextNum: Math.max(Number(parsed.nextNum) || 0, maxNum + 1, validLayers.length + 1),
            };
          }
        }
      }
    } catch (_) {}
    return {
      activeLayer: "1",
      layers: [
        { id: "1", label: "Couche 1" },
        { id: "2", label: "Couche 2" },
      ],
      nextNum: 3,
    };
  }

  function saveLayerConfig() {
    try {
      localStorage.setItem(LAYERS_STORAGE_KEY, JSON.stringify(layerConfig));
    } catch (_) {}
  }

  function getActiveLayerObj() {
    return (
      layerConfig.layers.find((l) => l.id === layerConfig.activeLayer) ||
      layerConfig.layers[0]
    );
  }

  // Persistent user state (global layers + per-module v2 storage with v1 migration)
  let layerConfig = loadLayerConfig();
  let moduleStore = loadModuleStore();
  let saved = bindSavedForActiveLayer();

  // Ephemeral UI state
  const ui = {
    mode: "cpc", // "cpc" | "tape"
    selectedKey: "ALL", // chapter ID or "ALL" in CPC; examId (string) or "ALL" in Tapé
    discipline: "all", // "all" | "Gynécologie" | "Obstétrique" (CPC mode when supported)
    filter: "all", // "all" | "grid" | "unanswered" | "wrong" | "bookmarked"
    search: "",
    viewMode: "focus", // "focus" | "list"
    focusIndex: 0,
    draftSelections: {}, // qId -> Set of letters
    openJustifs: {}, // `${qId}:${letter}` -> boolean
    openQrAnswers: {}, // qId -> boolean
    examSim: {
      active: false,
      startedAt: 0,
      timerId: null,
      finishedSummary: null,
    },
  };

  // DOM references
  const el = {
    modOphtalmo: document.getElementById("modOphtalmo"),
    modGynob: document.getElementById("modGynob"),
    modRea: document.getElementById("modRea"),
    modOrl: document.getElementById("modOrl"),
    brandIconOphtalmo: document.getElementById("brandIconOphtalmo"),
    brandIconGynob: document.getElementById("brandIconGynob"),
    brandIconRea: document.getElementById("brandIconRea"),
    brandIconOrl: document.getElementById("brandIconOrl"),
    brandTitle: document.getElementById("brandTitle"),
    brandSub: document.getElementById("brandSub"),
    tabCpc: document.getElementById("tabCpc"),
    tabTape: document.getElementById("tabTape"),
    countCpc: document.getElementById("countCpc"),
    countTape: document.getElementById("countTape"),
    btnSidebarToggle: document.getElementById("btnSidebarToggle"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    sidebarDiscSwitch: document.getElementById("sidebarDiscSwitch"),
    layerPills: document.getElementById("layerPills"),
    globalProgressLabel: document.getElementById("globalProgressLabel"),
    globalProgressText: document.getElementById("globalProgressText"),
    globalProgressBar: document.getElementById("globalProgressBar"),
    globalStrictScore: document.getElementById("globalStrictScore"),
    globalPropAccuracy: document.getElementById("globalPropAccuracy"),
    searchInput: document.getElementById("searchInput"),
    sidebarFilters: document.getElementById("sidebarFilters"),
    sidebarListTitle: document.getElementById("sidebarListTitle"),
    btnSelectAll: document.getElementById("btnSelectAll"),
    sidebarList: document.getElementById("sidebarList"),
    btnResetProgress: document.getElementById("btnResetProgress"),
    stageKicker: document.getElementById("stageKicker"),
    stageTitle: document.getElementById("stageTitle"),
    stageMeta: document.getElementById("stageMeta"),
    btnViewExamGrid: document.getElementById("btnViewExamGrid"),
    btnViewFocus: document.getElementById("btnViewFocus"),
    btnViewList: document.getElementById("btnViewList"),
    btnExamSim: document.getElementById("btnExamSim"),
    btnExamSimLabel: document.getElementById("btnExamSimLabel"),
    examSimBar: document.getElementById("examSimBar"),
    examSimProgress: document.getElementById("examSimProgress"),
    examSimTimer: document.getElementById("examSimTimer"),
    btnFinishExam: document.getElementById("btnFinishExam"),
    btnCancelExam: document.getElementById("btnCancelExam"),
    questionNavStrip: document.getElementById("questionNavStrip"),
    questionsContainer: document.getElementById("questionsContainer"),
    focusFooter: document.getElementById("focusFooter"),
    btnPrevQ: document.getElementById("btnPrevQ"),
    btnNextQ: document.getElementById("btnNextQ"),
    focusCounter: document.getElementById("focusCounter"),
    btnTheme: document.getElementById("btnTheme"),
    iconSun: document.getElementById("iconSun"),
    iconMoon: document.getElementById("iconMoon"),
    gridModal: document.getElementById("gridModal"),
    gridModalTitle: document.getElementById("gridModalTitle"),
    gridModalSub: document.getElementById("gridModalSub"),
    gridModalNote: document.getElementById("gridModalNote"),
    gridSheetTabs: document.getElementById("gridSheetTabs"),
    gridModalImg: document.getElementById("gridModalImg"),
    resetModal: document.getElementById("resetModal"),
    resetModalSub: document.getElementById("resetModalSub"),
    resetScopeBox: document.getElementById("resetScopeBox"),
    resetConfirmCheck: document.getElementById("resetConfirmCheck"),
    resetConfirmText: document.getElementById("resetConfirmText"),
    btnConfirmReset: document.getElementById("btnConfirmReset"),
    btnOpenCours: document.getElementById("btnOpenCours"),
    btnOpenCoursLabel: document.getElementById("btnOpenCoursLabel"),
    coursDrawer: document.getElementById("coursDrawer"),
    coursDrawerTitle: document.getElementById("coursDrawerTitle"),
    coursDrawerSub: document.querySelector("#coursDrawer .drawer-sub"),
    coursChapterSelect: document.getElementById("coursChapterSelect"),
    coursSearchInput: document.getElementById("coursSearchInput"),
    coursReaderBody: document.getElementById("coursReaderBody"),
  };

  // =========================================================
  // State Persistence & Helpers
  // =========================================================
  function loadModuleStore() {
    try {
      const raw = localStorage.getItem(modCfg().storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const bms = parsed.bookmarks && typeof parsed.bookmarks === "object" ? parsed.bookmarks : {};
          if (parsed.answersByLayer && typeof parsed.answersByLayer === "object") {
            return {
              version: 2,
              bookmarks: bms,
              answersByLayer: parsed.answersByLayer,
            };
          }
          // Migrate legacy v1 state ({ answers, bookmarks }) transparently into Couche 1 + shared bookmarks
          return {
            version: 2,
            bookmarks: bms,
            answersByLayer: {
              "1": parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
            },
          };
        }
      }
    } catch (_) {}
    return { version: 2, bookmarks: {}, answersByLayer: {} };
  }

  function bindSavedForActiveLayer() {
    const lid = getActiveLayerObj().id;
    if (!moduleStore.answersByLayer[lid] || typeof moduleStore.answersByLayer[lid] !== "object") {
      moduleStore.answersByLayer[lid] = {};
    }
    return {
      answers: moduleStore.answersByLayer[lid],
      bookmarks: moduleStore.bookmarks,
    };
  }

  function saveState() {
    try {
      const lid = getActiveLayerObj().id;
      moduleStore.bookmarks = saved.bookmarks;
      moduleStore.answersByLayer[lid] = saved.answers;
      localStorage.setItem(modCfg().storageKey, JSON.stringify(moduleStore));
    } catch (_) {}
  }

  function switchLayer(layerId) {
    const nextId = String(layerId);
    if (!layerConfig.layers.some((l) => l.id === nextId)) return;
    if (layerConfig.activeLayer === nextId) return;
    exitExamSimIfNeeded();
    closeResetModal();
    layerConfig.activeLayer = nextId;
    saveLayerConfig();
    saved = bindSavedForActiveLayer();
    ui.draftSelections = {};
    ui.openJustifs = {};
    ui.openQrAnswers = {};
    ui.focusIndex = 0;
    ui._listLimit = 40;
    renderAll();
  }

  function addNewLayer() {
    const num = layerConfig.nextNum;
    const id = String(num);
    layerConfig.nextNum = num + 1;
    layerConfig.layers.push({ id, label: `Couche ${num}` });
    saveLayerConfig();
    switchLayer(id);
  }

  function updateModuleChrome() {
    const cfg = modCfg();
    document.title = cfg.docTitle;
    if (el.modOphtalmo) {
      const isOph = cfg.key === "ophtalmo";
      el.modOphtalmo.classList.toggle("active", isOph);
      el.modOphtalmo.setAttribute("aria-selected", isOph ? "true" : "false");
    }
    if (el.modGynob) {
      const isGyn = cfg.key === "gynob";
      el.modGynob.classList.toggle("active", isGyn);
      el.modGynob.setAttribute("aria-selected", isGyn ? "true" : "false");
    }
    if (el.modRea) {
      const isRea = cfg.key === "rea";
      el.modRea.classList.toggle("active", isRea);
      el.modRea.setAttribute("aria-selected", isRea ? "true" : "false");
    }
    if (el.modOrl) {
      const isOrl = cfg.key === "orl";
      el.modOrl.classList.toggle("active", isOrl);
      el.modOrl.setAttribute("aria-selected", isOrl ? "true" : "false");
    }
    if (el.brandIconOphtalmo) el.brandIconOphtalmo.style.display = cfg.key === "ophtalmo" ? "block" : "none";
    if (el.brandIconGynob) el.brandIconGynob.style.display = cfg.key === "gynob" ? "block" : "none";
    if (el.brandIconRea) el.brandIconRea.style.display = cfg.key === "rea" ? "block" : "none";
    if (el.brandIconOrl) el.brandIconOrl.style.display = cfg.key === "orl" ? "block" : "none";
    if (el.brandTitle) el.brandTitle.textContent = cfg.title;
    if (el.brandSub) el.brandSub.textContent = cfg.sub;
    if (el.btnOpenCoursLabel) el.btnOpenCoursLabel.textContent = cfg.coursBtnLabel;
    if (el.coursDrawerTitle) el.coursDrawerTitle.textContent = cfg.coursDrawerTitle;
    if (el.coursDrawerSub) el.coursDrawerSub.textContent = cfg.coursDrawerSub;
    if (el.countCpc && DATA) el.countCpc.textContent = (DATA.cpcQuestions || []).length;
    if (el.countTape && DATA) el.countTape.textContent = getAllQuestionsForMode("tape").length;
  }

  function switchModule(modKey) {
    if (!MODULES[modKey] || !MODULES[modKey].getData() || modKey === activeModuleKey) return;
    exitExamSimIfNeeded();
    closeGridModal();
    closeResetModal();
    closeCoursDrawer();
    activeModuleKey = modKey;
    try {
      localStorage.setItem(MODULE_STORAGE_KEY, modKey);
    } catch (_) {}
    DATA = modCfg().getData();
    COURS = modCfg().getCours();
    moduleStore = loadModuleStore();
    saved = bindSavedForActiveLayer();
    ui.discipline = "all";
    ui.selectedKey =
      ui.mode === "cpc"
        ? (DATA.cpcChapters && DATA.cpcChapters[0] ? getChapId(DATA.cpcChapters[0]) : "ALL")
        : (DATA.tapeExams && DATA.tapeExams[0] ? DATA.tapeExams[0].examId : "ALL");
    ui.filter = "all";
    ui.search = "";
    ui.focusIndex = 0;
    ui._listLimit = 40;
    ui.draftSelections = {};
    ui.openJustifs = {};
    ui.openQrAnswers = {};
    if (el.searchInput) el.searchInput.value = "";
    if (el.sidebarFilters) {
      el.sidebarFilters.querySelectorAll(".filter-chip").forEach((b) => {
        b.classList.toggle("active", b.dataset.filter === "all");
      });
    }
    updateModuleChrome();
    initCoursDrawer(false);
    renderAll();
  }

  function initTheme() {
    const t = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(t);
  }

  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    el.iconSun.style.display = t === "dark" ? "none" : "block";
    el.iconMoon.style.display = t === "dark" ? "block" : "none";
    localStorage.setItem(THEME_KEY, t);
  }

  function escHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInlineMd(escapedLine) {
    return escapedLine
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
  }

  function formatRichText(raw) {
    if (raw == null) return "";
    const text = String(raw).trim().replace(/&lt;/gi, "<").replace(/&gt;/gi, ">");
    if (!text) return "";
    const lines = text.split(/\r?\n/);
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) {
        i++;
        continue;
      }

      // Markdown table detection
      if (
        trimmed.startsWith("|") &&
        i + 1 < lines.length &&
        /^\s*\|[\s:\-\|]+\|\s*$/.test(lines[i + 1])
      ) {
        const parseCells = (rowStr) =>
          rowStr
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => formatInlineMd(escHtml(c.trim())));
        const headers = parseCells(trimmed);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          rows.push(parseCells(lines[i]));
          i++;
        }
        out.push(
          `<div style="overflow-x:auto;margin:8px 0"><table style="width:100%;border-collapse:collapse;font-size:13px">` +
            `<thead><tr>${headers.map((h) => `<th style="border:1px solid var(--border);padding:6px 8px;background:var(--bg-muted);text-align:left">${h}</th>`).join("")}</tr></thead>` +
            `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td style="border:1px solid var(--border);padding:6px 8px;vertical-align:top">${c}</td>`).join("")}</tr>`).join("")}</tbody>` +
            `</table></div>`
        );
        continue;
      }

      // Headings (### / ####)
      const hMatch = trimmed.match(/^(#{3,4})\s+(.*)$/);
      if (hMatch) {
        const isH3 = hMatch[1].length === 3;
        out.push(
          `<div style="font-weight:700;font-size:${isH3 ? "14px" : "13.5px"};margin:${isH3 ? "10px 0 4px" : "8px 0 3px"};color:var(--text)">${formatInlineMd(escHtml(hMatch[2]))}</div>`
        );
        i++;
        continue;
      }

      // Bullet list
      if (/^[-•]\s+/.test(trimmed) || (/^\*\s+/.test(trimmed) && !trimmed.startsWith("**"))) {
        const items = [];
        while (i < lines.length) {
          const lt = lines[i].trim();
          const m = lt.match(/^(?:[-•]|\*)\s+(.*)$/);
          if (!m || lt.startsWith("**")) break;
          items.push(`<li style="margin:2px 0">${formatInlineMd(escHtml(m[1]))}</li>`);
          i++;
        }
        out.push(`<ul style="margin:4px 0 8px 18px;padding:0">${items.join("")}</ul>`);
        continue;
      }

      // Numbered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length) {
          const lt = lines[i].trim();
          const m = lt.match(/^\d+\.\s+(.*)$/);
          if (!m) break;
          items.push(`<li style="margin:2px 0">${formatInlineMd(escHtml(m[1]))}</li>`);
          i++;
        }
        out.push(`<ol style="margin:4px 0 8px 18px;padding:0">${items.join("")}</ol>`);
        continue;
      }

      // Paragraph line
      out.push(`<p style="margin:4px 0">${formatInlineMd(escHtml(trimmed))}</p>`);
      i++;
    }

    return `<div style="white-space:normal">${out.join("")}</div>`;
  }

  function normalizeText(str) {
    return (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function getAllQuestionsForMode(mode) {
    if (mode === "cpc") return DATA.cpcQuestions || [];
    const list = [];
    for (const ex of DATA.tapeExams || []) {
      for (const q of ex.questions || []) list.push(q);
    }
    return list;
  }

  function questionHasGrid(q) {
    if (ui.mode === "cpc") {
      return q.gridCoverage === "full" || q.gridCoverage === "partial";
    }
    return Boolean(q.hasOfficialGrid);
  }

  function getFilteredQuestions() {
    let list = [];
    if (ui.mode === "cpc") {
      list = DATA.cpcQuestions || [];
      if (ui.discipline !== "all" && hasDisciplines()) {
        list = list.filter((q) => q.discipline === ui.discipline);
      }
      if (ui.selectedKey !== "ALL") {
        list = list.filter((q) => getQChapId(q) === ui.selectedKey);
      }
    } else {
      if (ui.selectedKey === "ALL") {
        list = getAllQuestionsForMode("tape");
      } else {
        const ex = (DATA.tapeExams || []).find((e) => e.examId === ui.selectedKey);
        list = ex ? ex.questions : [];
      }
    }

    if (ui.filter === "grid") {
      list = list.filter(questionHasGrid);
    } else if (ui.filter === "unanswered") {
      list = list.filter((q) => q.type === "QCM" && !saved.answers[q.id]);
    } else if (ui.filter === "wrong") {
      list = list.filter((q) => saved.answers[q.id] && !saved.answers[q.id].perfect);
    } else if (ui.filter === "bookmarked") {
      list = list.filter((q) => Boolean(saved.bookmarks[q.id]));
    }

    const qStr = normalizeText(ui.search.trim());
    if (qStr) {
      list = list.filter((q) => {
        if (normalizeText(q.stem).includes(qStr)) return true;
        if (normalizeText(q.clinicalCase).includes(qStr)) return true;
        if (normalizeText(q.chapterTitle || q.matchedChapterTitle || "").includes(qStr)) return true;
        if (normalizeText(q.examId || "").includes(qStr)) return true;
        for (const p of q.propositions || []) {
          if (normalizeText(p.text).includes(qStr)) return true;
          if (normalizeText(p.justification).includes(qStr)) return true;
        }
        return false;
      });
    }

    return list;
  }

  function gradeQuestion(q, selectedArr) {
    const selSet = new Set(selectedArr);
    const props = q.propositions || [];
    let propCorrect = 0;
    let exactMatch = true;
    for (const p of props) {
      const picked = selSet.has(p.letter);
      const isRight = Boolean(p.correct);
      if (picked === isRight) propCorrect++;
      else exactMatch = false;
    }
    return {
      selected: Array.from(selSet).sort(),
      perfect: exactMatch && props.length > 0,
      propCorrect,
      propTotal: props.length,
    };
  }

  // =========================================================
  // Sidebar & Global Stats Rendering
  // =========================================================
  function renderLayerSwitch(allQcmsInMode) {
    if (!el.layerPills) return;
    el.layerPills.innerHTML = "";
    const activeId = getActiveLayerObj().id;
    const frag = document.createDocumentFragment();

    for (const layer of layerConfig.layers) {
      const layerAns = (moduleStore && moduleStore.answersByLayer && moduleStore.answersByLayer[layer.id]) || {};
      let cnt = 0;
      for (const q of allQcmsInMode) {
        if (layerAns[q.id]) cnt++;
      }
      const isAct = layer.id === activeId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "layer-pill" + (isAct ? " active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(isAct));
      btn.title = `${layer.label} — ${cnt} / ${allQcmsInMode.length} répondues (${ui.mode === "cpc" ? "CPC" : "Tapé"})`;
      btn.innerHTML = `<span>${escHtml(layer.label)}</span><span class="layer-pill-cnt">${cnt}</span>`;
      btn.addEventListener("click", () => switchLayer(layer.id));
      frag.appendChild(btn);
    }

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "layer-add-btn";
    addBtn.title = `Créer Couche ${layerConfig.nextNum}`;
    addBtn.textContent = "+ Couche";
    addBtn.addEventListener("click", addNewLayer);
    frag.appendChild(addBtn);

    el.layerPills.appendChild(frag);
  }

  function renderGlobalStats() {
    const allQs = getAllQuestionsForMode(ui.mode).filter((q) => q.type === "QCM");
    renderLayerSwitch(allQs);

    const activeLayer = getActiveLayerObj();
    if (el.globalProgressLabel) {
      el.globalProgressLabel.textContent = `Progression · ${activeLayer.label}`;
    }
    if (el.btnResetProgress) {
      el.btnResetProgress.textContent = `Réinitialiser ${activeLayer.label}`;
    }

    let done = 0;
    let strictPerfect = 0;
    let propRightSum = 0;
    let propTotSum = 0;

    for (const q of allQs) {
      const a = saved.answers[q.id];
      if (a) {
        done++;
        if (a.perfect) strictPerfect++;
        propRightSum += a.propCorrect || 0;
        propTotSum += a.propTotal || 0;
      }
    }

    const pct = allQs.length ? Math.round((done / allQs.length) * 100) : 0;
    el.globalProgressText.textContent = `${done} / ${allQs.length} (${pct}%)`;
    el.globalProgressBar.style.width = `${pct}%`;
    el.globalStrictScore.textContent = done ? `${strictPerfect}/${done} (${Math.round((strictPerfect / done) * 100)}%)` : "—";
    el.globalPropAccuracy.textContent = propTotSum ? `${Math.round((propRightSum / propTotSum) * 100)}%` : "—";
  }

  function renderSidebar() {
    el.sidebarList.innerHTML = "";
    const frag = document.createDocumentFragment();

    if (el.sidebarDiscSwitch) {
      const showDisc = ui.mode === "cpc" && hasDisciplines();
      el.sidebarDiscSwitch.style.display = showDisc ? "flex" : "none";
      if (showDisc) {
        el.sidebarDiscSwitch.querySelectorAll(".disc-pill").forEach((pill) => {
          pill.classList.toggle("active", pill.dataset.disc === ui.discipline);
        });
      }
    }

    if (ui.mode === "cpc") {
      const chapters = (DATA.cpcChapters || []).filter(
        (ch) => ui.discipline === "all" || !ch.discipline || ch.discipline === ui.discipline
      );
      el.sidebarListTitle.textContent = `Chapitres CPC (${chapters.length})`;
      let lastPart = "";
      let lastDisc = "";

      for (const ch of chapters) {
        if (hasDisciplines() && ui.discipline === "all" && ch.discipline && ch.discipline !== lastDisc) {
          lastDisc = ch.discipline;
          lastPart = "";
          const dLbl = document.createElement("div");
          dLbl.className = "sidebar-part-label";
          dLbl.textContent = ch.discipline.toUpperCase();
          frag.appendChild(dLbl);
        }
        if (ch.part && ch.part !== lastPart) {
          lastPart = ch.part;
          const pLbl = document.createElement("div");
          pLbl.className = "sidebar-part-label";
          pLbl.textContent = ch.part;
          frag.appendChild(pLbl);
        }

        const chapId = getChapId(ch);
        const chQs = (DATA.cpcQuestions || []).filter((q) => getQChapId(q) === chapId);
        const qcmCount = chQs.filter((q) => q.type === "QCM").length;
        const doneCount = chQs.filter((q) => saved.answers[q.id]).length;
        const gridCount = chQs.filter((q) => q.gridCoverage === "full" || q.gridCoverage === "partial").length;
        const pct = qcmCount ? Math.round((doneCount / qcmCount) * 100) : 0;

        const btn = document.createElement("button");
        btn.className = "nav-item" + (ui.selectedKey === chapId ? " active" : "");
        btn.innerHTML = `
          <div class="nav-item-top">
            <span class="nav-item-title">${escHtml(ch.title)}</span>
            <span class="nav-item-badges">
              ${gridCount > 0 ? `<span class="mini-pill mini-pill-grid" title="${gridCount} QCM avec grille officielle">✓ ${gridCount}</span>` : ""}
              <span class="mini-pill">${chQs.length}</span>
            </span>
          </div>
          <div class="nav-item-bar"><div class="nav-item-bar-fill" style="width:${pct}%"></div></div>
        `;
        btn.addEventListener("click", () => {
          exitExamSimIfNeeded();
          ui.selectedKey = chapId;
          ui.focusIndex = 0;
          ui._listLimit = 40;
          closeMobileSidebar();
          renderAll();
        });
        frag.appendChild(btn);
      }
    } else {
      el.sidebarListTitle.textContent = `Sessions Tapé (${(DATA.tapeExams || []).length})`;
      for (const ex of DATA.tapeExams || []) {
        const qs = ex.questions || [];
        const qcmQs = qs.filter((q) => q.type === "QCM");
        const doneCount = qcmQs.filter((q) => saved.answers[q.id]).length;
        const pct = qcmQs.length ? Math.round((doneCount / qcmQs.length) * 100) : 0;

        const btn = document.createElement("button");
        btn.className = "nav-item" + (ui.selectedKey === ex.examId ? " active" : "");
        btn.innerHTML = `
          <div class="nav-item-top">
            <span class="nav-item-title">Examen ${escHtml(ex.examId)}</span>
            <span class="nav-item-badges">
              ${ex.hasOfficialGrid ? `<span class="mini-pill mini-pill-grid" title="Correction officielle disponible">✓ Grille</span>` : ""}
              <span class="mini-pill">${qs.length}</span>
            </span>
          </div>
          <div class="nav-item-bar"><div class="nav-item-bar-fill" style="width:${pct}%"></div></div>
        `;
        btn.addEventListener("click", () => {
          exitExamSimIfNeeded();
          ui.selectedKey = ex.examId;
          ui.focusIndex = 0;
          ui._listLimit = 40;
          closeMobileSidebar();
          renderAll();
        });
        frag.appendChild(btn);
      }
    }

    el.sidebarList.appendChild(frag);
  }

  // =========================================================
  // Main Stage Rendering
  // =========================================================
  function renderStageHeader(filtered) {
    el.btnViewExamGrid.style.display = "none";
    const cfg = modCfg();

    if (ui.mode === "cpc") {
      const discLabel =
        hasDisciplines() && ui.discipline !== "all" ? ` · ${ui.discipline.toUpperCase()}` : "";
      el.stageKicker.textContent = `MODE CPC · COURS PAR COURS${discLabel}`;
      if (ui.selectedKey === "ALL") {
        el.stageTitle.textContent =
          hasDisciplines() && ui.discipline !== "all"
            ? `Tous les chapitres — ${ui.discipline}`
            : `Tous les chapitres — ${cfg.gridSubDomain}`;
      } else {
        const ch = (DATA.cpcChapters || []).find((c) => getChapId(c) === ui.selectedKey);
        el.stageTitle.textContent = ch
          ? (ch.discipline ? `${ch.discipline} · ${ch.title}` : ch.title)
          : "Chapitre CPC";
      }
      const gridCnt = filtered.filter((q) => q.gridCoverage === "full" || q.gridCoverage === "partial").length;
      const qrCnt = filtered.filter((q) => q.type === "QR").length;
      el.stageMeta.textContent = `${filtered.length} question${filtered.length > 1 ? "s" : ""} affichée${filtered.length > 1 ? "s" : ""} · ${gridCnt} avec grille officielle${qrCnt ? ` · ${qrCnt} QR` : ""}`;
    } else {
      el.stageKicker.textContent = "MODE TAPÉ · ANNALES D'EXAMEN";
      if (ui.selectedKey === "ALL") {
        const years = (DATA.tapeExams || []).map((e) => parseInt(e.examId, 10)).filter((y) => !isNaN(y));
        const yearSpan = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";
        const griddedSessions = (DATA.tapeExams || []).filter((e) => e.hasOfficialGrid).length;
        const gridSheets = (DATA.meta && DATA.meta.officialGridCount) || griddedSessions;
        const gridText =
          gridSheets !== griddedSessions
            ? `${griddedSessions} sessions (${gridSheets} grilles officielles)`
            : `${griddedSessions} sessions avec grilles officielles`;
        el.stageTitle.textContent = `Toutes les sessions${yearSpan ? ` (${yearSpan})` : ""}`;
        el.stageMeta.textContent = `${filtered.length} questions · ${gridText}`;
      } else {
        const ex = (DATA.tapeExams || []).find((e) => e.examId === ui.selectedKey);
        el.stageTitle.textContent = `Examen ${cfg.gridSubDomain} — ${ui.selectedKey}`;
        const gridInfo = DATA.officialGrids && DATA.officialGrids[ui.selectedKey];
        const sheetNote =
          gridInfo && Array.isArray(gridInfo.sheets) && gridInfo.sheets.length > 1
            ? ` (${gridInfo.sheets.length} grilles scannées)`
            : "";
        el.stageMeta.textContent = ex && ex.hasOfficialGrid
          ? `${filtered.length} questions · Correction officielle certifiée par grille scannée${sheetNote}`
          : `${filtered.length} questions · Correction basée sur le support ${cfg.coursDefaultLabel}`;
        if (ex && ex.hasOfficialGrid && DATA.officialGrids && DATA.officialGrids[ex.examId]) {
          el.btnViewExamGrid.style.display = "inline-flex";
          el.btnViewExamGrid.onclick = () => openGridModal(ex.examId, null, 0);
        }
      }
    }
  }

  function renderNavStrip(filtered) {
    if (ui.viewMode !== "focus" || filtered.length === 0) {
      el.questionNavStrip.style.display = "none";
      return;
    }
    el.questionNavStrip.style.display = "flex";
    el.questionNavStrip.innerHTML = "";
    const frag = document.createDocumentFragment();

    filtered.forEach((q, idx) => {
      const btn = document.createElement("button");
      let cls = "q-dot";
      if (idx === ui.focusIndex) cls += " current";
      if (ui.examSim.active) {
        const draft = ui.draftSelections[q.id];
        if (draft && draft.size > 0) cls += " status-pending";
      } else {
        const a = saved.answers[q.id];
        if (a) cls += a.perfect ? " status-perfect" : " status-wrong";
      }
      btn.className = cls;
      btn.textContent =
        ui.mode === "tape" && ui.selectedKey !== "ALL" && q.qNum != null ? `Q${q.qNum}` : `${idx + 1}`;
      btn.title = q.qLabel || `Question ${idx + 1}`;
      btn.addEventListener("click", () => {
        ui.focusIndex = idx;
        renderQuestions(filtered);
        renderNavStrip(filtered);
      });
      frag.appendChild(btn);
    });
    el.questionNavStrip.appendChild(frag);
  }

  function renderQuestions(filtered) {
    el.questionsContainer.innerHTML = "";

    // Exam simulation summary banner if just completed
    if (ui.examSim.finishedSummary) {
      const s = ui.examSim.finishedSummary;
      const card = document.createElement("div");
      card.className = "exam-summary-card";
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div>
            <div class="stage-kicker">RÉSULTAT DE LA SIMULATION</div>
            <h2 style="margin:0;font-size:19px">Correction terminée — Barème strict</h2>
          </div>
          <button id="btnDismissSummary" class="btn btn-subtle">Fermer ce résumé</button>
        </div>
        <div class="exam-summary-grid">
          <div class="summary-kpi">
            <div class="summary-kpi-val">${s.perfect} / ${s.total}</div>
            <div class="summary-kpi-lbl">Note stricte (${Math.round((s.perfect / Math.max(1, s.total)) * 20 * 10) / 10} / 20)</div>
          </div>
          <div class="summary-kpi">
            <div class="summary-kpi-val">${s.propPct}%</div>
            <div class="summary-kpi-lbl">Propositions justes (${s.propCorrect}/${s.propTotal})</div>
          </div>
          <div class="summary-kpi">
            <div class="summary-kpi-val">${s.duration}</div>
            <div class="summary-kpi-lbl">Temps écoulé</div>
          </div>
        </div>
      `;
      el.questionsContainer.appendChild(card);
      card.querySelector("#btnDismissSummary").addEventListener("click", () => {
        ui.examSim.finishedSummary = null;
        renderQuestions(filtered);
      });
    }

    if (filtered.length === 0) {
      el.focusFooter.style.display = "none";
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = `
        <h3>Aucune question ne correspond à ces critères</h3>
        <p>Essayez de réinitialiser le filtre ou la recherche.</p>
      `;
      el.questionsContainer.appendChild(empty);
      return;
    }

    if (ui.focusIndex >= filtered.length) ui.focusIndex = 0;

    if (ui.viewMode === "focus") {
      el.focusFooter.style.display = "flex";
      const q = filtered[ui.focusIndex];
      el.questionsContainer.appendChild(buildQuestionCard(q, ui.focusIndex, filtered));
      el.focusCounter.textContent = `Question ${ui.focusIndex + 1} / ${filtered.length}`;
      el.btnPrevQ.disabled = ui.focusIndex === 0;
      el.btnNextQ.disabled = ui.focusIndex === filtered.length - 1;
    } else {
      el.focusFooter.style.display = "none";
      const frag = document.createDocumentFragment();
      // In list mode, render up to 80 at once with a "Charger la suite" button if large
      const limit = ui._listLimit || 40;
      const slice = filtered.slice(0, limit);
      slice.forEach((q, idx) => frag.appendChild(buildQuestionCard(q, idx, filtered)));
      el.questionsContainer.appendChild(frag);
      if (filtered.length > limit) {
        const moreBtn = document.createElement("button");
        moreBtn.className = "btn btn-subtle";
        moreBtn.style.alignSelf = "center";
        moreBtn.textContent = `Afficher plus (${filtered.length - limit} restantes)`;
        moreBtn.addEventListener("click", () => {
          ui._listLimit = limit + 40;
          renderQuestions(filtered);
        });
        el.questionsContainer.appendChild(moreBtn);
      }
    }
  }

  function buildQuestionCard(q, idx, filtered) {
    const cfg = modCfg();
    const card = document.createElement("article");
    card.className = "q-card";
    card.dataset.qid = q.id;

    const ans = ui.examSim.active ? null : saved.answers[q.id];
    const isAnswered = Boolean(ans);
    const isBookmarked = Boolean(saved.bookmarks[q.id]);

    if (!ui.draftSelections[q.id]) {
      ui.draftSelections[q.id] = new Set(ans ? ans.selected : []);
    }
    const selSet = ui.draftSelections[q.id];

    // Determine source grid exam to link to in modal
    let primaryGridExam = null;
    let primaryGridQNum = null;
    let primaryGridSheetIdx = 0;
    if (ui.mode === "tape" && q.hasOfficialGrid) {
      primaryGridExam = q.examId;
      primaryGridQNum = q.qNum;
      primaryGridSheetIdx = typeof q.gridSheetIndex === "number" ? q.gridSheetIndex : 0;
    } else if (ui.mode === "cpc" && q.sourceExams) {
      const gEx = q.sourceExams.find((s) => s.hasOfficialGrid && DATA.officialGrids && DATA.officialGrids[s.examId]);
      if (gEx) {
        primaryGridExam = gEx.examId;
        primaryGridQNum = gEx.qNum;
        primaryGridSheetIdx = typeof gEx.gridSheetIndex === "number" ? gEx.gridSheetIndex : 0;
      }
    }

    const hasAnyRB = Boolean(q.officialGridRB) || (q.propositions || []).some((p) => Boolean(p.officialGridRB));
    const hasAnyConflict = (q.propositions || []).some((p) => Boolean(p.officialGridConflict));

    // Header badges
    let badgesHtml = "";
    const qLabel =
      ui.mode === "tape"
        ? (q.qLabel ? `${q.examId} · ${q.qLabel}` : `${q.examId} · Q${q.qNum}`)
        : `Q${q.qNum}`;
    badgesHtml += `<span class="badge badge-qnum">${escHtml(qLabel)}</span>`;

    if (q.discipline && (ui.mode === "cpc" && (ui.selectedKey === "ALL" || ui.discipline === "all"))) {
      badgesHtml += `<span class="badge badge-exam">${escHtml(q.discipline)}</span>`;
    }

    if (q.type === "QR") {
      badgesHtml += `<span class="badge badge-course">Question rédactionnelle (QR)</span>`;
    } else if (ui.mode === "cpc") {
      if (q.gridCoverage === "full") {
        badgesHtml += `<button class="badge badge-official" data-open-grid="${escHtml(primaryGridExam || "")}" data-grid-q="${primaryGridQNum || ""}" data-grid-sheet="${primaryGridSheetIdx}" title="Cliquer pour voir la grille officielle scannée">✓ Grille officielle</button>`;
      } else if (q.gridCoverage === "partial") {
        badgesHtml += `<button class="badge badge-partial" data-open-grid="${escHtml(primaryGridExam || "")}" data-grid-q="${primaryGridQNum || ""}" data-grid-sheet="${primaryGridSheetIdx}" title="Certaines propositions proviennent d'une grille officielle">✓ Grille partielle + ${escHtml(cfg.coursShortLabel)}</button>`;
      } else {
        badgesHtml += `<span class="badge badge-course">Support ${escHtml(cfg.coursDefaultLabel)}</span>`;
      }
      if (q.sourceExams && q.sourceExams.length > 0) {
        const tags = q.sourceExams.slice(0, 3).map((s) => `${s.examId} Q${s.qNum}`).join(" · ");
        badgesHtml += `<span class="badge badge-exam">${escHtml(tags)}${q.sourceExams.length > 3 ? ` +${q.sourceExams.length - 3}` : ""}</span>`;
      }
    } else {
      if (q.hasOfficialGrid) {
        badgesHtml += `<button class="badge badge-official" data-open-grid="${escHtml(q.examId)}" data-grid-q="${q.qNum}" data-grid-sheet="${primaryGridSheetIdx}" title="Cliquer pour voir la grille officielle scannée">✓ Grille officielle</button>`;
      } else {
        badgesHtml += `<span class="badge badge-course">Support ${escHtml(cfg.coursDefaultLabel)}</span>`;
      }
      if (q.matchedChapterTitle) {
        badgesHtml += `<span class="badge badge-exam">${escHtml(q.matchedChapterTitle)}</span>`;
      }
    }

    if (hasAnyRB) {
      badgesHtml += `<span class="badge badge-rb" title="Contient un item retiré du barème (RB) sur la grille officielle">RB</span>`;
    }
    if (hasAnyConflict) {
      badgesHtml += `<span class="badge badge-conflict" title="Divergence signalée entre grilles officielles">⚠ Conflit grilles</span>`;
    }
    if (q.subSection) {
      badgesHtml += `<span class="badge badge-exam">${escHtml(q.subSection)}</span>`;
    }

    // Header HTML
    let html = `
      <div class="q-card-header">
        <div class="q-badges">${badgesHtml}</div>
        <div class="q-header-tools">
          <button class="bookmark-btn ${isBookmarked ? "active" : ""}" data-action="bookmark" title="Marquer cette question (Favori)" aria-label="Favori">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="${isBookmarked ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          </button>
        </div>
      </div>
    `;

    // Clinical case context
    if (q.clinicalCase) {
      html += `
        <div class="clinical-case-box">
          <div class="clinical-case-label">Contexte clinique</div>
          <div>${escHtml(q.clinicalCase)}</div>
        </div>
      `;
    }

    // Question stem
    html += `<div class="q-stem">${escHtml(q.stem)}</div>`;

    // Inline clinical figures
    if (Array.isArray(q.images) && q.images.length > 0) {
      html += `<div class="q-images-gallery">`;
      for (const img of q.images) {
        html += `
          <button type="button" class="q-figure-card" data-open-figure="${escHtml(img.src)}" data-figure-caption="${escHtml(img.caption || "Figure clinique")}" title="Cliquer pour agrandir la figure">
            <img src="${escHtml(img.src)}" alt="${escHtml(img.caption || "Figure clinique")}" loading="lazy" />
            ${img.caption ? `<span class="q-figure-caption">${escHtml(img.caption)}</span>` : ""}
          </button>
        `;
      }
      html += `</div>`;
    }

    // Official grid notes (e.g. "b : retirée du barème")
    const notes = q.officialGridNotes && q.officialGridNotes.length
      ? q.officialGridNotes.join(" · ")
      : (q.officialNote || "");
    if (notes) {
      html += `<div class="q-official-note"><strong>Note grille officielle :</strong> ${escHtml(notes)}</div>`;
    }

    if (q.type === "QR") {
      const openQr = Boolean(ui.openQrAnswers[q.id]);
      const qrPage = extractPageNum(q.qrCourseRef);
      html += `
        <div class="qr-body">
          <button class="btn btn-outline-accent" data-action="toggle-qr">
            ${openQr ? "Masquer les éléments de réponse" : `Afficher les éléments de réponse (${escHtml(cfg.coursDefaultLabel)})`}
          </button>
          ${openQr ? `
            <div class="qr-answer-box">
              <div>${formatRichText(q.qrCorrection || `Référez-vous au chapitre correspondant dans le support ${cfg.coursDefaultLabel}.`)}</div>
              ${q.qrCourseRef ? `
                <div class="justif-course-ref" style="margin-top:10px">
                  <span style="font-weight:700;color:var(--indigo)">📘 ${escHtml(q.qrCourseRef)}</span>
                  ${qrPage ? `<button class="btn-open-v6-inline" data-open-v6-page="${qrPage}" data-open-cours-ref="${escHtml(q.qrCourseRef)}">Ouvrir p. ${qrPage} →</button>` : ""}
                </div>
              ` : ""}
            </div>
          ` : ""}
        </div>
      `;
    } else {
      // QCM Propositions
      html += `<div class="props-list">`;
      for (const p of q.propositions || []) {
        const picked = selSet.has(p.letter);
        const isCorrect = Boolean(p.correct);
        const jKey = `${q.id}:${p.letter}`;
        const jOpen = !ui.examSim.active && Boolean(ui.openJustifs[jKey]);

        let stateCls = "";
        let verdictInline = "";
        if (isAnswered) {
          if (isCorrect && picked) {
            stateCls = "state-correct-picked";
            verdictInline = `<div class="prop-verdict-inline verdict-true">✓ Bonne réponse (cochée)</div>`;
          } else if (isCorrect && !picked) {
            stateCls = "state-correct-missed";
            verdictInline = `<div class="prop-verdict-inline verdict-true">✓ Bonne réponse (oubliée)</div>`;
          } else if (!isCorrect && picked) {
            stateCls = "state-wrong-picked";
            verdictInline = `<div class="prop-verdict-inline verdict-false">✕ Proposition fausse (cochée à tort)</div>`;
          } else {
            stateCls = "state-wrong-unpicked";
          }
        } else if (picked) {
          stateCls = "selected";
        }

        const hasGridVerdict =
          p.officialGridVerdict === true ||
          p.officialGridVerdict === false ||
          p.officialGridVerdict === "VRAI" ||
          p.officialGridVerdict === "FAUX";
        const gridSrcText = (p.officialGridSources && p.officialGridSources.length)
          ? p.officialGridSources.slice(0, 2).join(", ")
          : (q.hasOfficialGrid ? `${q.examId} Q${q.qNum} (${p.letter})` : "");
        const propPage = extractPageNum(p.courseRef);

        html += `
          <div class="prop-wrapper ${stateCls}">
            <div class="prop-row">
              <div class="prop-select-area" data-action="toggle-prop" data-letter="${escHtml(p.letter)}" role="checkbox" aria-checked="${picked}" tabindex="0">
                <div class="prop-letter">${escHtml(p.letter)}</div>
                <div class="prop-text-col">
                  <div class="prop-text">
                    ${escHtml(p.text)}
                    ${!ui.examSim.active && p.officialGridRB ? `<span class="prop-flag-pill is-rb" title="Proposition retirée du barème (RB)">RB</span>` : ""}
                    ${!ui.examSim.active && p.officialGridConflict ? `<span class="prop-flag-pill is-conflict" title="Conflit entre grilles officielles">Conflit</span>` : ""}
                  </div>
                  ${verdictInline}
                </div>
              </div>
              ${!ui.examSim.active ? `
                <button class="btn-justif ${jOpen ? "open" : ""}" data-action="toggle-justif" data-letter="${escHtml(p.letter)}" title="Afficher la justification (${escHtml(cfg.coursDefaultLabel)})">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  <span>Justification</span>
                </button>
              ` : ""}
            </div>
            ${jOpen ? `
              <div class="prop-justif-panel">
                <div class="justif-meta-row">
                  <span class="justif-verdict-pill ${isCorrect ? "is-true" : "is-false"}">${isCorrect ? "VRAI" : "FAUX"}</span>
                  ${hasGridVerdict
                    ? `<span class="justif-source-pill is-grid">✓ Grille officielle${gridSrcText ? ` · ${escHtml(gridSrcText)}` : ""}</span>`
                    : `<span class="justif-source-pill">📘 Support ${escHtml(cfg.coursDefaultLabel)}</span>`
                  }
                  ${p.officialGridRB ? `<span class="prop-flag-pill is-rb">RB (retiré du barème)</span>` : ""}
                  ${p.officialGridConflict ? `<span class="prop-flag-pill is-conflict">⚠ Divergence grilles</span>` : ""}
                </div>
                <p class="justif-body">${escHtml(p.justification || `Voir le support ${cfg.coursDefaultLabel}.`)}</p>
                ${(p.courseRef || p.courseExcerpt) ? `
                  <div class="justif-course-box">
                    <div class="justif-course-ref">
                      <span>📘 ${escHtml(p.courseRef || cfg.coursDefaultLabel)}</span>
                      ${propPage ? `<button class="btn-open-v6-inline" data-open-v6-page="${propPage}" data-open-cours-ref="${escHtml(p.courseRef || "")}">Ouvrir p. ${propPage} →</button>` : ""}
                    </div>
                    ${p.courseExcerpt ? `<div class="justif-course-excerpt">« ${escHtml(p.courseExcerpt)} »</div>` : ""}
                  </div>
                ` : ""}
              </div>
            ` : ""}
          </div>
        `;
      }
      html += `</div>`;

      // Card Footer
      const allJustifsOpen = (q.propositions || []).every((p) => ui.openJustifs[`${q.id}:${p.letter}`]);
      const rightLetters = (q.propositions || []).filter((p) => p.correct).map((p) => p.letter).join(", ") || "Aucune";

      html += `<div class="q-card-footer">`;
      if (ui.examSim.active) {
        html += `
          <div class="q-footer-left">
            <span style="font-size:13px;color:var(--text-3)">${selSet.size > 0 ? `Sélectionné : <strong>${Array.from(selSet).sort().join(", ")}</strong>` : "Cochez les propositions justes"}</span>
          </div>
          <div class="q-footer-right">
            <button class="btn btn-subtle" data-action="clear-draft">Effacer</button>
          </div>
        `;
      } else if (!isAnswered) {
        html += `
          <div class="q-footer-left">
            <button class="btn btn-primary" data-action="validate">Valider ma réponse</button>
            <button class="btn btn-subtle" data-action="reveal">Voir la correction</button>
          </div>
          <div class="q-footer-right">
            <button class="btn btn-subtle" data-action="toggle-all-justifs">${allJustifsOpen ? "Masquer justifications" : "Tout justifier"}</button>
          </div>
        `;
      } else {
        html += `
          <div class="q-footer-left">
            <div class="q-result-banner ${ans.perfect ? "perfect" : "wrong"}">
              ${ans.perfect ? "✓ Parfait (Barème strict : 1/1)" : `✕ Réponse attendue : ${escHtml(rightLetters)} (${ans.propCorrect}/${ans.propTotal} items)`}
            </div>
          </div>
          <div class="q-footer-right">
            <button class="btn btn-subtle" data-action="toggle-all-justifs">${allJustifsOpen ? "Masquer justifications" : "Tout justifier"}</button>
            <button class="btn btn-subtle" data-action="retry">Refaire</button>
          </div>
        `;
      }
      html += `</div>`;
    }

    card.innerHTML = html;

    // Bind events inside card
    card.addEventListener("click", (e) => {
      const figBtn = e.target.closest("[data-open-figure]");
      if (figBtn && figBtn.dataset.openFigure) {
        openFigureModal(figBtn.dataset.openFigure, figBtn.dataset.figureCaption || "Figure clinique");
        return;
      }

      const gridBtn = e.target.closest("[data-open-grid]");
      if (gridBtn && gridBtn.dataset.openGrid) {
        const sheetArg = gridBtn.dataset.gridSheet !== undefined ? parseInt(gridBtn.dataset.gridSheet, 10) : 0;
        openGridModal(gridBtn.dataset.openGrid, gridBtn.dataset.gridQ || null, isNaN(sheetArg) ? 0 : sheetArg);
        return;
      }

      const v6Btn = e.target.closest("[data-open-v6-page]");
      if (v6Btn) {
        openCoursDrawerAtPage(parseInt(v6Btn.dataset.openV6Page, 10), v6Btn.dataset.openCoursRef || "");
        return;
      }

      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      const act = actionEl.dataset.action;

      if (act === "bookmark") {
        if (saved.bookmarks[q.id]) delete saved.bookmarks[q.id];
        else saved.bookmarks[q.id] = true;
        saveState();
        renderAll();
      } else if (act === "toggle-qr") {
        ui.openQrAnswers[q.id] = !ui.openQrAnswers[q.id];
        renderQuestions(filtered);
      } else if (act === "toggle-prop") {
        if (isAnswered && !ui.examSim.active) return;
        const lettr = actionEl.dataset.letter;
        if (selSet.has(lettr)) selSet.delete(lettr);
        else selSet.add(lettr);
        if (ui.examSim.active) updateExamSimProgress(filtered);
        renderQuestions(filtered);
        renderNavStrip(filtered);
      } else if (act === "toggle-justif") {
        const lettr = actionEl.dataset.letter;
        const k = `${q.id}:${lettr}`;
        ui.openJustifs[k] = !ui.openJustifs[k];
        renderQuestions(filtered);
      } else if (act === "toggle-all-justifs") {
        const allOpen = (q.propositions || []).every((p) => ui.openJustifs[`${q.id}:${p.letter}`]);
        for (const p of q.propositions || []) {
          ui.openJustifs[`${q.id}:${p.letter}`] = !allOpen;
        }
        renderQuestions(filtered);
      } else if (act === "validate") {
        saved.answers[q.id] = gradeQuestion(q, Array.from(selSet));
        saveState();
        renderAll();
      } else if (act === "reveal") {
        saved.answers[q.id] = gradeQuestion(q, Array.from(selSet));
        for (const p of q.propositions || []) {
          ui.openJustifs[`${q.id}:${p.letter}`] = true;
        }
        saveState();
        renderAll();
      } else if (act === "retry") {
        delete saved.answers[q.id];
        ui.draftSelections[q.id] = new Set();
        for (const p of q.propositions || []) delete ui.openJustifs[`${q.id}:${p.letter}`];
        saveState();
        renderAll();
      } else if (act === "clear-draft") {
        ui.draftSelections[q.id] = new Set();
        updateExamSimProgress(filtered);
        renderQuestions(filtered);
        renderNavStrip(filtered);
      }
    });

    return card;
  }

  function extractPageNum(ref) {
    if (!ref) return null;
    const m = String(ref).match(/p\.\s*(\d+)/i);
    return m ? parseInt(m[1], 10) : null;
  }

  // =========================================================
  // Exam Simulation Mode
  // =========================================================
  function startExamSim() {
    const filtered = getFilteredQuestions().filter((q) => q.type === "QCM");
    if (filtered.length === 0) return;
    ui.examSim.active = true;
    ui.examSim.finishedSummary = null;
    ui.examSim.startedAt = Date.now();
    for (const q of filtered) {
      ui.draftSelections[q.id] = new Set();
    }
    el.examSimBar.style.display = "flex";
    el.btnExamSimLabel.textContent = "En cours...";
    el.btnExamSim.disabled = true;
    updateExamSimProgress(filtered);
    clearInterval(ui.examSim.timerId);
    ui.examSim.timerId = setInterval(() => {
      el.examSimTimer.textContent = formatDuration(Date.now() - ui.examSim.startedAt);
    }, 1000);
    el.examSimTimer.textContent = "00:00";
    renderAll();
  }

  function updateExamSimProgress(filtered) {
    const qcms = filtered.filter((q) => q.type === "QCM");
    const touched = qcms.filter((q) => ui.draftSelections[q.id] && ui.draftSelections[q.id].size > 0).length;
    el.examSimProgress.textContent = `${touched} / ${qcms.length} répondues`;
  }

  function finishExamSim() {
    const filtered = getFilteredQuestions().filter((q) => q.type === "QCM");
    let perfect = 0;
    let propCorrect = 0;
    let propTotal = 0;

    for (const q of filtered) {
      const sel = ui.draftSelections[q.id] ? Array.from(ui.draftSelections[q.id]) : [];
      const res = gradeQuestion(q, sel);
      saved.answers[q.id] = res;
      if (res.perfect) perfect++;
      propCorrect += res.propCorrect;
      propTotal += res.propTotal;
    }
    saveState();

    const duration = formatDuration(Date.now() - ui.examSim.startedAt);
    clearInterval(ui.examSim.timerId);
    ui.examSim.active = false;
    ui.examSim.finishedSummary = {
      perfect,
      total: filtered.length,
      propCorrect,
      propTotal,
      propPct: propTotal ? Math.round((propCorrect / propTotal) * 100) : 0,
      duration,
    };
    el.examSimBar.style.display = "none";
    el.btnExamSimLabel.textContent = "Mode Examen";
    el.btnExamSim.disabled = false;
    renderAll();
  }

  function exitExamSimIfNeeded() {
    if (!ui.examSim.active) return;
    clearInterval(ui.examSim.timerId);
    ui.examSim.active = false;
    ui.examSim.finishedSummary = null;
    el.examSimBar.style.display = "none";
    el.btnExamSimLabel.textContent = "Mode Examen";
    el.btnExamSim.disabled = false;
  }

  function formatDuration(ms) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  // =========================================================
  // Official Grid Modal
  // =========================================================
  function openGridModal(examId, qNum, sheetIdx) {
    const g = DATA.officialGrids && DATA.officialGrids[examId];
    if (!g) return;
    const sheets = Array.isArray(g.sheets) && g.sheets.length > 0 ? g.sheets : null;
    const activeSheetIdx = sheets
      ? Math.max(0, Math.min(sheets.length - 1, typeof sheetIdx === "number" ? sheetIdx : 0))
      : 0;
    const curSheet = sheets ? sheets[activeSheetIdx] : null;

    el.gridModalTitle.textContent = `Grille officielle — ${examId}${qNum ? ` (Question Q${qNum})` : ""}`;
    el.gridModalSub.textContent = `${g.header || ""} · ${modCfg().gridSubDomain} : ${g.range || ""}${curSheet && curSheet.label ? ` · ${curSheet.label}` : ""}`;

    const noteParts = [];
    if (g.notes) noteParts.push(`Notes sur la grille : ${g.notes}`);
    if (g.rbDetails) noteParts.push(`RB : ${g.rbDetails}`);
    if (noteParts.length > 0) {
      el.gridModalNote.style.display = "block";
      el.gridModalNote.textContent = noteParts.join(" · ");
    } else {
      el.gridModalNote.style.display = "none";
    }

    if (el.gridSheetTabs) {
      if (sheets && sheets.length > 1) {
        el.gridSheetTabs.style.display = "flex";
        el.gridSheetTabs.innerHTML = "";
        sheets.forEach((sh, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "grid-sheet-tab" + (i === activeSheetIdx ? " active" : "");
          btn.textContent = sh.label || `Feuille ${i + 1}`;
          btn.addEventListener("click", () => openGridModal(examId, qNum, i));
          el.gridSheetTabs.appendChild(btn);
        });
      } else {
        el.gridSheetTabs.style.display = "none";
        el.gridSheetTabs.innerHTML = "";
      }
    }

    el.gridModalImg.src = curSheet ? curSheet.file : g.file;
    el.gridModal.classList.add("open");
    el.gridModal.setAttribute("aria-hidden", "false");
  }

  function openFigureModal(src, caption) {
    if (!src) return;
    el.gridModalTitle.textContent = caption || "Figure clinique";
    el.gridModalSub.textContent = modCfg().title;
    el.gridModalNote.style.display = "none";
    if (el.gridSheetTabs) {
      el.gridSheetTabs.style.display = "none";
      el.gridSheetTabs.innerHTML = "";
    }
    el.gridModalImg.src = src;
    el.gridModal.classList.add("open");
    el.gridModal.setAttribute("aria-hidden", "false");
  }

  function closeGridModal() {
    el.gridModal.classList.remove("open");
    el.gridModal.setAttribute("aria-hidden", "true");
  }

  // =========================================================
  // Course Reader Drawer
  // =========================================================
  function initCoursDrawer(bindListeners = true) {
    el.coursChapterSelect.innerHTML = "";
    COURS.forEach((ch, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      const srcPrefix = ch.sourceDoc ? `[${ch.sourceDoc}] ` : "";
      opt.textContent = `${ch.index}. ${srcPrefix}${ch.title} (p. ${ch.startPage}–${ch.endPage})`;
      el.coursChapterSelect.appendChild(opt);
    });
    if (bindListeners && !el.coursChapterSelect.dataset.bound) {
      el.coursChapterSelect.dataset.bound = "1";
      el.coursChapterSelect.addEventListener("change", () =>
        renderCoursChapter(parseInt(el.coursChapterSelect.value, 10))
      );
      el.coursSearchInput.addEventListener("input", () =>
        renderCoursChapter(parseInt(el.coursChapterSelect.value, 10))
      );
    }
    if (COURS.length > 0) renderCoursChapter(0);
    else if (el.coursReaderBody) el.coursReaderBody.innerHTML = "<p>Aucun cours disponible.</p>";
  }

  function findCoursChapterIndex(pageNum, refStr) {
    if (COURS.length === 0) return -1;
    const normRef = normalizeText(refStr || "");
    const beforePage = normRef.split(/\bp\.\s*\d+/)[0].replace(/[·\-–—:]+$/g, "").trim();
    const firstSeg = (normRef.split("·")[0] || "").trim();
    const hints = [firstSeg, beforePage].filter(Boolean);

    if (hints.length > 0) {
      let bestScore = -1;
      let bestIdx = -1;
      COURS.forEach((c, idx) => {
        const src = normalizeText(c.sourceDoc || "");
        const ttl = normalizeText(c.title || "");
        const disc = normalizeText(c.discipline || "");
        const haystack = `${src} ${ttl} ${disc}`.trim();
        let score = 0;

        for (const h of hints) {
          if (src && (src === h || src.includes(h) || h.includes(src))) score += 50;
          if (ttl && (ttl === h || ttl.includes(h) || h.includes(ttl))) score += 30;
          const words = h.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
          for (const w of words) {
            if (haystack.includes(w)) score += 6;
          }
        }
        if (score > 0 && pageNum && pageNum >= c.startPage && pageNum <= c.endPage) {
          score += 100;
        }
        if (score > bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });
      if (bestScore >= 50 || (bestScore > 0 && pageNum)) {
        return bestIdx;
      }
    }

    if (pageNum) {
      const found = COURS.findIndex((c) => pageNum >= c.startPage && pageNum <= c.endPage);
      if (found >= 0) return found;
    }
    return -1;
  }

  function openCoursDrawerAtPage(pageNum, refStr) {
    let targetIdx = parseInt(el.coursChapterSelect.value || "0", 10) || 0;
    const found = findCoursChapterIndex(pageNum, refStr);
    if (found >= 0) targetIdx = found;
    el.coursChapterSelect.value = String(targetIdx);
    el.coursSearchInput.value = "";
    renderCoursChapter(targetIdx, pageNum);
    el.coursDrawer.classList.add("open");
    el.coursDrawer.setAttribute("aria-hidden", "false");
  }

  function closeCoursDrawer() {
    el.coursDrawer.classList.remove("open");
    el.coursDrawer.setAttribute("aria-hidden", "true");
  }

  function renderCoursChapter(idx, scrollToPage) {
    const cfg = modCfg();
    const ch = COURS[idx];
    if (!ch) return;
    const query = el.coursSearchInput.value.trim();
    el.coursReaderBody.innerHTML = "";

    // Split chapter text by [Page N]
    const parts = (ch.text || "").split(/\[Page\s+(\d+)\]/);
    const frag = document.createDocumentFragment();
    let targetEl = null;

    if (query) {
      const normQ = normalizeText(query);
      let hits = 0;
      const MAX_HITS = 120;
      outer: for (const c of COURS) {
        const cParts = (c.text || "").split(/\[Page\s+(\d+)\]/);
        const cPrefix = c.sourceDoc ? `${c.sourceDoc} · ` : "";
        for (let i = 1; i + 1 < cParts.length; i += 2) {
          const pNum = parseInt(cParts[i], 10);
          const pTxt = cParts[i + 1].trim();
          if (normalizeText(pTxt).includes(normQ)) {
            hits++;
            const blk = document.createElement("div");
            blk.className = "cours-page-block";
            blk.innerHTML = `
              <div class="cours-page-badge">${escHtml(cPrefix + c.title)} · Page ${pNum}</div>
              <div class="cours-page-text">${highlightQuery(pTxt, query)}</div>
            `;
            frag.appendChild(blk);
            if (hits >= MAX_HITS) break outer;
          }
        }
      }
      if (hits === 0) {
        el.coursReaderBody.innerHTML = `<p style="color:var(--text-3)">Aucun passage trouvé dans ${escHtml(cfg.coursDefaultLabel)} pour « ${escHtml(query)} ».</p>`;
      } else {
        el.coursReaderBody.appendChild(frag);
        if (hits >= MAX_HITS) {
          const note = document.createElement("p");
          note.style.cssText = "color:var(--text-3);font-size:12px;margin-top:12px";
          note.textContent = `Affichage limité aux ${MAX_HITS} premières pages correspondantes. Affinez votre recherche.`;
          el.coursReaderBody.appendChild(note);
        }
      }
      return;
    }

    const srcLabel = ch.sourceDoc || cfg.coursDefaultLabel;
    for (let i = 1; i + 1 < parts.length; i += 2) {
      const pNum = parseInt(parts[i], 10);
      const pTxt = parts[i + 1].trim();
      const blk = document.createElement("div");
      blk.className = "cours-page-block";
      blk.innerHTML = `
        <div class="cours-page-badge">${escHtml(srcLabel)} · Page ${pNum}</div>
        <div class="cours-page-text">${escHtml(pTxt)}</div>
      `;
      if (scrollToPage && pNum === scrollToPage) targetEl = blk;
      frag.appendChild(blk);
    }

    el.coursReaderBody.appendChild(frag);
    if (targetEl) {
      setTimeout(() => targetEl.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } else {
      el.coursReaderBody.scrollTop = 0;
    }
  }

  function highlightQuery(text, query) {
    const safe = escHtml(text);
    const escQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escQ})`, "gi"), "<mark>$1</mark>");
  }

  // =========================================================
  // Safe Progress Reset Modal
  // =========================================================
  function openResetModal() {
    if (!el.resetModal) return;
    const activeLayer = getActiveLayerObj();
    const modTitle = modCfg().title;
    const cpcDone = (DATA.cpcQuestions || []).filter((q) => q.type === "QCM" && saved.answers[q.id]).length;
    const tapeDone = getAllQuestionsForMode("tape").filter((q) => q.type === "QCM" && saved.answers[q.id]).length;
    const totalDone = Object.keys(saved.answers || {}).length;

    if (el.resetModalSub) {
      el.resetModalSub.textContent = `${modTitle} · ${activeLayer.label}`;
    }
    if (el.resetScopeBox) {
      if (totalDone === 0) {
        el.resetScopeBox.innerHTML = `La couche <strong>${escHtml(activeLayer.label)}</strong> ne contient aucune réponse enregistrée pour <strong>${escHtml(modTitle)}</strong>.`;
      } else {
        el.resetScopeBox.innerHTML = `Vous allez effacer <strong>${totalDone} réponse${totalDone > 1 ? "s" : ""}</strong> enregistrée${totalDone > 1 ? "s" : ""} sur <strong>${escHtml(activeLayer.label)}</strong> dans <strong>${escHtml(modTitle)}</strong> (${cpcDone} en CPC · ${tapeDone} en Tapé).`;
      }
    }
    if (el.resetConfirmText) {
      el.resetConfirmText.textContent = `Je confirme vouloir effacer mes réponses de « ${activeLayer.label} » pour ${modTitle}.`;
    }
    if (el.resetConfirmCheck) {
      el.resetConfirmCheck.checked = false;
      el.resetConfirmCheck.disabled = totalDone === 0;
    }
    if (el.btnConfirmReset) {
      el.btnConfirmReset.disabled = true;
      el.btnConfirmReset.textContent = `Réinitialiser ${activeLayer.label}`;
    }
    el.resetModal.classList.add("open");
    el.resetModal.setAttribute("aria-hidden", "false");
  }

  function closeResetModal() {
    if (!el.resetModal) return;
    el.resetModal.classList.remove("open");
    el.resetModal.setAttribute("aria-hidden", "true");
    if (el.resetConfirmCheck) el.resetConfirmCheck.checked = false;
    if (el.btnConfirmReset) el.btnConfirmReset.disabled = true;
  }

  function confirmResetActiveLayer() {
    if (!el.resetConfirmCheck || !el.resetConfirmCheck.checked) return;
    exitExamSimIfNeeded();
    const lid = getActiveLayerObj().id;
    moduleStore.answersByLayer[lid] = {};
    saved = bindSavedForActiveLayer();
    ui.draftSelections = {};
    ui.openJustifs = {};
    ui.openQrAnswers = {};
    ui.examSim.finishedSummary = null;
    saveState();
    closeResetModal();
    renderAll();
  }

  // =========================================================
  // Mobile Sidebar Helpers & Master Render
  // =========================================================
  function openMobileSidebar() {
    el.sidebar.classList.add("open");
    el.sidebarBackdrop.classList.add("open");
  }
  function closeMobileSidebar() {
    el.sidebar.classList.remove("open");
    el.sidebarBackdrop.classList.remove("open");
  }

  function renderAll() {
    const filtered = getFilteredQuestions();
    if (ui.focusIndex >= filtered.length) ui.focusIndex = 0;
    renderGlobalStats();
    renderSidebar();
    renderStageHeader(filtered);
    renderNavStrip(filtered);
    renderQuestions(filtered);
  }

  // =========================================================
  // Event Bindings & Init
  // =========================================================
  function init() {
    initTheme();
    updateModuleChrome();
    initCoursDrawer(true);

    // Module Switcher
    [el.modOphtalmo, el.modGynob, el.modRea, el.modOrl].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener("click", () => switchModule(btn.dataset.module));
    });

    // Discipline Switcher (Gynécologie vs Obstétrique in CPC mode)
    if (el.sidebarDiscSwitch) {
      el.sidebarDiscSwitch.addEventListener("click", (e) => {
        const pill = e.target.closest(".disc-pill");
        if (!pill) return;
        const nextDisc = pill.dataset.disc;
        if (nextDisc === ui.discipline) return;
        exitExamSimIfNeeded();
        ui.discipline = nextDisc;
        ui.focusIndex = 0;
        ui._listLimit = 40;
        if (ui.selectedKey !== "ALL") {
          const matching = (DATA.cpcChapters || []).filter(
            (ch) => nextDisc === "all" || !ch.discipline || ch.discipline === nextDisc
          );
          const stillValid = matching.some((ch) => getChapId(ch) === ui.selectedKey);
          if (!stillValid) {
            ui.selectedKey = matching[0] ? getChapId(matching[0]) : "ALL";
          }
        }
        renderAll();
      });
    }

    // Default to Chapter 1 in CPC mode for crisp immediate experience
    if (DATA.cpcChapters && DATA.cpcChapters.length > 0) {
      ui.selectedKey = getChapId(DATA.cpcChapters[0]);
    }

    // Mode tabs
    [el.tabCpc, el.tabTape].forEach((tab) => {
      tab.addEventListener("click", () => {
        const nextMode = tab.dataset.mode;
        if (nextMode === ui.mode) return;
        exitExamSimIfNeeded();
        ui.mode = nextMode;
        ui.focusIndex = 0;
        ui._listLimit = 40;
        if (nextMode === "cpc") {
          const matching = (DATA.cpcChapters || []).filter(
            (ch) => ui.discipline === "all" || !ch.discipline || ch.discipline === ui.discipline
          );
          ui.selectedKey = matching[0] ? getChapId(matching[0]) : "ALL";
        } else {
          ui.selectedKey = DATA.tapeExams && DATA.tapeExams[0] ? DATA.tapeExams[0].examId : "ALL";
        }
        el.tabCpc.classList.toggle("active", nextMode === "cpc");
        el.tabTape.classList.toggle("active", nextMode === "tape");
        el.tabCpc.setAttribute("aria-selected", String(nextMode === "cpc"));
        el.tabTape.setAttribute("aria-selected", String(nextMode === "tape"));
        renderAll();
      });
    });

    // Search
    el.searchInput.addEventListener("input", () => {
      ui.search = el.searchInput.value;
      ui.focusIndex = 0;
      ui._listLimit = 40;
      renderAll();
    });

    // Filter chips
    el.sidebarFilters.addEventListener("click", (e) => {
      const chip = e.target.closest(".filter-chip");
      if (!chip) return;
      ui.filter = chip.dataset.filter;
      ui.focusIndex = 0;
      ui._listLimit = 40;
      el.sidebarFilters.querySelectorAll(".filter-chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderAll();
    });

    // Select All
    el.btnSelectAll.addEventListener("click", () => {
      exitExamSimIfNeeded();
      ui.selectedKey = "ALL";
      ui.focusIndex = 0;
      ui._listLimit = 40;
      closeMobileSidebar();
      renderAll();
    });

    // View mode (Focus vs List)
    [el.btnViewFocus, el.btnViewList].forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.viewMode = btn.dataset.view;
        ui._listLimit = 40;
        el.btnViewFocus.classList.toggle("active", ui.viewMode === "focus");
        el.btnViewList.classList.toggle("active", ui.viewMode === "list");
        renderAll();
      });
    });

    // Focus pagination
    el.btnPrevQ.addEventListener("click", () => {
      if (ui.focusIndex > 0) {
        ui.focusIndex--;
        const f = getFilteredQuestions();
        renderNavStrip(f);
        renderQuestions(f);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    el.btnNextQ.addEventListener("click", () => {
      const f = getFilteredQuestions();
      if (ui.focusIndex < f.length - 1) {
        ui.focusIndex++;
        renderNavStrip(f);
        renderQuestions(f);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    // Exam Simulation
    el.btnExamSim.addEventListener("click", startExamSim);
    el.btnFinishExam.addEventListener("click", finishExamSim);
    el.btnCancelExam.addEventListener("click", () => {
      exitExamSimIfNeeded();
      renderAll();
    });

    // Theme
    el.btnTheme.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Mobile sidebar
    el.btnSidebarToggle.addEventListener("click", openMobileSidebar);
    el.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    // Reset progress (opens confirmation modal with double check)
    el.btnResetProgress.addEventListener("click", openResetModal);
    if (el.resetConfirmCheck) {
      el.resetConfirmCheck.addEventListener("change", () => {
        if (el.btnConfirmReset) {
          el.btnConfirmReset.disabled = !el.resetConfirmCheck.checked;
        }
      });
    }
    if (el.btnConfirmReset) {
      el.btnConfirmReset.addEventListener("click", confirmResetActiveLayer);
    }

    // Modal & Drawer close triggers
    document.querySelectorAll("[data-close-modal]").forEach((n) => n.addEventListener("click", closeGridModal));
    document.querySelectorAll("[data-close-reset]").forEach((n) => n.addEventListener("click", closeResetModal));
    document.querySelectorAll("[data-close-drawer]").forEach((n) => n.addEventListener("click", closeCoursDrawer));
    el.btnOpenCours.addEventListener("click", () => openCoursDrawerAtPage(null));

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (el.resetModal && el.resetModal.classList.contains("open")) {
          closeResetModal();
          return;
        }
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
        closeGridModal();
        closeCoursDrawer();
        closeMobileSidebar();
        return;
      }
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
      if (ui.viewMode === "focus" && e.key === "ArrowRight") {
        el.btnNextQ.click();
      } else if (ui.viewMode === "focus" && e.key === "ArrowLeft") {
        el.btnPrevQ.click();
      }
    });

    renderAll();
  }

  init();
})();
