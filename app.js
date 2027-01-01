// Pattern Studio v2 — tabbed, Canva-ish local builder for knit/crochet patterns.

const STORAGE_KEY = "patternStudio.v2";
const PAGE_SIZES = { letter: {w:8.5, h:11}, a4: {w:8.27, h:11.69}, legal: {w:8.5, h:14} };
const STICKER_EMOJIS = [
  "🐧","🐑","🧶","🧵","🪡","✂️","🧦","🧣","🫖","☕",
  "🌸","🍂","⭐","💛","💕","🦋","🐝","🍄","🌿","✨"
];
const PAGE_MARGIN_IN = 0.6;
const DPI = 96;

let state = loadState() || structuredClone(PRESETS.twisted);
let currentTab = "style";
let selectedImageId = null;
// Which content-block indices are collapsed in the editor — purely a
// screen/scroll convenience, never persisted and never affects print
// output (see the @media print override that forces .block-inner open).
let collapsedBlocks = new Set();
// Which sidebar groups (Style/Content/Images/Export panel sections) are
// collapsed, keyed by group-label text — pure UI convenience, resets per
// session, not part of saved pattern state. Every group starts collapsed
// the first time it's seen (seenGroups tracks that so re-renders don't
// keep forcing it back closed after the user opens it).
let collapsedGroups = new Set();
let seenGroups = new Set();

function ensureDefaults(){
  // backfill fields for states saved before new features existed
  const d = state.design;
  const defs = {
    boxStyle:"card", sectionStyle:"plain", infoCardBg:"#faf4ef", sectionBg:"#ffffff",
    footerBg:"#faf4ef", pageSize:"letter", showGuides:true, heroPattern:"none", heroMode:"banner",
    heroBgMode:"color", overviewMode:"compact", overviewTitleStyle:"sticker"
  };
  Object.keys(defs).forEach(k => { if(d[k] === undefined) d[k] = defs[k]; });
  if(!state.images) state.images = [];
  if(!state.content.blocks) state.content.blocks = [];
  if(!state.content.coverPhotos) state.content.coverPhotos = [];
  // migrate from the old static-grid cover photos to draggable overlay images
  if(state.content.coverPhotos.length){
    state.content.coverPhotos.forEach((gi, i) => {
      state.images.push({
        id: gi.id || mkId(), src: gi.src, caption:"", mode:"overlay",
        x: 80 + i*30, y: 160 + i*30, w: 180, rotation: 0,
        shape:"polaroid", z: state.images.length + 1
      });
    });
    state.content.coverPhotos = [];
  }
}
ensureDefaults();

