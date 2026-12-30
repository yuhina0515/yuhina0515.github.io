(async () => {
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : n >= 1024 ? (n / 1024).toFixed(1) + " KB" : n + " B";
  const tag = (t, c) => el("span", "tag" + (c ? " " + c : ""), t);

  function hash(h) {
    const e = el("div", "hash", "SHA-256 " + h);
    e.title = "點一下複製";
    e.addEventListener("click", () => navigator.clipboard?.writeText(h).then(() => { e.textContent = "已複製"; setTimeout(() => (e.textContent = "SHA-256 " + h), 1200); }));
    return e;
  }

  let cat;
  try { cat = await (await fetch("data/catalog.json", { cache: "no-cache" })).json(); }
  catch { $("#module-grid").replaceChildren(el("div", "empty", "資料載入失敗，請稍後再試。")); return; }
  $("#gen").textContent = "資料更新：" + cat.generated;


  // Hero download buttons: newest Windows build and newest Android build
  const latest = (plat) => cat.app.find((r) => r.platform === plat);
  const win = latest("Windows"), and = latest("Android");
  if (win) { const a = $("#cta-win"); a.href = win.url; a.textContent = "下載 Windows 版 " + win.tag.replace(/^v/, "v"); }
  if (and) { const a = $("#cta-and"); a.href = and.url; a.hidden = false; a.textContent = "下載 Android 版 " + and.tag.replace(/^android-/, ""); }
  if (win) $("#cta-note").textContent = `最新測試版 ${win.tag}（${win.date}）· ${fmt(win.size)} · 檔案附 SHA-256 可驗證`;

  // Modules
  const grid = $("#module-grid");
  function renderModules(q) {
    const s = q.trim().toLowerCase();
    const hit = cat.modules.filter((m) => !s || (m.name + m.id + m.description).toLowerCase().includes(s));
    if (!hit.length) { grid.replaceChildren(el("div", "empty", "找不到符合的模組")); return; }
    grid.replaceChildren(...hit.map((m) => {
      const c = el("article", "card");
      c.append(el("h3", null, m.name));
      const meta = el("div", "meta");
      meta.append(tag("v" + m.version), tag(m.kind === "native" ? "原生 App" : "腳本模組"), tag(fmt(m.size)));
      if (m.minApp) meta.append(tag("需 App ≥ " + m.minApp, "warn"));
      c.append(meta, el("p", null, m.description), hash(m.sha256));
      const r = el("div", "row");
      const a = el("a", "btn", "下載"); a.href = m.url; a.download = m.file;
      r.append(a, el("span", "s tag", m.release));
      c.append(r);
      return c;
    }));
  }
  renderModules("");
  $("#q").addEventListener("input", (e) => renderModules(e.target.value));

  // Releases (App / firmware / module bundles): newest first, every version listed
  function renderReleases(box, items, shown) {
    const build = (all) => {
      box.replaceChildren(...items.slice(0, all ? items.length : shown).map((r) => {
        const row = el("div", "item");
        const t = el("div", "t");
        t.append(el("span", null, r.tag), tag(r.platform));
        t.append(tag(r.prerelease ? "測試版" : "正式版", r.prerelease ? "warn" : "ok"));
        const sub = el("div", "s", `${r.date} · ${r.summary || r.file} · ${fmt(r.size)}`);
        const left = el("div"); left.append(t, sub, hash(r.sha256));
        const act = el("div", "a");
        const a = el("a", "btn", "下載"); a.href = r.url; a.download = r.file; act.append(a);
        // Module bundles carry many files: list them under the text so the row keeps its width
        const files = r.summary ? el("div", "files") : act;
        for (const x of r.extra) { const g = el("a", "btn ghost", r.summary ? x.name : x.name.split(".").pop().toUpperCase()); g.href = x.url; g.title = x.name; files.append(g); }
        if (r.summary) left.append(files);
        row.append(left, act);
        return row;
      }));
      if (!all && items.length > shown) {
        const b = el("button", "more", `顯示全部 ${items.length} 個版本`);
        b.addEventListener("click", () => build(true));
        box.append(b);
      }
    };
    if (!items.length) box.replaceChildren(el("div", "empty", "目前沒有可下載的版本"));
    else build(false);
  }
  renderReleases($("#app-list"), cat.app, Infinity);
  renderReleases($("#fw-list"), cat.firmware, Infinity);
  if (cat.blank) {
    renderReleases($("#blank-list"), [{ ...cat.blank, platform: "空板用", prerelease: cat.blank.tag.includes("-"), extra: [] }], 1);
    $("#blank").hidden = false;
  }
  renderReleases($("#mod-list"), cat.moduleReleases || [], Infinity);
})();
