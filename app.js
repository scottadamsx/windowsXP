/* ============================================================
   Windows XP clone — desktop environment
   ============================================================ */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  const STORE_KEY = "winxp.icons.v1";
  const GLYPHS = ["🖥️","📁","📄","🗑️","🌐","📝","🎨","💣","🎵","🖼️","💾","📀","🎮","📊","📷","⚙️","❤️","⭐","🐰","🚀"];

  /* ---- default desktop icons ---- */
  const DEFAULT_ICONS = [
    { id: "mycomputer", label: "My Computer", glyph: "🖥️", app: "mycomputer", x: 20, y: 20 },
    { id: "mydocs", label: "My Documents", glyph: "📁", app: "mydocs", x: 20, y: 110 },
    { id: "recycle", label: "Recycle Bin", glyph: "🗑️", app: "recycle", x: 20, y: 200 },
    { id: "ie", label: "HaseGaudi Explorer", glyph: "🌐", app: "about", x: 20, y: 290 },
    { id: "notepad", label: "Notepad", glyph: "📝", app: "notepad", x: 20, y: 380 },
    { id: "mines", label: "Minesweeper", glyph: "💣", app: "minesweeper", x: 20, y: 470 },
    { id: "paint", label: "Paint", glyph: "🎨", app: "paint", x: 110, y: 20 },
  ];

  let icons = loadIcons();
  let zTop = 500;
  const openWindows = new Map(); // winId -> {node, meta}
  let winCounter = 0;

  function loadIcons() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_ICONS));
  }
  function saveIcons() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(icons)); } catch (e) {}
  }

  /* ============================================================
     Boot sequence
     ============================================================ */
  function boot() {
    setTimeout(() => {
      $("#boot").classList.add("hidden");
      $("#desktop").classList.remove("hidden");
      $("#taskbar").classList.remove("hidden");
      renderIcons();
      renderPixelWallpaper();
    }, 2600);
  }

  /* Rasterize the vector Bliss SVG onto a small canvas, then let CSS scale it
     up with image-rendering:pixelated -> authentic low-res XP chunkiness. */
  function renderPixelWallpaper() {
    const svg = $(".bliss");
    const canvas = $("#bliss-canvas");
    if (!svg || !canvas) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(xml)));
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = src;
  }

  /* ============================================================
     Desktop icons
     ============================================================ */
  const iconLayer = $("#icon-layer");

  function renderIcons() {
    iconLayer.innerHTML = "";
    icons.forEach(renderIcon);
  }

  function renderIcon(icon) {
    const node = el("div", "desk-icon");
    node.dataset.id = icon.id;
    node.style.left = icon.x + "px";
    node.style.top = icon.y + "px";
    node.innerHTML =
      `<div class="di-glyph">${icon.glyph}</div><div class="di-label">${escapeHtml(icon.label)}</div>`;
    iconLayer.appendChild(node);
    makeIconInteractive(node, icon);
  }

  function makeIconInteractive(node, icon) {
    // select
    node.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (!e.ctrlKey) clearIconSelection();
      node.classList.add("selected");
      startIconDrag(e, node, icon);
    });
    // open
    node.addEventListener("dblclick", () => launchApp(icon.app, icon.label, icon.glyph));
    // context menu
    node.addEventListener("contextmenu", (e) => {
      e.preventDefault(); e.stopPropagation();
      clearIconSelection();
      node.classList.add("selected");
      openIconMenu(e.clientX, e.clientY, icon, node);
    });
  }

  function clearIconSelection() {
    iconLayer.querySelectorAll(".desk-icon.selected").forEach(n => n.classList.remove("selected"));
  }

  function startIconDrag(e, node, icon) {
    const startX = e.clientX, startY = e.clientY;
    const origX = icon.x, origY = icon.y;
    let moved = false;
    function move(ev) {
      const dx = ev.clientX - startX, dy = ev.clientY - startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      if (!moved) return;
      icon.x = Math.max(0, origX + dx);
      icon.y = Math.max(0, origY + dy);
      node.style.left = icon.x + "px";
      node.style.top = icon.y + "px";
    }
    function up() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      if (moved) saveIcons();
    }
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  }

  function addIcon(label, glyph, app) {
    const id = "icon_" + Date.now();
    // find a free-ish slot
    const used = icons.map(i => `${Math.round(i.x/10)},${Math.round(i.y/10)}`);
    let col = 0, row = 0, x, y;
    do {
      x = 20 + col * 90; y = 20 + row * 90;
      row++; if (y > window.innerHeight - 140) { row = 0; col++; }
    } while (used.includes(`${Math.round(x/10)},${Math.round(y/10)}`));
    const icon = { id, label: label || "New Icon", glyph: glyph || "📄", app: app || "notepad", x, y };
    icons.push(icon);
    saveIcons();
    renderIcon(icon);
  }

  function deleteIcon(icon) {
    icons = icons.filter(i => i.id !== icon.id);
    saveIcons();
    renderIcons();
  }

  function renameIcon(icon, node) {
    const labelEl = $(".di-label", node);
    const input = el("input", "di-rename");
    input.type = "text"; input.value = icon.label;
    labelEl.replaceWith(input);
    input.focus(); input.select();
    function commit() {
      icon.label = input.value.trim() || icon.label;
      saveIcons();
      renderIcons();
    }
    input.addEventListener("blur", commit);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") input.blur();
      if (e.key === "Escape") { input.value = icon.label; input.blur(); }
    });
  }

  function arrangeIcons() {
    let col = 0, row = 0;
    icons.forEach(icon => {
      icon.x = 20 + col * 90;
      icon.y = 20 + row * 90;
      row++;
      if (20 + row * 90 > window.innerHeight - 140) { row = 0; col++; }
    });
    saveIcons();
    renderIcons();
  }

  /* ============================================================
     Rubber-band selection on desktop
     ============================================================ */
  const selBox = $("#selection-box");
  $("#desktop").addEventListener("mousedown", (e) => {
    if (e.target.closest(".desk-icon") || e.target.closest(".window")) return;
    if (e.button !== 0) return;
    clearIconSelection();
    const sx = e.clientX, sy = e.clientY;
    selBox.classList.remove("hidden");
    function move(ev) {
      const x = Math.min(sx, ev.clientX), y = Math.min(sy, ev.clientY);
      const w = Math.abs(ev.clientX - sx), h = Math.abs(ev.clientY - sy);
      Object.assign(selBox.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
      const box = { l: x, t: y, r: x + w, b: y + h };
      iconLayer.querySelectorAll(".desk-icon").forEach(n => {
        const r = n.getBoundingClientRect();
        const hit = r.left < box.r && r.right > box.l && r.top < box.b && r.bottom > box.t;
        n.classList.toggle("selected", hit);
      });
    }
    function up() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      selBox.classList.add("hidden");
      selBox.style.width = selBox.style.height = "0px";
    }
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  });

  /* ============================================================
     Window manager
     ============================================================ */
  const windowLayer = $("#window-layer");

  function focusWindow(winId) {
    const rec = openWindows.get(winId);
    if (!rec) return;
    openWindows.forEach((r) => r.node.classList.remove("window-active"));
    rec.node.classList.add("window-active");
    rec.node.style.zIndex = ++zTop;
    updateTaskbar();
  }

  function createWindow(opts) {
    const winId = "win" + (++winCounter);
    const w = opts.width || 520, h = opts.height || 380;
    const offset = (winCounter % 8) * 24;
    const left = opts.left != null ? opts.left : Math.max(20, (window.innerWidth - w) / 2 + offset - 100);
    const top = opts.top != null ? opts.top : Math.max(10, (window.innerHeight - h) / 2 - 40 + offset - 80);

    const node = el("div", "window" + (opts.chromePlain ? " chrome-plain" : ""));
    node.dataset.winId = winId;
    Object.assign(node.style, { left: left + "px", top: top + "px", width: w + "px", height: h + "px" });
    node.innerHTML = `
      <div class="title-bar">
        <span class="title-ico">${opts.glyph || "📄"}</span>
        <span class="title-text">${escapeHtml(opts.title || "Window")}</span>
        <div class="title-buttons">
          <button class="tb-btn tb-min" title="Minimize">_</button>
          <button class="tb-btn tb-max" title="Maximize">▢</button>
          <button class="tb-btn tb-close" title="Close">✕</button>
        </div>
      </div>
      <div class="window-body"></div>
      <div class="resize-handle"></div>`;
    $(".window-body", node).appendChild(opts.content);
    windowLayer.appendChild(node);

    const meta = { title: opts.title, glyph: opts.glyph || "📄", minimized: false, maximized: false,
                   prevRect: null };
    openWindows.set(winId, { node, meta });

    // focus behavior
    node.addEventListener("mousedown", () => focusWindow(winId), true);

    // drag
    const titleBar = $(".title-bar", node);
    titleBar.addEventListener("mousedown", (e) => {
      if (e.target.closest(".title-buttons")) return;
      if (meta.maximized) return;
      const sx = e.clientX, sy = e.clientY;
      const ol = node.offsetLeft, ot = node.offsetTop;
      function move(ev) {
        node.style.left = (ol + ev.clientX - sx) + "px";
        node.style.top = Math.max(0, ot + ev.clientY - sy) + "px";
      }
      function up() { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); }
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    });
    titleBar.addEventListener("dblclick", (e) => {
      if (!e.target.closest(".title-buttons")) toggleMaximize(winId);
    });

    // resize
    $(".resize-handle", node).addEventListener("mousedown", (e) => {
      e.stopPropagation();
      const sx = e.clientX, sy = e.clientY;
      const ow = node.offsetWidth, oh = node.offsetHeight;
      function move(ev) {
        node.style.width = Math.max(200, ow + ev.clientX - sx) + "px";
        node.style.height = Math.max(120, oh + ev.clientY - sy) + "px";
        if (opts.onResize) opts.onResize(node);
      }
      function up() { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); }
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    });

    // buttons
    $(".tb-min", node).addEventListener("click", (e) => { e.stopPropagation(); minimizeWindow(winId); });
    $(".tb-max", node).addEventListener("click", (e) => { e.stopPropagation(); toggleMaximize(winId); });
    $(".tb-close", node).addEventListener("click", (e) => { e.stopPropagation(); closeWindow(winId); });

    focusWindow(winId);
    updateTaskbar();
    if (opts.onReady) opts.onReady(node);
    return { winId, node };
  }

  function minimizeWindow(winId) {
    const rec = openWindows.get(winId);
    if (!rec) return;
    rec.meta.minimized = true;
    rec.node.style.display = "none";
    updateTaskbar();
  }
  function restoreWindow(winId) {
    const rec = openWindows.get(winId);
    if (!rec) return;
    rec.meta.minimized = false;
    rec.node.style.display = "";
    focusWindow(winId);
  }
  function toggleMaximize(winId) {
    const rec = openWindows.get(winId);
    if (!rec) return;
    const { node, meta } = rec;
    if (meta.maximized) {
      meta.maximized = false;
      node.classList.remove("maximized");
      if (meta.prevRect) Object.assign(node.style, meta.prevRect);
    } else {
      meta.prevRect = { left: node.style.left, top: node.style.top, width: node.style.width, height: node.style.height };
      meta.maximized = true;
      node.classList.add("maximized");
    }
  }
  function closeWindow(winId) {
    const rec = openWindows.get(winId);
    if (!rec) return;
    rec.node.remove();
    openWindows.delete(winId);
    updateTaskbar();
  }

  /* ---- taskbar buttons ---- */
  const taskButtons = $("#task-buttons");
  function updateTaskbar() {
    taskButtons.innerHTML = "";
    openWindows.forEach((rec, winId) => {
      const active = rec.node.classList.contains("window-active") && !rec.meta.minimized;
      const btn = el("div", "task-btn" + (active ? " active" : ""));
      btn.innerHTML = `<span class="tb-ico">${rec.meta.glyph}</span><span>${escapeHtml(rec.meta.title)}</span>`;
      btn.addEventListener("click", () => {
        if (rec.meta.minimized) restoreWindow(winId);
        else if (active) minimizeWindow(winId);
        else focusWindow(winId);
      });
      taskButtons.appendChild(btn);
    });
  }

  /* ============================================================
     Applications
     ============================================================ */
  function launchApp(app, label, glyph) {
    closeAllMenus();
    switch (app) {
      case "notepad": return appNotepad();
      case "mycomputer": return appMyComputer();
      case "mydocs": return appMyDocuments();
      case "recycle": return appRecycle();
      case "about": return appAbout();
      case "minesweeper": return appMinesweeper();
      case "paint": return appPaint();
      case "mail": return appMail();
      case "controlpanel": return appControlPanel();
      case "new-icon": return openNewIconDialog();
      case "run": case "search":
        return appAbout(label || "HaseGaudi");
      default:
        return appGeneric(label || "Application", glyph || "📄",
          `<h1>${escapeHtml(label || "Application")}</h1><p>This is a custom shortcut. Wire it up to anything you like as HaseGaudi Pro grows.</p>`);
    }
  }

  function appGeneric(title, glyph, html) {
    const content = el("div", "app-content", html);
    return createWindow({ title, glyph, content, width: 480, height: 340 });
  }

  function appNotepad() {
    const wrap = el("div");
    wrap.style.height = "100%"; wrap.style.display = "flex"; wrap.style.flexDirection = "column";
    wrap.innerHTML = `<div class="app-menubar"><span>File</span><span>Edit</span><span>Format</span><span>View</span><span>Help</span></div>`;
    const ta = el("textarea", "notepad-area");
    ta.placeholder = "";
    ta.value = "";
    wrap.appendChild(ta);
    return createWindow({ title: "Untitled - Notepad", glyph: "📝", content: wrap, width: 500, height: 380, chromePlain: true });
  }

  function appMyComputer() {
    const content = el("div", "explorer");
    content.innerHTML = `
      <div class="explorer-side">
        <div class="exp-panel">
          <h3>System Tasks</h3>
          <p>View system information</p>
          <p>Add or remove programs</p>
          <p>Change a setting</p>
        </div>
        <div class="exp-panel">
          <h3>Other Places</h3>
          <p>My Documents</p>
          <p>Control Panel</p>
        </div>
        <div class="exp-panel">
          <h3>Details</h3>
          <p><b>My Computer</b></p>
          <p>System Folder</p>
        </div>
      </div>
      <div class="explorer-main">
        <div class="exp-group">Files Stored on This Computer</div>
        <div class="exp-items">
          <div class="exp-item"><div class="ei-glyph">📁</div><div class="ei-label">Shared Documents</div></div>
          <div class="exp-item"><div class="ei-glyph">📂</div><div class="ei-label">HaseGaudi's Documents</div></div>
        </div>
        <div class="exp-group">Hard Disk Drives</div>
        <div class="exp-items">
          <div class="exp-item"><div class="ei-glyph">💾</div><div class="ei-label">Local Disk (C:)</div></div>
        </div>
        <div class="exp-group">Devices with Removable Storage</div>
        <div class="exp-items">
          <div class="exp-item"><div class="ei-glyph">💿</div><div class="ei-label">CD Drive (D:)</div></div>
          <div class="exp-item"><div class="ei-glyph">🖴</div><div class="ei-label">3½ Floppy (A:)</div></div>
        </div>
      </div>`;
    return createWindow({ title: "My Computer", glyph: "🖥️", content, width: 620, height: 420 });
  }

  function appMyDocuments() {
    const content = el("div", "explorer");
    content.innerHTML = `
      <div class="explorer-side">
        <div class="exp-panel"><h3>File and Folder Tasks</h3><p>Make a new folder</p><p>Publish this folder to the Web</p><p>Share this folder</p></div>
        <div class="exp-panel"><h3>Other Places</h3><p>Desktop</p><p>My Computer</p></div>
      </div>
      <div class="explorer-main">
        <div class="exp-items">
          <div class="exp-item"><div class="ei-glyph">🖼️</div><div class="ei-label">My Pictures</div></div>
          <div class="exp-item"><div class="ei-glyph">🎵</div><div class="ei-label">My Music</div></div>
          <div class="exp-item"><div class="ei-glyph">📄</div><div class="ei-label">readme.txt</div></div>
          <div class="exp-item"><div class="ei-glyph">📄</div><div class="ei-label">notes.txt</div></div>
        </div>
      </div>`;
    return createWindow({ title: "My Documents", glyph: "📁", content, width: 600, height: 400 });
  }

  function appRecycle() {
    const content = el("div", "explorer");
    content.innerHTML = `
      <div class="explorer-side"><div class="exp-panel"><h3>Recycle Bin Tasks</h3><p>Empty the Recycle Bin</p><p>Restore all items</p></div></div>
      <div class="explorer-main"><div class="exp-group">Recycle Bin</div><p style="padding:12px;color:#666">The Recycle Bin is empty.</p></div>`;
    return createWindow({ title: "Recycle Bin", glyph: "🗑️", content, width: 560, height: 360 });
  }

  function appAbout(brand) {
    const content = el("div", "app-content");
    content.innerHTML = `
      <h1>${escapeHtml(brand || "HaseGaudi Explorer")}</h1>
      <p>Welcome to your Windows XP desktop clone — the seed of the future <b>HaseGaudi Pro</b> site.</p>
      <h2>What works right now</h2>
      <ul>
        <li>Double-click desktop icons to open real windows</li>
        <li>Drag windows by their title bar; resize from the corner</li>
        <li>Minimize / maximize / close — with live taskbar buttons</li>
        <li>Right-click the desktop → <b>New Icon…</b> to add your own</li>
        <li>Right-click an icon to <b>Rename</b> or <b>Delete</b> it</li>
        <li>Icons & positions persist in your browser</li>
        <li>Start menu, live clock, Bliss wallpaper, Notepad, Paint, Minesweeper</li>
      </ul>
      <h2>Make it yours</h2>
      <p>Every app lives in <code>app.js</code>. Add a case to <code>launchApp()</code> and point a
      new icon's <code>app</code> field at it to grow this into HaseGaudi Pro.</p>`;
    return createWindow({ title: (brand || "HaseGaudi Explorer") + " - Microsoft Internet Explorer", glyph: "🌐", content, width: 560, height: 440 });
  }

  function appMail() {
    return appGeneric("Outlook Express", "✉️",
      `<h1>Outlook Express</h1><p>No new messages. Your inbox is at Inbox Zero — congratulations.</p>`);
  }

  function appControlPanel() {
    const content = el("div", "explorer");
    content.innerHTML = `
      <div class="explorer-side"><div class="exp-panel"><h3>See Also</h3><p>Windows Update</p><p>Help and Support</p></div></div>
      <div class="explorer-main"><div class="exp-group">Pick a category</div>
      <div class="exp-items">
        <div class="exp-item"><div class="ei-glyph">🎨</div><div class="ei-label">Appearance & Themes</div></div>
        <div class="exp-item"><div class="ei-glyph">🌐</div><div class="ei-label">Network & Internet</div></div>
        <div class="exp-item"><div class="ei-glyph">🔊</div><div class="ei-label">Sounds & Audio</div></div>
        <div class="exp-item"><div class="ei-glyph">👤</div><div class="ei-label">User Accounts</div></div>
        <div class="exp-item"><div class="ei-glyph">🕐</div><div class="ei-label">Date, Time, Language</div></div>
        <div class="exp-item"><div class="ei-glyph">➕</div><div class="ei-label">Add/Remove Programs</div></div>
      </div></div>`;
    return createWindow({ title: "Control Panel", glyph: "⚙️", content, width: 600, height: 400 });
  }

  /* ---- Minesweeper ---- */
  function appMinesweeper() {
    const ROWS = 9, COLS = 9, MINES = 10;
    const wrap = el("div", "mine-wrap");
    wrap.innerHTML = `
      <div class="mine-head">
        <div class="mine-counter" id="ms-mines">010</div>
        <button class="mine-face" id="ms-face">🙂</button>
        <div class="mine-counter" id="ms-time">000</div>
      </div>
      <div class="mine-grid" id="ms-grid"></div>`;
    const grid = $("#ms-grid", wrap);
    const faceBtn = $("#ms-face", wrap);
    const mineDisp = $("#ms-mines", wrap);
    const timeDisp = $("#ms-time", wrap);
    grid.style.gridTemplateColumns = `repeat(${COLS}, 22px)`;

    let cells, over, started, timer, seconds, flags;

    function pad(n) { return String(Math.max(0, n)).padStart(3, "0"); }

    function init() {
      over = false; started = false; seconds = 0; flags = 0;
      clearInterval(timer);
      timeDisp.textContent = "000";
      mineDisp.textContent = pad(MINES);
      faceBtn.textContent = "🙂";
      cells = [];
      grid.innerHTML = "";
      for (let r = 0; r < ROWS; r++) {
        cells[r] = [];
        for (let c = 0; c < COLS; c++) {
          const cell = el("div", "mine-cell");
          cell.dataset.r = r; cell.dataset.c = c;
          grid.appendChild(cell);
          cells[r][c] = { node: cell, mine: false, revealed: false, flagged: false, n: 0 };
          cell.addEventListener("click", () => reveal(r, c));
          cell.addEventListener("contextmenu", (e) => { e.preventDefault(); flag(r, c); });
        }
      }
    }

    function placeMines(sr, sc) {
      let placed = 0;
      while (placed < MINES) {
        const r = Math.floor(Math.random() * ROWS);
        const c = Math.floor(Math.random() * COLS);
        if (cells[r][c].mine || (Math.abs(r - sr) <= 1 && Math.abs(c - sc) <= 1)) continue;
        cells[r][c].mine = true; placed++;
      }
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          let n = 0;
          forNeighbors(r, c, (nr, nc) => { if (cells[nr][nc].mine) n++; });
          cells[r][c].n = n;
        }
    }

    function forNeighbors(r, c, fn) {
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) fn(nr, nc);
        }
    }

    function reveal(r, c) {
      if (over) return;
      const cell = cells[r][c];
      if (cell.revealed || cell.flagged) return;
      if (!started) { started = true; placeMines(r, c);
        timer = setInterval(() => { seconds++; timeDisp.textContent = pad(seconds); }, 1000); }
      cell.revealed = true;
      cell.node.classList.add("revealed");
      if (cell.mine) {
        cell.node.classList.add("mine");
        cell.node.textContent = "💣";
        return lose();
      }
      if (cell.n > 0) {
        cell.node.textContent = cell.n;
        cell.node.classList.add("m" + cell.n);
      } else {
        forNeighbors(r, c, (nr, nc) => reveal(nr, nc));
      }
      checkWin();
    }

    function flag(r, c) {
      if (over) return;
      const cell = cells[r][c];
      if (cell.revealed) return;
      cell.flagged = !cell.flagged;
      cell.node.textContent = cell.flagged ? "🚩" : "";
      flags += cell.flagged ? 1 : -1;
      mineDisp.textContent = pad(MINES - flags);
    }

    function lose() {
      over = true; clearInterval(timer); faceBtn.textContent = "😵";
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          if (cells[r][c].mine && !cells[r][c].revealed) {
            cells[r][c].node.classList.add("revealed");
            cells[r][c].node.textContent = "💣";
          }
    }

    function checkWin() {
      let hidden = 0;
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          if (!cells[r][c].revealed && !cells[r][c].mine) hidden++;
      if (hidden === 0) { over = true; clearInterval(timer); faceBtn.textContent = "😎"; }
    }

    faceBtn.addEventListener("click", init);
    init();
    return createWindow({ title: "Minesweeper", glyph: "💣", content: wrap, width: 250, height: 320, chromePlain: true });
  }

  /* ---- Paint ---- */
  function appPaint() {
    const wrap = el("div", "paint-wrap");
    wrap.innerHTML = `
      <div class="paint-tools">
        <input type="color" id="pt-color" value="#000000" />
        <label>Size <input type="range" id="pt-size" min="1" max="30" value="4" style="vertical-align:middle"></label>
        <button id="pt-erase">Eraser</button>
        <button id="pt-clear">Clear</button>
        <div class="paint-swatches" id="pt-swatches"></div>
      </div>
      <div class="paint-canvas-wrap"><canvas id="paint-canvas" width="520" height="300"></canvas></div>`;
    const colors = ["#000000","#7f7f7f","#ff0000","#ff7f00","#ffff00","#00ff00","#00ffff","#0000ff","#7f00ff","#ff00ff","#ffffff","#a0522d"];
    const sw = $("#pt-swatches", wrap);
    colors.forEach(col => {
      const s = el("div", "paint-swatch");
      s.style.background = col;
      s.addEventListener("click", () => { $("#pt-color", wrap).value = col; erasing = false; });
      sw.appendChild(s);
    });

    let erasing = false;
    createWindow({ title: "untitled - Paint", glyph: "🎨", content: wrap, width: 560, height: 420, chromePlain: true,
      onReady: () => {
        const canvas = $("#paint-canvas", wrap);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        let drawing = false;
        function pos(e) {
          const r = canvas.getBoundingClientRect();
          return { x: e.clientX - r.left, y: e.clientY - r.top };
        }
        canvas.addEventListener("mousedown", (e) => {
          drawing = true; const p = pos(e);
          ctx.beginPath(); ctx.moveTo(p.x, p.y);
        });
        canvas.addEventListener("mousemove", (e) => {
          if (!drawing) return;
          const p = pos(e);
          ctx.strokeStyle = erasing ? "#ffffff" : $("#pt-color", wrap).value;
          ctx.lineWidth = $("#pt-size", wrap).value;
          ctx.lineTo(p.x, p.y); ctx.stroke();
        });
        document.addEventListener("mouseup", () => drawing = false);
        $("#pt-erase", wrap).addEventListener("click", () => erasing = !erasing);
        $("#pt-clear", wrap).addEventListener("click", () => {
          ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        });
      }
    });
  }

  /* ============================================================
     New-icon dialog
     ============================================================ */
  function openNewIconDialog() {
    closeAllMenus();
    const body = el("div", "dialog-body");
    body.innerHTML = `
      <label>Icon name</label>
      <input type="text" id="ni-name" placeholder="My Shortcut" value="My Shortcut" />
      <label>Opens</label>
      <select id="ni-app" style="width:100%;padding:3px;font:inherit;border:1px solid #7f9db9">
        <option value="notepad">Notepad</option>
        <option value="paint">Paint</option>
        <option value="minesweeper">Minesweeper</option>
        <option value="mycomputer">My Computer</option>
        <option value="about">Web Page</option>
        <option value="custom">Custom message</option>
      </select>
      <label>Choose an icon</label>
      <div class="glyph-picker" id="ni-glyphs"></div>
      <div class="dialog-actions">
        <button class="xp-btn primary" id="ni-ok">OK</button>
        <button class="xp-btn" id="ni-cancel">Cancel</button>
      </div>`;
    const picker = $("#ni-glyphs", body);
    let chosen = "📄";
    GLYPHS.forEach((g, i) => {
      const o = el("div", "glyph-opt" + (i === 2 ? " sel" : ""), g);
      if (i === 2) chosen = g;
      o.addEventListener("click", () => {
        picker.querySelectorAll(".glyph-opt").forEach(n => n.classList.remove("sel"));
        o.classList.add("sel"); chosen = g;
      });
      picker.appendChild(o);
    });
    const { winId } = createWindow({ title: "Create New Icon", glyph: "📄", content: body, width: 340, height: 380, chromePlain: true });
    $("#ni-name", body).focus(); $("#ni-name", body).select();
    $("#ni-ok", body).addEventListener("click", () => {
      const name = $("#ni-name", body).value.trim() || "New Icon";
      addIcon(name, chosen, $("#ni-app", body).value);
      closeWindow(winId);
    });
    $("#ni-cancel", body).addEventListener("click", () => closeWindow(winId));
  }

  /* ============================================================
     Context menus
     ============================================================ */
  const desktopMenu = $("#desktop-menu");
  const iconMenu = $("#icon-menu");
  let ctxTarget = null;

  function closeAllMenus() {
    desktopMenu.classList.add("hidden");
    iconMenu.classList.add("hidden");
    $("#start-menu").classList.add("hidden");
    $("#start-button").classList.remove("active");
  }

  $("#desktop").addEventListener("contextmenu", (e) => {
    if (e.target.closest(".desk-icon") || e.target.closest(".window")) return;
    e.preventDefault();
    closeAllMenus();
    positionMenu(desktopMenu, e.clientX, e.clientY);
  });

  desktopMenu.addEventListener("click", (e) => {
    const item = e.target.closest(".ctx-item"); if (!item) return;
    const a = item.dataset.action;
    closeAllMenus();
    if (a === "new-icon") openNewIconDialog();
    else if (a === "arrange") arrangeIcons();
    else if (a === "refresh") renderIcons();
    else if (a === "properties") appControlPanel();
  });

  function openIconMenu(x, y, icon, node) {
    ctxTarget = { icon, node };
    positionMenu(iconMenu, x, y);
  }
  iconMenu.addEventListener("click", (e) => {
    const item = e.target.closest(".ctx-item"); if (!item || !ctxTarget) return;
    const a = item.dataset.action;
    const { icon, node } = ctxTarget;
    closeAllMenus();
    if (a === "open") launchApp(icon.app, icon.label, icon.glyph);
    else if (a === "rename") renameIcon(icon, node);
    else if (a === "delete") deleteIcon(icon);
  });

  function positionMenu(menu, x, y) {
    menu.classList.remove("hidden");
    const r = menu.getBoundingClientRect();
    const mx = Math.min(x, window.innerWidth - r.width - 4);
    const my = Math.min(y, window.innerHeight - r.height - 34);
    menu.style.left = mx + "px";
    menu.style.top = my + "px";
  }

  /* ============================================================
     Start menu
     ============================================================ */
  const startMenu = $("#start-menu");
  const startButton = $("#start-button");

  startButton.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !startMenu.classList.contains("hidden");
    closeAllMenus();
    if (!open) { startMenu.classList.remove("hidden"); startButton.classList.add("active"); }
  });

  startMenu.addEventListener("click", (e) => {
    const item = e.target.closest("[data-app]");
    const foot = e.target.closest("[data-action]");
    if (item) { launchApp(item.dataset.app); closeAllMenus(); }
    else if (foot) {
      const a = foot.dataset.action;
      closeAllMenus();
      if (a === "shutdown" || a === "logoff") doShutdown();
    }
  });

  function doShutdown() {
    $("#desktop").classList.add("hidden");
    $("#taskbar").classList.add("hidden");
    const boot = $("#boot");
    boot.classList.remove("hidden");
    boot.querySelector(".boot-bar").style.display = "none";
    boot.querySelector(".boot-copyright").textContent = "It is now safe to turn off your computer. (Click to restart)";
    boot.style.cursor = "pointer";
    boot.addEventListener("click", () => location.reload(), { once: true });
  }

  /* ---- global click closes menus ---- */
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".context-menu") && !e.target.closest("#start-menu") && !e.target.closest("#start-button")) {
      closeAllMenus();
    }
    if (!e.target.closest(".desk-icon") && !e.target.closest(".selection-box")) {
      // keep icon selection unless clicking empty desktop handled elsewhere
    }
  });

  /* ============================================================
     Clock
     ============================================================ */
  function tickClock() {
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    $("#clock").textContent = `${h}:${m} ${ampm}`;
    $("#clock").title = now.toDateString();
  }
  setInterval(tickClock, 1000);
  tickClock();

  /* ---- utils ---- */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ============================================================
     go
     ============================================================ */
  boot();
})();