let saveTimer = null;
function markDirty(){
  const s = document.getElementById("saveStatus");
  if(s) s.textContent = "saving…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if(s) s.textContent = "saved";
  }, 300);
}
function loadState(){
  try{ const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null; }
  catch(e){ return null; }
}
function escapeHtml(s){ return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function setPath(obj, path, value){
  const parts = path.split(".");
  let o = obj;
  for(let i=0;i<parts.length-1;i++) o = o[parts[i]];
  o[parts[parts.length-1]] = value;
}

/* =========================================================
   TAB NAVIGATION
   ========================================================= */
document.querySelectorAll(".tab-btn").forEach(b => {
  b.onclick = () => switchTab(b.dataset.tab);
});
function switchTab(tab){
  currentTab = tab;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  renderSidebar();
}

function renderSidebar(){
  const sb = document.getElementById("sidebar");
  if(tab_renderers[currentTab]) sb.innerHTML = tab_renderers[currentTab]();
  wireGroupCollapse();
  wireSidebar();
}

// Collapsible sidebar groups (Hero Banner, Overview Page, Info Box Style,
// etc.) — click the group header to hide its body, cutting down scroll
// when there are a lot of options. Collapsed state persists across
// re-renders within the session (keyed by label text) but isn't saved
// with the pattern — it's purely an editor convenience.
function wireGroupCollapse(){
  document.querySelectorAll(".group").forEach(group => {
    const label = group.querySelector(".group-label");
    if(!label) return;
    const key = label.textContent.trim();
    if(!seenGroups.has(key)){
      seenGroups.add(key);
      collapsedGroups.add(key); // default: every group starts collapsed
    }
    group.classList.toggle("collapsed", collapsedGroups.has(key));
    label.onclick = () => {
      if(collapsedGroups.has(key)) collapsedGroups.delete(key); else collapsedGroups.add(key);
      group.classList.toggle("collapsed");
    };
  });
}

const tab_renderers = {
  style: renderStyleTab,
  content: renderContentTab,
  images: renderImagesTab,
  export: renderExportTab,
};

/* =========================================================
   STYLE TAB
   ========================================================= */
function renderStyleTab(){
  return `
  <p class="panel-title">Step 1</p>
  <p class="panel-sub">Set the look & feel. This applies to the whole pattern page.</p>

  <div class="group">
    <div class="group-label">Title</div>
    <div class="field">
      <label>Font</label>
      <select id="f-titleFont">
        <option value="'Playfair Display', serif">Playfair Display</option>
        <option value="'Cormorant Garamond', serif">Cormorant Garamond</option>
        <option value="'Merriweather', serif">Merriweather</option>
        <option value="'EB Garamond', serif">EB Garamond</option>
        <option value="'Montserrat', sans-serif">Montserrat</option>
        <option value="'Quicksand', sans-serif">Quicksand</option>
        <option value="'Oswald', sans-serif">Oswald</option>
        <option value="'Baloo 2', sans-serif">Baloo 2 (playful)</option>
        <option value="'Caveat', cursive">Caveat (handwritten)</option>
        <option value="'Pacifico', cursive">Pacifico (script)</option>
        <option value="'Courier Prime', monospace">Courier Prime</option>
      </select>
    </div>
    <div class="field">
      <label>Size</label>
      <div class="field-row"><input type="range" id="f-titleSize" min="24" max="96" step="2"><span class="valtag" id="v-titleSize"></span></div>
    </div>
    <div class="field">
      <label>Weight</label>
      <select id="f-titleWeight">
        <option value="400">Regular</option><option value="600">Semibold</option>
        <option value="700">Bold</option><option value="800">Extra Bold</option>
      </select>
    </div>
    <div class="field">
      <label>Letter spacing</label>
      <div class="field-row"><input type="range" id="f-titleSpacing" min="-1" max="10" step="0.5"><span class="valtag" id="v-titleSpacing"></span></div>
    </div>
    <div class="field">
      <label>Case</label>
      <select id="f-titleCase">
        <option value="none">Normal</option><option value="uppercase">UPPERCASE</option><option value="capitalize">Capitalize</option>
      </select>
    </div>
    <div class="field">
      <label>Position</label>
      <div class="segmented" id="g-titleAlign">
        <button data-v="left">Left</button><button data-v="center">Center</button><button data-v="right">Right</button>
      </div>
    </div>
  </div>

  <div class="group">
    <div class="group-label">Hero Banner</div>
    <div class="field">
      <label>Layout</label>
      <div class="segmented" id="g-heroMode">
        <button data-v="banner">Compact banner</button><button data-v="cover">Full cover page</button>
      </div>
      <p class="hint" style="margin-top:8px;">Full cover page gives your title a dedicated first page with room for several photos, like a magazine cover — pattern content starts fresh on the next page.</p>
    </div>
    <div class="field">
      <label>Background</label>
      <div class="segmented" id="g-heroBgMode">
        <button data-v="color">Colored background</button><button data-v="none">No background (plain white)</button>
      </div>
    </div>
    <div class="field">
      <label>Pattern (adds pizzazz over your chosen color)</label>
      <div class="style-grid" id="g-heroPattern">
        <div class="style-opt" data-v="none">Plain</div>
        <div class="style-opt" data-v="stripes">Diagonal Stripes</div>
        <div class="style-opt" data-v="dots">Polka Dot</div>
        <div class="style-opt" data-v="plaid">Plaid / Knit</div>
        <div class="style-opt" data-v="confetti">Confetti</div>
        <div class="style-opt" data-v="stars">Starry Sparkle</div>
        <div class="style-opt" data-v="checkerboard">Checkerboard</div>
        <div class="style-opt" data-v="grid">Grid</div>
        <div class="style-opt" data-v="waves">Waves</div>
        <div class="style-opt" data-v="bubbles">Bubbles</div>
      </div>
    </div>
    <div class="field">
      <label>Height</label>
      <div class="segmented" id="g-heroPad">
        <button data-v="compact">Compact</button><button data-v="normal">Normal</button><button data-v="tall">Tall</button>
      </div>
    </div>
    <div class="field">
      <div class="swatch-row"><span class="swatch-label">Background</span><div id="mount-heroBg"></div></div>
    </div>
    <div class="field">
      <div class="swatch-row"><span class="swatch-label">Title color</span><div id="mount-heroTitleColor"></div></div>
    </div>
    <div class="field">
      <div class="swatch-row"><span class="swatch-label">Name color</span><div id="mount-heroText"></div></div>
    </div>
    <div class="field">
      <label>Background image URL (optional)</label>
      <input type="text" id="f-heroImg" placeholder="https://…">
    </div>
  </div>

  <div class="group">
    <div class="group-label">Overview Page</div>
    <div class="field">
      <label>Layout</label>
      <div class="segmented" id="g-overviewMode">
        <button data-v="compact">Compact row</button><button data-v="full">Full dedicated page</button>
      </div>
      <p class="hint" style="margin-top:8px;">Full dedicated page gives your specs (sizing, gauge, needles, yarn…) their own page — big labeled cards, a title banner — right after the cover/hero, instead of the small info-box row.</p>
    </div>
    <div class="field">
      <label>Title card style</label>
      <div class="style-grid" id="g-overviewTitleStyle">
        <div class="style-opt" data-v="sticker">🏷️ Sticker Pop</div>
        <div class="style-opt" data-v="neon">💡 Neon Glow</div>
        <div class="style-opt" data-v="confetti">🎉 Confetti Burst</div>
        <div class="style-opt" data-v="rainbow">🌈 Rainbow</div>
        <div class="style-opt" data-v="comic">💥 Comic Pow</div>
        <div class="style-opt" data-v="polkadot">⚪ Polka Dot</div>
        <div class="style-opt" data-v="washi">✂️ Washi Tape</div>
        <div class="style-opt" data-v="stamp">📮 Postage Stamp</div>
      </div>
    </div>
  </div>

  <div class="group">
    <div class="group-label">Info Box Style</div>
    <div class="style-grid" id="g-boxStyle">
      <div class="style-opt" data-v="card">Card + shadow</div>
      <div class="style-opt" data-v="flat">Flat grid</div>
      <div class="style-opt" data-v="pills">Pills</div>
      <div class="style-opt" data-v="minimal">Minimal line</div>
      <div class="style-opt" data-v="numbered">Numbered</div>
      <div class="style-opt" data-v="outline">Outline</div>
      <div class="style-opt" data-v="colorful">Colorful blocks</div>
      <div class="style-opt" data-v="dashed">Dashed outline</div>
      <div class="style-opt" data-v="split">Split row</div>
      <div class="style-opt" data-v="tag">Solid tags</div>
    </div>
    <div class="field" style="margin-top:12px;">
      <div class="swatch-row"><span class="swatch-label">Box background</span><div id="mount-infoCardBg"></div></div>
    </div>
  </div>

  <div class="group">
    <div class="group-label">Section Style</div>
    <div class="style-grid" id="g-sectionStyle">
      <div class="style-opt" data-v="plain">Plain</div>
      <div class="style-opt" data-v="card">Card + shadow</div>
      <div class="style-opt" data-v="outline">Outline</div>
      <div class="style-opt" data-v="divider">Top divider</div>
      <div class="style-opt" data-v="highlightbar">Highlight bar</div>
      <div class="style-opt" data-v="dashedbox">Dashed box</div>
      <div class="style-opt" data-v="tint">Color tint</div>
      <div class="style-opt" data-v="soft">Soft shadow</div>
      <div class="style-opt" data-v="ribbontab">Ribbon tab</div>
      <div class="style-opt" data-v="numberedsec">Numbered</div>
    </div>
    <div class="field" style="margin-top:12px;">
      <div class="swatch-row"><span class="swatch-label">Section background</span><div id="mount-sectionBg"></div></div>
    </div>
  </div>

  <div class="group">
    <div class="group-label">Colors & Page</div>
    <div class="field">
      <div class="swatch-row"><span class="swatch-label">Accent color</span><div id="mount-accentColor"></div></div>
    </div>
    <div class="field">
      <div class="swatch-row"><span class="swatch-label">Page background</span><div id="mount-pageBg"></div></div>
    </div>
    <div class="field">
      <div class="swatch-row"><span class="swatch-label">Footer background</span><div id="mount-footerBg"></div></div>
    </div>
    <div class="field">
      <label>Body font</label>
      <select id="f-bodyFont">
        <option value="'Lato', sans-serif">Lato</option>
        <option value="'Montserrat', sans-serif">Montserrat</option>
        <option value="'Quicksand', sans-serif">Quicksand</option>
        <option value="'Merriweather', serif">Merriweather</option>
        <option value="'EB Garamond', serif">EB Garamond</option>
        <option value="'Courier Prime', monospace">Courier Prime</option>
        <option value="'Playfair Display', serif">Playfair Display</option>
        <option value="'Oswald', sans-serif">Oswald</option>
        <option value="'Baloo 2', cursive">Baloo 2</option>
        <option value="'Cormorant Garamond', serif">Cormorant Garamond</option>
      </select>
    </div>
    <div class="field">
      <label>Content column width</label>
      <div class="field-row"><input type="range" id="f-contentWidth" min="500" max="700" step="10"><span class="valtag" id="v-contentWidth"></span></div>
    </div>
  </div>

  <div class="group">
    <div class="group-label">Page Setup (for PDF export)</div>
    <div class="field">
      <label>Paper size</label>
      <select id="f-pageSize">
        <option value="letter">US Letter (8.5×11in)</option>
        <option value="a4">A4</option>
        <option value="legal">Legal (8.5×14in)</option>
      </select>
    </div>
    <div class="field">
      <label><input type="checkbox" id="f-showGuides"> Show page-break guide lines</label>
    </div>
  </div>
  `;
}

/* =========================================================
   CONTENT TAB
   ========================================================= */
function renderContentTab(){
  return `
  <p class="panel-title">Step 2</p>
  <p class="panel-sub">Edit text directly on the page — click any word to type. Use these controls to add/reorder blocks.</p>

  <div class="group">
    <div class="group-label">Info boxes (sizing, gauge, needles…)</div>
    <button class="btn block" id="btnAddInfo">+ Add info box</button>
  </div>

  <div class="group">
    <div class="group-label">Pattern blocks</div>
    <div class="btn-row">
      <button class="btn" id="btnAddText">+ Text block</button>
      <button class="btn" id="btnAddSection">+ Pattern section</button>
      <button class="btn" id="btnAddGallery">+ Photo block</button>
      <button class="btn" id="btnAddChart">+ Chart block</button>
      <button class="btn" id="btnAddPagebreak">+ Page break</button>
    </div>
    <p class="hint">Text blocks are free-form (e.g. Abbreviations, Care). Pattern sections are for numbered rounds/rows. Photo blocks are a drag-and-drop gallery. Chart blocks hold one diagram image + caption. Page breaks force a new printed page at that point.</p>
  </div>

  <div class="group">
    <div class="group-label">Quick-insert templates</div>
    <button class="btn block" id="btnAddCareTemplate">🧺 Add Care Instructions</button>
    <p class="hint">Inserts a pre-written, fully editable care instructions block — just tweak the wording to match your fiber.</p>
  </div>

  <div class="group">
    <div class="group-label">Pagination</div>
    <button class="btn block" id="btnRecalcBreaks">↻ Recalculate page breaks</button>
    <p class="hint">Auto-runs after most edits. Click this if a section still looks split after heavy editing.</p>
  </div>

  <div class="group">
    <div class="group-label">Footer</div>
    <p class="hint">Click the thank-you message, links or email directly at the bottom of the page to edit them. Use the + link button there to add more.</p>
  </div>
  `;
}

/* =========================================================
   IMAGES TAB
   ========================================================= */
function renderImagesTab(){
  const imgs = state.images || [];
  const blocks = state.content.blocks || [];
  const selected = imgs.find(i => i.id === selectedImageId);

  return `
  <p class="panel-title">Step 3</p>
  <p class="panel-sub">Upload photos from your device. Choose Overlay for free-floating stickers you drag anywhere, or Inline to have text wrap around the photo like a magazine layout.</p>

  <div class="upload-dropzone" id="uploadZone">📷 Click to upload image(s) from your device</div>

  <div class="group">
    <div class="group-label">Stickers</div>
    <p class="hint" style="margin-top:0;">Click to drop a sticker on the page — drag, resize and rotate it just like a photo.<br><b>Source:</b> standard Unicode emoji characters, rendered by your device/browser's built-in emoji font (e.g. Apple Color Emoji, Noto Color Emoji, Twemoji) — no external images loaded. Want different illustrated styles (including more penguins)? <a href="https://openmoji.org" target="_blank" rel="noopener">openmoji.org</a> is free (CC BY-SA 4.0) — download a PNG and upload it above.</p>
    <div class="sticker-grid" id="stickerGrid">
      ${STICKER_EMOJIS.map(e => `<button class="sticker-pick" data-emoji="${e}">${e}</button>`).join("")}
    </div>
  </div>

  <div class="group">
    <div class="group-label">Images on this page (${imgs.length})</div>
    <div class="image-list" id="imageList">
      ${imgs.length === 0 ? '<p class="hint">No images yet — upload one above.</p>' : imgs.map(img => `
        <div class="image-list-item ${img.id===selectedImageId?'active':''}" data-id="${img.id}">
          ${img.type === "sticker" ? `<span style="font-size:28px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">${img.emoji}</span>` : `<img src="${img.src}">`}
          <span class="name">${img.type === "sticker" ? "Sticker" : (img.mode === "inline" ? "Inline" : "Overlay")} · ${img.caption ? escapeHtml(img.caption) : (img.type === "sticker" ? img.emoji : "image")}${state.design.heroImg && state.design.heroImg === img.src ? " · 🖼️ Hero" : ""}</span>
        </div>`).join("")}
    </div>

    ${selected ? `
    <div class="image-detail">
      <div class="imgmode-row">
        <button data-mode="overlay" class="${selected.mode!=="inline"?"active":""}">🧷 Overlay (free-float)</button>
        <button data-mode="inline" class="${selected.mode==="inline"?"active":""}">📝 Inline (wraps text)</button>
      </div>
      ${selected.mode === "inline" ? `
        <div class="field" style="margin-top:12px;">
          <label>Place within section</label>
          <select id="imgAnchor">
            ${blocks.map(b => `<option value="${b.id}" ${b.id===selected.anchorId?"selected":""}>${escapeHtml(b.heading)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>Wrap side</label>
          <div class="segmented" id="imgFloat">
            <button data-v="left" class="${selected.float==="left"?"active":""}">Left</button>
            <button data-v="right" class="${selected.float==="right"?"active":""}">Right</button>
          </div>
        </div>
        <div class="field">
          <label>Width</label>
          <div class="field-row"><input type="range" id="imgWidth" min="100" max="400" step="10" value="${selected.w}"><span class="valtag">${selected.w}px</span></div>
        </div>
      ` : `<p class="hint" style="margin-top:10px;">Drag it directly on the page to move, resize from the corner, and use the toolbar above it to rotate or change shape.</p>`}
      ${selected.type !== "sticker" ? `
        <label style="display:flex;align-items:center;gap:8px;margin-top:14px;font-size:13px;color:#444;cursor:pointer;">
          <input type="checkbox" id="imgUseAsHero" ${state.design.heroImg === selected.src ? "checked" : ""}>
          Use as hero banner background
        </label>
      ` : ""}
      <button class="btn danger block" id="imgDelete" style="margin-top:10px;">Delete image</button>
    </div>` : ""}
  </div>

  <p class="hint">Overlay images are free stickers — great for decorative touches that overlap boxes. Inline images sit inside a section and push the paragraph text to wrap around them.</p>
  `;
}

/* =========================================================
   EXPORT TAB
   ========================================================= */
function renderExportTab(){
  return `
  <p class="panel-title">Step 4</p>
  <p class="panel-sub">Export your finished pattern.</p>

  <div class="group">
    <div class="group-label">Print / Save as PDF</div>
    <button class="btn primary block" id="btnPrint">🖨 Export PDF / Print</button>
    <p class="hint">In the print dialog, click "More settings" and: turn <b>ON</b> "Background graphics" (or colors won't print), and turn <b>OFF</b> "Headers and footers" (or the browser adds its own title/URL/date at the top and bottom). Page breaks match the guide lines shown on the page.</p>
    <button class="btn block" id="btnExportPdfServer" style="margin-top:8px;">⬇ Download PDF (true full-bleed cover)</button>
    <p class="hint">If you're using the "Full cover page" hero layout, use this instead of Print — it renders the PDF on the server with a uniform zero-margin page system (padding lives on the content itself, not reserved browser margin), so the cover reliably fills the page 100% edge-to-edge, consistent across every page.</p>
  </div>

  <div class="group">
    <div class="group-label">Backup / Transfer</div>
    <button class="btn block" id="btnExportJson">Export JSON (full project)</button>
    <button class="btn block" id="btnImportJson" style="margin-top:8px;">Import JSON</button>
  </div>

  <div class="group">
    <div class="group-label">Start over</div>
    <button class="btn danger block" id="btnReset">Reset to sample</button>
  </div>
  `;
}

/* =========================================================
   SIDEBAR WIRING (per-tab)
   ========================================================= */
function wireSidebar(){
  const d = state.design;
  const el = id => document.getElementById(id);

  if(currentTab === "style"){
    el("f-titleFont").value = d.titleFont; el("f-titleFont").oninput = e => upd("titleFont", e.target.value);
    el("f-titleSize").value = d.titleSize; el("v-titleSize").textContent = d.titleSize+"px";
    el("f-titleSize").oninput = e => { upd("titleSize", +e.target.value); el("v-titleSize").textContent = e.target.value+"px"; };
    el("f-titleWeight").value = d.titleWeight; el("f-titleWeight").oninput = e => upd("titleWeight", e.target.value);
    el("f-titleSpacing").value = d.titleSpacing; el("v-titleSpacing").textContent = d.titleSpacing+"px";
    el("f-titleSpacing").oninput = e => { upd("titleSpacing", +e.target.value); el("v-titleSpacing").textContent = e.target.value+"px"; };
    el("f-titleCase").value = d.titleCase; el("f-titleCase").oninput = e => upd("titleCase", e.target.value);
    el("f-heroImg").value = d.heroImg || ""; el("f-heroImg").oninput = e => upd("heroImg", e.target.value);
    el("f-bodyFont").value = d.bodyFont; el("f-bodyFont").oninput = e => upd("bodyFont", e.target.value);
    el("f-contentWidth").value = d.contentWidth; el("v-contentWidth").textContent = d.contentWidth+"px";
    el("f-contentWidth").oninput = e => { upd("contentWidth", +e.target.value); el("v-contentWidth").textContent = e.target.value+"px"; };
    el("f-pageSize").value = d.pageSize; el("f-pageSize").oninput = e => { upd("pageSize", e.target.value); reflowPageBreaks(); };
    el("f-showGuides").checked = d.showGuides; el("f-showGuides").onchange = e => { upd("showGuides", e.target.checked); updateGuides(); };
    setSeg("g-overviewMode", d.overviewMode, v => { upd("overviewMode", v); render(); reflowPageBreaks(); });
    setSeg("g-overviewTitleStyle", d.overviewTitleStyle, v => upd("overviewTitleStyle", v), true);

    setSeg("g-titleAlign", d.titleAlign, v => upd("titleAlign", v));
    setSeg("g-heroPad", d.heroPad, v => upd("heroPad", v));
    setSeg("g-heroMode", d.heroMode, v => {
      upd("heroMode", v);
      renderSidebar(); render(); reflowPageBreaks();
    });
    setSeg("g-heroBgMode", d.heroBgMode, v => upd("heroBgMode", v));
    setSeg("g-heroPattern", d.heroPattern, v => upd("heroPattern", v), true);
    setSeg("g-boxStyle", d.boxStyle, v => { upd("boxStyle", v); reflowPageBreaks(); }, true);
    setSeg("g-sectionStyle", d.sectionStyle, v => { upd("sectionStyle", v); reflowPageBreaks(); }, true);

    mountColor(el("mount-heroTitleColor"), d.titleColor, v => upd("titleColor", v));
    mountColor(el("mount-heroBg"), d.heroBg, v => upd("heroBg", v));
    mountColor(el("mount-heroText"), d.heroText, v => upd("heroText", v));
    mountColor(el("mount-infoCardBg"), d.infoCardBg, v => upd("infoCardBg", v));
    mountColor(el("mount-sectionBg"), d.sectionBg, v => upd("sectionBg", v));
    mountColor(el("mount-accentColor"), d.accentColor, v => upd("accentColor", v));
    mountColor(el("mount-pageBg"), d.pageBg, v => upd("pageBg", v));
    mountColor(el("mount-footerBg"), d.footerBg, v => upd("footerBg", v));
  }

  if(currentTab === "content"){
    el("btnAddInfo").onclick = () => { state.content.info.push({label:"New Field", value:"…"}); render(); markDirty(); };
    el("btnAddText").onclick = () => { addBlock("text"); };
    el("btnAddSection").onclick = () => { addBlock("section"); };
    el("btnAddGallery").onclick = () => { addBlock("gallery"); };
    el("btnAddChart").onclick = () => { addBlock("chart"); };
    el("btnAddPagebreak").onclick = () => { addBlock("pagebreak"); };
    el("btnRecalcBreaks").onclick = () => reflowPageBreaks();
    el("btnAddCareTemplate").onclick = () => {
      state.content.blocks.push({
        id: mkId(), type: "text", heading: "Care Instructions",
        body: "Hand wash cold in a gentle wool-safe detergent.\nDo not wring — press out excess water in a towel.\nLay flat to dry, shaped as desired; keep out of direct sun.\nDo not tumble dry. Do not iron directly on the fabric.\nStore folded, not hung, to avoid stretching."
      });
      render(); markDirty(); reflowPageBreaks();
    };
  }

  if(currentTab === "images"){
    el("uploadZone").onclick = () => document.getElementById("imageUpload").click();
    document.querySelectorAll(".sticker-pick").forEach(btn => {
      btn.onclick = () => {
        if(!state.images) state.images = [];
        const id = mkId();
        state.images.push({
          id, type:"sticker", emoji: btn.dataset.emoji, caption:"",
          x: 90 + ((state.images||[]).filter(i=>i.type==="sticker").length * 55) % 400,
          y: 60 + ((state.images||[]).filter(i=>i.type==="sticker").length * 70) % 300,
          w: 72, rotation: Math.round(Math.random()*30-15),
          shape:"square", z: state.images.length + 1, mode:"overlay"
        });
        selectedImageId = id;
        renderSidebar(); render(); markDirty();
      };
    });
    document.querySelectorAll(".image-list-item").forEach(item => {
      item.onclick = () => { selectedImageId = item.dataset.id; renderSidebar(); render(); };
    });
    const selected = (state.images||[]).find(i => i.id === selectedImageId);
    if(selected){
      document.querySelectorAll(".imgmode-row button").forEach(b => {
        b.onclick = () => {
          selected.mode = b.dataset.mode;
          if(selected.mode === "inline" && !selected.anchorId && state.content.blocks[0]) selected.anchorId = state.content.blocks[0].id;
          renderSidebar(); reflowPageBreaks();
        };
      });
      const anchorSel = el("imgAnchor");
      if(anchorSel) anchorSel.onchange = e => { selected.anchorId = e.target.value; reflowPageBreaks(); };
      const floatGroup = document.getElementById("imgFloat");
      if(floatGroup) floatGroup.querySelectorAll("button").forEach(b => {
        b.onclick = () => { selected.float = b.dataset.v; renderSidebar(); reflowPageBreaks(); };
      });
      const widthSlider = el("imgWidth");
      if(widthSlider) widthSlider.oninput = e => {
        selected.w = +e.target.value;
        widthSlider.nextElementSibling.textContent = selected.w + "px";
        reflowPageBreaks();
      };
      const delBtn = el("imgDelete");
      if(delBtn) delBtn.onclick = () => {
        state.images = state.images.filter(i => i.id !== selected.id);
        selectedImageId = null;
        renderSidebar(); reflowPageBreaks();
      };
      const heroCheck = el("imgUseAsHero");
      if(heroCheck) heroCheck.onchange = e => {
        state.design.heroImg = e.target.checked ? selected.src : "";
        renderSidebar(); render(); markDirty();
      };
    }
  }

  if(currentTab === "export"){
    el("btnPrint").onclick = () => {
      document.title = state.content.title || "Pattern";
      window.print();
    };
    el("btnExportPdfServer").onclick = async () => {
      const btn = el("btnExportPdfServer");
      const origLabel = btn.textContent;
      btn.textContent = "Rendering…"; btn.disabled = true;
      try{
        const canvasHtml = document.getElementById("canvas").outerHTML;
        const cssHref = document.querySelector('link[href*="app.css"]').href;
        const cssText = await (await fetch(cssHref)).text();
        // Reuse the exact same print CSS the live on-screen guides and the
        // native Print button use (updatePagePrintCss) — one source of truth
        // for pagination/bleed logic instead of two copies that can drift.
        // It's wrapped in `@media print {...}` so it doesn't affect the
        // live on-screen editor view, but that wrapper measurably breaks
        // WeasyPrint's percentage-height resolution for the cover (reduces
        // fill from 100% to ~94.5%, verified by testing with/without it) —
        // and WeasyPrint's media type is already 'print' by default, so the
        // wrapper is redundant for export. Strip it: @media print { X } -> X
        let printCss = document.getElementById("pagePrintStyle").textContent;
        printCss = printCss.replace(/@media\s+print\s*\{/, "").replace(/\}\s*$/, "");
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
          <style>${cssText}</style>
          <style>${printCss}</style>
          <style>body{margin:0;} .canvas{box-shadow:none !important;margin:0 auto !important;}</style>
          </head><body>${canvasHtml}</body></html>`;
        const resp = await fetch("/export-pdf", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ html, base_url: location.href })
        });
        if(!resp.ok){ throw new Error(await resp.text()); }
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = filename("pdf"); a.click();
        URL.revokeObjectURL(url);
      } catch(err){
        alert("PDF export failed: " + err.message);
      } finally {
        btn.textContent = origLabel; btn.disabled = false;
      }
    };
    el("btnExportJson").onclick = () => downloadFile(JSON.stringify(state, null, 2), filename("json"), "application/json");
    el("btnImportJson").onclick = () => document.getElementById("fileImport").click();
    el("btnReset").onclick = () => {
      if(!confirm("Reset to the default sample? This clears your current edits.")) return;
      state = structuredClone(PRESETS.twisted); ensureDefaults();
      renderSidebar(); render(); markDirty();
    };
  }

  function upd(key, val){ d[key] = val; applyDesign(); markDirty(); }
}

function setSeg(groupId, value, onChange, isStyleGrid){
  const sel = isStyleGrid ? ".style-opt" : "button";
  document.querySelectorAll(`#${groupId} ${sel}`).forEach(b => {
    b.classList.toggle("active", b.dataset.v === value);
    b.onclick = () => {
      document.querySelectorAll(`#${groupId} ${sel}`).forEach(x => x.classList.remove("active"));
      b.classList.add("active");
      onChange(b.dataset.v);
      render();
    };
  });
}

function filename(ext){ return (state.content.title||"pattern").replace(/\s+/g,"_") + "." + ext; }

/* =========================================================
   DESIGN APPLICATION (live style updates without full re-render)
   ========================================================= */
function applyDesign(){
  const d = state.design;
  const hero = document.getElementById("heroBlock");
  const title = document.getElementById("titleEl");
  const byline = document.getElementById("bylineEl");
  const canvas = document.getElementById("canvas");
  if(!hero || !canvas) return;

  title.style.fontFamily = d.titleFont;
  title.style.color = d.titleColor;
  title.style.fontSize = d.titleSize + "px";
  title.style.fontWeight = d.titleWeight;
  title.style.letterSpacing = d.titleSpacing + "px";
  title.style.textTransform = d.titleCase;

  byline.style.color = d.heroText;
  byline.style.fontFamily = d.bodyFont;

  hero.style.textAlign = d.titleAlign;
  hero.className = "hero pad-" + d.heroPad + " pattern-" + d.heroPattern + (d.heroMode === "cover" ? " hero-cover" : "");
  hero.style.background = d.heroBgMode === "none"
    ? "transparent"
    : (d.heroImg
      ? `linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.25)), url('${d.heroImg}') center/cover no-repeat`
      : d.heroBg);

  canvas.style.setProperty("--accent", d.accentColor);
  canvas.style.background = d.pageBg;
  canvas.style.fontFamily = d.bodyFont;
  const size = PAGE_SIZES[d.pageSize] || PAGE_SIZES.letter;
  const printablePx = Math.round((size.w - PAGE_MARGIN_IN * 2) * DPI);
  canvas.style.width = printablePx + "px";
  canvas.style.setProperty("--content-col", Math.min(d.contentWidth, printablePx - 60) + "px");

  // Full cover page: size it to exactly one printable page (same margins as
  // every other page) so it reliably fills page 1 without any special-cased
  // print CSS — far more robust than trying to bleed past the page margin,
  // which caused Chrome's print engine to intermittently ignore the forced
  // page break that separates the cover from the pattern content.
  if(d.heroMode === "cover"){
    const printableHeightPx = Math.round((size.h - PAGE_MARGIN_IN * 2) * DPI);
    hero.style.minHeight = printableHeightPx + "px";
  } else {
    hero.style.minHeight = "";
  }

  const infoWrap = document.getElementById("infoWrap");
  if(infoWrap){ infoWrap.className = "info-wrap style-" + d.boxStyle; infoWrap.style.background = d.infoCardBg; }


  document.querySelectorAll(".content-block").forEach(b => {
    b.className = b.className.replace(/\bstyle-\S+/g, "").trim() + " style-" + d.sectionStyle;
    const transparentStyles = ["card","tint","soft","ribbontab"];
    b.style.background = transparentStyles.includes(d.sectionStyle) ? "transparent" : d.sectionBg;
  });

  const footer = document.querySelector(".footer");
  if(footer) footer.style.background = d.footerBg;

  updatePagePrintCss();
  updateGuides();
}

function updatePagePrintCss(){
  let tag = document.getElementById("pagePrintStyle");
  if(!tag){
    tag = document.createElement("style");
    tag.id = "pagePrintStyle";
    document.head.appendChild(tag);
  }
  const sizeNameMap = { letter: "letter", a4: "A4", legal: "legal" };
  const cssName = sizeNameMap[state.design.pageSize] || "letter";
  const size = PAGE_SIZES[state.design.pageSize] || PAGE_SIZES.letter;
  const m = PAGE_MARGIN_IN;
  // Uniform, standards-based approach (same for every page, not just the
  // cover): @page margin is ALWAYS 0, so there's no browser-reserved margin
  // for anything to get clipped by or fight against. All real spacing comes
  // from .canvas's own padding instead, which CSS re-applies at every page
  // break automatically (per the CSS Fragmentation spec) — no special-casing
  // needed between page 1 and page 2+. A full cover page escapes that
  // padding via a plain negative margin on its wrapper, which is safe here
  // specifically because @page itself reserves nothing to clip it against
  // (this is what was fragile before: zeroing margin only on page 1 while
  // every other page kept it created exactly the inconsistency that caused
  // Chrome to intermittently drop the forced page-break).
  const isCover = state.design.heroMode === "cover";
  tag.textContent = `
    @page { size: ${cssName}; margin: 0; }
    @media print {
      body { margin: 0 !important; }
      /* @page margin is ALWAYS 0 (no browser-reserved margin anywhere), so
         there is NOTHING to clip the cover's bleed — it can reach every
         physical edge with zero compromise. Horizontal spacing comes from
         .canvas's own left/right padding (safe: horizontal padding is never
         affected by page fragmentation, only vertical is). Vertical spacing
         after the cover comes from a real spacer DIV in the actual document
         flow (not CSS page-margin machinery) — a literal, fixed-height
         element that physically pushes the rest of the content down,
         immune to every page-margin/fragmentation quirk since it isn't
         relying on any "repeat per page" mechanism at all. Two prior
         attempts broke things worse: @page margin:0 on page-1-only caused
         Chrome to intermittently drop the forced page break (inconsistent
         margin created the instability), and box-decoration-break:clone on
         .canvas made WeasyPrint silently truncate the whole document to a
         single page. */
      .canvas { padding: 0 ${m}in !important; box-sizing: border-box !important; width: ${size.w}in !important; }
      ${isCover ? `
      .cover-page-wrap { margin: 0 -${m}in !important; width: calc(100% + ${m*2}in) !important; height: ${size.h}in !important; break-after: page !important; }
      .cover-page-wrap .hero.hero-cover { min-height: 100% !important; height: 100% !important; }
      .page-margin-spacer { display: block !important; height: ${m}in !important; }
      ` : ""}
      /* Overview page: no forced min-height/break-before/break-after on the
         box itself (that combination reliably produced a mysterious extra
         blank page in WeasyPrint, even after matching the cover's exact
         full-page-height formula — tried and ruled out). Instead, reuse the
         already-proven zero-footprint break marker pattern (same mechanism
         as manually-inserted page breaks): a silent marker before it forces
         the overview onto its own fresh page, one after it forces whatever
         comes next onto the next page, and the overview box itself is left
         to size naturally to its own content — simpler and avoids the bug. */
      .page-break-silent { display: block !important; break-after: page !important; height: 0 !important; margin: 0 !important; padding: 0 !important; border: none !important; }
      /* WeasyPrint's CSS Grid support is incomplete for grid-template-columns:
         repeat(auto-fit, minmax(...)) — the info boxes collapse to a single
         column there even though Chrome renders the intended multi-column
         layout fine. Flexbox achieves the same "wrap into rows" effect with
         much broader engine support, so use it for print/export universally
         (verified: renders identically to the grid version in Chrome). */
      .info-wrap.style-flat, .info-wrap.style-card, .info-wrap.style-outline,
      .info-wrap.style-colorful, .info-wrap.style-dashed {
        display: flex !important; flex-wrap: wrap !important;
      }
      .info-wrap.style-flat .info-item, .info-wrap.style-card .info-item,
      .info-wrap.style-outline .info-item, .info-wrap.style-colorful .info-item,
      .info-wrap.style-dashed .info-item {
        flex: 1 1 220px !important;
      }
      .overview-card { break-inside: avoid !important; }
    }
  `;
}

/* =========================================================
   RENDER (full structural rebuild)
   ========================================================= */
function render(){
  const c = state.content;
  const canvas = document.getElementById("canvas");
  const isCover = state.design.heroMode === "cover";

  const coverPhotosHtml = isCover ? `
    <div class="cover-photos-wrap">
      <div class="gallery-dropzone cover-add-photo" data-cover="1">+ Add photo (drag it anywhere once added)</div>
    </div>` : "";

  const heroInner = `<div class="hero ${isCover ? "hero-cover" : ""}" id="heroBlock">
    <h1 id="titleEl" contenteditable="true" data-bind="content.title">${escapeHtml(c.title)}</h1>
    <p class="byline" id="bylineEl" contenteditable="true" data-bind="content.byline">${escapeHtml(c.byline)}</p>
    ${coverPhotosHtml}
  </div>`;

  // In "full cover page" mode, the element that forces the page break AND the
  // element that needs to be sized to the full page are one and the same
  // (this wrapper) — not two separate elements. Chrome's print fragmentation
  // engine was found to silently truncate a min-height box's actual rendered
  // height whenever a *separate* forced-break marker immediately follows it;
  // consolidating both responsibilities onto one element avoids that.
  let html = isCover
    ? `<div class="cover-page-wrap" id="coverPageWrap">${heroInner}</div><div class="page-margin-spacer" aria-hidden="true"></div>`
    : heroInner;

  if(state.design.overviewMode === "full"){
    html += `<div class="page-break-silent" aria-hidden="true"></div><div class="overview-page-wrap" id="overviewPageWrap">
      <h1 class="overview-title style-${state.design.overviewTitleStyle}">Overview</h1>
      <div class="overview-grid">
        ${c.info.map((item, i) => `
        <div class="overview-card" data-idx="${i}">
          <button class="rm" data-action="rm-info" data-idx="${i}">✕</button>
          <label class="overview-card-label" contenteditable="true" data-bind="content.info.${i}.label">${escapeHtml(item.label)}</label>
          <div class="overview-card-value" contenteditable="true" data-bind="content.info.${i}.value">${escapeHtml(item.value)}</div>
        </div>`).join("")}
      </div>
      <div class="add-info-row"><button class="btn" id="addInfoBtn">+ Add info field</button></div>
    </div><div class="page-break-silent" id="overviewAfterMarker" aria-hidden="true"></div>`;
  } else {
    html += `<div class="info-wrap" id="infoWrap">`;
    c.info.forEach((item, i) => {
      html += `<div class="info-item" data-idx="${i}">
        <button class="rm" data-action="rm-info" data-idx="${i}">✕</button>
        <label contenteditable="true" data-bind="content.info.${i}.label">${escapeHtml(item.label)}</label>
        <div class="val" contenteditable="true" data-bind="content.info.${i}.value">${escapeHtml(item.value)}</div>
      </div>`;
    });
    html += `</div><div class="add-info-row"><button class="btn" id="addInfoBtn">+ Add info field</button></div>`;
  }

  c.blocks.forEach((blk, i) => {
    if(blk.type === "pagebreak"){
      html += `<div class="pagebreak-marker" data-idx="${i}">
        <span>Page Break</span>
        <button class="rm-break" data-action="rm-block" data-idx="${i}">✕</button>
      </div>`;
      return;
    }
    const tag = blk.type === "section" ? "pattern-section content-block" : "content-block";
    const isCollapsed = collapsedBlocks.has(i);
    const collapseBtn = `<button data-action="blk-collapse" data-idx="${i}" title="${isCollapsed ? 'Expand' : 'Collapse'}" class="collapse-btn">${isCollapsed ? '▸' : '▾'}</button>`;
    if(blk.type === "gallery"){
      html += `<div class="${tag} gallery-block${isCollapsed ? ' collapsed' : ''}" data-idx="${i}">
        <span class="block-tag type-gallery" data-action="blk-collapse" data-idx="${i}">Photo Block</span>
        <div class="block-controls">
          ${collapseBtn}
          <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
          <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
          <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
        </div>
        <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
        <div class="block-inner">
          <div class="gallery-grid" data-gallery-idx="${i}">
            ${(blk.images||[]).map((gi, gidx) => `
              <div class="gallery-thumb" data-gidx="${gidx}">
                <img src="${gi.src}">
                <button class="gallery-rm" data-blk="${i}" data-gidx="${gidx}" title="Remove">✕</button>
              </div>`).join("")}
            <div class="gallery-dropzone" data-blk="${i}">+ Add photos</div>
          </div>
        </div>
      </div>`;
      return;
    }
    if(blk.type === "chart"){
      html += `<div class="${tag} chart-block${isCollapsed ? ' collapsed' : ''}" data-idx="${i}">
        <span class="block-tag type-chart" data-action="blk-collapse" data-idx="${i}">Chart</span>
        <div class="block-controls">
          ${collapseBtn}
          <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
          <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
          <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
        </div>
        <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
        <div class="block-inner">
          ${blk.image ? `
            <div class="chart-image-wrap">
              <img src="${blk.image}">
              <button class="chart-replace" data-blk="${i}" title="Replace image">⟳ Replace</button>
              <button class="chart-remove" data-blk="${i}" title="Remove image">✕</button>
            </div>` : `<div class="gallery-dropzone chart-dropzone" data-chart="${i}">+ Upload chart image</div>`}
          <div class="chart-caption" contenteditable="true" data-bind="content.blocks.${i}.caption">${escapeHtml(blk.caption || "Chart caption / key…")}</div>
        </div>
      </div>`;
      return;
    }
    const inlineImgs = (state.images || []).filter(img => img.mode === "inline" && img.anchorId === blk.id);
    const inlineHtml = inlineImgs.map(img => `
      <div class="inline-img-wrap shape-${img.shape} float-${img.float}" data-id="${img.id}" style="width:${img.w}px;transform:rotate(${img.rotation||0}deg);">
        <div class="inline-img-toolbar">
          <button data-inline-act="rot90" data-id="${img.id}" title="Rotate 90°">⟳90°</button>
          <button data-inline-act="rmbg" data-id="${img.id}" title="Remove background (AI, local — first use downloads a one-time model)">✂️</button>
          <button data-inline-act="flip" data-id="${img.id}" title="Move to other side">⇄</button>
          <button data-inline-act="free" data-id="${img.id}" title="Pop out — drag it anywhere">🧷</button>
          <button data-inline-act="del" data-id="${img.id}" title="Delete">✕</button>
        </div>
        <img src="${img.src}">
        <div class="inline-resize-handle" data-id="${img.id}" title="Drag to resize — text reflows live"></div>
      </div>`).join("");
    html += `<div class="${tag}${isCollapsed ? ' collapsed' : ''}" data-idx="${i}">
      <span class="block-tag type-${blk.type}" data-action="blk-collapse" data-idx="${i}">${blk.type === "section" ? "Pattern Section" : "Text Block"}</span>
      <div class="block-controls">
        ${collapseBtn}
        <button data-action="blk-photo" data-idx="${i}" title="Add progress photo">🖼️</button>
        <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
        <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
        <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
      </div>
      <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
      <div class="block-inner">
        ${inlineHtml}
        <div class="body-text" contenteditable="true" data-bind="content.blocks.${i}.body">${escapeHtml(blk.body)}</div>
      </div>
    </div>`;
  });
  html += `<div class="add-block-row"><button class="btn" id="addBlockBtn">+ Add pattern section</button></div>`;

  html += `<div class="footer">
    <div class="thanks" contenteditable="true" data-bind="content.footer.thanks">${escapeHtml(c.footer.thanks)}</div>
    <div class="msg" contenteditable="true" data-bind="content.footer.msg">${escapeHtml(c.footer.msg)}</div>
    <div class="links" id="linksRow">
      ${c.footer.links.map((l,i)=>`<span contenteditable="true" data-bind="content.footer.links.${i}">${escapeHtml(l)}</span>`).join("")}
      <button id="addLinkBtn" style="border:none;background:none;color:#999;cursor:pointer;">+ link</button>
    </div>
    <div class="email" contenteditable="true" data-bind="content.footer.email">${c.footer.email ? "✉ " + escapeHtml(c.footer.email) : "✉ (click to add contact email)"}</div>
  </div>`;

  canvas.innerHTML = html;
  applyDesign();
  wireContentEvents();
  renderImages();
}

function wireContentEvents(){
  document.querySelectorAll("[data-bind]").forEach(elm => {
    elm.addEventListener("input", () => {
      let text = elm.innerText.replace(/\n$/, "");
      if(elm.getAttribute("data-bind") === "content.footer.email"){
        text = text.replace(/^✉\s*/, "").replace(/\(click to add contact email\)/,"").trim();
      }
      setPath(state, elm.getAttribute("data-bind"), text);
      markDirty();
    });
    // re-measure page breaks once the user is done editing this field — not on every
    // keystroke (would fight the cursor), but whenever a paragraph's height may have changed.
    if(elm.getAttribute("data-bind").startsWith("content.blocks.")){
      elm.addEventListener("blur", () => reflowPageBreaks());
    }
  });

  const addInfoBtn = document.getElementById("addInfoBtn");
  if(addInfoBtn) addInfoBtn.onclick = () => { state.content.info.push({label:"New Field", value:"…"}); reflowPageBreaks(); };

  document.querySelectorAll('[data-action="rm-info"]').forEach(b => b.onclick = () => { state.content.info.splice(+b.dataset.idx,1); reflowPageBreaks(); });

  const addBlockBtn = document.getElementById("addBlockBtn");
  if(addBlockBtn) addBlockBtn.onclick = () => addBlock("section");

  document.querySelectorAll('[data-action="blk-rm"]').forEach(b => b.onclick = () => { state.content.blocks.splice(+b.dataset.idx,1); reflowPageBreaks(); });
  document.querySelectorAll('[data-action="rm-block"]').forEach(b => b.onclick = () => { state.content.blocks.splice(+b.dataset.idx,1); reflowPageBreaks(); });
  document.querySelectorAll('[data-action="blk-photo"]').forEach(b => {
    b.onclick = () => {
      const blkIdx = +b.dataset.idx;
      const blk = state.content.blocks[blkIdx];
      if(!blk) return;
      const input = document.createElement("input");
      input.type = "file"; input.accept = "image/*";
      input.onchange = () => {
        const file = input.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          if(!state.images) state.images = [];
          state.images.push({
            id: mkId(), src: reader.result, caption:"", mode:"inline",
            anchorId: blk.id, float:"right", w: 180, rotation: 0, shape:"rounded",
            z: state.images.length + 1
          });
          reflowPageBreaks();
        };
        reader.readAsDataURL(file);
      };
      input.click();
    };
  });
  document.querySelectorAll('[data-action="blk-up"]').forEach(b => b.onclick = () => moveBlock(+b.dataset.idx, -1));
  document.querySelectorAll('[data-action="blk-down"]').forEach(b => b.onclick = () => moveBlock(+b.dataset.idx, 1));
  document.querySelectorAll('[data-action="blk-collapse"]').forEach(b => b.onclick = () => {
    const idx = +b.dataset.idx;
    if(collapsedBlocks.has(idx)) collapsedBlocks.delete(idx); else collapsedBlocks.add(idx);
    render(); reflowPageBreaks();
  });

  const addLinkBtn = document.getElementById("addLinkBtn");
  if(addLinkBtn) addLinkBtn.onclick = () => { state.content.footer.links.push("New Link"); render(); markDirty(); };

  // gallery (photo block) wiring
  function addFilesToGallery(blkIdx, files){
    const blk = state.content.blocks[blkIdx];
    if(!blk || blk.type !== "gallery") return;
    let pending = files.length;
    [...files].forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        blk.images.push({id: mkId(), src: reader.result});
        pending--;
        if(pending === 0) reflowPageBreaks();
      };
      reader.readAsDataURL(file);
    });
  }
  function addFilesToCover(files){
    [...files].forEach((file, i) => {
      const reader = new FileReader();
      reader.onload = () => {
        // Preload+decode the actual image data before the first paint —
        // without this, the overlay box can render one frame before the
        // <img> has finished decoding, which can visually look like the
        // photo is clipped/misplaced until something (e.g. the shape-cycle
        // button) forces a fresh re-render. Waiting for decode() removes
        // that race entirely so the very first paint is already correct.
        const preload = new Image();
        preload.onload = () => {
          if(!state.images) state.images = [];
          state.images.push({
            id: mkId(), src: reader.result, caption:"", mode:"overlay",
            x: 80 + i*30, y: 160 + i*30, w: 180, rotation: Math.round(Math.random()*10-5),
            shape:"polaroid", z: state.images.length + 1
          });
          render(); markDirty();
        };
        preload.onerror = () => {
          // Fall back to the old behavior rather than silently dropping
          // the upload if decode somehow fails.
          if(!state.images) state.images = [];
          state.images.push({
            id: mkId(), src: reader.result, caption:"", mode:"overlay",
            x: 80 + i*30, y: 160 + i*30, w: 180, rotation: Math.round(Math.random()*10-5),
            shape:"polaroid", z: state.images.length + 1
          });
          render(); markDirty();
        };
        preload.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function setChartImage(blkIdx, file){
    const blk = state.content.blocks[blkIdx];
    if(!blk || blk.type !== "chart" || !file) return;
    const reader = new FileReader();
    reader.onload = () => { blk.image = reader.result; reflowPageBreaks(); };
    reader.readAsDataURL(file);
  }
  document.querySelectorAll(".gallery-dropzone:not(.chart-dropzone)").forEach(zone => {
    const isCover = zone.dataset.cover === "1";
    const blkIdx = +zone.dataset.blk;
    zone.onclick = () => {
      const input = document.createElement("input");
      input.type = "file"; input.accept = "image/*"; input.multiple = true;
      input.onchange = () => isCover ? addFilesToCover(input.files) : addFilesToGallery(blkIdx, input.files);
      input.click();
    };
    zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("dragover"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
    zone.addEventListener("drop", e => {
      e.preventDefault(); zone.classList.remove("dragover");
      if(e.dataTransfer.files.length){
        isCover ? addFilesToCover(e.dataTransfer.files) : addFilesToGallery(blkIdx, e.dataTransfer.files);
      }
    });
  });
  document.querySelectorAll(".chart-dropzone, .chart-replace").forEach(el => {
    const blkIdx = +el.dataset.chart || +el.dataset.blk;
    el.onclick = () => {
      const input = document.createElement("input");
      input.type = "file"; input.accept = "image/*";
      input.onchange = () => setChartImage(blkIdx, input.files[0]);
      input.click();
    };
  });
  document.querySelectorAll(".chart-remove").forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.blk];
      if(blk) blk.image = null;
      reflowPageBreaks();
    };
  });
  document.querySelectorAll(".gallery-rm").forEach(b => {
    b.onclick = () => {
      if(b.dataset.cover === "1"){
        state.content.coverPhotos.splice(+b.dataset.gidx, 1);
        render(); markDirty();
      } else {
        const blk = state.content.blocks[+b.dataset.blk];
        if(blk) blk.images.splice(+b.dataset.gidx, 1);
        reflowPageBreaks();
      }
    };
  });

  // inline (text-wrapping) image resize handle — dragging it live-reflows the
  // surrounding paragraph text since it's just changing the float width.
  document.querySelectorAll(".inline-resize-handle").forEach(handle => {
    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const img = (state.images || []).find(im => im.id === handle.dataset.id);
      const wrap = handle.closest(".inline-img-wrap");
      if(!img || !wrap) return;
      const startX = e.clientX;
      const origW = img.w;
      const sign = img.float === "left" ? 1 : -1; // dragging toward the text should grow the image
      handle.setPointerCapture(e.pointerId);
      function onMove(ev){
        img.w = Math.max(80, Math.min(500, origW + sign * (ev.clientX - startX)));
        wrap.style.width = img.w + "px";
      }
      function onUp(){
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onUp);
        markDirty();
      }
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
      handle.addEventListener("pointercancel", onUp);
    });
  });

  // inline image toolbar: flip side / pop back to free-floating / delete —
  // inline images previously had ONLY the resize handle and no way to move
  // or remove them at all once placed.
  document.querySelectorAll('[data-inline-act]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const img = (state.images || []).find(im => im.id === btn.dataset.id);
      if(!img) return;
      if(btn.dataset.inlineAct === "flip"){
        img.float = img.float === "left" ? "right" : "left";
        render(); markDirty();
      } else if(btn.dataset.inlineAct === "free"){
        // Pop it out of the text flow into a free-floating overlay image,
        // positioned roughly where it was reading on the page, so it can
        // be dragged anywhere (including right back onto text to re-wrap).
        const wrap = btn.closest(".inline-img-wrap");
        const canvasEl = document.getElementById("canvas");
        if(wrap && canvasEl){
          const wr = wrap.getBoundingClientRect(), cr = canvasEl.getBoundingClientRect();
          img.x = wr.left - cr.left;
          img.y = wr.top - cr.top;
        } else {
          img.x = 80; img.y = 80;
        }
        img.mode = "overlay";
        delete img.anchorId;
        delete img.float;
        render(); markDirty();
      } else if(btn.dataset.inlineAct === "del"){
        state.images = state.images.filter(i => i.id !== img.id);
        render(); markDirty();
      }
    };
  });
}

function addBlock(type){
  const blk = type === "pagebreak" ? {id:mkId(), type:"pagebreak"}
    : type === "gallery" ? {id:mkId(), type:"gallery", heading:"Photos", images:[]}
    : type === "chart" ? {id:mkId(), type:"chart", heading:"Chart", image:null, caption:""}
    : {id:mkId(), type, heading: type==="section" ? "New Section" : "New Text Block", body: "…"};
  state.content.blocks.push(blk);
  render(); markDirty();
  reflowPageBreaks();
}

function moveBlock(idx, dir){
  const arr = state.content.blocks;
  const j = idx + dir;
  if(j<0 || j>=arr.length) return;
  [arr[idx], arr[j]] = [arr[j], arr[idx]];
  render(); markDirty();
  reflowPageBreaks();
}

/* =========================================================
   PAGE-BREAK SIMULATION
   A proper pass that walks blocks in order, resetting the logical page
   whenever it hits a pagebreak marker (manual or auto), so guides and
   auto-inserted breaks stay correct even after breaks already exist —
   not a naive uniform division of total scroll height.
   ========================================================= */
function simulatePageBreaks(){
  const canvas = document.getElementById("canvas");
  if(!canvas) return null;
  const canvasTop = canvas.getBoundingClientRect().top;
  const size = PAGE_SIZES[state.design.pageSize] || PAGE_SIZES.letter;
  const pageHeightPx = Math.round((size.h - PAGE_MARGIN_IN * 2) * DPI);
  const THRESHOLD = 150; // px needed for a heading + first line to not look orphaned

  const elements = [];
  const coverWrap = document.getElementById("coverPageWrap");
  const hero = document.getElementById("heroBlock");
  if(coverWrap){
    // the whole wrapper is a single forced-break unit for full cover-page mode
    const r = coverWrap.getBoundingClientRect();
    elements.push({kind:"break", top:r.top-canvasTop});
  } else if(hero){
    const r = hero.getBoundingClientRect(); elements.push({kind:"fixed", top:r.top-canvasTop});
  }
  const infoWrap = document.getElementById("infoWrap");
  if(infoWrap){ const r = infoWrap.getBoundingClientRect(); elements.push({kind:"fixed", top:r.top-canvasTop}); }
  const overviewWrap = document.getElementById("overviewPageWrap");
  if(overviewWrap){
    // Unlike the cover (or a zero-height pagebreak-marker), this box has
    // REAL, non-trivial height of its own — using its TOP as the new
    // pageStart (like every other "break" kind element here) was wrong:
    // it made simulatePageBreaks() think page content started where the
    // overview ITSELF started, so everything after it looked like it had
    // already overflowed the page by the overview's whole height, which
    // falsely triggered an auto-break for the very next block (negative
    // "remaining" always passes the "needs a break" check). Using its
    // BOTTOM (top + actual rendered height) is the correct "page starts
    // here" point for whatever comes after it.
    const r = overviewWrap.getBoundingClientRect();
    elements.push({kind:"break", top:(r.top + r.height)-canvasTop});
  }

  state.content.blocks.forEach((b, i) => {
    const el = canvas.querySelector(b.type === "pagebreak" ? `.pagebreak-marker[data-idx="${i}"]` : `.content-block[data-idx="${i}"]`);
    if(!el) return;
    const r = el.getBoundingClientRect();
    elements.push({kind: b.type === "pagebreak" ? "break" : "block", blockIndex:i, top:r.top-canvasTop});
  });

  let pageStart = 0;
  const breakLines = [];
  const needsAutoBreakBefore = [];

  elements.forEach(el => {
    if(el.kind === "break"){
      pageStart = el.top;
      breakLines.push(pageStart);
      return;
    }
    const posInPage = el.top - pageStart;
    const remaining = pageHeightPx - posInPage;
    if(el.kind === "block" && posInPage > 0 && remaining < THRESHOLD){
      needsAutoBreakBefore.push(el.blockIndex);
      pageStart = el.top;
      breakLines.push(pageStart);
    }
  });

  return { pageHeightPx, breakLines, needsAutoBreakBefore, totalHeight: canvas.scrollHeight };
}

// Strips previously auto-inserted breaks, re-measures, and re-inserts breaks
// wherever a block would otherwise land too close to a page boundary.
function reflowPageBreaks(){
  state.content.blocks = state.content.blocks.filter(b => !(b.type === "pagebreak" && b.auto));
  render();

  const sim = simulatePageBreaks();
  if(sim && sim.needsAutoBreakBefore.length){
    sim.needsAutoBreakBefore.slice().reverse().forEach(idx => {
      const prev = state.content.blocks[idx - 1];
      if(prev && prev.type === "pagebreak") return; // already starts fresh
      state.content.blocks.splice(idx, 0, {id: mkId(), type: "pagebreak", auto: true});
    });
    render();
  }
  updateGuides();
  markDirty();
}

/* =========================================================
   PAGE-BREAK GUIDES
   ========================================================= */
function updateGuides(){
  const guides = document.getElementById("guides");
  const canvas = document.getElementById("canvas");
  if(!guides || !canvas) return;
  guides.innerHTML = "";
  fitCanvasToViewport();
  if(!state.design.showGuides) return;

  const sim = simulatePageBreaks();
  if(!sim) return;
  guides.style.height = sim.totalHeight + "px";

  sim.breakLines.forEach((y, i) => {
    if(y <= 0) return;
    const line = document.createElement("div");
    line.className = "guide-line";
    line.style.top = y + "px";
    const label = document.createElement("div");
    label.className = "guide-label";
    label.style.top = y + "px";
    label.textContent = "Page " + (i + 2);
    guides.appendChild(line);
    guides.appendChild(label);
  });
}

// Scales the whole canvas stage down (CSS transform) to fit narrow viewports
// (phones especially) — the canvas is always a fixed real-paper pixel width,
// so on a phone it would otherwise overflow off both edges with no way to see
// the full page width without manually scrolling/zooming.
function fitCanvasToViewport(){
  const wrap = document.querySelector(".canvas-wrap");
  const scaleWrap = document.getElementById("canvasScaleWrap");
  const stage = document.getElementById("canvasStage");
  if(!wrap || !scaleWrap || !stage) return;
  // reset any previously-applied sizing so measurements reflect the true unscaled size
  stage.style.transform = "none";
  scaleWrap.style.width = "";
  scaleWrap.style.height = "";
  const availW = wrap.clientWidth - 24; // small breathing margin
  const naturalW = stage.offsetWidth;
  const naturalH = stage.offsetHeight;
  if(!naturalW) return;
  const scale = Math.min(1, availW / naturalW);
  stage.style.transform = scale < 1 ? `scale(${scale})` : "none";
  if(scale < 1){
    scaleWrap.style.width = Math.round(naturalW * scale) + "px";
    scaleWrap.style.height = Math.round(naturalH * scale) + "px";
  }
}

/* =========================================================
   IMAGES — free-floating upload / drag / resize / rotate
   ========================================================= */
document.getElementById("imageUpload").addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  let pending = files.length;
  files.forEach((file, i) => {
    const reader = new FileReader();
    reader.onload = () => {
      // Default to overlay (free-floating, immediately visible wherever
      // dropped) rather than inline anchored to blocks[0] — that old
      // default silently attached new uploads to whatever the FIRST
      // content block in the whole document happened to be, which is
      // invisible if you're looking at the cover page or anywhere else.
      // Overlay is always visible the instant it's added; the user can
      // still switch an image to Inline (wraps text) from the sidebar,
      // or just drag it onto a text block to get the same effect (see
      // maybeSnapToInline in startDrag).
      state.images.push({
        id: mkId(), src: reader.result, caption: "", mode: "overlay",
        x: 60 + i*20, y: 60 + i*20, w: 220, rotation: 0, shape: "rounded", z: (state.images.length+1)
      });
      pending--;
      if(pending === 0){ render(); markDirty(); }
    };
    reader.readAsDataURL(file);
  });
  e.target.value = "";
});

function renderImages(){
  const layer = document.getElementById("imglayer");
  if(!layer) return;
  layer.innerHTML = "";
  (state.images || []).filter(img => img.mode !== "inline").forEach(img => {
    const wrap = document.createElement("div");
    wrap.className = "float-img shape-" + img.shape + (img.id === selectedImageId ? " selected" : "");
    wrap.style.left = img.x + "px";
    wrap.style.top = img.y + "px";
    wrap.style.width = img.w + "px";
    wrap.style.height = (img.type === "sticker" || img.shape === "circle" ? img.w : img.w * 0.75) + "px";
    wrap.style.transform = `rotate(${img.rotation}deg)`;
    wrap.style.zIndex = img.z || 1;
    wrap.dataset.id = img.id;

    const imgbar = document.createElement("div");
    imgbar.className = "imgbar";
    imgbar.innerHTML = `
      ${img.type === "sticker" ? "" : '<button data-act="shape" title="Cycle shape">⬚</button>'}
      <button data-act="rot-ccw" title="Rotate left 15°">↺</button>
      <button data-act="rot-cw" title="Rotate right 15°">↻</button>
      <button data-act="rot-90" title="Rotate 90°">⟳90°</button>
      <button data-act="rot-reset" title="Straighten (reset to 0°)">⟲0°</button>
      ${img.type === "sticker" ? "" : `<button data-act="rmbg" title="Remove background (AI, local — first use downloads a one-time model)">✂️</button>`}
      <button data-act="front" title="Bring to front">⬆</button>
      <button data-act="del" title="Delete">✕</button>
    `;
    wrap.appendChild(imgbar);

    const im = document.createElement(img.type === "sticker" ? "div" : "img");
    if(img.type === "sticker"){
      im.className = "sticker-emoji";
      im.textContent = img.emoji;
      im.style.fontSize = Math.round(img.w * 0.78) + "px";
    } else {
      im.src = img.src;
    }
    wrap.appendChild(im);

    const handle = document.createElement("div");
    handle.className = "handle";
    wrap.appendChild(handle);

    layer.appendChild(wrap);

    // select
    wrap.addEventListener("pointerdown", (e) => {
      if(e.target === handle || e.target.closest(".imgbar")) return;
      selectedImageId = img.id;
      document.querySelectorAll(".float-img").forEach(f => f.classList.remove("selected"));
      wrap.classList.add("selected");
      startDrag(e, img, wrap);
    });

    handle.addEventListener("pointerdown", (e) => { e.stopPropagation(); startResize(e, img, wrap); });

    const shapeBtn = imgbar.querySelector('[data-act="shape"]');
    if(shapeBtn) shapeBtn.onclick = () => {
      const shapes = ["rounded","circle","square","polaroid"];
      img.shape = shapes[(shapes.indexOf(img.shape)+1) % shapes.length];
      renderImages(); markDirty();
    };
    imgbar.querySelector('[data-act="front"]').onclick = () => {
      const maxZ = Math.max(0, ...state.images.map(i=>i.z||1));
      img.z = maxZ + 1; renderImages(); markDirty();
    };
    imgbar.querySelector('[data-act="del"]').onclick = () => {
      state.images = state.images.filter(i => i.id !== img.id);
      selectedImageId = null;
      renderImages(); renderSidebar(); markDirty();
    };
    imgbar.querySelector('[data-act="rot-ccw"]').onclick = () => {
      img.rotation = ((img.rotation - 15 + 180) % 360 + 360) % 360 - 180;
      wrap.style.transform = `rotate(${img.rotation}deg)`;
      markDirty();
    };
    imgbar.querySelector('[data-act="rot-cw"]').onclick = () => {
      img.rotation = ((img.rotation + 15 + 180) % 360 + 360) % 360 - 180;
      wrap.style.transform = `rotate(${img.rotation}deg)`;
      markDirty();
    };
    imgbar.querySelector('[data-act="rot-reset"]').onclick = () => {
      img.rotation = 0;
      wrap.style.transform = `rotate(0deg)`;
      markDirty();
    };
    imgbar.querySelector('[data-act="rot-90"]').onclick = () => {
      img.rotation = ((img.rotation + 90 + 180) % 360 + 360) % 360 - 180;
      wrap.style.transform = `rotate(${img.rotation}deg)`;
      markDirty();
    };
    const rmbgBtn = imgbar.querySelector('[data-act="rmbg"]');
    if(rmbgBtn) rmbgBtn.onclick = () => removeImageBackground(img.id, rmbgBtn);
  });
}

function startDrag(e, img, wrap){
  e.preventDefault();
  const startX = e.clientX, startY = e.clientY;
  const origX = img.x, origY = img.y;
  wrap.setPointerCapture(e.pointerId);
  function onMove(ev){
    img.x = origX + (ev.clientX - startX);
    img.y = origY + (ev.clientY - startY);
    wrap.style.left = img.x + "px";
    wrap.style.top = img.y + "px";
  }
  function onUp(){
    wrap.removeEventListener("pointermove", onMove);
    wrap.removeEventListener("pointerup", onUp);
    wrap.removeEventListener("pointercancel", onUp);
    maybeSnapToInline(img, wrap);
    markDirty();
  }
  wrap.addEventListener("pointermove", onMove);
  wrap.addEventListener("pointerup", onUp);
  wrap.addEventListener("pointercancel", onUp);
}

// Word-style "text wraps around the photo": if you drag a free-floating
// overlay image so its center lands on top of a content block (a section
// or text block — never the cover hero, which has no text to wrap), it
// auto-converts to inline+float mode anchored to that block. That's the
// existing, already-working CSS-float text-wrap mechanism (used by the
// "Inline" toggle in the sidebar) — this just makes dragging-onto-text
// trigger it automatically instead of requiring a manual mode switch.
// Dropping anywhere else (the cover page, margins, empty space) leaves
// the image as a plain free-floating overlay, unchanged.
function maybeSnapToInline(img, wrap){
  if(img.mode === "inline" || img.type === "sticker") return;
  const r = wrap.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  const blocks = document.querySelectorAll(".content-block");
  for(const blockEl of blocks){
    const br = blockEl.getBoundingClientRect();
    if(cx >= br.left && cx <= br.right && cy >= br.top && cy <= br.bottom){
      const idx = +blockEl.dataset.idx;
      const blk = state.content.blocks[idx];
      if(!blk) return;
      img.mode = "inline";
      img.anchorId = blk.id;
      img.float = (cx - br.left) < br.width/2 ? "left" : "right";
      render(); markDirty();
      return;
    }
  }
}

function startResize(e, img, wrap){
  e.preventDefault();
  const startX = e.clientX;
  const origW = img.w;
  wrap.setPointerCapture(e.pointerId);
  function onMove(ev){
    img.w = Math.max(40, origW + (ev.clientX - startX));
    wrap.style.width = img.w + "px";
    wrap.style.height = (img.type === "sticker" || img.shape === "circle" ? img.w : img.w * 0.75) + "px";
    const emojiEl = wrap.querySelector(".sticker-emoji");
    if(emojiEl) emojiEl.style.fontSize = Math.round(img.w * 0.78) + "px";
  }
  function onUp(){
    wrap.removeEventListener("pointermove", onMove);
    wrap.removeEventListener("pointerup", onUp);
    wrap.removeEventListener("pointercancel", onUp);
    markDirty();
  }
  wrap.addEventListener("pointermove", onMove);
  wrap.addEventListener("pointerup", onUp);
  wrap.addEventListener("pointercancel", onUp);
}

document.addEventListener("pointerdown", (e) => {
  if(!e.target.closest(".float-img")){
    selectedImageId = null;
    document.querySelectorAll(".float-img").forEach(f => f.classList.remove("selected"));
  }
});

/* =========================================================
   TOP BAR / GLOBAL ACTIONS
   ========================================================= */
document.getElementById("sampleSelect").onchange = (e) => {
  const key = e.target.value;
  if(!key) return;
  state = structuredClone(PRESETS[key]);
  ensureDefaults();
  selectedImageId = null;
  renderSidebar(); render(); markDirty();
  e.target.value = "";
};

document.getElementById("fileImport").onchange = (e) => {
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      state = JSON.parse(reader.result);
      ensureDefaults();
      renderSidebar(); render(); markDirty();
    }catch(err){ alert("Invalid JSON file."); }
  };
  reader.readAsText(file);
};

function downloadFile(content, filename, mime){
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

/* =========================================================
   GUIDE ME — step-by-step setup wizard
   ========================================================= */
const GUIDE_PALETTES = [
  {name:"Warm Terracotta", accentColor:"#a9644a", heroBg:"#6b4a3a", infoCardBg:"#faf4ef", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#f4ede4", sectionBg:"#fffaf5"},
  {name:"Sage & Cream",    accentColor:"#6b8f6b", heroBg:"#3f5a44", infoCardBg:"#f3f6ef", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#eef3ea", sectionBg:"#f9fcf7"},
  {name:"Dusty Rose",      accentColor:"#b8687f", heroBg:"#6b3a4a", infoCardBg:"#fbeff2", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#f8e9ec", sectionBg:"#fff8f9"},
  {name:"Navy & Mustard",  accentColor:"#c9a227", heroBg:"#243447", infoCardBg:"#f3f1e8", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#eeeadb", sectionBg:"#fdfcf6"},
  {name:"Charcoal Mono",   accentColor:"#555555", heroBg:"#1c1c22", infoCardBg:"#f2f2f4", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#e9e9ec", sectionBg:"#fafafb"},
  {name:"Lavender Soft",   accentColor:"#8d7bc9", heroBg:"#4a3f6b", infoCardBg:"#f2efff", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#ece6fb", sectionBg:"#faf8ff"},
  {name:"Ocean Teal",      accentColor:"#2e8b8b", heroBg:"#1d4e4e", infoCardBg:"#eaf6f6", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#e1f1f1", sectionBg:"#f6fcfc"},
  {name:"Autumn Rust",     accentColor:"#c1562c", heroBg:"#7a3418", infoCardBg:"#fdf0e6", pageBg:"#fffdfb", titleColor:"#ffffff", footerBg:"#f8e2d2", sectionBg:"#fffaf5"},
  {name:"Berry Plum",      accentColor:"#8e3f6b", heroBg:"#4a2040", infoCardBg:"#f7eaf2", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#f0dcea", sectionBg:"#fdf7fb"},
  {name:"Honey Gold",      accentColor:"#d1932f", heroBg:"#5a4120", infoCardBg:"#fdf5e5", pageBg:"#fffdf8", titleColor:"#ffffff", footerBg:"#f7e9c9", sectionBg:"#fffcf2"},
  {name:"Forest Moss",     accentColor:"#4f7942", heroBg:"#243318", infoCardBg:"#eef4e8", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#e2ecd8", sectionBg:"#f8fbf5"},
  {name:"Blush Pastel",    accentColor:"#e39aa0", heroBg:"#d97b84", infoCardBg:"#fff3f3", pageBg:"#fffbfb", titleColor:"#ffffff", footerBg:"#fbe3e4", sectionBg:"#fffafa"},
  {name:"Denim Blue",      accentColor:"#3d6b96", heroBg:"#1f3a57", infoCardBg:"#eaf1f8", pageBg:"#ffffff", titleColor:"#ffffff", footerBg:"#dde9f3", sectionBg:"#f7fafd"},
  {name:"Coral Pop",       accentColor:"#e0603f", heroBg:"#a73f29", infoCardBg:"#fdf0ea", pageBg:"#fffdfb", titleColor:"#ffffff", footerBg:"#f8dfd3", sectionBg:"#fffbf8"},
];

let guideState = {};
let guideStep = 0;
const GUIDE_STEPS = ["craft", "palette", "title", "byline", "info", "sections", "photo", "done"];

function openGuide(){
  guideState = {};
  guideStep = 0;
  document.getElementById("guideOverlay").style.display = "flex";
  renderGuideStep();
}
function closeGuide(){
  document.getElementById("guideOverlay").style.display = "none";
}
function guideNext(){
  if(guideStep < GUIDE_STEPS.length - 1){ guideStep++; renderGuideStep(); }
  else finishGuide();
}
function guideBack(){
  if(guideStep > 0){ guideStep--; renderGuideStep(); }
}
function finishGuide(){
  const d = state.design;
  if(guideState.craft) state.content.title = state.content.title || (guideState.craft === "crochet" ? "My Crochet Pattern" : "My Knit Pattern");
  if(guideState.palette){
    const p = GUIDE_PALETTES[guideState.palette];
    Object.assign(d, {accentColor:p.accentColor, heroBg:p.heroBg, infoCardBg:p.infoCardBg, pageBg:p.pageBg, titleColor:p.titleColor, footerBg:p.footerBg, sectionBg:p.sectionBg});
  }
  if(guideState.title) state.content.title = guideState.title;
  if(guideState.byline) state.content.byline = guideState.byline;
  if(guideState.heroImg) d.heroImg = guideState.heroImg;
  closeGuide();
  renderSidebar(); render(); reflowPageBreaks(); markDirty();
}
function renderGuideStep(){
  const box = document.getElementById("guideBox");
  const key = GUIDE_STEPS[guideStep];
  const total = GUIDE_STEPS.length - 1; // exclude "done" from progress count
  const dots = GUIDE_STEPS.slice(0, total).map((s,i) => {
    const cls = i < guideStep ? "done" : (i === guideStep ? "current" : "");
    return `<div class="dot ${cls}"></div>`;
  }).join("");

  let body = "";
  if(key === "craft"){
    body = `
      <div class="guide-step-label">Step 1 of ${total}</div>
      <h2 class="guide-question">Is this a knitting or crochet pattern?</h2>
      <div class="guide-options">
        <div class="guide-opt ${guideState.craft==='knit'?'selected':''}" data-set="craft" data-v="knit">🧶 Knitting</div>
        <div class="guide-opt ${guideState.craft==='crochet'?'selected':''}" data-set="craft" data-v="crochet">🪡 Crochet</div>
      </div>`;
  } else if(key === "palette"){
    const swatchRows = GUIDE_PALETTES.map((p,i) => `
      <div class="guide-palette ${guideState.palette===i?'selected':''}" data-set="palette" data-v="${i}">
        <div class="swatches"><span style="background:${p.heroBg}"></span><span style="background:${p.accentColor}"></span><span style="background:${p.infoCardBg}"></span><span style="background:${p.footerBg}"></span><span style="background:${p.sectionBg}"></span></div>
        <div class="pname">${p.name}</div>
      </div>`).join("");
    body = `
      <div class="guide-step-label">Step 2 of ${total}</div>
      <h2 class="guide-question">What's the color scheme?</h2>
      <div class="guide-palette-row">${swatchRows}</div>`;
  } else if(key === "title"){
    body = `
      <div class="guide-step-label">Step 3 of ${total}</div>
      <h2 class="guide-question">What is the title?</h2>
      <input class="guide-input" id="guideTitleInput" placeholder="e.g. Ridgeline Cable Beanie" value="${guideState.title||''}">`;
  } else if(key === "byline"){
    body = `
      <div class="guide-step-label">Step 4 of ${total}</div>
      <h2 class="guide-question">Who's the designer? (optional)</h2>
      <input class="guide-input" id="guideBylineInput" placeholder="e.g. by Jane Doe" value="${guideState.byline||''}">
      <div class="guide-skip" id="guideSkipByline">Skip this step</div>`;
  } else if(key === "info"){
    const rows = (state.content.info || []).map((item, i) => `
      <div class="guide-info-row">
        <input class="guide-input guide-input-label" data-info-label="${i}" placeholder="Label" value="${escapeHtml(item.label)}">
        <textarea class="guide-input guide-input-value" data-info-value="${i}" placeholder="e.g. One Size — fits 54–58 cm head circumference" rows="2">${escapeHtml(item.value)}</textarea>
      </div>`).join("");
    body = `
      <div class="guide-step-label">Step 5 of ${total}</div>
      <h2 class="guide-question">Fill in the pattern specs</h2>
      <p class="hint" style="margin-top:-6px;">Sizing, gauge, needles/hook, yarn — whatever applies to your pattern. These show up in the info boxes at the top of the page.</p>
      <div class="guide-info-list">${rows}</div>
      <div class="guide-add-row" id="guideAddInfo">+ Add another spec</div>`;
  } else if(key === "sections"){
    const sectionBlocks = (state.content.blocks || []).filter(b => b.type === "section" || b.type === "text");
    const rows = sectionBlocks.map(blk => {
      const idx = state.content.blocks.indexOf(blk);
      return `
      <div class="guide-section-row">
        <input class="guide-input guide-input-heading" data-sec-heading="${idx}" placeholder="Section heading" value="${escapeHtml(blk.heading)}">
        <textarea class="guide-input guide-input-body" data-sec-body="${idx}" placeholder="Instructions for this section…" rows="3">${escapeHtml(blk.body||"")}</textarea>
      </div>`;
    }).join("");
    body = `
      <div class="guide-step-label">Step 6 of ${total}</div>
      <h2 class="guide-question">Write your pattern sections</h2>
      <p class="hint" style="margin-top:-6px;">Materials, instructions, finishing, care — add as many as you need. You can always restructure these later in the Content tab.</p>
      <div class="guide-section-list">${rows || '<p class="hint">No sections yet — add your first one below.</p>'}</div>
      <div class="guide-add-row" id="guideAddSection">+ Add a section</div>`;
  } else if(key === "photo"){
    body = `
      <div class="guide-step-label">Step 7 of ${total}</div>
      <h2 class="guide-question">Upload a hero photo (optional)</h2>
      <div class="guide-upload" id="guidePhotoZone">
        ${guideState.heroImg ? `<img src="${guideState.heroImg}">` : "📷 Click to upload a banner photo"}
      </div>
      <div class="guide-skip" id="guideSkipPhoto">Skip this step</div>`;
  } else if(key === "done"){
    body = `
      <h2 class="guide-question">🎉 All set!</h2>
      <p class="hint" style="margin-bottom:20px;">Your pattern page is ready with your choices applied. You can fine-tune any of this later in the Style, Content, and Images tabs.</p>`;
  }

  box.innerHTML = `
    <div class="guide-progress">${key==='done' ? '' : dots}</div>
    ${body}
    <div class="guide-nav">
      <button class="btn" id="guideBackBtn" ${guideStep===0?'style="visibility:hidden;"':''}>← Back</button>
      <button class="btn primary" id="guideNextBtn">${key==='done' ? 'Start editing' : 'Next →'}</button>
    </div>`;

  document.getElementById("guideBackBtn").onclick = guideBack;
  document.getElementById("guideNextBtn").onclick = guideNext;

  box.querySelectorAll('[data-set="craft"]').forEach(el => el.onclick = () => { guideState.craft = el.dataset.v; renderGuideStep(); });
  box.querySelectorAll('[data-set="palette"]').forEach(el => el.onclick = () => { guideState.palette = +el.dataset.v; renderGuideStep(); });

  const titleInput = document.getElementById("guideTitleInput");
  if(titleInput) titleInput.oninput = e => guideState.title = e.target.value;

  const bylineInput = document.getElementById("guideBylineInput");
  if(bylineInput) bylineInput.oninput = e => guideState.byline = e.target.value;
  const skipByline = document.getElementById("guideSkipByline");
  if(skipByline) skipByline.onclick = () => { guideState.byline = ""; guideNext(); };

  // info specs + section writing edit state.content directly (live, not
  // staged in guideState) since they're arrays of arbitrary length — same
  // pattern as editing them in the Content tab, just surfaced in the guide.
  box.querySelectorAll('[data-info-label]').forEach(inp => {
    inp.oninput = e => { state.content.info[+e.target.dataset.infoLabel].label = e.target.value; markDirty(); };
  });
  box.querySelectorAll('[data-info-value]').forEach(inp => {
    inp.oninput = e => { state.content.info[+e.target.dataset.infoValue].value = e.target.value; markDirty(); };
  });
  const addInfoBtn = document.getElementById("guideAddInfo");
  if(addInfoBtn) addInfoBtn.onclick = () => {
    state.content.info.push({label: "New Spec", value: ""});
    renderGuideStep();
  };

  box.querySelectorAll('[data-sec-heading]').forEach(inp => {
    inp.oninput = e => { state.content.blocks[+e.target.dataset.secHeading].heading = e.target.value; markDirty(); };
  });
  box.querySelectorAll('[data-sec-body]').forEach(inp => {
    inp.oninput = e => { state.content.blocks[+e.target.dataset.secBody].body = e.target.value; markDirty(); };
  });
  const addSectionBtn = document.getElementById("guideAddSection");
  if(addSectionBtn) addSectionBtn.onclick = () => {
    addBlock("section");
    renderGuideStep();
  };

  const photoZone = document.getElementById("guidePhotoZone");
  if(photoZone) photoZone.onclick = () => document.getElementById("guideHeroUpload").click();
  const skipPhoto = document.getElementById("guideSkipPhoto");
  if(skipPhoto) skipPhoto.onclick = () => { guideNext(); };
}

document.getElementById("guideHeroUpload").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = () => { guideState.heroImg = reader.result; renderGuideStep(); };
  reader.readAsDataURL(file);
});

document.getElementById("btnGuideMe").onclick = openGuide;
document.getElementById("guideOverlay").addEventListener("click", (e) => {
  if(e.target.id === "guideOverlay") closeGuide();
});

/* =========================================================
   INIT
   ========================================================= */
renderSidebar();
render();
reflowPageBreaks();
window.addEventListener("resize", updateGuides);
window.addEventListener("orientationchange", () => setTimeout(updateGuides, 200));
if(document.fonts && document.fonts.ready){
  document.fonts.ready.then(() => reflowPageBreaks());
}
