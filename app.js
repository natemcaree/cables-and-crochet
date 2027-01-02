// Cables and Crochet v2 — tabbed, Canva-ish local builder for knit/crochet patterns.

const STORAGE_KEY = "patternStudio.v2";
const PAGE_SIZES = { letter: {w:8.5, h:11}, a4: {w:8.27, h:11.69}, legal: {w:8.5, h:14} };
const FRAME_OPTIONS = [
  { value: "none",     label: "No frame",     swatch: "transparent" },
  { value: "gold",     label: "Gold",         swatch: "linear-gradient(135deg,#b8860b,#f5e3a1)" },
  { value: "wood",     label: "Wood",         swatch: "linear-gradient(135deg,#8b5a2b,#d9b382)" },
  { value: "stitched", label: "Stitched",     swatch: "repeating-linear-gradient(90deg,#fff 0 3px,#ff4f9a 3px 6px)" },
  { value: "washi",    label: "Washi Tape",   swatch: "repeating-linear-gradient(45deg,#fff 0 4px,#ff6fa5 4px 8px)" },
  { value: "neon",     label: "Neon Glow",    swatch: "linear-gradient(135deg,#ff4f9a,#7dd3fc)" }
];
const SHAPE_OPTIONS = [
  { value: "square",   label: "Square / Rectangle" },
  { value: "rounded",  label: "Rounded Rectangle" },
  { value: "circle",   label: "Circle" },
  { value: "polaroid", label: "Polaroid Card" },
  { value: "hexagon",  label: "Hexagon" },
  { value: "star",     label: "Star" },
  { value: "heart",    label: "Heart" },
  { value: "blob",     label: "Blob" },
  { value: "arch",     label: "Arch" }
];
// Shared between the global Style-tab "Body font" dropdown and the
// per-section style panel's font picker — one list, not two copies that
// can drift apart when a font is added/removed.
const FONT_OPTIONS = [
  { value: "'Lato', sans-serif", label: "Lato" },
  { value: "'Montserrat', sans-serif", label: "Montserrat" },
  { value: "'Quicksand', sans-serif", label: "Quicksand" },
  { value: "'Merriweather', serif", label: "Merriweather" },
  { value: "'EB Garamond', serif", label: "EB Garamond" },
  { value: "'Courier Prime', monospace", label: "Courier Prime" },
  { value: "'Playfair Display', serif", label: "Playfair Display" },
  { value: "'Oswald', sans-serif", label: "Oswald" },
  { value: "'Baloo 2', cursive", label: "Baloo 2" },
  { value: "'Cormorant Garamond', serif", label: "Cormorant Garamond" }
];
const CAPTION_OPTIONS = [
  { value: "none",   label: "No caption",     swatch: "transparent" },
  { value: "label",  label: "Caption label",  swatch: "#fff" },
  { value: "bubble", label: "Speech bubble",  swatch: "linear-gradient(135deg,#ff4f9a,#ff8fc2)" },
  { value: "banner", label: "Corner banner",  swatch: "linear-gradient(90deg,#ff4f9a,#7dd3fc)" },
  { value: "sticky", label: "Sticky note",    swatch: "#fff59d" },
  { value: "stamp",  label: "Postage stamp",  swatch: "repeating-linear-gradient(90deg,#fff 0 3px,#999 3px 4px)" },
  { value: "neon",   label: "Neon sign",      swatch: "linear-gradient(135deg,#ff4f9a,#7dd3fc)" }
];
const STICKER_EMOJIS = [
  "🐧","🐑","🧶","🧵","🪡","✂️","🧦","🧣","🫖","☕",
  "🌸","🍂","⭐","💛","💕","🦋","🐝","🍄","🌿","✨"
];
// Standard abbreviation bank for the Abbreviations block's quick-add
// picker — grouped by craft since a crochet pattern needs a totally
// different set than a knitting one, and designers shouldn't have to
// type these out from scratch or hunt down a reference every time.
const ABBREV_BANK = {
  "Knitting": [
    ["k","knit"], ["p","purl"], ["st(s)","stitch(es)"], ["k2tog","knit 2 together"],
    ["p2tog","purl 2 together"], ["ssk","slip, slip, knit"], ["skp","slip, knit, pass slipped st over"],
    ["yo","yarn over"], ["m1","make 1 (increase)"], ["kfb","knit into front & back of st"],
    ["BO","bind off"], ["CO","cast on"], ["RS","right side"], ["WS","wrong side"],
    ["rnd(s)","round(s)"], ["rep","repeat"], ["pm","place marker"], ["sm","slip marker"],
    ["tbl","through back loop"], ["w&t","wrap and turn"],
  ],
  "Crochet": [
    ["ch","chain"], ["sl st","slip stitch"], ["sc","single crochet"], ["hdc","half double crochet"],
    ["dc","double crochet"], ["tr","treble crochet"], ["sp(s)","space(s)"], ["st(s)","stitch(es)"],
    ["rep","repeat"], ["rnd(s)","round(s)"], ["RS","right side"], ["WS","wrong side"],
    ["inc","increase"], ["dec","decrease"], ["yo","yarn over"], ["FO","fasten off"],
    ["MC","magic circle"], ["BLO","back loop only"], ["FLO","front loop only"], ["sk","skip"],
  ],
};
function openAbbrevPicker(anchorBtn, blkIdx, onDone){
  document.querySelectorAll(".abbrev-pick-popover").forEach(p => p.remove());
  const r = anchorBtn.getBoundingClientRect();
  const pop = document.createElement("div");
  pop.className = "abbrev-pick-popover";
  pop.style.left = Math.min(r.left, window.innerWidth - 300) + "px";
  // Clamp vertically too — anchoring purely below the button can push the
  // popover (and its "Add checked" button) entirely off the bottom of a
  // short browser window, making it impossible to click. Flip above the
  // button if there isn't room below.
  const estHeight = 380;
  const top = (r.bottom + 6 + estHeight <= window.innerHeight)
    ? r.bottom + 6
    : Math.max(10, r.top - estHeight - 6);
  pop.style.top = top + "px";
  // If the pattern's craft is set to one specific craft (Style tab), only
  // show that craft's abbreviations — no point scrolling past 20 crochet
  // terms to find a knitting one in a knitting-only pattern.
  const craft = state.design.craft;
  const crafts = craft === "knitting" ? ["Knitting"] : craft === "crochet" ? ["Crochet"] : Object.keys(ABBREV_BANK);
  pop.innerHTML = crafts.map(craftName => `
    <div class="abbrev-pick-group">
      <div class="abbrev-pick-craft">${craftName}</div>
      ${ABBREV_BANK[craftName].map(([abbr,def]) => `
        <label class="abbrev-pick-item">
          <input type="checkbox" data-abbr="${escapeHtml(abbr)}" data-def="${escapeHtml(def)}">
          <b>${escapeHtml(abbr)}</b> <span>${escapeHtml(def)}</span>
        </label>`).join("")}
    </div>`).join("") + `<button class="btn small block abbrev-pick-add" type="button">Add checked</button>`;
  document.body.appendChild(pop);
  pop.querySelector(".abbrev-pick-add").onclick = (e) => {
    e.stopPropagation();
    const blk = state.content.blocks[blkIdx];
    if(!blk) return;
    if(!blk.items) blk.items = [];
    pop.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
      // Skip exact duplicates rather than letting the same abbreviation
      // (e.g. "st(s)", which appears in both the knit & crochet lists)
      // get added twice if a designer checks entries from both groups.
      if(!blk.items.some(it => it.abbr === cb.dataset.abbr && it.def === cb.dataset.def)){
        blk.items.push({abbr: cb.dataset.abbr, def: cb.dataset.def});
      }
    });
    pop.remove();
    render(); markDirty();
    if(onDone) onDone();
  };
  setTimeout(() => {
    document.addEventListener("pointerdown", function closeOnce(ev){
      if(!ev.target.closest(".abbrev-pick-popover") && !ev.target.closest('[data-action="abbrev-pick"]')){
        pop.remove();
        document.removeEventListener("pointerdown", closeOnce);
      }
    });
  }, 0);
}
const PAGE_MARGIN_IN = 0.6;
const DPI = 96;
// "PDF export failed: Attempting to parse an unsupported color function
// 'color'" -- html2canvas (vendored, v1.4.1, predates CSS Color 4) can't
// parse the modern color-mix() function used in app.css for a handful of
// box/section style variants (glow's shadow, washi's tape background,
// pills/tint backgrounds) -- it throws instead of falling back, killing
// the WHOLE export the moment any page uses one of those styles (which
// the zany randomizer can pick). Pre-compute each mix as a plain rgba()
// string in JS instead and expose it as its own CSS custom property
// (set alongside --accent in applyDesign()) so app.css's rules reference
// a var() that's already a plain rgba() by the time html2canvas reads
// it -- same visual result, nothing left for an old color parser to trip
// over. hex must be a 3/6-digit #hex string (state.design.accentColor's
// own format); mixPct is how much of hex to mix in (CSS color-mix's own
// convention), target is either "transparent" or a hex/white string.
function mixColorToRgba(hex, mixPct, target){
  const h = (hex || "#a9644a").replace("#", "");
  const full = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
  const r1 = parseInt(full.substr(0, 2), 16) || 0;
  const g1 = parseInt(full.substr(2, 2), 16) || 0;
  const b1 = parseInt(full.substr(4, 2), 16) || 0;
  let r2 = 255, g2 = 255, b2 = 255, a2 = 1;
  if(target === "transparent"){ a2 = 0; }
  else if(target && target !== "white" && target !== "#fff"){
    const th = target.replace("#", "");
    const tfull = th.length === 3 ? th.split("").map(c => c + c).join("") : th;
    r2 = parseInt(tfull.substr(0, 2), 16) || 0;
    g2 = parseInt(tfull.substr(2, 2), 16) || 0;
    b2 = parseInt(tfull.substr(4, 2), 16) || 0;
  }
  const p = mixPct / 100;
  const r = Math.round(r1 * p + r2 * (1 - p));
  const g = Math.round(g1 * p + g2 * (1 - p));
  const b = Math.round(b1 * p + b2 * (1 - p));
  const a = (1 * p + a2 * (1 - p));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}
// Internal top/bottom breathing room inside every non-cover page-box, so a
// block that starts a fresh page never sits flush against the page's own
// edge (previously: a new page's FIRST block got zero clearance at all,
// since the overflow check only ever measured the BOTTOM of the page
// against later blocks — the very first block on a page skipped that check
// entirely, per render()'s `isFirstOnPage` branch). Shared with the
// bottom-overflow threshold below so top and bottom clearance match.
const PAGE_INNER_PAD_PX = 30;

let state = loadState() || structuredClone(PRESETS.twisted);
let currentTab = "style";
let selectedImageId = null;
// "can you remove the collapsible feature from the website? If it
// prints to PDF nothing needs to be collapsible" -- collapsedBlocks
// removed entirely; isCollapsed/collapseBtn below are kept as
// always-false/always-empty so every existing per-block-type template
// (which references them) still works unmodified, it just never
// renders a collapse button or a .collapsed class anymore.
// Which sidebar groups (Style/Content/Images/Export panel sections) are
// collapsed, keyed by group-label text — pure UI convenience, resets per
// session, not part of saved pattern state. Every group starts collapsed
// the first time it's seen (seenGroups tracks that so re-renders don't
// keep forcing it back closed after the user opens it).
let collapsedGroups = new Set();
let seenGroups = new Set();
// Image src values render()'s pagination-safety pass has already attached
// a load/error listener to — module-level so it survives across render()
// calls (which rebuild every <img> node from scratch each time). See the
// comment at that call site for why this prevents an infinite reflow loop
// on a permanently-broken image src.
let pendingImageLoads = new Set();

// Relative-luminance / contrast-ratio math (WCAG formula) — used to keep
// the hero title/byline readable against whatever heroBg color gets
// picked, since a plain hex-vs-hex comparison ("is it literally white on
// white") misses the much more common real case: a LIGHT color (e.g.
// pastel pink) paired with white text, which is technically two different
// colors but still unreadably low-contrast — exactly the bug reported
// ("no title... none that I can see") when heroBg was light and titleColor
// had stayed at its white default from an earlier, darker background.
function relLuminance(hex){
  const c = (hex || "#000000").replace("#", "");
  const r = parseInt(c.substr(0,2),16)/255, g = parseInt(c.substr(2,2),16)/255, b = parseInt(c.substr(4,2),16)/255;
  const lin = v => (isNaN(v) ? 0 : (v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4)));
  return 0.2126*lin(r) + 0.7152*lin(g) + 0.0722*lin(b);
}
function contrastRatio(hexA, hexB){
  const l1 = relLuminance(hexA), l2 = relLuminance(hexB);
  const lighter = Math.max(l1,l2), darker = Math.min(l1,l2);
  return (lighter + 0.05) / (darker + 0.05);
}
function contrastingTextColor(bgHex){
  return relLuminance(bgHex) > 0.45 ? "#1c1c22" : "#ffffff";
}

function ensureDefaults(){
  // backfill fields for states saved before new features existed
  const d = state.design;
  const defs = {
    boxStyle:"card", sectionStyle:"plain", infoCardBg:"#faf4ef", sectionBg:"#ffffff",
    footerBg:"#faf4ef", pageSize:"letter", showGuides:true, heroPattern:"none", heroMode:"cover",
    heroBgMode:"color", overviewMode:"full", overviewTitleStyle:"sticker", craft:"both",
    bodySize:15, bodyAlign:"left", showAbbrevInOverview:true, abbrevMatchInfoStyle:false
  };
  Object.keys(defs).forEach(k => { if(d[k] === undefined) d[k] = defs[k]; });
  if(!state.images) state.images = [];
  if(!state.content.blocks) state.content.blocks = [];
  if(!state.content.coverPhotos) state.content.coverPhotos = [];
  // "Chart still breaks when I hit upload chart. Can you just remove
  // that button from the wizard and also remove the chart block from
  // content?" -- every entry point that CREATES a chart block has been
  // removed (wizard's standalone "+ Add a Chart section" button, the
  // per-section "Add chart" button removed earlier, the main canvas's
  // "+ Chart block" button, and the "Chart" option in the "+ Add pattern
  // section" popover). This also strips any chart block that already
  // exists in a previously-saved pattern, so none linger around with no
  // way left to manage them (and no way to hit the upload path that was
  // crashing).
  state.content.blocks = state.content.blocks.filter(b => b.type !== "chart");
  // Body text used to be stored/edited as plain text only (copy-pasting
  // bold text from Canva/Word/Docs always lost the bold) -- migrate every
  // section/text block's body to the new <br>-for-newlines, limited-
  // inline-HTML-allowed representation exactly once. Safe to call every
  // load: migrateBodyToHtml() is itself idempotent via the _htmlBody flag.
  state.content.blocks.forEach(blk => {
    if(blk.type === "section" || blk.type === "text") migrateBodyToHtml(blk);
  });
  (state.content.info || []).forEach(migrateInfoValueToHtml);
  // The now-removed "Lazy" wizard slider used to tag every block it
  // auto-generated (TOC, Abbreviations, a Care Instructions text block)
  // with fromGuide:true, and finishGuide() used to strip+regenerate
  // every fromGuide-tagged block on each wizard run (the idempotent-
  // regeneration pattern -- see guide-wizard-patterns.md). Now that the
  // generator is gone, that strip would just silently DELETE any such
  // block a user already has -- with nothing left to replace it -- the
  // next time they run the wizard for ANY reason (tweaking the title,
  // the palette, anything). Graduate any surviving fromGuide-tagged
  // content block into normal, permanent content by dropping the flag
  // here, once, on load -- this is a one-way migration (no corresponding
  // feature to ever regenerate these from again), matching the same
  // "run on every load, safe because it's idempotent" pattern as the
  // body-to-HTML migration above.
  state.content.blocks.forEach(blk => { if(blk.fromGuide) delete blk.fromGuide; });
  // Retroactive contrast fix for patterns saved before this check existed
  // (or whose heroBg was changed through a path that predates the
  // auto-flip on the color picker below) — below a 3:1 ratio the text is
  // effectively invisible at a glance, which is exactly the reported bug.
  // Covers both the title AND the byline/name color — same background,
  // same failure mode, no reason to fix one and not the other.
  if(d.titleColor && d.heroBg && contrastRatio(d.heroBg, d.titleColor) < 3){
    d.titleColor = contrastingTextColor(d.heroBg);
  }
  if(d.heroText && d.heroBg && contrastRatio(d.heroBg, d.heroText) < 3){
    d.heroText = contrastingTextColor(d.heroBg);
  }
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
  migrateToPageModel(state);
}

// One-time migration from the old flat-array-with-synthetic-pagebreak-
// marker model to the real discrete-page rendering architecture. The
// STORED shape of `state.content.blocks` / `state.images` is deliberately
// UNCHANGED (still a flat blocks array, still canvas-relative image x/y —
// see the cables-and-crochet-ops skill for the full rationale): pagination
// is now computed fresh on every render() call via real DOM measurement,
// so the only real migration work is stripping stale heuristic-inserted
// page breaks that would otherwise force a wrong/extra split forever. Also
// guarantees `state.content.pages` exists as a top-level array — render()
// always recomputes and overwrites it with the current real pagination; it
// is not an authoring surface, just an inspectable record of the result.
function migrateToPageModel(state){
  if(!state || !state.content) return;
  if(Array.isArray(state.content.blocks)){
    state.content.blocks = state.content.blocks.filter(b => !(b && b.type === "pagebreak" && b.auto));
  }
  if(!Array.isArray(state.content.pages)) state.content.pages = [];
}
ensureDefaults();

let saveTimer = null;
let historyStack = [];
let historyIndex = -1;
let historyTimer = null;
let isApplyingHistory = false;
const HISTORY_LIMIT = 100;

function markDirty(){
  const s = document.getElementById("saveStatus");
  if(s) s.textContent = "saving…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if(s) s.textContent = "saved";
  }, 300);
  // Snapshot for undo/redo — debounced separately so rapid typing collapses
  // into one history entry per pause rather than one per keystroke.
  if(!isApplyingHistory){
    clearTimeout(historyTimer);
    historyTimer = setTimeout(pushHistorySnapshot, 500);
  }
}
function pushHistorySnapshot(){
  if(isApplyingHistory) return;
  const snap = JSON.stringify(state);
  if(historyIndex >= 0 && historyStack[historyIndex] === snap) return;
  historyStack = historyStack.slice(0, historyIndex + 1);
  historyStack.push(snap);
  historyIndex = historyStack.length - 1;
  if(historyStack.length > HISTORY_LIMIT){ historyStack.shift(); historyIndex--; }
  updateUndoRedoButtons();
}
function applyHistorySnapshot(snap){
  isApplyingHistory = true;
  state = JSON.parse(snap);
  selectedImageId = null;
  renderSidebar(); render();
  clearTimeout(saveTimer);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const s = document.getElementById("saveStatus");
  if(s) s.textContent = "saved";
  updateUndoRedoButtons();
  isApplyingHistory = false;
}
function undo(){
  clearTimeout(historyTimer);
  pushHistorySnapshot(); // capture any in-flight edit first so it isn't lost
  if(historyIndex <= 0) return;
  historyIndex--;
  applyHistorySnapshot(historyStack[historyIndex]);
}
function redo(){
  if(historyIndex >= historyStack.length - 1) return;
  historyIndex++;
  applyHistorySnapshot(historyStack[historyIndex]);
}
function updateUndoRedoButtons(){
  const u = document.getElementById("undoBtn"), r = document.getElementById("redoBtn");
  if(u) u.disabled = historyIndex <= 0;
  if(r) r.disabled = historyIndex < 0 || historyIndex >= historyStack.length - 1;
}
// Seed history with the initial (loaded-or-default) state so the very first
// undo has a baseline to fall back to.
historyStack = [JSON.stringify(state)];
historyIndex = 0;
function loadState(){
  try{ const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null; }
  catch(e){ return null; }
}
function escapeHtml(s){ return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
// Strips pasted HTML (from Canva, Word, Google Docs, etc) down to a tiny
// safe whitelist -- bold/italic/underline + line breaks -- discarding
// everything else (fonts, colors, absolute positioning, spans, classes,
// images) while KEEPING the text content of every stripped element, and
// converting block-level elements (div/p/li) to line breaks so multi-
// paragraph pastes don't collapse into one run-on line. This is what lets
// "paste this bold text from Canva" actually keep the bold instead of
// losing all formatting the way plain innerText extraction would.
const INLINE_HTML_ALLOWED_TAGS = new Set(["B","STRONG","I","EM","U","BR","SPAN"]);
// Many real paste sources (Google Docs above all, also Apple Notes and some
// Word exports) encode bold/italic/underline purely as inline CSS on an
// arbitrary element -- typically <span style="font-weight:700">text</span>
// -- rather than real <b>/<i>/<u> tags. The strip pass below only ever
// recognizes/keeps real semantic tags (plus a span's font-size), so that
// kind of formatting silently vanished even after "Allow paste" was
// granted and the text itself came through fine. Pre-pass: walk every
// element BEFORE the strip pass and wrap its contents in the matching
// real tag when its own inline style says so, so the strip pass below
// sees (and correctly preserves) a normal semantic tag either way.
function wrapStyledRunsAsTags(container){
  Array.from(container.querySelectorAll("*")).forEach(el => {
    const style = el.style;
    if(!style) return;
    const fw = style.fontWeight;
    const isBold = fw === "bold" || fw === "bolder" || (fw && /^\d+$/.test(fw) && parseInt(fw, 10) >= 600);
    const isItalic = style.fontStyle === "italic";
    const dec = style.textDecorationLine || style.textDecoration || "";
    const isUnderline = /underline/.test(dec);
    if(!isBold && !isItalic && !isUnderline) return;
    let wrapper = document.createElement("span");
    while(el.firstChild) wrapper.appendChild(el.firstChild);
    if(isUnderline){ const u = document.createElement("u"); u.appendChild(wrapper); wrapper = u; }
    if(isItalic){ const i = document.createElement("i"); i.appendChild(wrapper); wrapper = i; }
    if(isBold){ const b = document.createElement("b"); b.appendChild(wrapper); wrapper = b; }
    el.appendChild(wrapper);
  });
}
function sanitizeInlineHtml(html){
  const container = document.createElement("div");
  container.innerHTML = html;
  wrapStyledRunsAsTags(container);
  const walk = (node) => {
    Array.from(node.childNodes).forEach(child => {
      if(child.nodeType === Node.TEXT_NODE) return;
      if(child.nodeType !== Node.ELEMENT_NODE){ child.remove(); return; }
      const tag = child.tagName;
      const isBlock = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE)$/.test(tag);
      walk(child); // recurse BEFORE unwrapping, so nested allowed tags survive
      if(INLINE_HTML_ALLOWED_TAGS.has(tag)){
        // Keep the tag itself, but strip every attribute EXCEPT a
        // font-size and/or font-family inline style (used by the
        // selection toolbar's A+/A- buttons and font dropdown on a
        // <span>) -- no other style property, class, href, or data-*
        // is trusted.
        const fontSize = tag === "SPAN" ? child.style.fontSize : "";
        const fontFamily = tag === "SPAN" ? child.style.fontFamily : "";
        Array.from(child.attributes).forEach(a => child.removeAttribute(a.name));
        if(tag === "SPAN"){
          if(fontSize) child.style.fontSize = fontSize;
          if(fontFamily) child.style.fontFamily = fontFamily;
          if(!fontSize && !fontFamily){ // a bare <span> with nothing left to justify it — unwrap
            const frag = document.createDocumentFragment();
            while(child.firstChild) frag.appendChild(child.firstChild);
            child.replaceWith(frag);
          }
        }
      } else {
        // Unwrap: replace the element with its own (already-cleaned)
        // children. A block-level element (typically a <div> -- real
        // Chromium/WebKit's DEFAULT action for pressing Enter in a plain
        // contenteditable wraps the new paragraph in its own <div>, not a
        // <br>) represents a NEW paragraph that must be separated from
        // whatever came BEFORE it, not after -- a trailing <br> placed
        // after this element's content instead glues it directly onto
        // the very next sibling with no separator at all. Confirmed bug:
        // typing "Row 1: XYZ<Enter>Row 2: XYZ<Enter>Row 3: XYZ" produced
        // real DOM "Row 1: XYZ<div>Row 2: XYZ</div><div>Row 3: XYZ</div>",
        // which this (old, trailing-<br>) logic flattened down to
        // "Row 1: XYZRow 2: XYZ<br>Row 3: XYZ<br>" once saved/re-rendered
        // -- every row but the last silently fused onto its neighbor.
        // Only prepend when there's a preceding sibling already in the
        // live DOM (this mutates node-by-node as the walk progresses, so
        // an earlier sibling already unwrapped in this same pass still
        // correctly counts) -- otherwise a leading block as the very
        // first node in the whole field would gain a stray blank line.
        const frag = document.createDocumentFragment();
        if(isBlock && child.previousSibling) frag.appendChild(document.createElement("br"));
        while(child.firstChild) frag.appendChild(child.firstChild);
        child.replaceWith(frag);
      }
    });
  };
  walk(container);
  return container.innerHTML;
}
// One-time per-block conversion from the OLD plain-text body model (a
// bare string, newlines as "\n") to the new HTML-capable one (newlines as
// <br>, with inline formatting tags allowed) -- existing saved patterns
// keep reading correctly without a migration screen or data loss; any
// NEW edit just naturally starts producing/keeping real <b>/<i> tags.
function migrateBodyToHtml(blk){
  if(blk._htmlBody) return;
  blk.body = escapeHtml(blk.body || "").replace(/\n/g, "<br>");
  blk._htmlBody = true;
}
// Same one-time plain-text -> limited-inline-HTML migration as
// migrateBodyToHtml() above, applied to an info-box item's value --
// "I want the same font editing and feature from the section editing
// in the info section" needed the .val field to become a real
// data-bind-html field (see renderContentTab()'s infoWrapHtml/overviewHtml),
// which in turn needs every EXISTING saved value escaped+migrated
// exactly once so a literal "<"/"&" a user already typed keeps
// rendering as plain text instead of being misread as a tag the
// instant this field starts being treated as HTML.
function migrateInfoValueToHtml(item){
  if(item._htmlValue) return;
  item.value = escapeHtml(item.value || "").replace(/\n/g, "<br>");
  item._htmlValue = true;
}
// Shared helper for every "upload a photo" entry point in the app. A
// detached <input type="file"> (created but never added to the page)
// can silently fail to open the native picker, or fail to fire its
// onchange at all, on some mobile browsers (notably iOS Safari) --
// reported as "adding a photo from mobile doesn't seem to add anything."
// Appending it (hidden) to the real DOM before .click(), and cleaning it
// up afterward, is the standard fix.
function pickImageFile(onFile, multiple){
  const input = document.createElement("input");
  input.type = "file"; input.accept = "image/*";
  if(multiple) input.multiple = true;
  input.style.cssText = "position:fixed;left:-9999px;width:1px;height:1px;opacity:0;";
  document.body.appendChild(input);
  let settled = false;
  // "I added a chart in the wizard on mobile then I couldn't scroll in
  // the wizard anymore" -- two separate iOS Safari issues compound here:
  // (1) this input only ever got removed inside onchange, so CANCELING
  // the native picker (no file chosen) left an orphaned <input> sitting
  // in the DOM forever; (2) iOS Safari is known to leave the page/modal
  // scroll-locked after a native file-picker sheet closes, whether or
  // not a file was actually chosen, until something forces a reflow.
  // window "focus" fires reliably when the native sheet dismisses either
  // way (pick or cancel), so use it as the cleanup/un-stick trigger
  // instead of relying solely on onchange.
  const cleanup = () => {
    if(settled) return;
    settled = true;
    input.remove();
    window.removeEventListener("focus", onWindowFocus);
    // Nudge any scrollable guide-box/sidebar by 1px and back — forces
    // iOS Safari to recompute whether the container can scroll again,
    // rather than staying stuck at whatever scroll state it froze at.
    requestAnimationFrame(() => {
      document.querySelectorAll(".guide-info-list, .guide-section-list, .modal-box, #sidebar").forEach(el => {
        const y = el.scrollTop;
        el.scrollTop = y + 1;
        el.scrollTop = y;
      });
    });
  };
  const onWindowFocus = () => setTimeout(cleanup, 300);
  window.addEventListener("focus", onWindowFocus);
  input.onchange = () => {
    onFile(multiple ? input.files : input.files[0]);
    cleanup();
  };
  input.click();
}
// The Guide wizard edits a section's body in a plain <textarea> (can't
// show bold/italic anyway, and native <textarea> line breaks are real
// "\n" characters, not <br> tags) while the main canvas edits the SAME
// field as rich HTML with <br> newlines — these two convert between the
// two representations so editing in either place stays in sync instead
// of one of them showing literal "<br>" text or losing line breaks.
function htmlBodyToPlainText(html){
  return (html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(b|strong|i|em|u)>/gi, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function plainTextToHtmlBody(text){
  return escapeHtml(text || "").replace(/\n/g, "<br>");
}
// Floating Bold/Italic/Underline/A+/A- toolbar that appears above any
// highlighted text inside a rich-text-capable field (.body-text), per
// explicit request: "when I highlight text it would be good to have a
// small pop[up] that shows the bold icon, italicize icon, or font
// increase/decrease size." One delegated selectionchange listener (not
// per-field) so it works for every current AND future body-text element
// without re-wiring on every render().
let __selToolbarEl = null;
function hideSelectionToolbar(){
  if(__selToolbarEl){ __selToolbarEl.remove(); __selToolbarEl = null; }
}
function setupSelectionToolbar(){
  document.addEventListener("selectionchange", () => {
    // "that font button is not clickable when you highlight text" --
    // clicking a native <select> to open its dropdown steals focus and
    // COLLAPSES the live text Selection in most browsers (unlike the
    // other toolbar buttons, which preventDefault their own mousedown
    // specifically to avoid this) -- that collapse itself fires
    // selectionchange, which this listener reads as "selection gone,
    // hide the toolbar" and rips __selToolbarEl out of the DOM before
    // the click can even land on it. Skip hiding whenever focus is
    // currently INSIDE the toolbar itself (the font select, or any
    // future toolbar control with the same steal-focus-to-open need).
    if(__selToolbarEl && __selToolbarEl.contains(document.activeElement)) return;
    const sel = window.getSelection();
    if(!sel || sel.rangeCount === 0){ hideSelectionToolbar(); return; }
    const anchor = sel.anchorNode;
    const hostEl = anchor && (anchor.nodeType === Node.ELEMENT_NODE ? anchor : anchor.parentElement)?.closest(".body-text");
    if(!hostEl){ hideSelectionToolbar(); return; }
    // "on mobile, when I click into a text box the font page doesn't
    // appear" -- on a real mouse, requiring an actual highlighted range
    // (sel.isCollapsed === false) matches the original ask ("when I
    // highlight text..."), but drag-to-highlight is a much clumsier
    // gesture on touch, where simply tapping into a field is the normal
    // way to start typing. On coarse/touch pointers only, also show the
    // toolbar for a plain collapsed caret (document.execCommand with a
    // collapsed selection still works -- it toggles formatting for
    // whatever gets typed next, same as every mobile rich-text editor).
    // Desktop/mouse behavior is completely unchanged.
    const isCoarsePointer = matchMedia("(pointer:coarse)").matches;
    if(sel.isCollapsed && !isCoarsePointer){ hideSelectionToolbar(); return; }
    const range = sel.getRangeAt(0);
    let rect = range.getBoundingClientRect();
    if(sel.isCollapsed && (!rect || (rect.width === 0 && rect.height === 0))){
      // A collapsed range's own rect is often all-zero; fall back to the
      // host field's own caret-adjacent box so the toolbar still has
      // somewhere sane to anchor to.
      rect = hostEl.getBoundingClientRect();
    }
    if(!rect || (rect.width === 0 && rect.height === 0)){ hideSelectionToolbar(); return; }
    if(!__selToolbarEl){
      __selToolbarEl = document.createElement("div");
      __selToolbarEl.className = "sel-toolbar";
      __selToolbarEl.innerHTML = `
        <button type="button" data-sel-cmd="bold" title="Bold"><b>B</b></button>
        <button type="button" data-sel-cmd="italic" title="Italic"><i>I</i></button>
        <button type="button" data-sel-cmd="underline" title="Underline"><u>U</u></button>
        <span class="sel-toolbar-sep"></span>
        <button type="button" class="sel-toolbar-step" data-sel-cmd="size-down" title="Decrease font size">−</button>
        <input type="number" class="sel-toolbar-size-input" min="8" max="72" title="Font size (px)">
        <button type="button" class="sel-toolbar-step" data-sel-cmd="size-up" title="Increase font size">+</button>
        <span class="sel-toolbar-sep"></span>
        <select class="sel-toolbar-font" title="Change font">
          <option value="">Page default</option>
          ${FONT_OPTIONS.map(f => `<option value="${escapeHtml(f.value)}">${escapeHtml(f.label)}</option>`).join("")}
        </select>`;
      document.body.appendChild(__selToolbarEl);
      // "can the font adjustment just be a typing box? and then next to
      // it a + or - button" -- replaced the old fixed A-/A+ step-only
      // buttons with a real number input showing the ACTUAL current px
      // size (updated below on every selectionchange, not just once at
      // creation -- the old version never updated anything after first
      // building the toolbar, which is also why the font dropdown always
      // looked like nothing was selected regardless of the real
      // selection: "it's not detecting what font is actually used, it
      // always says page default even when it's not"). The +/- buttons
      // keep the original safe mousedown-preventDefault pattern (no
      // focus steal at all, so no risk of the selection-collapse issue
      // the <select>/<input> below need a workaround for); both read
      // AND write the same input field so typing and the buttons always
      // agree on the current value.
      __selToolbarEl.querySelectorAll("[data-sel-cmd]").forEach(btn => {
        // mousedown (not click) so it fires BEFORE the field loses focus
        // and the browser's current selection collapses/clears.
        btn.addEventListener("mousedown", (e) => {
          e.preventDefault();
          applySelectionCommand(btn.dataset.selCmd, hostEl);
        });
      });
      // The select AND the size input both need real focus to be usable
      // (a native <select> to open its dropdown; an <input> to be typed
      // into) -- focusing either COLLAPSES the live text Selection in
      // most browsers, unlike the buttons above (which preventDefault
      // their own mousedown specifically to dodge this). Capture+clone
      // the Range on mousedown, BEFORE that collapse happens, and
      // restore it right before applying a change -- shared by both
      // controls below since they have the identical problem.
      let capturedRange = null;
      const captureRange = () => {
        const curSel = window.getSelection();
        // Previously gated on !curSel.isCollapsed (desktop-only highlight
        // case) -- now that a collapsed caret on touch also needs to
        // survive the same steal-focus-to-open problem these native
        // controls cause (see setupSelectionToolbar's comment above),
        // a collapsed range must be captured/restored too, or
        // applySelectionCommand("set-size"...) runs against whatever the
        // selection happens to be AFTER focus left hostEl entirely --
        // which silently inserts nothing anywhere.
        if(curSel && curSel.rangeCount) capturedRange = curSel.getRangeAt(0).cloneRange();
      };
      const restoreRange = () => {
        if(!capturedRange) return;
        const curSel = window.getSelection();
        curSel.removeAllRanges();
        curSel.addRange(capturedRange);
      };
      const sizeInput = __selToolbarEl.querySelector(".sel-toolbar-size-input");
      sizeInput.addEventListener("mousedown", captureRange);
      sizeInput.addEventListener("touchstart", captureRange, {passive:true});
      sizeInput.addEventListener("change", () => {
        const px = Math.max(8, Math.min(72, parseInt(sizeInput.value, 10) || 15));
        sizeInput.value = px;
        restoreRange();
        applySelectionCommand("set-size", hostEl, px);
      });
      const fontSelect = __selToolbarEl.querySelector(".sel-toolbar-font");
      fontSelect.addEventListener("mousedown", captureRange);
      fontSelect.addEventListener("touchstart", captureRange, {passive:true});
      fontSelect.addEventListener("change", (e) => {
        const fontValue = e.target.value;
        if(!fontValue) return;
        restoreRange();
        const fontLabel = (FONT_OPTIONS.find(f => f.value === fontValue) || {}).label || "this font";
        applySelectionCommand("font", hostEl, fontValue);
        openConfirmModal(`Also change the WHOLE pattern's font to ${fontLabel}?`, () => {
          state.design.bodyFont = fontValue;
          applyDesign(); render(); markDirty();
        });
      });
    }
    // Refresh the size input + font select to reflect the ACTUAL current
    // selection EVERY time (not just when the toolbar is first created) --
    // this is the real fix for "it always says page default even when
    // it's not": the old version set these controls up once and never
    // touched them again. getComputedStyle resolves inherited/CSS-var
    // font-size correctly regardless of whether it came from an inline
    // span override or the page-wide default. Font-family matching
    // normalizes quote style (computed style often uses double quotes,
    // FONT_OPTIONS stores single) and compares only the FIRST font in
    // the stack, since that's the only part a user's own selection would
    // usually have overridden.
    {
      const anchorEl = sel.anchorNode.nodeType === Node.ELEMENT_NODE ? sel.anchorNode : sel.anchorNode.parentElement;
      const cs = getComputedStyle(anchorEl);
      const curPx = Math.round(parseFloat(cs.fontSize) || 15);
      const sizeInput = __selToolbarEl.querySelector(".sel-toolbar-size-input");
      if(document.activeElement !== sizeInput) sizeInput.value = curPx;
      const firstFont = f => (f || "").split(",")[0].trim().replace(/^["']|["']$/g, "").toLowerCase();
      const curFirstFont = firstFont(cs.fontFamily);
      const matched = FONT_OPTIONS.find(f => firstFont(f.value) === curFirstFont);
      const fontSelect = __selToolbarEl.querySelector(".sel-toolbar-font");
      if(document.activeElement !== fontSelect) fontSelect.value = matched ? matched.value : "";
    }
    const toolbarWidth = 300;
    __selToolbarEl.style.left = Math.max(4, Math.min(rect.left + rect.width/2 - toolbarWidth/2, window.innerWidth - toolbarWidth - 4)) + "px";
    __selToolbarEl.style.top = Math.max(4, rect.top - 46) + "px";
  });
  // Clicking away from any text (not just blurring one field for
  // another) should dismiss it rather than leaving a stale toolbar
  // floating over content that's no longer selected.
  document.addEventListener("mousedown", (e) => {
    if(__selToolbarEl && !__selToolbarEl.contains(e.target) && !e.target.closest(".body-text")) hideSelectionToolbar();
  });
}
// "When I hit numbers or bullet points in the wizard... then I press
// enter for the next line, it does not continue that bullet or
// numbering sequence" -- toggleListPrefix() only ever runs once, when
// the Bullets/Numbers button is clicked (prefixing every existing
// line); there was no continuation logic for Enter while actively
// typing inside an already-bulleted/numbered paragraph, so a plain
// line break got inserted with no prefix at all. Delegated so it works
// on every current AND future .body-text field (main canvas AND the
// wizard, which shares the same class).
document.addEventListener("keydown", (e) => {
  if(e.key !== "Enter" || e.shiftKey) return;
  const hostEl = e.target.closest && e.target.closest(".body-text");
  if(!hostEl) return;
  const sel = window.getSelection();
  if(!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if(!range.collapsed) return; // let a real selection replace as normal
  // Walk backward from the caret, collecting text, until we hit a <br>
  // (start of the current line) or the field's own boundary.
  const lineRange = range.cloneRange();
  lineRange.setStart(hostEl, 0);
  lineRange.setEnd(range.endContainer, range.endOffset);
  const frag = lineRange.cloneContents();
  const brs = frag.querySelectorAll("br");
  let lineText;
  if(brs.length){
    // Only the content AFTER the last <br> is the current line.
    let node = brs[brs.length - 1].nextSibling, buf = "";
    while(node){ buf += node.textContent; node = node.nextSibling; }
    lineText = buf;
  } else {
    lineText = frag.textContent;
  }
  const bulletMatch = /^•\s/.test(lineText);
  const numberMatch = lineText.match(/^(\d+)\.\s/);
  if(!bulletMatch && !numberMatch) return; // not inside a list line, let Enter behave normally
  const contentAfterPrefix = lineText.replace(/^(?:•|\d+\.)\s*/, "").trim();
  e.preventDefault();
  if(!contentAfterPrefix){
    // Enter on an empty bullet/number line ends the list -- delete the
    // lone prefix that's already on this line and just start a plain
    // new line, matching how most list editors (Word, Docs) behave
    // instead of leaving a stray "5. " marker with nothing after it.
    // Must find the LIVE DOM <br> before the caret (not the detached
    // fragment's clone used above just to read the text) via a
    // TreeWalker in document order, since contenteditable content can
    // have inline <b>/<i> nodes between line breaks.
    const walker = document.createTreeWalker(hostEl, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let lastLiveBr = null, node;
    while((node = walker.nextNode())){
      if(node === range.endContainer) break;
      if(node.nodeName === "BR") lastLiveBr = node;
    }
    const lineStart = document.createRange();
    if(lastLiveBr) lineStart.setStartAfter(lastLiveBr);
    else lineStart.setStart(hostEl, 0);
    lineStart.setEnd(range.endContainer, range.endOffset);
    lineStart.deleteContents();
    document.execCommand("insertHTML", false, "<br>");
  } else if(bulletMatch){
    document.execCommand("insertHTML", false, "<br>• ");
  } else {
    const nextNum = parseInt(numberMatch[1], 10) + 1;
    document.execCommand("insertHTML", false, `<br>${nextNum}. `);
  }
  hostEl.dispatchEvent(new Event("input", {bubbles:true}));
});
function applySelectionCommand(cmd, hostEl, extra){
  if(cmd === "bold" || cmd === "italic" || cmd === "underline"){
    document.execCommand(cmd);
  } else if(cmd === "size-up" || cmd === "size-down" || cmd === "set-size"){
    const sel = window.getSelection();
    if(!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const anchorEl = sel.anchorNode.nodeType === Node.ELEMENT_NODE ? sel.anchorNode : sel.anchorNode.parentElement;
    const currentPx = parseFloat(getComputedStyle(anchorEl).fontSize) || 15;
    const nextPx = cmd === "set-size" ? extra : Math.max(8, Math.min(72, currentPx + (cmd === "size-up" ? 2 : -2)));
    const span = document.createElement("span");
    span.style.fontSize = nextPx + "px";
    try{
      span.appendChild(range.extractContents());
      range.insertNode(span);
      // Reselect the (now-wrapped) content so repeated A+/A- clicks on
      // the same selection keep working instead of collapsing to nothing.
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(newRange);
    } catch(e){ /* a selection spanning mismatched tag boundaries can throw — no-op rather than corrupt the content */ }
  } else if(cmd === "font"){
    // Same span-wrap approach as size-up/size-down above, but sets
    // font-family instead of font-size. sanitizeInlineHtml() already
    // only ever preserved a SPAN's font-size inline style (see its own
    // comment) -- extended there too so this survives the same strip
    // pass every other edit already goes through.
    const sel = window.getSelection();
    if(!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const span = document.createElement("span");
    span.style.fontFamily = extra;
    try{
      span.appendChild(range.extractContents());
      range.insertNode(span);
      sel.removeAllRanges();
    } catch(e){ /* see size-up/size-down's identical catch above */ }
  }
  hostEl.dispatchEvent(new Event("input", {bubbles:true}));
}
let __toastTimer = null;
function showToast(message, isError){
  let el = document.getElementById("appToast");
  if(!el){
    el = document.createElement("div");
    el.id = "appToast";
    el.className = "app-toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.toggle("error", !!isError);
  el.classList.add("show");
  clearTimeout(__toastTimer);
  __toastTimer = setTimeout(() => el.classList.remove("show"), isError ? 7000 : 3500);
}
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
// "When I click onto content like a pattern section, the edit bar
// should auto move you to the content header edit menu, and the font
// options should be there" -- clicking into any section/text block's
// heading or body now switches the sidebar to the Content tab (if not
// already there) and shows that block's text-style controls (size,
// font, color, align, bullets/numbers) right in the sidebar, instead of
// requiring a separate click on the floating "Edit" button/popover.
let focusedContentBlockIdx = null;
document.addEventListener("focusin", (e) => {
  // "Can you make elements on the overview clickable" -- info-box
  // fields (content.info.N.*) don't bind to a content-blocks index the
  // way sections/text do, and their actual editing controls (box
  // style, background color) live in the Style tab's "Info Box Style"
  // group, not Content -- so this needs its own branch rather than
  // reusing the content.blocks regex below. Also force-expands that
  // group (every sidebar group starts collapsed by default -- same
  // discoverability issue as the "Overview Page" group for the
  // abbreviations-in-overview toggle), or jumping there would land on
  // a tab with nothing visibly different.
  const infoEl = e.target.closest(".val, label");
  if(infoEl && infoEl.closest(".info-item")){
    const bind = infoEl.getAttribute("data-bind") || "";
    if(/^content\.info\.\d+\./.test(bind)){
      collapsedGroups.delete("Info Box Style");
      if(currentTab !== "style") switchTab("style");
      else renderSidebar();
      return;
    }
  }
  const el = e.target.closest(".body-text, .block-heading");
  if(!el) return;
  const bind = el.getAttribute("data-bind") || "";
  const m = bind.match(/^content\.blocks\.(\d+)\./);
  if(!m) return;
  const idx = +m[1];
  if(focusedContentBlockIdx === idx && currentTab === "content") return; // already showing it
  focusedContentBlockIdx = idx;
  if(currentTab !== "content") switchTab("content");
  else renderSidebar();
});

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
    if(group.classList.contains("no-collapse")) return;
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
  let lintHtml = "";
  {
    const canvasEl = document.getElementById("canvas");
    const warnings = [];
    if(canvasEl){
      const px = parseFloat(getComputedStyle(canvasEl).fontSize) || 16;
      const pt = px / (96/72);
      if(pt < 12) warnings.push(`Body text is about ${pt.toFixed(1)}pt — most pattern-writing guides recommend at least 12pt for print legibility.`);
    }
    const RISKY_FONTS = ["Caveat", "Pacifico"];
    if(RISKY_FONTS.some(f => (state.design.bodyFont || "").includes(f))){
      warnings.push(`Your body font may not clearly distinguish "1" from "l" at small sizes — worth double-checking in a printed test page.`);
    }
    if(warnings.length){
      lintHtml = `<div class="lint-banner"><span class="lint-icon">⚠️</span><div><b>Legibility check:</b><br>${warnings.join("<br>")}</div></div>`;
    }
  }
  return `
  <p class="panel-title">Step 1</p>
  <p class="panel-sub">Set the look & feel. This applies to the whole pattern page.</p>
  ${lintHtml}

  <div class="group">
    <div class="group-label">Craft</div>
    <div class="craft-toggle">
      <button class="craft-btn${state.design.craft==="knitting"?' active':''}" data-craft="knitting">🥢 Knitting</button>
      <button class="craft-btn${state.design.craft==="crochet"?' active':''}" data-craft="crochet">🧶 Crochet</button>
      <button class="craft-btn${state.design.craft==="both"||!state.design.craft?' active':''}" data-craft="both">Both</button>
    </div>
    <p class="hint">Tailors craft-specific features (like inline stitch-count tags, which matter far more in crochet, and which abbreviations show first) to what you're actually writing. Doesn't change any text you've already typed.</p>
  </div>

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
        <div class="style-opt" data-v="classic">— Classic Rule</div>
        <div class="style-opt" data-v="smallcaps">Small Caps</div>
        <div class="style-opt" data-v="boxed">▭ Boxed</div>
        <div class="style-opt" data-v="minimalline">Minimal Underline</div>
      </div>
    </div>
    <div class="field">
      <label><input type="checkbox" id="f-showAbbrevInOverview"> Also show Abbreviations here</label>
      <p class="hint" style="margin-top:4px;">Moves your Abbreviations list onto this Overview page instead of further down the document.</p>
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
    <div class="field">
      <label><input type="checkbox" id="f-abbrevMatchInfoStyle"> Also style Abbreviations this way</label>
      <p class="hint" style="margin-top:4px;">Makes your Abbreviations list use this same card style and background instead of its own plain list look.</p>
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
        ${FONT_OPTIONS.map(f => `<option value="${f.value}">${f.label}</option>`).join("")}
      </select>
    </div>
    <div class="field">
      <label>Content column width</label>
      <div class="field-row"><input type="range" id="f-contentWidth" min="500" max="700" step="10"><span class="valtag" id="v-contentWidth"></span></div>
    </div>
    <div class="field">
      <label>Section text size</label>
      <div class="field-row"><input type="range" id="f-bodySize" min="12" max="22" step="1"><span class="valtag" id="v-bodySize"></span></div>
      <p class="hint" style="margin-top:4px;">Applies to every section/text block's body at once.</p>
    </div>
    <div class="field">
      <label>Section text alignment</label>
      <div class="segmented" id="g-bodyAlign">
        <button data-v="left">Left</button><button data-v="center">Center</button><button data-v="right">Right</button><button data-v="justify">Justify</button>
      </div>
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

  <div class="group no-collapse">
    <div class="group-label">Stickers</div>
    <p class="hint" style="margin-top:0;">Click to drop a sticker on the page — drag, resize and rotate it just like a photo.</p>
    <div class="sticker-grid" id="stickerGridStyle">
      ${STICKER_EMOJIS.map(e => `<button class="sticker-pick" data-emoji="${e}">${e}</button>`).join("")}
    </div>
  </div>
  `;
}

/* =========================================================
   CONTENT TAB
   ========================================================= */
function renderContentTab(){
  const focusedBlk = focusedContentBlockIdx !== null ? state.content.blocks[focusedContentBlockIdx] : null;
  const textStyleHtml = (focusedBlk && (focusedBlk.type === "section" || focusedBlk.type === "text")) ? `
  <div class="group no-collapse" id="contentTextStyleGroup">
    <div class="group-label">Text style — ${escapeHtml(focusedBlk.heading || "this block")}</div>
    <div class="field">
      <label>Size</label>
      <div class="field-row"><input type="range" id="ctsSize" min="12" max="30" step="1" value="${focusedBlk.styleFontSize || state.design.bodySize || 15}"><span class="valtag" id="ctsSizeVal">${focusedBlk.styleFontSize || state.design.bodySize || 15}px</span></div>
    </div>
    <div class="field">
      <label>Font</label>
      <select class="pe-select" id="ctsFont"><option value="">(page default)</option>${FONT_OPTIONS.map(f => `<option value="${f.value}" ${focusedBlk.styleFontFamily===f.value?"selected":""}>${f.label}</option>`).join("")}</select>
    </div>
    <div class="field">
      <label>Color</label>
      <div id="ctsColorMount"></div>
    </div>
    <div class="field">
      <label>Align</label>
      <div class="segmented" id="g-ctsAlign">
        <button data-v="left">Left</button><button data-v="center">Center</button><button data-v="right">Right</button>
      </div>
    </div>
    <div class="field">
      <label>List</label>
      <div class="btn-row">
        <button class="btn" id="ctsBullets" type="button">• Bullets</button>
        <button class="btn" id="ctsNumbers" type="button">1. Numbers</button>
      </div>
    </div>
    <button class="btn block" id="ctsReset" type="button" style="margin-top:2px;">Reset to default</button>
  </div>` : "";
  return `
  <p class="panel-title">Step 2</p>
  <p class="panel-sub">Edit text directly on the page — click any word to type. Use these controls to add/reorder blocks.</p>
  ${textStyleHtml}

  <div class="group no-collapse">
    <div class="group-label">Info boxes (sizing, gauge, needles…)</div>
    <button class="btn block" id="btnAddInfo">+ Add info box</button>
  </div>

  <div class="group no-collapse">
    <div class="group-label">Pattern blocks</div>
    <div class="btn-row">
      <button class="btn" id="btnAddText">+ Text block</button>
      <button class="btn" id="btnAddSection">+ Pattern section</button>
      <button class="btn" id="btnAddGallery">+ Photo block</button>
      <button class="btn" id="btnAddTable">+ Step-by-step table</button>
      <button class="btn" id="btnAddPagebreak">+ Page break</button>
    </div>
    <p class="hint">Text blocks are free-form (e.g. Abbreviations, Care). Pattern sections are for numbered rounds/rows. Photo blocks are a drag-and-drop gallery. Step-by-step tables are rows of "step text + a photo next to it" — good for tutorials. Page breaks force a new printed page at that point.</p>
  </div>

  <div class="group no-collapse">
    <div class="group-label">Quick-insert templates</div>
    <button class="btn block" id="btnAddCareTemplate">🧺 Add Care Instructions</button>
    <button class="btn block" id="btnAddToc" style="margin-top:8px;">📑 Add Table of Contents</button>
    <p class="hint">The table of contents auto-lists every pattern section &amp; text block by its heading, as a clickable jump link — and shows the printed page number once exported. Add/rename/reorder blocks and it updates itself.</p>
    <button class="btn block" id="btnAddAbbrevTemplate" style="margin-top:8px;">🧮 Add Abbreviations</button>
    <p class="hint">A proper abbreviations block — pick terms from a standard knit/crochet list, type your own, reorder into 1–3 columns. Each entry stays independently editable.</p>
  </div>

  <div class="group no-collapse">
    <div class="group-label">Pagination</div>
    <button class="btn block" id="btnRecalcBreaks">↻ Recalculate page breaks</button>
    <p class="hint">Auto-runs after most edits. Click this if a section still looks split after heavy editing.</p>
  </div>

  <div class="group no-collapse">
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

  <div class="group no-collapse">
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

  <div class="group no-collapse">
    <div class="group-label">Export PDF</div>
    <button class="btn primary block" id="btnExportPdfServer">⬇ Export PDF</button>
    <p class="hint">Renders the real, fully-paginated PDF server-side and opens it in a new tab (falls back to a direct download if your browser blocks the popup). This is the reliable path on every device, including iPad/iPhone Safari.</p>
    <button class="btn block" id="btnExportLargePrint" style="margin-top:8px;">🔎 Download Large-Print PDF</button>
    <p class="hint">Same pattern, regenerated at 22pt, single-column, high-contrast, for low-vision readers — no need to hand-build a separate accessible version.</p>
    <button class="btn block" id="btnPrint" style="margin-top:8px;">🖨 Print via browser (advanced)</button>
    <p class="hint">Uses your browser's own print engine instead of the server -- only use this if you specifically need browser print settings (a particular printer, paper tray, etc). <b>On iPad/iPhone Safari this is known to mis-paginate long patterns (e.g. splitting into many near-empty pages)</b> — use Export PDF above instead. On desktop, turn <b>ON</b> "Background graphics" and turn <b>OFF</b> "Headers and footers" in the print dialog's more settings.</p>
  </div>

  <div class="group no-collapse">
    <div class="group-label">Backup / Transfer</div>
    <button class="btn block" id="btnExportJson">Export JSON (full project)</button>
    <button class="btn block" id="btnImportJson" style="margin-top:8px;">Import JSON</button>
  </div>

  <div class="group no-collapse">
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
    el("f-bodySize").value = d.bodySize; el("v-bodySize").textContent = d.bodySize+"px";
    el("f-bodySize").oninput = e => { upd("bodySize", +e.target.value); el("v-bodySize").textContent = e.target.value+"px"; };
    setSeg("g-bodyAlign", d.bodyAlign, v => upd("bodyAlign", v));
    el("f-pageSize").value = d.pageSize; el("f-pageSize").oninput = e => { upd("pageSize", e.target.value); reflowPageBreaks(); };
    el("f-showGuides").checked = d.showGuides; el("f-showGuides").onchange = e => { upd("showGuides", e.target.checked); updateGuides(); };
    setSeg("g-overviewMode", d.overviewMode, v => { upd("overviewMode", v); render(); reflowPageBreaks(); });
    setSeg("g-overviewTitleStyle", d.overviewTitleStyle, v => upd("overviewTitleStyle", v), true);
    el("f-showAbbrevInOverview").checked = d.showAbbrevInOverview;
    el("f-showAbbrevInOverview").onchange = e => { upd("showAbbrevInOverview", e.target.checked); render(); reflowPageBreaks(); };

    setSeg("g-titleAlign", d.titleAlign, v => upd("titleAlign", v));
    setSeg("g-heroPad", d.heroPad, v => upd("heroPad", v));
    setSeg("g-heroMode", d.heroMode, v => {
      upd("heroMode", v);
      renderSidebar(); render(); reflowPageBreaks();
    });
    setSeg("g-heroBgMode", d.heroBgMode, v => upd("heroBgMode", v));
    setSeg("g-heroPattern", d.heroPattern, v => upd("heroPattern", v), true);
    setSeg("g-boxStyle", d.boxStyle, v => { upd("boxStyle", v); reflowPageBreaks(); }, true);
    el("f-abbrevMatchInfoStyle").checked = d.abbrevMatchInfoStyle;
    el("f-abbrevMatchInfoStyle").onchange = e => { upd("abbrevMatchInfoStyle", e.target.checked); render(); reflowPageBreaks(); };
    setSeg("g-sectionStyle", d.sectionStyle, v => { upd("sectionStyle", v); reflowPageBreaks(); }, true);

    mountColor(el("mount-heroTitleColor"), d.titleColor, v => upd("titleColor", v));
    mountColor(el("mount-heroBg"), d.heroBg, v => {
      upd("heroBg", v);
      // Only auto-flip a text color if the NEW background would make it
      // hard to read — preserves a manual choice that's already fine, only
      // rescues the case that was actually reported (a held-over text
      // color that no longer has enough contrast once the background
      // changes). Checks both title AND byline, same failure mode for both.
      let changed = false;
      if(contrastRatio(v, d.titleColor) < 3){ d.titleColor = contrastingTextColor(v); changed = true; }
      if(contrastRatio(v, d.heroText) < 3){ d.heroText = contrastingTextColor(v); changed = true; }
      if(changed){ applyDesign(); renderSidebar(); }
    });
    mountColor(el("mount-heroText"), d.heroText, v => {
      upd("heroText", v);
      if(contrastRatio(d.heroBg, v) < 3){
        d.heroText = contrastingTextColor(d.heroBg);
        applyDesign();
        renderSidebar();
      }
    });
    mountColor(el("mount-infoCardBg"), d.infoCardBg, v => upd("infoCardBg", v));
    mountColor(el("mount-sectionBg"), d.sectionBg, v => upd("sectionBg", v));
    mountColor(el("mount-accentColor"), d.accentColor, v => upd("accentColor", v));
    mountColor(el("mount-pageBg"), d.pageBg, v => upd("pageBg", v));
    mountColor(el("mount-footerBg"), d.footerBg, v => upd("footerBg", v));
  }

  if(currentTab === "content"){
    const focusedBlk = focusedContentBlockIdx !== null ? state.content.blocks[focusedContentBlockIdx] : null;
    if(focusedBlk && (focusedBlk.type === "section" || focusedBlk.type === "text") && el("contentTextStyleGroup")){
      setSeg("g-ctsAlign", focusedBlk.styleAlign || "", v => {
        focusedBlk.styleAlign = v;
        render(); markDirty();
      });
      const sizeSlider = el("ctsSize");
      const sizeVal = el("ctsSizeVal");
      sizeSlider.oninput = () => {
        focusedBlk.styleFontSize = +sizeSlider.value;
        sizeVal.textContent = sizeSlider.value + "px";
        render(); markDirty();
      };
      el("ctsFont").onchange = (e) => {
        focusedBlk.styleFontFamily = e.target.value || undefined;
        render(); markDirty();
      };
      mountColor(el("ctsColorMount"), focusedBlk.styleColor || "#1c1c22", v => {
        focusedBlk.styleColor = v;
        render(); markDirty();
      });
      el("ctsBullets").onclick = () => {
        toggleListPrefix(focusedBlk, false);
        render(); markDirty(); reflowPageBreaks();
      };
      el("ctsNumbers").onclick = () => {
        toggleListPrefix(focusedBlk, true);
        render(); markDirty(); reflowPageBreaks();
      };
      el("ctsReset").onclick = () => {
        delete focusedBlk.styleFontSize; delete focusedBlk.styleFontFamily; delete focusedBlk.styleColor; delete focusedBlk.styleAlign;
        render(); markDirty(); renderSidebar();
      };
    }
    el("btnAddInfo").onclick = () => { state.content.info.push({label:"New Field", value:"…", _htmlValue:true}); render(); markDirty(); };
    el("btnAddText").onclick = () => { addBlock("text"); };
    el("btnAddSection").onclick = (e) => { openSectionTypePopover(e.currentTarget); };
    el("btnAddGallery").onclick = () => { addBlock("gallery"); };
    el("btnAddTable").onclick = () => { addBlock("table"); };
    el("btnAddPagebreak").onclick = () => { addBlock("pagebreak"); };
    el("btnRecalcBreaks").onclick = () => reflowPageBreaks();
    el("btnAddCareTemplate").onclick = () => {
      state.content.blocks.push({
        id: mkId(), type: "text", heading: "Care Instructions",
        body: "Hand wash cold in a gentle wool-safe detergent.\nDo not wring — press out excess water in a towel.\nLay flat to dry, shaped as desired; keep out of direct sun.\nDo not tumble dry. Do not iron directly on the fabric.\nStore folded, not hung, to avoid stretching."
      });
      render(); markDirty(); reflowPageBreaks();
    };
    el("btnAddToc").onclick = () => addBlock("toc", 0);
    const abbrevBtn = el("btnAddAbbrevTemplate");
    if(abbrevBtn) abbrevBtn.onclick = () => {
      state.content.blocks.push({
        id: mkId(), type: "abbrev", heading: "Abbreviations", columns: 2,
        items: [
          {abbr:"k", def:"knit"}, {abbr:"p", def:"purl"}, {abbr:"st(s)", def:"stitch(es)"},
          {abbr:"rep", def:"repeat"},
        ]
      });
      render(); markDirty(); reflowPageBreaks();
    };
  }

  if(currentTab === "images" || currentTab === "style"){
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
  }
  if(currentTab === "images"){
    el("uploadZone").onclick = () => document.getElementById("imageUpload").click();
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
    el("btnExportPdfServer").onclick = () => exportPdfServer(el("btnExportPdfServer"), "", filename("pdf"));
    const largePrintBtn = el("btnExportLargePrint");
    if(largePrintBtn) largePrintBtn.onclick = () => exportPdfServer(largePrintBtn,
      // Large-print overrides: bump every text size way up, force single
      // column, and strip anything relying on color alone to carry meaning
      // — per the accessible-pattern research (22pt body text, no columns,
      // high contrast), rather than requiring a hand-built second PDF.
      `body, .content-block, .body-text, .chart-caption, .info-item{font-size:22pt !important; line-height:1.6 !important;}
       h1,.title{font-size:36pt !important;} h2,.block-heading{font-size:26pt !important;}
       .content-block{columns:1 !important; column-count:1 !important;}
       /* The Abbreviations block's own multi-column layout (.abbrev-grid)
          carries its OWN inline style="columns:N" set per-block by the
          column-count picker — forcing single-column on the outer
          .content-block wrapper alone doesn't reach this nested element,
          so at 2 or 3 columns the 22pt large-print text was overlapping/
          running together (e.g. "K2tog" and its definition colliding)
          because each column was far too narrow for 22pt glyphs. Must be
          forced single-column here too. */
       .abbrev-grid{columns:1 !important; column-count:1 !important;}
       *{color:#000 !important; background:#fff !important;}
       .content-block,.pattern-section{border:2px solid #000 !important;}`,
      filename("large-print.pdf"));
    el("btnExportJson").onclick = () => downloadFile(JSON.stringify(state, null, 2), filename("json"), "application/json");
    el("btnImportJson").onclick = () => document.getElementById("fileImport").click();
    el("btnReset").onclick = () => {
      openConfirmModal("Reset to the default sample? This clears your current edits.", () => {
        state = structuredClone(PRESETS.twisted); ensureDefaults();
        renderSidebar(); render(); markDirty();
      });
    };
  }

  function upd(key, val){ d[key] = val; applyDesign(); markDirty(); }
  document.querySelectorAll("[data-craft]").forEach(b => {
    b.onclick = () => { d.craft = b.dataset.craft; markDirty(); render(); renderSidebar(); };
  });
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

// Per-block style override — lets one section/text block's body deviate
// from the page-wide bodySize/bodyAlign/bodyFont defaults (size, font,
// color) plus bullet/numbered list formatting, all from one small panel
// instead of a separate "• List"/"1. List" button pair (which the user
// found confusing in isolation) plus no way to restyle a single section.
// `undefined` on any of these three fields means "inherit the page
// default" — only set what's actually been overridden, so a pattern-wide
// font/size/color change still reaches every block that hasn't opted out.
function openConfirmModal(message, onConfirm){
  document.querySelectorAll(".confirm-popover").forEach(p => p.remove());
  const wrap = document.createElement("div");
  wrap.className = "modal-overlay confirm-popover";
  wrap.style.display = "flex";
  wrap.innerHTML = `
    <div class="modal-box confirm-box">
      <p>${escapeHtml(message)}</p>
      <div class="pe-footer" style="border-top:none;padding:16px 0 0;">
        <button class="btn" id="cfCancel" type="button">Cancel</button>
        <button class="btn primary" id="cfOk" type="button">OK</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector("#cfCancel").onclick = close;
  wrap.querySelector("#cfOk").onclick = () => { close(); onConfirm(); };
}
// A contextual empty-body placeholder, generated from the section's own
// heading (e.g. heading "Notions" -> "Add Notions notes here") instead of
// one generic "Start typing here" for every section regardless of what
// it's actually for — makes an empty new section read as a clear prompt
// for THIS section specifically, not a blank unlabeled box.
// Shared rows+add-step markup for a table block, reused by BOTH the main
// canvas render() and the Guide wizard's inline table editor (previously
// the wizard only showed a collapsed "Chart added"-style confirmation
// badge for a table, with no way to actually see/edit its rows — per
// explicit request, this makes real editing possible from either place
// without the two ever drifting out of sync with each other.
function renderStepsTableRowsHtml(blk, i){
  const rows = blk.rows || [];
  return `
          <div class="steps-table">
            ${rows.map((row, j) => `
            <div class="steps-row" data-idx="${i}" data-j="${j}">
              <div class="steps-num">${j + 1}</div>
              <div class="steps-text" contenteditable="true" data-placeholder="Describe this step" data-bind="content.blocks.${i}.rows.${j}.text">${escapeHtml(row.text || "")}</div>
              <div class="steps-photo-cell">
                ${row.image
                  ? `<div class="steps-photo-wrap">
                      <img src="${row.image}">
                      <button class="steps-photo-replace" data-action="table-photo-replace" data-idx="${i}" data-j="${j}" title="Replace photo">⟳</button>
                      <button class="steps-photo-remove" data-action="table-photo-remove" data-idx="${i}" data-j="${j}" title="Remove photo">✕</button>
                    </div>`
                  : `<div class="steps-photo-dropzone" data-action="table-photo-add" data-idx="${i}" data-j="${j}">+ Photo</div>`}
              </div>
              <button class="steps-row-rm" data-action="table-row-rm" data-idx="${i}" data-j="${j}" title="Remove this step">✕</button>
            </div>`).join("")}
          </div>
          <button class="btn small" data-action="table-row-add" data-idx="${i}">+ Add step</button>`;
}
// Abbreviations is an auto-populated block present in every preset (and
// (previously added via the "lazy" random-fill slider, now removed), but it's its own top-level block
// type -- neither the "info" step's label/value specs NOR the "sections"
// step's section/chart/table list include it, so it was previously
// completely invisible anywhere in the wizard despite affecting the real
// page. Surfaced here, in the pattern-specs step, as a compact preview
// with add/remove per term -- per explicit feedback it "should also show
// up in the pattern specs portion of the guide."
function renderGuideAbbrevBox(){
  const idx = (state.content.blocks || []).findIndex(b => b.type === "abbrev");
  if(idx === -1){
    return `
      <div class="guide-add-row" id="guideAddAbbrev" style="margin-top:14px;">🔤 + Add an Abbreviations list</div>`;
  }
  const blk = state.content.blocks[idx];
  const items = blk.items || [];
  return `
    <div class="guide-abbrev-box" style="margin-top:14px;">
      <div class="gmr-table-head">
        <span class="gmr-icon">🔤</span>
        <span class="gmr-heading-input" style="font-weight:700;flex:1;">${escapeHtml(blk.heading || "Abbreviations")} <span style="font-weight:400;color:#8a8a92;font-size:12px;">(auto-included)</span></span>
        <button class="gmr-rm" data-media-rm="${idx}" title="Remove this whole list">✕</button>
      </div>
      <div class="guide-abbrev-chips">
        ${items.map((it, j) => `
        <span class="guide-abbrev-chip">
          <b>${escapeHtml(it.abbr)}</b> = ${escapeHtml(it.def)}
          <button data-abbrev-item-rm="${idx}" data-j="${j}" title="Remove">✕</button>
        </span>`).join("") || '<span class="hint" style="margin:0;">No terms yet.</span>'}
      </div>
      <button class="guide-media-btn" id="guideAbbrevAdd" data-abbrev-idx="${idx}" type="button" style="margin-top:8px;">+ Add abbreviation</button>
    </div>`;
}
function sectionBodyPlaceholder(heading){
  const h = (heading || "").trim();
  if(!h || h === "New Section" || h === "New Text Block") return "Start typing here";
  return `Add ${h} notes here`;
}
function blockStyleInline(blk){
  let s = "";
  if(blk.styleFontSize) s += `font-size:${blk.styleFontSize}px;`;
  if(blk.styleFontFamily) s += `font-family:${blk.styleFontFamily};`;
  if(blk.styleColor) s += `color:${blk.styleColor};`;
  if(blk.styleAlign) s += `text-align:${blk.styleAlign};`;
  return s;
}
// Replaces a native window.prompt() for the same job — prompt() is a
// blocking synchronous dialog that iOS/iPadOS does not render at all once
// the site is added to the home screen as a standalone PWA (it silently
// no-ops, which is exactly what "it doesn't work" on iPad looks like from
// the outside). A small in-page popover works identically everywhere.
// Still appends at the end of the block's body rather than at the text
// caret — a toolbar-button tap loses the contenteditable's selection on
// every platform, touch or not, so there is no real "cursor position" left
// to insert at by the time this fires.
function openStitchCountPicker(anchorBtn, blkIdx){
  document.querySelectorAll(".stitchcount-popover").forEach(p => p.remove());
  const blk = state.content.blocks[blkIdx];
  if(!blk) return;
  const r = anchorBtn.getBoundingClientRect();
  const pop = document.createElement("div");
  pop.className = "stitchcount-popover";
  pop.style.left = Math.min(r.left, window.innerWidth - 220) + "px";
  pop.style.top = (r.bottom + 8) + "px";
  pop.innerHTML = `
    <label>Stitch count to add</label>
    <div class="scp-row">
      <input type="number" id="scpInput" inputmode="numeric" pattern="[0-9]*" placeholder="e.g. 24" min="0">
      <button class="btn primary" id="scpAdd" type="button">Add</button>
    </div>
  `;
  document.body.appendChild(pop);
  const input = pop.querySelector("#scpInput");
  input.focus();
  const commit = () => {
    const trimmed = input.value.trim();
    if(!/^\d+$/.test(trimmed)){ showToast("Enter a plain number, e.g. 24", true); input.focus(); return; }
    blk.body = (blk.body ? blk.body.replace(/\s+$/, "") + " " : "") + `[${trimmed} sts]`;
    render(); markDirty(); reflowPageBreaks();
    pop.remove();
  };
  pop.querySelector("#scpAdd").onclick = commit;
  input.addEventListener("keydown", e => { if(e.key === "Enter") commit(); });
  setTimeout(() => {
    document.addEventListener("pointerdown", function closeOnce(ev){
      if(!ev.target.closest(".stitchcount-popover") && !ev.target.closest('[data-action="blk-stitchcount"]')){
        pop.remove();
        document.removeEventListener("pointerdown", closeOnce);
      }
    });
  }, 0);
}
// Bullet/numbered list toggles operate on the WHOLE block's body rather
// than the current selection — a toolbar-button click loses the
// contenteditable's caret/selection (same tradeoff as the stitch-count
// button), so per-line toggling on every non-blank line is the simplest
// reliable behavior. Clicking again removes the prefix it just added
// (detected by checking every non-blank line already matches); switching
// from one list type to the other replaces the old prefix. Body is now
// <br>-delimited HTML (see migrateBodyToHtml) rather than "\n"-delimited
// plain text — splits/joins on <br> instead, but otherwise unchanged;
// the bullet/number prefix itself is always added as plain text right at
// the start of a line, never INSIDE any inline <b>/<i> tag that line may
// contain, so this stays safe regardless of what formatting is present.
// Shared by the abbrev block's normal render position AND the overview
// page's "show abbreviations here too" toggle (see showAbbrevInOverview)
// -- one source of markup so both call sites can't drift out of sync.
function abbrevGridMarkup(blk, i){
  const items = blk.items || [];
  const cols = blk.columns || 2;
  const d = state.design;
  // "The abbreviations should look the same as the info cards, or at
  // least have the option to. The same menu to edit the way they look"
  // -- when on, reuses the EXACT SAME .info-wrap/.info-item classes (and
  // therefore the existing Info Box Style picker + color swatch, zero
  // new settings UI) instead of the plain flex-row list layout. abbr
  // becomes the card's small label, def becomes its value.
  const toolbar = `
          <div class="abbrev-toolbar">
            <div class="abbrev-col-picker">
              ${[1,2,3].map(n => `<button class="abbrev-col-btn${cols===n?' active':''}" data-action="abbrev-cols" data-idx="${i}" data-cols="${n}" title="${n} column${n>1?'s':''}">${n}</button>`).join("")}
            </div>
            <button class="btn small" data-action="abbrev-pick" data-idx="${i}">+ Add from standard list</button>
            <button class="btn small" data-action="abbrev-add-row" data-idx="${i}">+ Add custom</button>
          </div>`;
  if(d.abbrevMatchInfoStyle){
    return `${toolbar}
          <div class="info-wrap style-${d.boxStyle}" style="--info-bg:${d.infoCardBg};">
            ${items.length === 0 ? '<p class="toc-empty">Add abbreviations from the standard list or type your own.</p>' : items.map((it, j) => `
            <div class="info-item abbrev-row" data-idx="${i}" data-j="${j}">
              <label contenteditable="true" data-bind="content.blocks.${i}.items.${j}.abbr">${escapeHtml(it.abbr)}</label>
              <div class="val" contenteditable="true" data-bind="content.blocks.${i}.items.${j}.def">${escapeHtml(it.def)}</div>
              <button class="abbrev-reorder" data-action="abbrev-up" data-idx="${i}" data-j="${j}" title="Move up" ${j===0?"disabled":""}>↑</button>
              <button class="abbrev-reorder" data-action="abbrev-down" data-idx="${i}" data-j="${j}" title="Move down" ${j===items.length-1?"disabled":""}>↓</button>
              <button class="rm abbrev-rm" data-action="abbrev-rm" data-idx="${i}" data-j="${j}">✕</button>
            </div>`).join("")}
          </div>`;
  }
  return `${toolbar}
          <div class="abbrev-grid" style="columns:${cols};">
            ${items.length === 0 ? '<p class="toc-empty">Add abbreviations from the standard list or type your own.</p>' : items.map((it, j) => `
            <div class="abbrev-row" data-idx="${i}" data-j="${j}">
              <span class="abbrev-term" contenteditable="true" data-bind="content.blocks.${i}.items.${j}.abbr">${escapeHtml(it.abbr)}</span>
              <span class="abbrev-sep">—</span>
              <span class="abbrev-def" contenteditable="true" data-bind="content.blocks.${i}.items.${j}.def">${escapeHtml(it.def)}</span>
              <button class="abbrev-reorder" data-action="abbrev-up" data-idx="${i}" data-j="${j}" title="Move up" ${j===0?"disabled":""}>↑</button>
              <button class="abbrev-reorder" data-action="abbrev-down" data-idx="${i}" data-j="${j}" title="Move down" ${j===items.length-1?"disabled":""}>↓</button>
              <button class="abbrev-rm" data-action="abbrev-rm" data-idx="${i}" data-j="${j}" title="Remove">✕</button>
            </div>`).join("")}
          </div>`;
}
function toggleListPrefix(blk, makeNumbered){
  const lines = blk.body.split(/<br\s*\/?>/i);
  const nonBlank = lines.filter(l => l.replace(/<[^>]+>/g, "").trim());
  const already = nonBlank.length && nonBlank.every(l => makeNumbered ? /^\d+\.\s/.test(l.trim()) : /^•\s/.test(l.trim()));
  let n = 0;
  blk.body = lines.map(l => {
    const t = l.trim();
    if(!t.replace(/<[^>]+>/g, "").trim()) return l;
    const stripped = t.replace(/^(?:•|\d+\.)\s*/, "");
    if(already) return stripped;
    n++;
    return makeNumbered ? `${n}. ${stripped}` : `• ${stripped}`;
  }).join("<br>");
}
// Top-level so both the normal Content-tab chart dropzone AND the Guide
// wizard's section row (which has its own "add chart" button) can share
// one upload path instead of duplicating the FileReader logic.
// Shared with the main Content tab's gallery dropzone AND the Guide wizard's
// "+ Add a Gallery section" row — same extract-to-top-level-function pattern
// as attachInlinePhoto/setChartImageGlobal above, so neither caller needs its
// own copy of the FileReader/state-push logic.
function addFilesToGalleryGlobal(blkIdx, files, onDone){
  const blk = state.content.blocks[blkIdx];
  if(!blk || blk.type !== "gallery" || !files || !files.length) return;
  let pending = files.length;
  [...files].forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      blk.images.push({id: mkId(), src: reader.result});
      pending--;
      if(pending === 0){
        reflowPageBreaks();
        markDirty();
        if(onDone) onDone();
      }
    };
    reader.readAsDataURL(file);
  });
}
function setChartImageGlobal(blkIdx, file, onDone){
  const blk = state.content.blocks[blkIdx];
  if(!blk || blk.type !== "chart" || !file) return;
  const reader = new FileReader();
  reader.onload = () => {
    blk.image = reader.result;
    reflowPageBreaks();
    // render()'s pagination pass measures real DOM height synchronously,
    // right after this <img> is inserted — but an <img src="..."> (even a
    // data: URL) doesn't necessarily have its natural size available at
    // that exact instant, so the very first pagination pass can measure
    // this block as shorter than it actually is and let it overflow past
    // the page it landed on. Once the browser finishes decoding it (the
    // 'load' event, or immediately if it's already `.complete`), repaginate
    // once more with the REAL height now known.
    const imgEl = document.querySelector(`#block-${blk.id} .chart-image-wrap img`);
    if(imgEl && !imgEl.complete){
      imgEl.addEventListener("load", () => reflowPageBreaks(), { once: true });
    }
    if(onDone) onDone();
  };
  reader.readAsDataURL(file);
}
// Same sharing rationale as setChartImageGlobal above — the block-controls
// "add photo" button and the Guide wizard's per-section "add photo" button
// both attach a photo near/for a specific section/text block.
//
// Defaults to mode:"inline" (wraps into the section's own text flow).
// Used to default to "overlay" (pop-out/free-floating) on the theory that
// it's immediately visible wherever it lands -- but overlay photos don't
// reserve any space in the page's real document flow, so no amount of
// position-math tuning could stop them from occasionally overlapping
// whatever text comes right before or after their anchor once the page
// reflows (confirmed repeatedly: a photo "below the text" at attach time
// could still end up overlapping the NEXT section after a reflow/export,
// since nothing pushes that next section down to make room for it).
// Inline mode sidesteps the whole bug category: the image becomes part
// of the same real text flow as everything else, so the browser's own
// layout engine keeps it from ever overlapping neighboring content --
// "this is not working great" (overlay) for "just make photos go inline".
// A user who wants the old free-floating behavior can still switch an
// image to Overlay via the Images tab detail panel.
function attachInlinePhoto(blk, file, onDone){
  if(!blk || !file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if(!state.images) state.images = [];
    state.images.push({
      id: mkId(), src: reader.result, caption:"",
      mode:"inline", anchorId: blk.id,
      w: 200, float: "left", rotation: 0, shape:"square", frame:"none",
      z: state.images.length + 1
    });
    render(); reflowPageBreaks();
    if(onDone) onDone();
  };
  reader.readAsDataURL(file);
}
function openBlockStylePanel(anchorBtn, blkIdx){
  document.querySelectorAll(".block-style-popover").forEach(p => p.remove());
  const blk = state.content.blocks[blkIdx];
  if(!blk) return;
  const r = anchorBtn.getBoundingClientRect();
  const pop = document.createElement("div");
  pop.className = "block-style-popover";
  const popWidth = 240;
  pop.style.left = Math.min(Math.max(8, r.left), window.innerWidth - popWidth - 8) + "px";
  const estHeight = 300;
  const top = (r.bottom + 8 + estHeight <= window.innerHeight) ? r.bottom + 8 : Math.max(8, r.top - estHeight - 8);
  pop.style.top = top + "px";
  const size = blk.styleFontSize || state.design.bodySize || 15;
  pop.innerHTML = `
    <div class="bsp-head">
      <span>Section style</span>
      <button class="bsp-x" id="bspClose" title="Close" type="button">✕</button>
    </div>
    <div class="bsp-row">
      <label>Size</label>
      <div class="field-row"><input type="range" id="bspSize" min="12" max="30" step="1" value="${size}"><span class="valtag" id="bspSizeVal">${size}px</span></div>
    </div>
    <div class="bsp-row">
      <label>Font</label>
      <select class="pe-select" id="bspFont"><option value="">(page default)</option>${FONT_OPTIONS.map(f => `<option value="${f.value}" ${blk.styleFontFamily===f.value?"selected":""}>${f.label}</option>`).join("")}</select>
    </div>
    <div class="bsp-row">
      <label>Color</label>
      <div id="bspColorMount"></div>
    </div>
    <div class="bsp-row">
      <label>Align</label>
      <div class="segmented" id="g-bspAlign">
        <button data-v="left">Left</button><button data-v="center">Center</button><button data-v="right">Right</button>
      </div>
    </div>
    <div class="bsp-row">
      <label>List</label>
      <div class="btn-row">
        <button class="btn" id="bspBullets" type="button">• Bullets</button>
        <button class="btn" id="bspNumbers" type="button">1. Numbers</button>
      </div>
    </div>
    <button class="btn block" id="bspReset" type="button" style="margin-top:2px;">Reset to default</button>
  `;
  document.body.appendChild(pop);
  setSeg("g-bspAlign", blk.styleAlign || "", v => {
    blk.styleAlign = v;
    render(); markDirty();
  });
  const sizeSlider = pop.querySelector("#bspSize");
  const sizeVal = pop.querySelector("#bspSizeVal");
  sizeSlider.oninput = () => {
    blk.styleFontSize = +sizeSlider.value;
    sizeVal.textContent = sizeSlider.value + "px";
    render(); markDirty();
  };
  pop.querySelector("#bspFont").onchange = (e) => {
    blk.styleFontFamily = e.target.value || undefined;
    render(); markDirty();
  };
  mountColor(pop.querySelector("#bspColorMount"), blk.styleColor || "#1c1c22", v => {
    blk.styleColor = v;
    render(); markDirty();
  });
  pop.querySelector("#bspBullets").onclick = () => {
    toggleListPrefix(blk, false);
    render(); markDirty(); reflowPageBreaks();
  };
  pop.querySelector("#bspNumbers").onclick = () => {
    toggleListPrefix(blk, true);
    render(); markDirty(); reflowPageBreaks();
  };
  pop.querySelector("#bspReset").onclick = () => {
    delete blk.styleFontSize; delete blk.styleFontFamily; delete blk.styleColor; delete blk.styleAlign;
    render(); markDirty();
    pop.remove();
  };
  pop.querySelector("#bspClose").onclick = () => pop.remove();
  setTimeout(() => {
    document.addEventListener("pointerdown", function closeOnce(ev){
      if(!ev.target.closest(".block-style-popover") && !ev.target.closest('[data-action="blk-style"]')){
        pop.remove();
        document.removeEventListener("pointerdown", closeOnce);
      }
    });
  }, 0);
}

// Shared by the normal server-PDF export and the experimental large-print
// export — same request/response plumbing, the only difference is an
// extra CSS string appended after everything else so it can !important
// override sizing/color without duplicating the whole export flow.
//
// Also opens the finished PDF in a new tab, not just a download — printing
// an ALREADY-PAGINATED PDF file is reliable on every device/browser,
// because there's no live CSS-to-pages computation left to do (that's
// exactly the step that's inconsistent across engines, see the Export tab
// copy/skill notes on Chrome cover-truncation vs iPad Safari cover-bleed).
// Once the file exists, "print it" just means rendering fixed pages — the
// part every platform already does correctly.
// Builds the export-time HTML snapshot with each overlay photo (from the
// single shared #imglayer the live editor uses) reparented into the
// correct PAGE's own `.page-imglayer`, repositioned relative to THAT
// page's top instead of the whole stacked-canvas top. Operates on a
// detached clone — never touches the live editing DOM. This is the real,
// ground-truth fix for the old "overlay photo vanishes from a multi-page
// PDF export" bug: each `.page-box` is a single non-fragmenting box by
// construction (see render()'s pagination pass + updatePagePrintCss()),
// so an absolutely-positioned layer confined to ONE page-box can never hit
// WeasyPrint's containing-block-fragmentation limitation.
function buildExportHtml(){
  const stage = document.getElementById("canvasStage");
  const liveImgLayer = document.getElementById("imglayer");
  const clone = stage.cloneNode(true);
  const cloneImgLayer = clone.querySelector("#imglayer");
  if(cloneImgLayer) cloneImgLayer.remove(); // replaced by per-page layers below

  const livePageBoxes = Array.from(stage.querySelectorAll(".page-box"));
  const clonePageBoxes = Array.from(clone.querySelectorAll(".page-box"));
  const ranges = livePageBoxes.map(pb => ({ top: pb.offsetTop, bottom: pb.offsetTop + pb.offsetHeight }));
  clonePageBoxes.forEach(cpb => {
    const sub = document.createElement("div");
    sub.className = "page-imglayer";
    cpb.appendChild(sub);
  });

  const floatEls = liveImgLayer ? Array.from(liveImgLayer.children).filter(el => el.classList.contains("float-img")) : [];
  floatEls.forEach(el => {
    const top = parseFloat(el.style.top) || 0;
    let pageIdx = ranges.findIndex(r => top >= r.top - 1 && top < r.bottom);
    if(pageIdx === -1) pageIdx = top < (ranges[0] ? ranges[0].top : 0) ? 0 : ranges.length - 1;
    if(pageIdx < 0) pageIdx = 0;
    // An overlay photo attached via "Add photo" carries an anchorId (the
    // section/text block it was dropped next to) even though it's free-
    // floating by absolute position, not text flow. If reflow has since
    // moved that anchor block to a DIFFERENT page than this photo's
    // static x/y would otherwise put it on, prefer the anchor's actual
    // page -- "a section should always be on the same page as its
    // photo" is only possible to honor here since overlay mode has no
    // other relationship to the text at all.
    const imgState = (state.images || []).find(i => i.id === el.dataset.id);
    let localTop;
    if(imgState && imgState.anchorId){
      const anchorEl = stage.querySelector("#block-" + imgState.anchorId);
      if(anchorEl){
        const anchorPageIdx = livePageBoxes.findIndex(pb => pb.contains(anchorEl));
        if(anchorPageIdx !== -1 && anchorPageIdx !== pageIdx){
          // The stale absolute top (computed back when the photo was
          // first dropped, near wherever the anchor section was on ITS
          // page at the time) would otherwise go hugely negative/out-of-
          // bounds once reassigned to a different page's image layer --
          // reposition near the anchor block's OWN top on its new page
          // instead, same "near the section it was added from" placement
          // rule attachInlinePhoto() uses when a photo is first attached.
          pageIdx = anchorPageIdx;
          const anchorRect = anchorEl.getBoundingClientRect();
          const pageRect = livePageBoxes[pageIdx].getBoundingClientRect();
          localTop = (anchorRect.top - pageRect.top) + 20;
        }
      }
    }
    if(localTop === undefined) localTop = top - ranges[pageIdx].top;
    const elClone = el.cloneNode(true);
    elClone.style.top = localTop + "px";
    const target = clonePageBoxes[pageIdx] && clonePageBoxes[pageIdx].querySelector(".page-imglayer");
    if(target) target.appendChild(elClone);
  });

  return clone.outerHTML;
}

async function exportPdfServer(btn, extraCss, outName){
  const origLabel = btn.textContent;
  btn.textContent = "Rendering…"; btn.disabled = true;
  // "Why not Playwright" -- exactly right: this is now rendered by a REAL
  // headless Chromium (server-side, via Playwright), calling its native
  // print-to-PDF pipeline -- the same code path as a real browser's own
  // "Print -> Save as PDF", just scripted instead of needing a dialog.
  // Replaced two earlier approaches, both JS/Python reimplementations of
  // rendering that each had real gaps vs the live editor: WeasyPrint (a
  // from-scratch CSS engine that disagreed on font metrics/page sizing)
  // and client-side html2canvas (its own reimplementation of painting,
  // which didn't understand color-mix() and crashed the whole export).
  // A real browser understands 100% of the CSS the live editor itself
  // renders with, because it's the literal same renderer. Bonus: this
  // produces a real vector/selectable-text PDF, not a rasterized
  // screenshot-per-page like html2canvas did.
  let styleTag = null;
  try{
    if(extraCss){
      styleTag = document.createElement("style");
      styleTag.textContent = extraCss;
      document.head.appendChild(styleTag);
      await new Promise(r => setTimeout(r, 50));
    }
    const size = PAGE_SIZES[state.design.pageSize] || PAGE_SIZES.letter;
    // buildExportHtml() already does all the hard work: clones the real
    // canvas DOM, buckets every overlay photo onto its correct physical
    // page (by measured Y against real page-box boundaries) and
    // reassigns a photo to its anchor section's page if reflow moved
    // them apart -- unchanged from the WeasyPrint era, still correct.
    const canvasHtml = buildExportHtml();
    const cssHref = document.querySelector('link[href*="app.css"]').href;
    const cssText = await (await fetch(cssHref)).text();
    // Reuse the exact same print CSS the live on-screen guides and the
    // native Print button use (updatePagePrintCss) -- one source of
    // truth for pagination/bleed logic instead of a second copy.
    let printCss = document.getElementById("pagePrintStyle").textContent;
    printCss = printCss.replace(/@media\s+print\s*\{/, "").replace(/\}\s*$/, "");
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
      <style>${cssText}</style>
      <style>${printCss}</style>
      <style>body{margin:0;} .canvas{display:block !important;gap:0 !important;} .page-box{box-shadow:none !important;margin:0 auto !important;}</style>
      <style>${extraCss || ""}</style>
      </head><body>${canvasHtml}</body></html>`;
    const resp = await fetch("/export-pdf-playwright", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ html, base_url: location.href, width_in: size.w, height_in: size.h })
    });
    if(!resp.ok){ throw new Error(await resp.text()); }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = outName; a.click();
    URL.revokeObjectURL(url);
  } catch(err){
    showToast("PDF export failed: " + err.message, true);
  } finally {
    if(styleTag) styleTag.remove();
    btn.textContent = origLabel; btn.disabled = false;
  }
}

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
  title.style.fontWeight = d.titleWeight;
  title.style.letterSpacing = d.titleSpacing + "px";
  title.style.textTransform = d.titleCase;
  // Auto-shrink a long title so it doesn't grow past ~3 lines and bleed
  // into whatever else sits on the cover (a polaroid photo, the byline,
  // info boxes on a non-cover hero) -- titleSize is a fixed, manually-
  // chosen px value with no awareness of how many characters the title
  // actually has, so a long real pattern name at the default size could
  // wrap to 5+ lines and visually collide with the photo sitting right
  // below it. Shrinks in 2px steps down to a 20px floor (still legible)
  // rather than changing the user's own titleSize setting permanently.
  title.style.fontSize = d.titleSize + "px";
  {
    const maxLines = 3;
    const lineHeight = parseFloat(getComputedStyle(title).lineHeight) || d.titleSize * 1.2;
    let px = d.titleSize;
    let guard = 0;
    while(title.scrollHeight > lineHeight * maxLines + 4 && px > 20 && guard < 40){
      px -= 2;
      title.style.fontSize = px + "px";
      guard++;
    }
  }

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
  // Pre-computed color-mix() replacements (see mixColorToRgba comment) --
  // one custom property per distinct mix used anywhere in app.css, kept
  // in sync with --accent here since this is already the one place design
  // colors get pushed to CSS.
  canvas.style.setProperty("--accent-mix55-transparent", mixColorToRgba(d.accentColor, 55, "transparent"));
  canvas.style.setProperty("--accent-mix25-transparent", mixColorToRgba(d.accentColor, 25, "transparent"));
  canvas.style.setProperty("--accent-mix55-white", mixColorToRgba(d.accentColor, 55, "#fff"));
  canvas.style.setProperty("--accent-mix12-white", mixColorToRgba(d.accentColor, 12, "#fff"));
  canvas.style.setProperty("--accent-mix10-white", mixColorToRgba(d.accentColor, 10, "#fff"));
  // Also set on #imglayer (a SIBLING of #canvas, not a descendant) so
  // on-photo captions — which live there, not inside #canvas — can use the
  // same accent color. Duplicated rather than moved up to a shared parent
  // because PDF export snapshots only #canvas's own outerHTML, which would
  // silently lose the variable if it only lived on an ancestor.
  const imglayerEl = document.getElementById("imglayer");
  if(imglayerEl) imglayerEl.style.setProperty("--accent", d.accentColor);
  // canvas (#canvas) is now the PAGES ROOT, a flex column of real .page-box
  // children — page background/width/content-col are CSS custom props set
  // in render() (they inherit down to every .page-box) rather than styles
  // applied directly to #canvas itself, which is no longer page-shaped.
  canvas.style.fontFamily = d.bodyFont;
  canvas.style.setProperty("--body-size", (d.bodySize||15) + "px");
  canvas.style.setProperty("--body-align", d.bodyAlign || "left");
  const size = PAGE_SIZES[d.pageSize] || PAGE_SIZES.letter;
  const printablePx = Math.round((size.w - PAGE_MARGIN_IN * 2) * DPI);
  canvas.style.setProperty("--content-col", Math.min(d.contentWidth, printablePx - 60) + "px");

  // Full cover page: hero fills the fixed-height cover page-box exactly
  // (page-box height is set via the --page-h custom prop in render()).
  if(d.heroMode === "cover"){
    const printableHeightPx = Math.round((size.h - PAGE_MARGIN_IN * 2) * DPI);
    hero.style.minHeight = printableHeightPx + "px";
  } else {
    hero.style.minHeight = "";
  }

  const infoWrap = document.getElementById("infoWrap");
  // "box background button doesn't seem to change much" -- confirmed bug:
  // this only ever set the WRAPPER's own background, which is only
  // visible in the thin gaps BETWEEN boxes (display:flex;gap:22px) --
  // each individual .info-item has its OWN hardcoded background color
  // per style (card: #fff, colorful: per-item rainbow, etc.), completely
  // independent of this. Set a CSS custom property instead, inherited
  // down to every .info-item -- the styles where a plain/neutral
  // background actually makes sense (card/flat/outline/dashed) now
  // reference var(--info-bg, ...) instead of a hardcoded color (see
  // app.css). Left colorful/tag/pills alone -- those have deliberate
  // multi-color/accent-based treatments a single background color
  // would stomp on, and minimal/split/numbered are borderless full-
  // width divider rows with no real "box" to color in the first place.
  if(infoWrap){ infoWrap.className = "info-wrap style-" + d.boxStyle; infoWrap.style.background = ""; infoWrap.style.setProperty("--info-bg", d.infoCardBg); }

  const overviewGrid = document.getElementById("overviewGrid");
  if(overviewGrid){ overviewGrid.className = "overview-grid info-wrap style-" + d.boxStyle; overviewGrid.style.background = ""; overviewGrid.style.setProperty("--info-bg", d.infoCardBg); }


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
  // Real discrete-page architecture: every `.page-box` built by render() is
  // ALREADY a single, non-fragmenting, fixed-height box in the live editor
  // DOM (overflow:hidden, real measured content that fits by construction —
  // see the pagination pass in render()). Print/export CSS just needs to
  // turn each page-box into one real printed page: break-after:page between
  // them, full paper size, and zero page padding for the cover (full bleed)
  // vs. the standard margin-as-padding for every other page. Because each
  // page-box is a single atomic box that never itself gets fragmented by the
  // print engine, the absolutely-positioned per-page image layer inside it
  // (see buildExportHtml()) structurally cannot hit the old
  // containing-block-fragmentation bug — there's nothing left to fragment.
  tag.textContent = `
    @page { size: ${cssName}; margin: 0; }
    @media print {
      body { margin: 0 !important; }
      .canvas{ display:block !important; gap:0 !important; }
      .page-box{
        width: ${size.w}in !important; height: ${size.h}in !important;
        box-sizing: border-box !important; box-shadow:none !important;
        margin: 0 auto !important; overflow: hidden !important;
        break-after: page !important; break-inside: avoid !important;
        padding: ${m}in !important;
      }
      .page-box:last-child{ break-after: auto !important; }
      .page-box.page-box-cover{ padding: 0 !important; }
      .page-box.page-box-cover .hero.hero-cover{ min-height: 100% !important; height: 100% !important; }
      .page-number-tag{ display:none !important; }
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
   RENDER — real discrete-page architecture.

   Each physical page is a real, fixed-dimension DOM element (`.page-box`,
   sized to the exact US-Letter/A4/Legal printable area at the app's
   existing px-per-inch convention) instead of one unbounded-height
   `#canvas`. Cover (heroMode:"cover") is always page 1; the full-page
   overview (overviewMode:"full") is always page 2 when present. Every
   other content block flows into `.page-box.page-box-content` elements
   built by `paginateContent()` below, which measures REAL rendered
   element positions against the REAL fixed page-box height it just built
   (ground truth, not a guess about what WeasyPrint will later do) and
   pushes anything that would land within ~30px of the bottom margin onto
   a fresh page instead. #canvas is now the PAGES ROOT (a flex column of
   page-box children), not a page itself — see the cables-and-crochet-ops
   skill for the full rationale (kept `state.content.blocks` as the flat
   source of truth rather than nesting blocks inside pages, specifically
   so the ~40 existing `data-idx`-based block references didn't all need
   touching).
   ========================================================= */
function render(){
  // Clicking a button (align controls especially, since EVERY click calls
  // this function to rebuild the whole canvas) gives that button real
  // keyboard focus in a real browser click (CDP-synthesized clicks don't
  // reproduce this, which is why this bug never showed up in automated
  // testing here) — then the full DOM rebuild below destroys that now-
  // focused element. When the currently-focused element is removed from
  // the document, focus reverts to <body>, and some browsers treat that
  // as "scroll to the origin of the page" — exactly the reported "entire
  // page jumps to the top" on every align click. Explicitly saving and
  // restoring the scroll position makes render() safe to call from ANY
  // click handler regardless of what it does to focus, not just a patch
  // for align specifically.
  const savedScrollX = window.scrollX, savedScrollY = window.scrollY;
  const c = state.content;
  const canvas = document.getElementById("canvas"); // pages ROOT now, not a single page
  const isCover = state.design.heroMode === "cover";
  const d = state.design;

  const size = PAGE_SIZES[d.pageSize] || PAGE_SIZES.letter;
  const printablePx = Math.round((size.w - PAGE_MARGIN_IN * 2) * DPI);
  const pageHeightPx = Math.round((size.h - PAGE_MARGIN_IN * 2) * DPI);
  canvas.style.setProperty("--page-w", printablePx + "px");
  canvas.style.setProperty("--page-h", pageHeightPx + "px");
  canvas.style.setProperty("--page-bg", d.pageBg);
  canvas.style.setProperty("--page-pad", PAGE_INNER_PAD_PX + "px");

  const heroInner = `<div class="hero ${isCover ? "hero-cover" : ""}" id="heroBlock">
    <h1 id="titleEl" contenteditable="true" data-bind="content.title">${escapeHtml(c.title)}</h1>
    <p class="byline" id="bylineEl" contenteditable="true" data-bind="content.byline">${escapeHtml(c.byline)}</p>
  </div>`;

  // "Can the abbreviations be IN the overview section as well?" -- computed
  // once, appended to BOTH overview layouts below (full-page and compact).
  // Reuses the exact same abbrevGridMarkup() the block's own normal
  // position uses (which is skipped entirely when this toggle is on, see
  // that render branch above) -- same add/remove/reorder/column controls,
  // same data-bind paths, just relocated.
  const abbrevBlkIdx = d.showAbbrevInOverview ? c.blocks.findIndex(b => b.type === "abbrev") : -1;
  const abbrevInOverviewHtml = abbrevBlkIdx === -1 ? "" : `
    <div class="overview-abbrev-wrap">
      <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${abbrevBlkIdx}.heading">${escapeHtml(c.blocks[abbrevBlkIdx].heading)}</h2>
      ${abbrevGridMarkup(c.blocks[abbrevBlkIdx], abbrevBlkIdx)}
    </div>`;

  const overviewHtml = `<h1 class="overview-title style-${d.overviewTitleStyle}">Overview</h1>
    <div class="overview-grid info-wrap" id="overviewGrid">
      ${c.info.map((item, i) => `
      <div class="overview-card info-item" data-idx="${i}"${item.widthPx ? ` style="flex-basis:${item.widthPx}px;width:${item.widthPx}px;"` : ""}>
        <button class="rm" data-action="rm-info" data-idx="${i}">✕</button>
        <label class="overview-card-label" contenteditable="true" data-bind="content.info.${i}.label">${escapeHtml(item.label)}</label>
        <div class="overview-card-value val body-text" contenteditable="true" data-bind="content.info.${i}.value" data-bind-html="true">${item.value || ""}</div>
        <div class="info-resize-handle" data-info-resize="${i}" title="Drag to resize"></div>
      </div>`).join("")}
    </div>
    <div class="add-info-row"><button class="btn" id="addInfoBtn">+ Add info field</button></div>
    ${abbrevInOverviewHtml}`;

  const infoWrapHtml = `<div class="info-wrap" id="infoWrap">
    ${c.info.map((item, i) => `
    <div class="info-item" data-idx="${i}"${item.widthPx ? ` style="flex-basis:${item.widthPx}px;width:${item.widthPx}px;"` : ""}>
      <button class="rm" data-action="rm-info" data-idx="${i}">✕</button>
      <label contenteditable="true" data-bind="content.info.${i}.label">${escapeHtml(item.label)}</label>
      <div class="val body-text" contenteditable="true" data-bind="content.info.${i}.value" data-bind-html="true">${item.value || ""}</div>
      <div class="info-resize-handle" data-info-resize="${i}" title="Drag to resize"></div>
    </div>`).join("")}
    </div><div class="add-info-row"><button class="btn" id="addInfoBtn">+ Add info field</button></div>
    ${abbrevInOverviewHtml}`;

  // Build one HTML chunk per content block (UNCHANGED templates from the
  // old single-flat-string render — just collected per-chunk instead of
  // concatenated, so the pagination pass below can measure+place each one
  // individually). `forceBreakAfter` marks a manual page-break block.
  const blockChunks = [];
  c.blocks.forEach((blk, i) => {
    let html = ""; // shadows nothing outside this closure — safe per-iteration buffer
    if(blk.type === "pagebreak"){
      html += `<div class="pagebreak-marker" data-idx="${i}">
        <span>Page Break</span>
        <button class="rm-break" data-action="rm-block" data-idx="${i}">✕</button>
      </div>`;
      blockChunks.push({html, idx:i, forceBreakAfter:true});
      return;
    }
    const tag = blk.type === "section" ? "pattern-section content-block" : "content-block";
    // Sections can never end up stuck collapsed with no way to un-collapse
    // them now that both the button AND the tag-click toggle are disabled
    // for this type (see collapseBtn below) — forcing this to false here
    // also covers any pattern saved before this change with a section that
    // was already collapsed.
    const isCollapsed = false;
    const collapseBtn = "";
    if(blk.type === "toc"){
      // Auto-lists every OTHER block with a real heading (section/text —
      // gallery/chart headings are usually just "Photos"/"Chart" and add
      // noise) as a jump link. `target-counter(attr(href), page)` is a
      // real WeasyPrint/print-CSS feature (see app.css) that fills in the
      // printed page number for each link with NO page-layout math needed
      // here — it reads whatever page the linked block's own `id="block-…"`
      // anchor actually landed on after pagination.
      const entries = c.blocks.filter(o => o.id !== blk.id && (o.type === "section" || o.type === "text" || o.type === "abbrev") && o.heading && o.heading.trim());
      html += `<div class="${tag} toc-block${isCollapsed ? ' collapsed' : ''}" data-idx="${i}" id="block-${blk.id}">
        <span class="block-tag type-toc" data-idx="${i}">Table of Contents</span>
        <div class="block-controls">
          ${collapseBtn}
          <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
          <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
          <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
        </div>
        <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
        <div class="block-inner">
          ${entries.length === 0 ? '<p class="toc-empty">Add pattern sections or text blocks below and they\'ll show up here automatically.</p>' : `
          <ol class="toc-list">
            ${entries.map(o => `<li><a class="toc-link" href="#block-${o.id}">${escapeHtml(o.heading)}</a></li>`).join("")}
          </ol>`}
        </div>
      </div>`;
      blockChunks.push({html, idx:i});
      return;
    }
    if(blk.type === "abbrev"){
      // "Can the abbreviations be IN the overview section as well?" --
      // when that toggle is on, the overview page (see overviewHtml/
      // infoWrapHtml below) renders this exact same grid already, so
      // skip the block's own normal position entirely rather than
      // showing the same editable list twice in one document. The
      // block itself is NOT deleted (still a real entry in
      // state.content.blocks, still reorderable/restorable by turning
      // the toggle back off) -- this only affects where it renders.
      if(d.showAbbrevInOverview) return;
      html += `<div class="${tag} abbrev-block${isCollapsed ? ' collapsed' : ''}" data-idx="${i}" id="block-${blk.id}">
        <span class="block-tag type-abbrev" data-idx="${i}">Abbreviations</span>
        <div class="block-controls">
          ${collapseBtn}
          <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
          <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
          <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
        </div>
        <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
        <div class="block-inner">
          ${abbrevGridMarkup(blk, i)}
        </div>
      </div>`;
      blockChunks.push({html, idx:i});
      return;
    }
    if(blk.type === "gallery"){
      html += `<div class="${tag} gallery-block${isCollapsed ? ' collapsed' : ''}" data-idx="${i}" id="block-${blk.id}">
        <span class="block-tag type-gallery" data-idx="${i}">Photo Block</span>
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
      blockChunks.push({html, idx:i});
      return;
    }
    if(blk.type === "table"){
      const rows = blk.rows || [];
      html += `<div class="${tag} steps-table-block${isCollapsed ? ' collapsed' : ''}" data-idx="${i}" id="block-${blk.id}">
        <span class="block-tag type-table" data-idx="${i}">Step-by-Step Table</span>
        <div class="block-controls">
          ${collapseBtn}
          <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
          <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
          <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
        </div>
        <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
        <div class="block-inner">
          ${renderStepsTableRowsHtml(blk, i)}
        </div>
      </div>`;
      blockChunks.push({html, idx:i});
      return;
    }
    if(blk.type === "chart"){
      html += `<div class="${tag} chart-block${isCollapsed ? ' collapsed' : ''}" data-idx="${i}" id="block-${blk.id}">
        <span class="block-tag type-chart" data-idx="${i}">Chart</span>
        <div class="block-controls">
          ${collapseBtn}
          <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
          <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
          <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
        </div>
        <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
        <div class="block-inner">
          ${blk.image ? `
            <div class="chart-align-row">
              <button data-chart-align="left" data-blk="${i}" class="${(blk.chartAlign||'center')==='left'?'active':''}" title="Align left">⬅</button>
              <button data-chart-align="center" data-blk="${i}" class="${(blk.chartAlign||'center')==='center'?'active':''}" title="Center">⬌</button>
              <button data-chart-align="right" data-blk="${i}" class="${(blk.chartAlign||'center')==='right'?'active':''}" title="Align right">➡</button>
              <button data-chart-rounded="${i}" class="${blk.chartRounded?'active':''}" title="Toggle rounded corners">⬜ Round corners</button>
            </div>
            <div class="chart-image-wrap align-${blk.chartAlign||'center'}${blk.chartRounded ? ' rounded' : ''}" style="width:${blk.chartWidth || 60}%;">
              <img src="${blk.image}">
              <button class="chart-replace" data-blk="${i}" title="Replace image">⟳ Replace</button>
              <button class="chart-remove" data-blk="${i}" title="Remove image">✕</button>
              <div class="chart-resize-handle" data-blk="${i}" title="Drag to resize"></div>
            </div>` : `<div class="gallery-dropzone chart-dropzone" data-chart="${i}">+ Upload chart image</div>`}
          <div class="chart-caption" contenteditable="true" data-bind="content.blocks.${i}.caption">${escapeHtml(blk.caption || "Chart caption / key…")}</div>
        </div>
      </div>`;
      blockChunks.push({html, idx:i});
      return;
    }
    const inlineImgs = (state.images || []).filter(img => img.mode === "inline" && img.anchorId === blk.id);
    const inlineHtml = inlineImgs.map(img => `
      <div class="inline-img-wrap shape-${img.shape} frame-${img.frame || "none"} float-${img.float}${img.transparentBg ? " bg-transparent" : ""}" data-id="${img.id}" style="width:${img.w}px;transform:rotate(${img.rotation||0}deg);">
        <div class="inline-img-toolbar">
          <button data-inline-act="edit" data-id="${img.id}" class="ib-edit" title="Open full photo editor">Edit</button>
          <button data-inline-act="rot90" data-id="${img.id}" title="Rotate 90°">⟳90°</button>
          <button data-inline-act="rmbg" data-id="${img.id}" title="Remove background">✂️</button>
          <button data-inline-act="align-left" data-id="${img.id}" title="Align left" class="${(img.float==='left'||!img.float)?'active':''}">⬅</button>
          <button data-inline-act="align-center" data-id="${img.id}" title="Center (full width, text stops wrapping)" class="${img.float==='center'?'active':''}">⬌</button>
          <button data-inline-act="align-right" data-id="${img.id}" title="Align right" class="${img.float==='right'?'active':''}">➡</button>
          <button data-inline-act="free" data-id="${img.id}" title="Pop out — drag it anywhere">🧷</button>
          <button data-inline-act="del" data-id="${img.id}" title="Delete">✕</button>
        </div>
        <div class="inline-photo-clip">
          <img src="${img.src}" style="object-position:${img.focalX ?? 50}% ${img.focalY ?? 50}%;transform:scale(${img.focalZoom || 1});transform-origin:${img.focalX ?? 50}% ${img.focalY ?? 50}%;">
        </div>
        <div class="inline-resize-handle" data-id="${img.id}" title="Drag to resize — text reflows live"></div>
      </div>`).join("");
    html += `<div class="${tag}${isCollapsed ? ' collapsed' : ''}" data-idx="${i}" id="block-${blk.id}">
      <span class="block-tag type-${blk.type}" data-idx="${i}">${blk.type === "section" ? "Pattern Section" : "Text Block"}</span>
      <div class="block-controls">
        ${collapseBtn}
        <button data-action="blk-photo" data-idx="${i}" title="Add progress photo">🖼️</button>
        ${blk.type === "section" && state.design.craft !== "knitting" ? `<button data-action="blk-stitchcount" data-idx="${i}" title="Add a stitch-count tag to the end of this section">🔢</button>` : ""}
        <button data-action="blk-style" data-idx="${i}" title="Edit text style — size, font, color, lists">Edit</button>
        <button data-action="blk-up" data-idx="${i}" title="Move up">↑</button>
        <button data-action="blk-down" data-idx="${i}" title="Move down">↓</button>
        <button data-action="blk-rm" data-idx="${i}" title="Delete">✕</button>
      </div>
      <h2 class="block-heading" contenteditable="true" data-bind="content.blocks.${i}.heading">${escapeHtml(blk.heading)}</h2>
      <div class="block-inner">
        ${inlineHtml}
        <div class="body-text" contenteditable="true" data-bind="content.blocks.${i}.body" data-bind-html="true" data-placeholder="${escapeHtml(sectionBodyPlaceholder(blk.heading))}" style="${blockStyleInline(blk)}">${(blk.body || "").replace(/\[(\d+)\s*sts?\]/gi, '<span class="stitch-badge">[$1 sts]</span>')}</div>
      </div>
    </div>`;
    blockChunks.push({html, idx:i});
  });

  const addBlockBtnHtml = `<div class="add-block-row"><button class="btn" id="addBlockBtn">+ Add pattern section</button></div>`;
  const footerHtml = `<div class="footer">
    <div class="thanks" contenteditable="true" data-bind="content.footer.thanks">${escapeHtml(c.footer.thanks)}</div>
    <div class="msg" contenteditable="true" data-bind="content.footer.msg">${escapeHtml(c.footer.msg)}</div>
    <div class="links" id="linksRow">
      ${c.footer.links.map((l,i)=>`<span contenteditable="true" data-bind="content.footer.links.${i}">${escapeHtml(l)}</span>`).join("")}
      <button id="addLinkBtn" style="border:none;background:none;color:#999;cursor:pointer;">+ link</button>
    </div>
    <div class="email" contenteditable="true" data-bind="content.footer.email">${c.footer.email ? "✉ " + escapeHtml(c.footer.email) : "✉ (click to add contact email)"}</div>
  </div>`;

  // ---- build real discrete page-box DOM elements ----
  canvas.innerHTML = "";
  const pages = [];
  function newPage(kind){
    const box = document.createElement("div");
    box.className = "page-box page-box-" + kind;
    canvas.appendChild(box);
    const rec = {kind, el: box};
    pages.push(rec);
    return rec;
  }
  function appendNode(pageRec, htmlStr){
    const tmp = document.createElement("div");
    tmp.innerHTML = htmlStr;
    const node = tmp.firstElementChild;
    if(node) pageRec.el.appendChild(node);
    return node;
  }

  // Page 1: cover (forced), full-bleed — edge-to-edge via zero page padding
  // (see .page-box-cover in app.css), sized to exactly one page.
  if(isCover){
    const coverPage = newPage("cover");
    appendNode(coverPage, heroInner);
  }

  // Page 2 (or whichever position it occupies when there's no cover):
  // full-page overview, forced onto its own page, never sharing a page
  // with anything else.
  if(d.overviewMode === "full"){
    const overviewPage = newPage("overview");
    appendNode(overviewPage, `<div class="overview-page-wrap" id="overviewPageWrap">${overviewHtml}</div>`);
  }

  // Remaining flowing content: hero+info (only when NOT already consumed
  // by a forced cover/full-overview page above), then every content block
  // in order, then the add-block button and footer. Flows across as many
  // `.page-box.page-box-content` pages as actually needed, decided by REAL
  // measurement below (ground truth against the fixed page-box height we
  // just built), not a prediction of a different renderer's behavior.
  const flowChunks = [];
  if(!isCover) flowChunks.push({html: heroInner});
  if(d.overviewMode !== "full") flowChunks.push({html: infoWrapHtml});
  blockChunks.forEach(bc => flowChunks.push(bc));
  flowChunks.push({html: addBlockBtnHtml});
  flowChunks.push({html: footerHtml});

  const BOTTOM_CLEARANCE_PX = PAGE_INNER_PAD_PX; // user's explicit "30px of white space or push to next page"
  let currentPage = newPage("content");
  flowChunks.forEach(chunk => {
    const node = appendNode(currentPage, chunk.html);
    if(!node) return;
    const isFirstOnPage = currentPage.el.children.length === 1;
    if(!isFirstOnPage){
      const pageBottomLimit = currentPage.el.getBoundingClientRect().bottom - BOTTOM_CLEARANCE_PX;
      const nodeBottom = node.getBoundingClientRect().bottom;
      if(nodeBottom > pageBottomLimit){
        // Real overflow, measured against the real fixed page box — push
        // this node (and everything after it, within this page) to a
        // fresh page instead of letting it get cut off.
        currentPage.el.removeChild(node);
        currentPage = newPage("content");
        currentPage.el.appendChild(node);
      }
    }
    if(chunk.forceBreakAfter){
      currentPage = newPage("content");
    }
  });
  // Drop any trailing page left empty by a manual page-break at the very end.
  for(let k = pages.length - 1; k >= 0; k--){
    if(pages[k].kind === "content" && pages[k].el.children.length === 0){
      pages[k].el.remove();
      pages.splice(k, 1);
    } else break;
  }

  // Cosmetic "like slides" page-number tag per page (editor-only — see the
  // @media print override in app.css that hides it). Satisfies the user's
  // literal ask to have each page "tagged" (cover = pg1, etc).
  pages.forEach((p, idx) => {
    const tagEl = document.createElement("div");
    tagEl.className = "page-number-tag";
    tagEl.textContent = (p.kind === "cover" ? "Cover — " : p.kind === "overview" ? "Overview — " : "") + "Page " + (idx + 1);
    p.el.appendChild(tagEl);
  });

  // Persist the just-computed pagination as an inspectable record
  // (state.content.pages) — always recomputed fresh here, never hand-
  // authored; kept mainly for debugging/export and to satisfy a real
  // top-level "pages" concept in the data model.
  c.pages = pages.map((p, idx) => ({
    kind: p.kind,
    pageNumber: idx + 1,
    blockIndices: Array.from(p.el.querySelectorAll(".content-block[data-idx], .pagebreak-marker[data-idx]")).map(e => +e.dataset.idx)
  }));

  applyDesign();
  wireContentEvents();
  renderImages();
  renderInlineCaptions();
  // Guard against the pagination pass above measuring block heights
  // BEFORE a just-inserted image has actually finished decoding. Every
  // <img> gets rebuilt fresh on every render() (innerHTML = ""), and
  // img.complete is genuinely not guaranteed true synchronously even for
  // a cached/data: URI image per spec — so a section with a freshly
  // attached photo or chart (the Guide wizard's photo/chart attach
  // buttons are the most common trigger, since each one calls render()
  // immediately after inserting the image) can get measured as shorter
  // than it actually is, and NOT get pushed to the next page even though
  // it visually overflows once the image resolves.
  // IMPORTANT: track attempted src values in a module-level Set, not a
  // per-call local — render() rebuilds every <img> from scratch every
  // time (even ones that already resolved ages ago still look "fresh" on
  // the next render()'s first synchronous check), so without this a
  // permanently broken image URL (404, bad src) would re-trigger its
  // 'error' handler -> render() -> recreate the same broken <img> -> fire
  // 'error' again, forever. Attempting each distinct src exactly once is
  // enough: a real successful load is cached by the browser, so a
  // recreated <img> with the same src reads complete=true immediately on
  // every subsequent render(), and a permanently-broken one simply never
  // gets retried again after its first (harmless) failure.
  document.querySelectorAll("#canvas img").forEach(imgEl => {
    if(imgEl.complete || pendingImageLoads.has(imgEl.src)) return;
    pendingImageLoads.add(imgEl.src);
    const reflow = () => render();
    imgEl.addEventListener("load", reflow, { once: true });
    imgEl.addEventListener("error", reflow, { once: true });
  });
  // Restore scroll position synchronously (see the comment at the top of
  // this function) — a focus-loss-triggered scroll reset from the DOM
  // rebuild above gets immediately corrected here, in the same tick.
  // Deliberately NOT also deferring a check to the next animation frame:
  // render() fires on every keystroke (via the [data-bind] input listener
  // below), so a deferred restore could fight a legitimate scroll the user
  // makes in between — only the synchronous case actually needs covering.
  if(window.scrollX !== savedScrollX || window.scrollY !== savedScrollY){
    window.scrollTo(savedScrollX, savedScrollY);
  }
}

// Re-renders the Guide wizard's own copy of the current step, but only
// if the guide is actually open right now — lets shared handlers (the
// table-block actions above) keep both the main canvas AND an embedded
// copy inside the wizard in sync, without forcing a pointless re-render
// of a closed/invisible modal on every single edit made via the canvas.
function refreshGuideIfOpen(){
  const overlay = document.getElementById("guideOverlay");
  if(overlay && overlay.style.display === "flex" && typeof renderGuideStep === "function"){
    renderGuideStep();
  }
}
function wireContentEvents(){
  document.querySelectorAll("[data-bind]").forEach(elm => {
    elm.addEventListener("input", () => {
      if(elm.hasAttribute("data-bind-html")){
        // Rich-text-capable field (section/text body): save the actual
        // markup, not innerText, so bold/italic/underline survive —
        // sanitized down to the same tiny whitelist a paste goes
        // through, so typing/formatting via any path (native browser
        // contenteditable shortcuts, paste, undo/redo) always lands in
        // the same safe shape.
        setPath(state, elm.getAttribute("data-bind"), sanitizeInlineHtml(elm.innerHTML));
        markDirty();
        return;
      }
      let text = elm.innerText.replace(/\n$/, "");
      if(elm.getAttribute("data-bind") === "content.footer.email"){
        text = text.replace(/^✉\s*/, "").replace(/\(click to add contact email\)/,"").trim();
      }
      setPath(state, elm.getAttribute("data-bind"), text);
      markDirty();
    });
    // Rich-text fields: intercept paste so formatting from an external
    // app (Canva, Word, Google Docs, etc) survives instead of getting
    // flattened to plain text — the single biggest complaint this fixes.
    // Reads clipboard HTML when present (falls back to plain text),
    // strips it to the same safe whitelist sanitizeInlineHtml() always
    // enforces, then inserts it at the caret via execCommand (still
    // broadly supported in Chromium/WebKit despite being "deprecated";
    // there's no equally simple non-deprecated caret-aware HTML-insert
    // primitive, and this runs entirely inside a contenteditable we
    // already sanitize on every input anyway).
    if(elm.hasAttribute("data-bind-html")){
      elm.addEventListener("paste", (e) => {
        e.preventDefault();
        const html = e.clipboardData.getData("text/html");
        const plain = e.clipboardData.getData("text/plain");
        const safe = html ? sanitizeInlineHtml(html) : escapeHtml(plain).replace(/\n/g, "<br>");
        document.execCommand("insertHTML", false, safe);
        elm.dispatchEvent(new Event("input", {bubbles:true}));
      });
    }
    // Deferred via setTimeout(fn, 0) rather than called directly from "blur": blur
    // fires synchronously as part of the browser's mousedown-driven focus-change
    // sequence, which happens BEFORE mouseup/click for whatever was just clicked --
    // reflowPageBreaks() calls render(), a full synchronous rebuild of every canvas
    // element including block-controls buttons, and a browser cancels click synthesis
    // entirely once its own mousedown target gets detached mid-gesture. Net effect
    // (found while testing the iPad blur safety net below): clicking a block's own
    // control button (e.g. its "🎨 Style" popover trigger) immediately after typing in
    // that block's body silently did nothing, because the click's own target was
    // destroyed and recreated out from under it before "click" could fire. setTimeout
    // guarantees running after the whole input-event sequence (mousedown, mouseup,
    // click) for the current gesture has already been dispatched -- by the time
    // render() actually runs, whatever was clicked has already had its own handler
    // fire normally against the still-intact original node. Deliberately NOT
    // requestAnimationFrame here: rAF doesn't reliably fire in a backgrounded/
    // automated tab (already hit and documented elsewhere in this codebase, for the
    // superseded html2canvas export path) -- confirmed by direct testing that an
    // rAF-deferred version of this exact fix silently never ran.
    if(elm.getAttribute("data-bind").startsWith("content.blocks.") || elm.getAttribute("data-bind").startsWith("content.info.")){
      elm.addEventListener("blur", () => setTimeout(() => reflowPageBreaks(), 0));
    }
  });

  const addInfoBtn = document.getElementById("addInfoBtn");
  if(addInfoBtn) addInfoBtn.onclick = () => { state.content.info.push({label:"New Field", value:"…", _htmlValue:true}); reflowPageBreaks(); };

  // "Maybe even letting the user resize the box the[m]selves" -- drags
  // an info-item's own flex-basis/width directly (the OTHER half of this
  // request, auto-sizing-to-content instead of a forced-equal grid
  // stretch, is a CSS-only change: see the .info-wrap.style-* rules in
  // app.css). Same pointerdown/move/up + getCanvasScale() drag-math
  // pattern as every other resize handle in this app (inline photo,
  // chart, caption rotate) -- divides the raw pointer delta by the
  // current canvas zoom so dragging tracks 1:1 with the cursor even when
  // the page is scaled down to fit a narrow viewport. Clamped to a
  // sane 100-640px range; applies live to BOTH the compact info-item
  // and the full-page overview-card copy of the SAME underlying
  // content.info[idx] entry, since the .info-resize-handle's
  // data-info-resize index addresses the shared array either way.
  document.querySelectorAll("[data-info-resize]").forEach(handle => {
    handle.addEventListener("pointerdown", (e) => {
      e.stopPropagation(); e.preventDefault();
      const idx = +handle.dataset.infoResize;
      const item = state.content.info[idx];
      if(!item) return;
      const itemEl = handle.closest(".info-item");
      const startX = e.clientX;
      const startW = itemEl.getBoundingClientRect().width;
      const scale = getCanvasScale();
      function onMove(ev){
        const w = Math.max(100, Math.min(640, startW + (ev.clientX - startX) / scale));
        item.widthPx = Math.round(w);
        document.querySelectorAll(`.info-item[data-idx="${idx}"]`).forEach(el => {
          el.style.flexBasis = item.widthPx + "px";
          el.style.width = item.widthPx + "px";
        });
      }
      function onUp(){
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        markDirty(); reflowPageBreaks();
      }
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
    });
  });

  document.querySelectorAll('[data-action="rm-info"]').forEach(b => b.onclick = () => { state.content.info.splice(+b.dataset.idx,1); reflowPageBreaks(); });

  const addBlockBtn = document.getElementById("addBlockBtn");
  if(addBlockBtn) addBlockBtn.onclick = () => addBlock("section");

  document.querySelectorAll('[data-action="blk-rm"]').forEach(b => b.onclick = () => { state.content.blocks.splice(+b.dataset.idx,1); reflowPageBreaks(); });
  document.querySelectorAll('[data-action="rm-block"]').forEach(b => b.onclick = () => { state.content.blocks.splice(+b.dataset.idx,1); reflowPageBreaks(); });
  document.querySelectorAll('[data-action="blk-stitchcount"]').forEach(b => {
    b.onclick = () => openStitchCountPicker(b, +b.dataset.idx);
  });
  // List formatting (bullets/numbers) moved into the per-block style panel
  // (openBlockStylePanel, blk-style button) alongside font size/family/
  // color — toggleListPrefix itself now lives at top-level scope since
  // that panel function needs to call it too.
  document.querySelectorAll('[data-action="blk-style"]').forEach(b => {
    b.onclick = () => openBlockStylePanel(b, +b.dataset.idx);
  });
  document.querySelectorAll('[data-action="abbrev-cols"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      if(!blk) return;
      blk.columns = +b.dataset.cols;
      render(); markDirty();
    };
  });
  document.querySelectorAll('[data-action="abbrev-add-row"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      if(!blk) return;
      if(!blk.items) blk.items = [];
      blk.items.push({abbr:"", def:""});
      render(); markDirty();
      const row = document.querySelector(`.abbrev-row[data-idx="${b.dataset.idx}"][data-j="${blk.items.length-1}"] .abbrev-term`);
      if(row) row.focus();
    };
  });
  document.querySelectorAll('[data-action="abbrev-rm"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      if(!blk || !blk.items) return;
      blk.items.splice(+b.dataset.j, 1);
      render(); markDirty();
    };
  });
  // "I would like the ability to re-order my entries as well" (abbreviations) --
  // same simple adjacent-index swap as any other plain array this app lets
  // the user reorder (info specs, guide wizard rows) -- blk.items is its
  // own clean array, not a mixed-type one, so no subset-index translation
  // is needed here (unlike reordering state.content.blocks itself).
  document.querySelectorAll('[data-action="abbrev-up"], [data-action="abbrev-down"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      if(!blk || !blk.items) return;
      const j = +b.dataset.j;
      const target = b.dataset.action === "abbrev-up" ? j - 1 : j + 1;
      if(target < 0 || target >= blk.items.length) return;
      [blk.items[j], blk.items[target]] = [blk.items[target], blk.items[j]];
      render(); markDirty();
    };
  });
  document.querySelectorAll('[data-action="abbrev-pick"]').forEach(b => {
    b.onclick = (e) => {
      e.stopPropagation();
      openAbbrevPicker(b, +b.dataset.idx);
    };
  });
  // Step-by-step Table block: add/remove rows, add/replace/remove each
  // row's optional photo. Row text itself is handled by the normal
  // [data-bind] contenteditable wiring elsewhere — only the row/photo
  // structural actions need their own handlers here. Also used when a
  // table is embedded directly in the Guide wizard's sections step (see
  // renderStepsTableRowsHtml) -- refreshGuideIfOpen() keeps that second
  // copy in sync since render() alone only rebuilds the main canvas.
  document.querySelectorAll('[data-action="table-row-add"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      if(!blk) return;
      if(!blk.rows) blk.rows = [];
      blk.rows.push({text:"", image:null});
      render(); markDirty(); reflowPageBreaks(); refreshGuideIfOpen();
      const row = document.querySelector(`.steps-row[data-idx="${b.dataset.idx}"][data-j="${blk.rows.length-1}"] .steps-text`);
      if(row) row.focus();
    };
  });
  document.querySelectorAll('[data-action="table-row-rm"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      if(!blk || !blk.rows) return;
      blk.rows.splice(+b.dataset.j, 1);
      render(); markDirty(); reflowPageBreaks(); refreshGuideIfOpen();
    };
  });
  document.querySelectorAll('[data-action="table-photo-add"], [data-action="table-photo-replace"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      const row = blk && blk.rows && blk.rows[+b.dataset.j];
      if(!row) return;
      pickImageFile((file) => {
        if(!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          row.image = reader.result;
          render(); markDirty(); reflowPageBreaks(); refreshGuideIfOpen();
        };
        reader.readAsDataURL(file);
      });
    };
  });
  document.querySelectorAll('[data-action="table-photo-remove"]').forEach(b => {
    b.onclick = () => {
      const blk = state.content.blocks[+b.dataset.idx];
      const row = blk && blk.rows && blk.rows[+b.dataset.j];
      if(!row) return;
      row.image = null;
      render(); markDirty(); reflowPageBreaks(); refreshGuideIfOpen();
    };
  });
  document.querySelectorAll('[data-action="blk-photo"]').forEach(b => {
    b.onclick = () => {
      const blkIdx = +b.dataset.idx;
      const blk = state.content.blocks[blkIdx];
      if(!blk) return;
      pickImageFile((file) => attachInlinePhoto(blk, file));
    };
  });
  document.querySelectorAll('[data-action="blk-up"]').forEach(b => b.onclick = () => moveBlock(+b.dataset.idx, -1));
  document.querySelectorAll('[data-action="blk-down"]').forEach(b => b.onclick = () => moveBlock(+b.dataset.idx, 1));

  const addLinkBtn = document.getElementById("addLinkBtn");
  if(addLinkBtn) addLinkBtn.onclick = () => { state.content.footer.links.push("New Link"); render(); markDirty(); };

  // gallery (photo block) wiring — thin wrapper, mirrors setChartImage's own
  // delegate-to-the-global-version pattern, so the Guide wizard's gallery
  // row and this dropzone both go through addFilesToGalleryGlobal.
  function addFilesToGallery(blkIdx, files){
    addFilesToGalleryGlobal(blkIdx, files, () => render());
  }
  function setChartImage(blkIdx, file){
    setChartImageGlobal(blkIdx, file);
  }
  document.querySelectorAll(".gallery-dropzone:not(.chart-dropzone)").forEach(zone => {
    const blkIdx = +zone.dataset.blk;
    zone.onclick = () => {
      pickImageFile((files) => addFilesToGallery(blkIdx, files), true);
    };
    zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("dragover"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
    zone.addEventListener("drop", e => {
      e.preventDefault(); zone.classList.remove("dragover");
      if(e.dataTransfer.files.length){
        addFilesToGallery(blkIdx, e.dataTransfer.files);
      }
    });
  });

  // Floating "+" — fixed to the viewport (outside the document flow, stays
  // put while scrolling); opens a small menu to add either a photo (drops
  // wherever the user is currently scrolled to) or a new content box
  // (text/section/gallery/chart/pagebreak, appended to the pattern like the
  // sidebar's "+ Add" buttons do).
  const floatingAddBtn = document.getElementById("floatingAddPhotoBtn");
  const floatingAddMenu = document.getElementById("floatingAddMenu");
  if(floatingAddBtn && floatingAddMenu){
    const closeMenu = () => { floatingAddMenu.hidden = true; floatingAddBtn.classList.remove("open"); };
    floatingAddBtn.onclick = (e) => {
      e.stopPropagation();
      const opening = floatingAddMenu.hidden;
      closeMenu();
      if(opening){ floatingAddMenu.hidden = false; floatingAddBtn.classList.add("open"); }
    };
    floatingAddMenu.querySelectorAll("button[data-add]").forEach(b => {
      b.onclick = (e) => {
        e.stopPropagation();
        const kind = b.dataset.add;
        closeMenu();
        enterPlacementMode(kind);
      };
    });
    if(!window.__famDocListenerBound){
      window.__famDocListenerBound = true;
      document.addEventListener("click", (e) => {
        const menu = document.getElementById("floatingAddMenu");
        const btn = document.getElementById("floatingAddPhotoBtn");
        if(!menu || menu.hidden) return;
        if(!menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)){
          menu.hidden = true; btn.classList.remove("open");
        }
      });
    }
  }
  document.querySelectorAll(".chart-dropzone, .chart-replace").forEach(el => {
    const blkIdx = +el.dataset.chart || +el.dataset.blk;
    el.onclick = () => {
      pickImageFile((file) => setChartImage(blkIdx, file));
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

  // Chart images previously had NO way to resize at all (just max-width:100%
  // of the content column, always) — drag-to-resize as a PERCENTAGE of the
  // block's own width (not a fixed px like inline images) since a chart
  // block always spans the full content column, there's no surrounding text
  // to reflow around. Re-paginates on release (not during the drag itself,
  // for responsiveness) since a chart's height changing can push later
  // content onto a different page.
  document.querySelectorAll("[data-chart-align]").forEach(btn => {
    btn.onclick = () => {
      const blk = state.content.blocks[+btn.dataset.blk];
      if(!blk) return;
      blk.chartAlign = btn.dataset.chartAlign;
      render(); markDirty();
    };
  });
  document.querySelectorAll("[data-chart-rounded]").forEach(btn => {
    btn.onclick = () => {
      const blk = state.content.blocks[+btn.dataset.chartRounded];
      if(!blk) return;
      blk.chartRounded = !blk.chartRounded;
      render(); markDirty();
    };
  });
  document.querySelectorAll(".chart-resize-handle").forEach(handle => {
    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const blk = state.content.blocks[+handle.dataset.blk];
      const wrap = handle.closest(".chart-image-wrap");
      if(!blk || !wrap) return;
      const containerWidth = wrap.parentElement.getBoundingClientRect().width;
      const startX = e.clientX;
      const origPct = blk.chartWidth || 60;
      handle.setPointerCapture(e.pointerId);
      function onMove(ev){
        const deltaPct = ((ev.clientX - startX) / containerWidth) * 100;
        blk.chartWidth = Math.max(20, Math.min(100, origPct + deltaPct));
        wrap.style.width = blk.chartWidth + "%";
      }
      function onUp(){
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onUp);
        reflowPageBreaks();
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
      if(btn.dataset.inlineAct === "edit"){
        openPhotoEditor(img.id);
      } else if(btn.dataset.inlineAct === "rot90"){
        // Bug fix: this button existed in the markup but had NO handler at
        // all — clicking it genuinely did nothing. Rotates by a full 90°
        // (unlike overlay photos' 5°-nudge rot-cw/rot-ccw, since an inline
        // photo's text-wrap box is rectangular and a small nudge wouldn't
        // visibly do much — 90° is the useful, obvious action here).
        img.rotation = ((img.rotation || 0) + 90) % 360;
        render(); markDirty(); reflowPageBreaks();
      } else if(btn.dataset.inlineAct === "align-left" || btn.dataset.inlineAct === "align-center" || btn.dataset.inlineAct === "align-right"){
        img.float = btn.dataset.inlineAct.replace("align-", "");
        render(); markDirty(); reflowPageBreaks();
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
      } else if(btn.dataset.inlineAct === "rmbg"){
        removeImageBackground(img.id, btn);
      }
    };
  });
}

// Section-type chooser popover — shown when "+ Pattern section" is
// clicked, instead of silently always creating a blank text section.
// Lets a first-time (or any) user see the other content-block options
// right at the point of adding one, rather than needing to already know
// the separate Gallery/Chart/Table buttons exist elsewhere in the panel.
function openSectionTypePopover(anchorBtn){
  document.querySelectorAll(".section-type-popover").forEach(p => p.remove());
  const r = anchorBtn.getBoundingClientRect();
  const pop = document.createElement("div");
  pop.className = "section-type-popover";
  pop.style.left = Math.min(r.left, window.innerWidth - 260) + "px";
  const estHeight = 260;
  pop.style.top = ((r.bottom + 6 + estHeight <= window.innerHeight) ? r.bottom + 6 : Math.max(10, r.top - estHeight - 6)) + "px";
  const OPTIONS = [
    {type:"section", icon:"📄", label:"Pattern Section", sub:"Numbered rounds/rows of instructions"},
    {type:"table", icon:"📋", label:"Step-by-step Table", sub:"A step of text + a photo next to it, repeated"},
    {type:"gallery", icon:"🖼️", label:"Photo Gallery", sub:"A drag-and-drop grid of photos"}
  ];
  pop.innerHTML = OPTIONS.map(o => `
    <button type="button" class="section-type-opt" data-type="${o.type}">
      <span class="sto-icon">${o.icon}</span>
      <span class="sto-text"><span class="sto-label">${o.label}</span><span class="sto-sub">${o.sub}</span></span>
    </button>`).join("");
  document.body.appendChild(pop);
  pop.querySelectorAll("[data-type]").forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      addBlock(btn.dataset.type);
      pop.remove();
    };
  });
  const closeOnOutside = (ev) => {
    if(!pop.contains(ev.target) && ev.target !== anchorBtn){
      pop.remove();
      document.removeEventListener("pointerdown", closeOnOutside, true);
    }
  };
  setTimeout(() => document.addEventListener("pointerdown", closeOnOutside, true), 0);
}
function addBlock(type, atIdx){
  const blk = type === "pagebreak" ? {id:mkId(), type:"pagebreak"}
    : type === "gallery" ? {id:mkId(), type:"gallery", heading:"Photos", images:[]}
    : type === "chart" ? {id:mkId(), type:"chart", heading:"Chart", image:null, caption:"", chartWidth:60}
    : type === "toc" ? {id:mkId(), type:"toc", heading:"Table of Contents"}
    // Step-by-step table: one row per step, each row a short text cell +
    // an optional photo cell next to it ("a step then a picture next to
    // it, and so on and so forth"). Starts with two blank rows so the
    // add/remove-row controls are immediately visible and obvious, rather
    // than an empty shell with no rows to point at.
    : type === "table" ? {id:mkId(), type:"table", heading:"Steps", rows:[{text:"", image:null}, {text:"", image:null}]}
    : {id:mkId(), type, heading: type==="section" ? "New Section" : "New Text Block", body: "", _htmlBody: true};
  if(atIdx === undefined || atIdx === null || atIdx < 0 || atIdx > state.content.blocks.length){
    state.content.blocks.push(blk);
  } else {
    state.content.blocks.splice(atIdx, 0, blk);
  }
  render(); markDirty();
  reflowPageBreaks();
}

/* =========================================================
   CLICK-TO-PLACE — used by the floating "+" menu so every option
   (photo or a new content box) drops exactly where the user taps,
   instead of silently appending at the very end of the document
   (which looked like "nothing happened" if that's off-screen).
   ========================================================= */
function enterPlacementMode(kind){
  document.body.classList.add("placement-mode");
  const banner = document.createElement("div");
  banner.className = "placement-banner";
  banner.textContent = "Click where you'd like to add it  ·  Esc to cancel";
  document.body.appendChild(banner);

  function cleanup(){
    document.body.classList.remove("placement-mode");
    banner.remove();
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("click", onClick, true);
  }
  function onKey(e){ if(e.key === "Escape") cleanup(); }
  function onClick(e){
    if(e.target.closest(".placement-banner")) return;
    e.preventDefault(); e.stopPropagation();
    const x = e.clientX, y = e.clientY;
    cleanup();
    placeAt(kind, x, y);
  }
  document.addEventListener("keydown", onKey, true);
  // Bind on the next tick so the very click that opened placement mode
  // (selecting the menu option) doesn't immediately fire onClick itself.
  setTimeout(() => document.addEventListener("click", onClick, true), 0);
}

function placeAt(kind, clientX, clientY){
  const canvasEl = document.getElementById("canvas");
  if(!canvasEl) return;
  if(kind === "photo"){
    const rect = canvasEl.getBoundingClientRect();
    const x = Math.max(10, Math.min(clientX - rect.left - 90, rect.width - 190));
    const y = Math.max(10, clientY - rect.top - 90);
    pickImageFile((files) => addFilesAtPosition(files, x, y), true);
    return;
  }
  if(kind === "sticker"){
    // Stickers need an emoji choice, unlike a photo file-picker — show a
    // small picker popover right at the click point instead of guessing
    // one emoji, so it still lands exactly where the user tapped.
    document.querySelectorAll(".sticker-pick-popover").forEach(p => p.remove());
    const rect = canvasEl.getBoundingClientRect();
    const x = Math.max(10, Math.min(clientX - rect.left, rect.width - 200));
    const y = Math.max(10, clientY - rect.top);
    const pop = document.createElement("div");
    pop.className = "sticker-pick-popover";
    pop.style.left = (rect.left + x) + "px";
    pop.style.top = (rect.top + y) + "px";
    pop.innerHTML = STICKER_EMOJIS.map(e => `<button type="button" data-emoji="${e}">${e}</button>`).join("");
    document.body.appendChild(pop);
    pop.querySelectorAll("button[data-emoji]").forEach(b => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        if(!state.images) state.images = [];
        const id = mkId();
        state.images.push({
          id, type:"sticker", emoji: b.dataset.emoji, caption:"",
          x: x - 36, y: y - 36,
          w: 72, rotation: Math.round(Math.random()*30-15),
          shape:"square", z: state.images.length + 1, mode:"overlay"
        });
        selectedImageId = id;
        pop.remove();
        renderSidebar(); render(); markDirty();
      };
    });
    const closeOnOutside = (ev) => {
      if(!pop.contains(ev.target)){
        pop.remove();
        document.removeEventListener("pointerdown", closeOnOutside, true);
      }
    };
    setTimeout(() => document.addEventListener("pointerdown", closeOnOutside, true), 0);
    return;
  }
  // Content box: insert right before whichever existing block/pagebreak the
  // click landed above (by vertical midpoint), or at the end if it's below
  // everything.
  const markers = [...canvasEl.querySelectorAll(".content-block[data-idx], .pagebreak-marker[data-idx]")];
  let insertIdx = state.content.blocks.length;
  for(const m of markers){
    const r = m.getBoundingClientRect();
    if(clientY < r.top + r.height / 2){ insertIdx = +m.dataset.idx; break; }
  }
  addBlock(kind, insertIdx);
}

/* =========================================================
   BACKGROUND REMOVAL — fully client-side (WASM/ONNX via @imgly/
   background-removal, vendored locally as bg-removal.mjs). The one-time
   segmentation model is fetched from the library's own CDN and cached by
   the browser on first use; no image data is ever sent anywhere.
   ========================================================= */
let __bgRemovalModulePromise = null;
function loadBgRemovalModule(){
  if(!__bgRemovalModulePromise) __bgRemovalModulePromise = import("./bg-removal.mjs?v=20261231a");
  return __bgRemovalModulePromise;
}
async function removeImageBackground(imgId, btnEl){
  const img = (state.images || []).find(im => im.id === imgId);
  if(!img) return;
  const originalTitle = btnEl ? btnEl.title : "";
  const originalText = btnEl ? btnEl.textContent : "";
  if(btnEl){ btnEl.disabled = true; btnEl.textContent = "⏳"; }
  try{
    const { removeBackground } = await loadBgRemovalModule();
    // Pass a Blob, not the raw src string — the library resolves non-absolute
    // string URLs against its own CDN publicPath (not this page's origin),
    // and our data: URLs don't count as "absolute" by its own check either,
    // so a string here silently 404s against the wrong host.
    const srcResponse = await fetch(img.src);
    const srcBlob = await srcResponse.blob();
    const blob = await removeBackground(srcBlob, {
      progress: (key, current, total) => {
        if(btnEl && total) btnEl.title = `Removing background… ${Math.round((current/total)*100)}%`;
      }
    });
    const reader = new FileReader();
    reader.onload = () => {
      img.src = reader.result;
      render(); markDirty();
    };
    reader.readAsDataURL(blob);
  } catch(err){
    console.error("Background removal failed:", err);
    showToast("Background removal failed" + (err && err.message ? ": " + err.message : "") + ". Needs an internet connection the first time (to fetch the local AI model) — check your connection and try again.", true);
  } finally {
    if(btnEl){ btnEl.disabled = false; btnEl.textContent = originalText; btnEl.title = originalTitle; }
  }
}

function addFilesAtPosition(files, x, y){
  // Drop new photos at an explicit canvas-local (x, y) — used by the
  // click-to-place flow above, so the photo lands exactly where tapped
  // instead of always at a fixed spot.
  [...files].forEach((file, i) => {
    const reader = new FileReader();
    reader.onload = () => {
      // Preload+decode the actual image data before the first paint —
      // without this, the overlay box can render one frame before the
      // <img> has finished decoding, which can visually look like the
      // photo is clipped/misplaced until something (e.g. the shape-cycle
      // button) forces a fresh re-render. Waiting for decode() removes
      // that race entirely so the very first paint is already correct.
      const finish = () => {
        if(!state.images) state.images = [];
        state.images.push({
          // "can it default to squared edges instead of rounded" --
          // this is the actual click-to-place "Add photo" path a user
          // hits from the floating + menu, so it's the one that matters
          // for what a fresh upload looks like by default. Was
          // shape:"polaroid" (a white card + shadow, not a plain square
          // photo) -- switched to "square" (photo-clip border-radius:0,
          // no card/frame) per explicit request. Still fully changeable
          // afterward via the image toolbar's shape picker.
          id: mkId(), src: reader.result, caption:"", mode:"overlay",
          x: x + i*26, y: y + i*26, w: 180, rotation: Math.round(Math.random()*10-5),
          shape:"square", frame: "none", z: state.images.length + 1
        });
        render(); markDirty();
        // Same as the cover-photo uploader: open the editor right away for
        // a single dropped photo (not for a multi-file batch).
        if(files.length === 1 && i === 0){
          const added = state.images[state.images.length - 1];
          openPhotoEditor(added.id);
        }
      };
      const preload = new Image();
      preload.onload = finish;
      preload.onerror = finish;
      preload.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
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
   PAGE PAGINATION — NOTE: the old pixel-guessing heuristic
   (simulatePageBreaks/reflowPageBreaks walking the live DOM to PREDICT
   where a different renderer, WeasyPrint, would later paginate) is gone.
   Pagination is now computed for real, once, inside render() itself by
   building actual fixed-height `.page-box` elements and measuring actual
   overflow against them — see render()'s pagination pass. reflowPageBreaks()
   is kept only as a thin compatibility shim (many call sites across the
   app call it after a content/design change) that now just strips any
   stale `auto:true` pagebreak blocks left over from old saved state and
   re-renders; there is no more heuristic to run.
   ========================================================= */
function reflowPageBreaks(){
  state.content.blocks = state.content.blocks.filter(b => !(b.type === "pagebreak" && b.auto));
  render();
  markDirty();
}

/* =========================================================
   PAGE GUIDES — superseded by real page-box boundaries
   Each `.page-box` is now a real, visually distinct page (own background,
   shadow, gap between pages) — the dashed-line "guess where the page break
   will be" overlay this used to draw is no longer needed or meaningful.
   Kept as a thin function (still called from several places) that now just
   re-fits the stage to the viewport.
   ========================================================= */
function updateGuides(){
  const guides = document.getElementById("guides");
  if(guides) guides.innerHTML = "";
  fitCanvasToViewport();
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
        x: 60 + i*20, y: 60 + i*20, w: 220, rotation: 0, shape: "square", frame: "none", z: (state.images.length+1)
      });
      pending--;
      if(pending === 0){
        render(); markDirty();
        // Open the photo editor right away for a single upload — much
        // easier to see/zoom/position than squinting at a small canvas
        // thumbnail and hunting for tiny on-canvas handles. Skipped for
        // multi-file batches so it doesn't open one modal after another.
        if(files.length === 1){
          const added = state.images[state.images.length - 1];
          openPhotoEditor(added.id);
        }
      }
    };
    reader.readAsDataURL(file);
  });
  e.target.value = "";
});

// #canvasStage gets a CSS transform:scale(N) applied by fitCanvasToViewport()
// whenever the real-paper-size page is too wide for the viewport (phones,
// narrow windows) — every pointer-drag handler on the canvas works in raw
// screen pixels (ev.clientX/Y), but the canvas's own logical coordinate
// space (img.x/y, captionOffset, etc.) is UNSCALED, so 1 screen pixel of
// mouse movement is actually `1/scale` logical pixels whenever scale < 1.
// Not dividing by this made drags (especially the caption grip) track
// slower/faster than the cursor — "floaty", not 1:1 — depending on
// whatever the current fit-to-width scale happened to be.
function getCanvasScale(el){
  // If called with an element, only apply the main canvas's scale when
  // that element is actually INSIDE #canvasStage — the photo editor modal
  // reuses this same caption-building code but is a separate fixed
  // overlay that's never scaled itself, so it must not inherit whatever
  // scale the (possibly still-scaled, still-visible-behind-the-modal)
  // main canvas happens to be at.
  if(el && !el.closest("#canvasStage")) return 1;
  const stage = document.getElementById("canvasStage");
  if(!stage) return 1;
  const m = /scale\(([\d.]+)\)/.exec(stage.style.transform || "");
  return m ? parseFloat(m[1]) || 1 : 1;
}

// Builds the on-photo caption element (text + drag grip + rotate handle),
// shared by both the main canvas render and the photo editor modal so
// caption behavior/markup never drifts between the two. Returns null if
// no caption style is set. Mutates `img` directly and calls markDirty();
// the caller is responsible for appending the returned element and for
// re-rendering anything else that needs to reflect the change.
function buildCaptionEl(img){
  const capStyle = img.captionStyle || "none";
  if(capStyle === "none" || img.type === "sticker") return null;
  const capEl = document.createElement("div");
  capEl.className = "img-caption style-" + capStyle;
  const offX = (img.captionOffset && img.captionOffset.x) || 0;
  const offY = (img.captionOffset && img.captionOffset.y) || 0;
  capEl.style.setProperty("--capdx", offX + "px");
  capEl.style.setProperty("--capdy", offY + "px");
  const capInner = document.createElement("div");
  capInner.className = "cap-inner";
  capInner.style.setProperty("--caprot", (img.captionRotation || 0) + "deg");
  capEl.appendChild(capInner);
  const textEl = document.createElement("span");
  textEl.className = "cap-text";
  textEl.contentEditable = "true";
  textEl.dataset.placeholder = "Add a caption…";
  textEl.textContent = img.caption || "";
  textEl.addEventListener("input", () => {
    img.caption = textEl.textContent;
    markDirty();
    // Keep the Photo Editor's dedicated caption text field in sync when the
    // user types directly on the photo instead — only exists in that modal
    // context, not the main canvas render, hence the existence guard.
    const peCaptionText = document.getElementById("peCaptionText");
    if(peCaptionText && document.activeElement !== peCaptionText) peCaptionText.value = img.caption;
  });
  capInner.appendChild(textEl);
  // Small grip handle (the only draggable part — leaving the text area
  // itself alone keeps native click-to-place-caret/text-select working)
  // so the caption can be nudged off to the side instead of being
  // stuck in its default spot.
  const grip = document.createElement("div");
  grip.className = "cap-grip";
  grip.title = "Drag to reposition caption";
  grip.textContent = "✥";
  grip.contentEditable = "false";
  grip.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); e.preventDefault();
    const startX = e.clientX, startY = e.clientY;
    const baseX = (img.captionOffset && img.captionOffset.x) || 0;
    const baseY = (img.captionOffset && img.captionOffset.y) || 0;
    const scale = getCanvasScale(capEl);
    // The caption's outer (position-only) element is still a DOM descendant
    // of the photo's .float-img wrap, which carries img.rotation — so a
    // raw screen-space drag delta gets rotated right along with everything
    // else once it renders. Counter-rotate the delta by -img.rotation
    // first so "drag right" always renders as right on screen, no matter
    // how tilted the photo itself currently is (this is separate from the
    // caption's OWN independent captionRotation tilt, handled by the
    // inner/outer element split — this is the photo's rotation leaking in).
    const rad = (img.rotation || 0) * Math.PI / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    function onMove(ev){
      const dx = (ev.clientX - startX) / scale, dy = (ev.clientY - startY) / scale;
      const localDx = dx * cos + dy * sin;
      const localDy = -dx * sin + dy * cos;
      const nx = baseX + localDx, ny = baseY + localDy;
      img.captionOffset = { x: nx, y: ny };
      capEl.style.setProperty("--capdx", nx + "px");
      capEl.style.setProperty("--capdy", ny + "px");
    }
    function onUp(){
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      markDirty();
    }
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  });
  capInner.appendChild(grip);
  // Separate handle for rotating the caption on its own — independent
  // of the photo's own rotation (and of each style's built-in tilt,
  // e.g. the sticky note's fixed 4°, which this adds on top of).
  const rotHandle = document.createElement("div");
  rotHandle.className = "cap-rotate-handle";
  rotHandle.title = "Drag to rotate caption";
  rotHandle.textContent = "↻";
  rotHandle.contentEditable = "false";
  rotHandle.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); e.preventDefault();
    const startX = e.clientX;
    const baseRot = img.captionRotation || 0;
    const scale = getCanvasScale();
    function onMove(ev){
      const nr = baseRot + (ev.clientX - startX) / scale * 0.5;
      img.captionRotation = nr;
      capInner.style.setProperty("--caprot", nr + "deg");
    }
    function onUp(){
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      markDirty();
    }
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  });
  capInner.appendChild(rotHandle);
  return capEl;
}

// Dedicated photo editor modal — a big, obvious place to zoom/reposition a
// photo and edit its caption, instead of the tiny on-canvas handles (which
// read as "hard to see" / made zoom undiscoverable). Reuses the exact same
// .float-img/.photo-clip/.img-caption classes as the real canvas render so
// it looks pixel-identical, just bigger, in its own fixed-size stage.
let peImg = null, peSnapshot = null;
const PE_FIELDS = ["focalX","focalY","focalZoom","frame","captionStyle","caption","captionOffset","captionRotation","rotation","transparentBg","shape"];
function openPhotoEditor(imgId){
  const img = state.images.find(i => i.id === imgId);
  if(!img || img.type === "sticker") return;
  peImg = img;
  // Plain-object snapshot, NOT JSON.stringify — fields that start out
  // unset are `undefined`, and JSON.stringify silently drops keys whose
  // value is undefined, which made Cancel fail to fully revert (a field
  // edited away from "never set" would just stay at its edited value).
  peSnapshot = {};
  PE_FIELDS.forEach(k => { peSnapshot[k] = img[k]; });
  const overlay = document.getElementById("photoEditorOverlay");
  const box = document.getElementById("photoEditorBox");
  box.innerHTML = `
    <div class="pe-header">
      <h3>Edit Photo</h3>
      <button class="pe-close" id="peClose" title="Cancel — discard changes">✕</button>
    </div>
    <div class="pe-body">
      <div class="pe-stage-wrap">
        <div class="pe-stage" id="peStage"></div>
        <p class="pe-hint">Drag the photo to reposition it within the frame</p>
        <input type="text" class="pe-text-input pe-caption-input" id="peCaptionText" placeholder="Add a caption…">
      </div>
      <div class="pe-controls">
        <label class="pe-label">🔍 Zoom <span id="peZoomVal"></span></label>
        <input type="range" id="peZoom" min="100" max="400" step="1">
        <button class="btn block" id="peResetZoom" style="margin-top:8px;">Reset zoom &amp; position</button>
        <label class="pe-label" style="margin-top:20px;">↻ Rotate</label>
        <div class="btn-row">
          <button class="btn" id="peRotCcw" title="Rotate left 5°">↺ Left</button>
          <button class="btn" id="peRotCw" title="Rotate right 5°">↻ Right</button>
          <button class="btn" id="peRotReset" title="Straighten (reset to 0°)">⟲ 0°</button>
        </div>
        <label class="pe-label" style="margin-top:20px;">✂️ Background</label>
        <div class="btn-row">
          <button class="btn" id="peRmBg" title="Remove background">✂️ Remove bg</button>
          <button class="btn${img.transparentBg ? " active" : ""}" id="peTransparent" title="Make background fully transparent">🫥 Transparent</button>
        </div>
        <label class="pe-label" style="margin-top:20px;">🔷 Shape</label>
        <select class="pe-select" id="peShapeSelect"></select>
        <label class="pe-label" style="margin-top:20px;">🖼️ Frame</label>
        <select class="pe-select" id="peFrameSelect"></select>
        <label class="pe-label" style="margin-top:20px;">💬 Caption style</label>
        <select class="pe-select" id="peCaptionSelect"></select>
      </div>
    </div>
    <div class="pe-footer">
      <button class="btn" id="peCancel">Cancel</button>
      <button class="btn block" id="peSave">Save</button>
    </div>
  `;
  const stage = document.getElementById("peStage");
  const zoomSlider = document.getElementById("peZoom");
  const zoomVal = document.getElementById("peZoomVal");

  function renderStage(){
    stage.innerHTML = "";
    stage.className = "pe-stage float-img shape-" + img.shape + " frame-" + (img.frame || "none") + (img.transparentBg ? " bg-transparent" : "");
    // Must exactly match the real canvas's wrap sizing formula (see
    // renderImages()) — using a different fixed size here (the old 360x360
    // square) made captionOffset/rotation/frame decorations look right in
    // the editor but land somewhere completely different on the actual
    // page, since a raw-pixel offset means something different relative to
    // a differently-sized box.
    stage.style.width = img.w + "px";
    stage.style.height = (img.type === "sticker" || img.shape === "circle" ? img.w : img.w * 0.75) + "px";
    // Rotate the WHOLE stage, same as the real canvas rotates the whole
    // .float-img wrap — the caption is a child of it there too, so photo +
    // frame + caption all tilt together as one object, same here.
    stage.style.transform = `rotate(${img.rotation || 0}deg)`;
    const im = document.createElement("img");
    im.src = img.src;
    im.style.objectPosition = (img.focalX ?? 50) + "% " + (img.focalY ?? 50) + "%";
    im.style.cursor = "move";
    const zoom = img.focalZoom || 1;
    im.style.transform = `scale(${zoom})`;
    im.style.transformOrigin = (img.focalX ?? 50) + "% " + (img.focalY ?? 50) + "%";
    const clip = document.createElement("div");
    clip.className = "photo-clip";
    clip.appendChild(im);
    stage.appendChild(clip);
    im.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation();
      const startX = e.clientX, startY = e.clientY;
      const baseX = img.focalX ?? 50, baseY = img.focalY ?? 50;
      const rectW = im.clientWidth || 300, rectH = im.clientHeight || 300;
      const z = img.focalZoom || 1;
      function onMove(ev){
        const nx = Math.max(0, Math.min(100, baseX - (ev.clientX - startX) / (rectW * z) * 100));
        const ny = Math.max(0, Math.min(100, baseY - (ev.clientY - startY) / (rectH * z) * 100));
        img.focalX = nx; img.focalY = ny;
        im.style.objectPosition = nx + "% " + ny + "%";
        im.style.transformOrigin = nx + "% " + ny + "%";
      }
      function onUp(){
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
      }
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
    });
    clip.addEventListener("wheel", (e) => {
      e.preventDefault();
      setZoom(Math.max(1, Math.min(4, (img.focalZoom || 1) - e.deltaY * 0.0015)));
    }, { passive: false });
    const cap = buildCaptionEl(img);
    if(cap) stage.appendChild(cap);
  }

  function setZoom(z){
    img.focalZoom = z;
    zoomSlider.value = Math.round(z * 100);
    zoomVal.textContent = Math.round(z * 100) + "%";
    renderStage();
  }

  zoomSlider.value = Math.round((img.focalZoom || 1) * 100);
  zoomVal.textContent = zoomSlider.value + "%";
  zoomSlider.oninput = () => setZoom(+zoomSlider.value / 100);
  document.getElementById("peResetZoom").onclick = () => {
    img.focalX = 50; img.focalY = 50;
    setZoom(1);
  };

  document.getElementById("peRotCcw").onclick = () => {
    img.rotation = (((img.rotation || 0) - 5 + 180) % 360 + 360) % 360 - 180;
    renderStage();
  };
  document.getElementById("peRotCw").onclick = () => {
    img.rotation = (((img.rotation || 0) + 5 + 180) % 360 + 360) % 360 - 180;
    renderStage();
  };
  document.getElementById("peRotReset").onclick = () => {
    img.rotation = 0;
    renderStage();
  };
  document.getElementById("peRmBg").onclick = () => {
    removeImageBackground(img.id, document.getElementById("peRmBg")).then(() => renderStage());
  };
  document.getElementById("peTransparent").onclick = (e) => {
    img.transparentBg = !img.transparentBg;
    e.target.closest("button").classList.toggle("active", img.transparentBg);
    renderStage();
  };

  const shapeSelect = document.getElementById("peShapeSelect");
  shapeSelect.innerHTML = SHAPE_OPTIONS.map(s => `<option value="${s.value}">${s.label}</option>`).join("");
  shapeSelect.value = img.shape || "square";
  shapeSelect.onchange = () => {
    img.shape = shapeSelect.value;
    renderStage();
  };

  const frameSelect = document.getElementById("peFrameSelect");
  frameSelect.innerHTML = FRAME_OPTIONS.map(f => `<option value="${f.value}">${f.label}</option>`).join("");
  frameSelect.value = img.frame || "none";
  frameSelect.onchange = () => {
    img.frame = frameSelect.value;
    renderStage();
  };

  const captionSelect = document.getElementById("peCaptionSelect");
  captionSelect.innerHTML = CAPTION_OPTIONS.map(c => `<option value="${c.value}">${c.label}</option>`).join("");
  captionSelect.value = img.captionStyle || "none";
  captionSelect.onchange = () => {
    img.captionStyle = captionSelect.value;
    renderStage();
  };
  // A dedicated text field for the caption, in addition to (not instead
  // of) clicking directly into the caption on the photo itself — per
  // explicit user request: the on-photo text is easy to miss/fiddly to
  // click into precisely, especially once it's been dragged off to a
  // corner. Both stay in sync: typing here updates the on-photo text via
  // renderStage(), and typing directly on the photo updates this field
  // too (see the textEl input handler inside buildCaptionEl).
  const captionText = document.getElementById("peCaptionText");
  captionText.value = img.caption || "";
  captionText.oninput = () => {
    img.caption = captionText.value;
    markDirty();
    renderStage();
  };
  renderStage();
  document.getElementById("peSave").onclick = () => closePhotoEditor(true);
  document.getElementById("peCancel").onclick = () => closePhotoEditor(false);
  document.getElementById("peClose").onclick = () => closePhotoEditor(false);
  overlay.style.display = "flex";
}

function closePhotoEditor(save){
  const overlay = document.getElementById("photoEditorOverlay");
  overlay.style.display = "none";
  if(!peImg) return;
  if(!save && peSnapshot){
    PE_FIELDS.forEach(k => {
      if(peSnapshot[k] === undefined) delete peImg[k];
      else peImg[k] = peSnapshot[k];
    });
  }
  // renderImages() alone only updates the overlay layer (#imglayer),
  // which explicitly EXCLUDES mode:"inline" images (see its own filter
  // below) — editing an inline photo's shape/frame/caption/rotation/focal
  // point through this same modal would silently not show up at all,
  // since inline images are only ever drawn as part of render()'s own
  // per-block HTML. reflowPageBreaks() covers both cases (it calls
  // render(), which calls renderImages() again at its own end) and also
  // re-paginates, since a shape/frame change can change the block's height.
  reflowPageBreaks();
  renderSidebar(); markDirty();
  peImg = null; peSnapshot = null;
}

// Inline (text-wrapping) photos are drawn as part of render()'s own
// per-block HTML template string, not via DOM appendChild like overlay
// images — so they can't just call buildCaptionEl() inline (it returns a
// real DOM element to append, not markup to interpolate into a string).
// This runs as a small post-pass instead: find each inline photo's wrap
// in the freshly-rendered DOM, and attach its caption the same way
// renderImages() does for overlay photos, reusing the identical
// buildCaptionEl() so caption behavior/markup can't drift between the
// two photo modes.
function renderInlineCaptions(){
  document.querySelectorAll(".inline-img-wrap").forEach(wrap => {
    const existing = wrap.querySelector(".img-caption");
    if(existing) existing.remove();
    const img = (state.images || []).find(im => im.id === wrap.dataset.id);
    if(!img) return;
    const capEl = buildCaptionEl(img);
    if(capEl) wrap.appendChild(capEl);
  });
}

function renderImages(){
  const layer = document.getElementById("imglayer");
  if(!layer) return;
  layer.innerHTML = "";
  (state.images || []).filter(img => img.mode !== "inline").forEach(img => {
    const wrap = document.createElement("div");
    wrap.className = "float-img shape-" + img.shape + " frame-" + (img.frame || "none") + (img.transparentBg ? " bg-transparent" : "") + (img.id === selectedImageId ? " selected" : "");
    const imgH = (img.type === "sticker" || img.shape === "circle" ? img.w : img.w * 0.75);
    wrap.style.left = img.x + "px";
    wrap.style.top = img.y + "px";
    wrap.style.width = img.w + "px";
    wrap.style.height = imgH + "px";
    wrap.style.transform = `rotate(${img.rotation}deg)`;
    wrap.style.zIndex = img.z || 1;
    wrap.dataset.id = img.id;

    const imgbar = document.createElement("div");
    imgbar.className = "imgbar" + (img.id === selectedImageId ? " show" : "");
    imgbar.dataset.id = img.id;
    // Positioned independently in #imglayer's own coordinate space (same
    // img.x/img.y the photo itself uses) rather than nested inside the
    // rotated .float-img wrap — otherwise the toolbar inherited the photo's
    // rotate() transform and visibly spun/tilted along with it.
    // Sits just BELOW the photo's bottom edge (not hovering right on top
    // of it) — user feedback: it was sitting right on the image itself.
    imgbar.style.left = img.x + "px";
    imgbar.style.top = (img.y + imgH + 10) + "px";
    imgbar.innerHTML = `
      ${img.type === "sticker" ? "" : `<button data-act="pan" class="ib-edit" title="Edit photo — zoom, reposition &amp; caption">Edit</button>`}
      <button data-act="rot-ccw" title="Rotate left 5°">↺</button>
      <button data-act="rot-cw" title="Rotate right 5°">↻</button>
      <button data-act="front" title="Bring to front">⬆</button>
      <button data-act="del" title="Delete">✕</button>
      <button data-act="more" title="More options">⋯</button>
    `;
    layer.appendChild(imgbar);

    // Overflow panel: everything besides the few most-used actions above.
    // Built fresh each render but only actually shown via .ovf-show, same
    // pattern as imgbar itself — see the "more" button wiring below.
    const overflow = document.createElement("div");
    overflow.className = "imgbar-overflow";
    overflow.dataset.id = img.id;
    overflow.innerHTML = `
      ${img.type === "sticker" ? "" : '<button data-act="shape" title="Cycle shape"><span class="ib-icon">⬚</span><span class="ib-label">Shape</span></button>'}
      ${img.type === "sticker" ? "" : '<button data-act="frame" title="Choose a frame"><span class="ib-icon">🖼️</span><span class="ib-label">Frame</span></button>'}
      ${img.type === "sticker" ? "" : '<button data-act="caption" title="Add/edit caption"><span class="ib-icon">💬</span><span class="ib-label">Caption</span></button>'}
      <button data-act="rot-90" title="Rotate 90°"><span class="ib-icon">⟳</span><span class="ib-label">Rotate 90°</span></button>
      <button data-act="rot-reset" title="Straighten (reset to 0°)"><span class="ib-icon">⟲</span><span class="ib-label">Straighten</span></button>
      ${img.type === "sticker" ? "" : `<button data-act="rmbg" title="Remove background"><span class="ib-icon">✂️</span><span class="ib-label">Remove bg</span></button>`}
      ${img.type === "sticker" ? "" : `<button data-act="transparent" title="Make background fully transparent (drop the frame/card's own backing)" class="${img.transparentBg ? "active" : ""}"><span class="ib-icon">🫥</span><span class="ib-label">Transparent</span></button>`}
    `;
    layer.appendChild(overflow);

    const im = document.createElement(img.type === "sticker" ? "div" : "img");
    if(img.type === "sticker"){
      im.className = "sticker-emoji";
      im.textContent = img.emoji;
      im.style.fontSize = Math.round(img.w * 0.78) + "px";
      wrap.appendChild(im);
    } else {
      im.src = img.src;
      im.style.objectPosition = (img.focalX ?? 50) + "% " + (img.focalY ?? 50) + "%";
      // Extra zoom beyond object-fit:cover's natural minimum — without it,
      // whichever dimension already fits the frame exactly (common when the
      // photo and frame are a similar aspect ratio) has no slack to pan in,
      // so dragging only ever seemed to move one way. Zooming in creates
      // overflow in BOTH directions so panning works everywhere. Needs a
      // dedicated overflow:hidden .photo-clip wrapper (not the .float-img
      // wrap itself, which can't clip — frames/captions/tape corners all
      // rely on overflowing it) to contain the now-larger-than-box image.
      const zoom = img.focalZoom || 1;
      im.style.transform = `scale(${zoom})`;
      im.style.transformOrigin = (img.focalX ?? 50) + "% " + (img.focalY ?? 50) + "%";
      const photoClip = document.createElement("div");
      photoClip.className = "photo-clip";
      photoClip.appendChild(im);
      wrap.appendChild(photoClip);
    }

    // Caption — part of the photo's own presentation (rotates with it,
    // unlike the toolbar), so it's only created when a caption style is
    // actually chosen. "label" sits under the photo like a museum tag;
    // "bubble" pops off a corner like a speech/chat bubble.
    const capEl = buildCaptionEl(img);
    if(capEl) wrap.appendChild(capEl);

    const handle = document.createElement("div");
    handle.className = "handle";
    wrap.appendChild(handle);

    layer.appendChild(wrap);

    // select
    wrap.addEventListener("pointerdown", (e) => {
      if(e.target === handle) return;
      const inCaption = !!e.target.closest(".img-caption");
      selectedImageId = img.id;
      document.querySelectorAll(".float-img").forEach(f => f.classList.remove("selected"));
      document.querySelectorAll(".imgbar").forEach(b => b.classList.remove("show"));
      document.querySelectorAll(".imgbar-overflow").forEach(b => b.classList.remove("show"));
      wrap.classList.add("selected");
      imgbar.classList.add("show");
      // "when I click on an item, it would be nice for the edit sidebar
      // to go to the editing of that item's class type" -- the same
      // auto-jump-to-the-right-tab behavior the main focusin listener
      // already does for section/text blocks (switchTab("content")),
      // extended here to photos/stickers. Only switches the SIDEBAR
      // (renderSidebar(), not a full canvas render()) so it doesn't
      // disrupt the startDrag() call right below this.
      if(currentTab !== "images"){ switchTab("images"); }
      else renderSidebar();
      // Clicking inside the caption still selects the photo (so its move/
      // rotate handles — hidden unless selected — become visible/usable)
      // but must NOT also start dragging the whole photo, or typing/
      // click-to-place-caret and the caption's own grip drag would be
      // fighting the photo drag at the same time.
      if(inCaption) return;
      startDrag(e, img, wrap, imgbar, overflow);
    });

    handle.addEventListener("pointerdown", (e) => { e.stopPropagation(); startResize(e, img, wrap); });

    const moreBtn = imgbar.querySelector('[data-act="more"]');
    if(moreBtn) moreBtn.onclick = (e) => {
      e.stopPropagation();
      document.querySelectorAll(".imgbar-overflow").forEach(o => { if(o !== overflow) o.classList.remove("show"); });
      overflow.classList.toggle("show");
      const r = imgbar.getBoundingClientRect();
      const lr = layer.getBoundingClientRect();
      overflow.style.left = (r.left - lr.left) + "px";
      overflow.style.top = (r.bottom - lr.top + 4) + "px";
    };

    const shapeBtn = overflow.querySelector('[data-act="shape"]');
    if(shapeBtn) shapeBtn.onclick = () => {
      const shapes = ["rounded","circle","square","polaroid"];
      img.shape = shapes[(shapes.indexOf(img.shape)+1) % shapes.length];
      renderImages(); markDirty();
    };
    const frameBtn = overflow.querySelector('[data-act="frame"]');
    if(frameBtn) frameBtn.onclick = (e) => {
      e.stopPropagation();
      const existing = layer.querySelector(".frame-menu");
      if(existing){ existing.remove(); if(existing.dataset.for === "frame-" + img.id) return; }
      const menu = document.createElement("div");
      menu.className = "frame-menu";
      menu.dataset.for = "frame-" + img.id;
      // Appended to #imglayer (a sibling of imgbar/overflow), NOT inside
      // either — both of those use overflow-y:auto / are hidden via
      // display toggles, and a CSS overflow axis set to auto/hidden
      // implicitly clips the OTHER axis too, which silently hid this
      // submenu when it lived inside a scrollable ancestor.
      // Positioned from the trigger button's own rect (works whether that
      // button lives in the main bar or the overflow panel) rather than
      // img.x/imgbar.offsetWidth, which assumed a specific fixed layout.
      const br = frameBtn.getBoundingClientRect();
      const lr = layer.getBoundingClientRect();
      menu.style.left = (br.right - lr.left + 6) + "px";
      menu.style.top = (br.top - lr.top) + "px";
      menu.innerHTML = FRAME_OPTIONS.map(f => `
        <button type="button" data-frame="${f.value}" class="${(img.frame || "none") === f.value ? "active" : ""}">
          <span class="fm-swatch" style="background:${f.swatch}"></span>${f.label}
        </button>`).join("");
      layer.appendChild(menu);
      menu.querySelectorAll("button[data-frame]").forEach(b => {
        b.onclick = (ev) => {
          ev.stopPropagation();
          img.frame = b.dataset.frame;
          renderImages(); markDirty();
        };
      });
      const closeOnOutside = (ev) => {
        if(!menu.contains(ev.target) && ev.target !== frameBtn){
          menu.remove();
          document.removeEventListener("click", closeOnOutside, true);
        }
      };
      setTimeout(() => document.addEventListener("click", closeOnOutside, true), 0);
    };
    const captionBtn = overflow.querySelector('[data-act="caption"]');
    if(captionBtn) captionBtn.onclick = (e) => {
      e.stopPropagation();
      const existing = layer.querySelector(".frame-menu");
      if(existing){ existing.remove(); if(existing.dataset.for === "caption-" + img.id) return; }
      const menu = document.createElement("div");
      menu.className = "frame-menu";
      menu.dataset.for = "caption-" + img.id;
      const br = captionBtn.getBoundingClientRect();
      const lr = layer.getBoundingClientRect();
      menu.style.left = (br.right - lr.left + 6) + "px";
      menu.style.top = (br.top - lr.top) + "px";
      menu.innerHTML = CAPTION_OPTIONS.map(c => `
        <button type="button" data-caption="${c.value}" class="${(img.captionStyle || "none") === c.value ? "active" : ""}">
          <span class="fm-swatch" style="background:${c.swatch}"></span>${c.label}
        </button>`).join("");
      layer.appendChild(menu);
      menu.querySelectorAll("button[data-caption]").forEach(b => {
        b.onclick = (ev) => {
          ev.stopPropagation();
          img.captionStyle = b.dataset.caption;
          renderImages(); markDirty();
          // Focus the new caption straight away so typing doesn't need an
          // extra click — the whole point of "customizable" is fast typing.
          if(img.captionStyle !== "none"){
            setTimeout(() => {
              const cap = layer.querySelector(`.float-img[data-id="${img.id}"] .cap-text`);
              if(cap){ cap.focus(); document.execCommand && document.execCommand("selectAll", false, null); }
            }, 0);
          }
        };
      });
      const closeOnOutside = (ev) => {
        if(!menu.contains(ev.target) && ev.target !== captionBtn){
          menu.remove();
          document.removeEventListener("click", closeOnOutside, true);
        }
      };
      setTimeout(() => document.addEventListener("click", closeOnOutside, true), 0);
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
      img.rotation = ((img.rotation - 5 + 180) % 360 + 360) % 360 - 180;
      wrap.style.transform = `rotate(${img.rotation}deg)`;
      markDirty();
    };
    imgbar.querySelector('[data-act="rot-cw"]').onclick = () => {
      img.rotation = ((img.rotation + 5 + 180) % 360 + 360) % 360 - 180;
      wrap.style.transform = `rotate(${img.rotation}deg)`;
      markDirty();
    };
    overflow.querySelector('[data-act="rot-reset"]').onclick = () => {
      img.rotation = 0;
      wrap.style.transform = `rotate(0deg)`;
      markDirty();
    };
    overflow.querySelector('[data-act="rot-90"]').onclick = () => {
      img.rotation = ((img.rotation + 90 + 180) % 360 + 360) % 360 - 180;
      wrap.style.transform = `rotate(${img.rotation}deg)`;
      markDirty();
    };
    const rmbgBtn = overflow.querySelector('[data-act="rmbg"]');
    if(rmbgBtn) rmbgBtn.onclick = () => removeImageBackground(img.id, rmbgBtn);
    const transparentBtn = overflow.querySelector('[data-act="transparent"]');
    if(transparentBtn) transparentBtn.onclick = () => {
      img.transparentBg = !img.transparentBg;
      renderImages(); markDirty();
    };
    const panBtn = imgbar.querySelector('[data-act="pan"]');
    if(panBtn) panBtn.onclick = () => openPhotoEditor(img.id);
  });
}

function startDrag(e, img, wrap, imgbar, overflow){
  e.preventDefault();
  const startX = e.clientX, startY = e.clientY;
  const origX = img.x, origY = img.y;
  const scale = getCanvasScale();
  wrap.setPointerCapture(e.pointerId);
  function onMove(ev){
    img.x = origX + (ev.clientX - startX) / scale;
    img.y = origY + (ev.clientY - startY) / scale;
    wrap.style.left = img.x + "px";
    wrap.style.top = img.y + "px";
    // The toolbar/menu is a detached sibling (not a child of wrap, so it
    // doesn't inherit the photo's rotate() transform — see rotation fix)
    // which means it must be repositioned by hand on every drag frame,
    // not just on the next full render, or it visibly lags behind.
    if(imgbar){
      imgbar.style.left = img.x + "px";
      imgbar.style.top = (img.y + wrap.offsetHeight + 10) + "px";
    }
    if(overflow && overflow.classList.contains("show")){
      overflow.classList.remove("show");
    }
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
  const scale = getCanvasScale();
  wrap.setPointerCapture(e.pointerId);
  function onMove(ev){
    img.w = Math.max(40, origW + (ev.clientX - startX) / scale);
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
  if(!e.target.closest(".float-img") && !e.target.closest(".imgbar") && !e.target.closest(".imgbar-overflow") && !e.target.closest(".frame-menu")){
    selectedImageId = null;
    document.querySelectorAll(".float-img").forEach(f => f.classList.remove("selected"));
    document.querySelectorAll(".imgbar").forEach(b => b.classList.remove("show"));
    document.querySelectorAll(".imgbar-overflow").forEach(b => b.classList.remove("show"));
  }
});

/* =========================================================
   TOP BAR / GLOBAL ACTIONS
   ========================================================= */
document.getElementById("undoBtn").onclick = undo;
document.getElementById("redoBtn").onclick = redo;
updateUndoRedoButtons();
document.addEventListener("keydown", (e) => {
  const tag = (e.target.tagName || "").toLowerCase();
  const typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;
  if(typing) return; // let normal text-editing undo/redo happen inside fields
  if((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z"){ e.preventDefault(); undo(); }
  else if((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))){ e.preventDefault(); redo(); }
});
// "When I click on a sticker and press my delete key nothing happens.
// But I can manually X out of them fine" -- there was genuinely no
// Delete/Backspace key handler anywhere in the app; the imgbar's own
// "X" button (data-act="del") was the ONLY way to remove a selected
// overlay image/sticker. Mirrors that exact same removal logic here,
// guarded by the same typing/field-focus check as undo/redo above (so
// Backspace still works normally while editing text anywhere) and by
// selectedImageId actually being set (so Delete/Backspace do nothing
// when no image/sticker is currently selected, matching what the X
// button itself requires to make sense of which item to remove).
document.addEventListener("keydown", (e) => {
  if(e.key !== "Delete" && e.key !== "Backspace") return;
  const tag = (e.target.tagName || "").toLowerCase();
  const typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;
  if(typing) return;
  if(!selectedImageId) return;
  e.preventDefault();
  state.images = state.images.filter(i => i.id !== selectedImageId);
  selectedImageId = null;
  renderImages(); renderSidebar(); markDirty();
});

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
    }catch(err){ showToast("Invalid JSON file.", true); }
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
const GUIDE_INFO_LABELS = ["Sizing", "Gauge", "Needles", "Hook", "Yarn", "Notions", "Finished Measurements", "Skill Level", "Care"];
const GUIDE_SECTION_HEADINGS = ["Materials", "Pattern Notes", "Instructions", "Setup", "Body", "Shaping", "Finishing", "Chart", "Table", "Care Instructions", "Notes"];
// Two distinct flows sharing one step renderer, picked by the new "mode"
// step: "Heavy Handed" is the original full flow (palette/zany/random
// sliders included) for someone who wants the wizard to make a lot of
// decorative decisions for them; "Lite" skips straight from craft to the
// actual writing (title/info/sections) for someone who just wants the
// content-entry steps without the styling sliders. Both end on "sections",
// now with per-section photo/chart attachments (see renderGuideStep).
const GUIDE_STEPS_HEAVY = ["mode", "craft", "palette", "zany", "random", "title", "byline", "info", "sections", "done"];
// "palette" (color scheme) is now in BOTH flows -- it used to be Heavy-
// Handed-only, but per explicit feedback the guide should always ask for
// a color scheme regardless of which mode someone picks.
const GUIDE_STEPS_LITE  = ["mode", "craft", "palette", "title", "info", "sections", "done"];
function currentGuideSteps(){ return guideState.mode === "lite" ? GUIDE_STEPS_LITE : GUIDE_STEPS_HEAVY; }

function openGuide(){
  guideState = {craft: "both"};
  guideStep = 0;
  __lastRenderedGuideStep = null;
  // The "info" and "sections" steps read live from state.content — fine
  // once a user has actually started customizing, but on a fresh/untouched
  // session state.content IS the built-in sample demo preset (twisted),
  // full of realistic-looking sample text. Showing that
  // in the wizard as if it were already filled in/answered is exactly the
  // "default answers" bug reported — clear just the info specs and
  // section/text blocks (leaving abbrev/toc/gallery/chart blocks alone,
  // they weren't part of the complaint) so the wizard starts from a
  // genuine blank slate whenever the loaded pattern still matches an
  // unmodified demo preset's title+byline. Already-customized content
  // (a changed title/byline) is left completely untouched.
  // CONFIRMED DATA-LOSS BUG, fixed: title+byline alone is not enough to
  // call something "untouched" -- a real user who kept the sample's
  // default title (e.g. never bothered renaming "Beanie") but had
  // already typed real info-box fields and real section content got
  // EVERYTHING silently wiped the instant they opened Guide Me, with no
  // confirmation and no way back short of undo. Now also requires the
  // actual info array AND every section/text block's heading+body to
  // still exactly match the untouched preset's own values -- only a
  // genuinely never-touched pattern (fresh load, zero edits anywhere)
  // still gets the intended blank-wizard treatment; any real edit to
  // info or section content, even with the title left as-is, is now
  // left completely alone.
  const isUntouchedDemo = ["twisted"].some(key => {
    const p = PRESETS[key] && PRESETS[key].content;
    if(!p || p.title !== state.content.title || p.byline !== state.content.byline) return false;
    // Compare info by label+value only -- NOT a full JSON.stringify of the
    // whole object. migrateInfoValueToHtml() (added for rich-text info-box
    // editing) tags every item with _htmlValue:true, which the raw PRESET's
    // own info array never carries -- a strict JSON.stringify comparison
    // against the preset therefore NEVER matches once that migration has
    // run once on page load, even when label/value are byte-identical.
    // That silently broke this whole untouched-demo detection (it always
    // read as "touched" and left the Beanie placeholder content in place
    // when opening the wizard fresh) -- any future per-item metadata field
    // added here (a new migration flag, etc) needs the same treatment:
    // compare by the fields a user can actually edit, not the whole object.
    const sameInfo = JSON.stringify(state.content.info.map(i => ({label:i.label, value:i.value}))) ===
      JSON.stringify(p.info.map(i => ({label:i.label, value:i.value})));
    const presetSections = p.blocks.filter(b => b.type === "section" || b.type === "text");
    const curSections = state.content.blocks.filter(b => b.type === "section" || b.type === "text");
    // Same normalization concern as sameInfo above: migrateBodyToHtml() can
    // turn a raw preset's plain-text body ("Row 1\nRow 2") into HTML
    // ("Row 1<br>Row 2") on load, which would never string-match the
    // preset's own still-plain-text body even for a genuinely untouched
    // section. Normalize the CURRENT body back to plain text before
    // comparing against the preset (which is never migrated).
    const sameSections = curSections.length === presetSections.length &&
      curSections.every((b, i) => b.heading === presetSections[i].heading &&
        htmlBodyToPlainText(b.body) === presetSections[i].body);
    return sameInfo && sameSections;
  });
  if(isUntouchedDemo){
    state.content.info = [];
    state.content.blocks = state.content.blocks.filter(b => b.type !== "section" && b.type !== "text");
  }
  document.getElementById("guideOverlay").style.display = "flex";
  renderGuideStep();
}
function closeGuide(){
  document.getElementById("guideOverlay").style.display = "none";
}
function guideNext(){
  if(guideStep < currentGuideSteps().length - 1){
    guideStep++;
    // Entering the sections step for the first time with nothing in it
    // yet: pre-seed a "Materials" section rather than leaving an empty
    // list where the first thing someone adds is a generic "New Section"
    // -- per explicit feedback that right after Sizing/Gauge/Needles/
    // Yarn, the natural next thing in a pattern is Materials, not a
    // blank unlabeled section.
    if(currentGuideSteps()[guideStep] === "sections"){
      const hasAnySection = (state.content.blocks || []).some(b => b.type === "section" || b.type === "text");
      if(!hasAnySection){
        addBlock("section");
        const idx = state.content.blocks.length - 1;
        state.content.blocks[idx].heading = "Materials";
      }
    }
    renderGuideStep();
  }
  else finishGuide();
}
function guideBack(){
  if(guideStep > 0){ guideStep--; renderGuideStep(); }
}
function finishGuide(){
  const d = state.design;
  if(guideState.craft) state.content.title = state.content.title || (guideState.craft === "crochet" ? "My Crochet Pattern" : "My Knit Pattern");
  if(guideState.craft) d.craft = guideState.craft === "crochet" ? "crochet" : "knitting";
  if(guideState.palette){
    const p = GUIDE_PALETTES[guideState.palette];
    Object.assign(d, {accentColor:p.accentColor, heroBg:p.heroBg, infoCardBg:p.infoCardBg, pageBg:p.pageBg, titleColor:p.titleColor, footerBg:p.footerBg, sectionBg:p.sectionBg});
  }

  // Wizard re-runs should fully replace what a PREVIOUS wizard run
  // generated, not pile on top of it — otherwise running it once at high
  // Zany then again at low Zany leaves the old stickers stranded (exactly
  // because the code below only ever pushes new ones, never removes old
  // ones). Strip anything tagged fromGuide from an earlier run first;
  // anything the user placed by hand (untagged) is left alone.
  // NOTE: only state.images (stickers) still needs this — content.blocks
  // no longer does. The "Lazy" slider (removed) used to tag TOC/
  // Abbreviations/Care-Instructions blocks fromGuide and relied on this
  // same strip-then-regenerate pattern; now that the generator is gone,
  // stripping would delete that content with nothing to replace it.
  // ensureDefaults() migrates the stale fromGuide flag off of any
  // surviving content block on load instead (see its own comment), so by
  // the time this function runs no content block should carry the flag
  // at all — don't re-add a blocks.filter(!fromGuide) line here unless a
  // new block-generating wizard feature is added alongside it.
  if(state.images) state.images = state.images.filter(img => !img.fromGuide);

  // --- Zany: decorative intensity. "It feels weird that zany just
  // throws stickers around -- can it instead choose more crazy options
  // for customization in the overview header, sections, titles, etc."
  // Now drives real design CHOICES that scale with the slider -- the
  // overview title card style, info box style, section style, hero
  // background pattern, and (at higher values) title weight/case/font
  // -- rather than dumping random emoji stickers on the page. A small
  // residual sticker sprinkle remains at high zany, but capped low and
  // no longer the dominant effect.
  const zany = guideState.zany ?? 0;
  const pickWild = (arr, frac) => arr[Math.floor(Math.random() * Math.max(1, Math.round(frac * arr.length)))];
  if(zany >= 15){
    const reach = Math.min(1, (zany - 15) / 70); // 0 at zany=15, 1 at zany>=85
    const heroPatterns = ["stripes", "waves", "dots", "grid", "checkerboard", "plaid", "bubbles", "stars", "confetti"];
    const titleStyles = ["washi", "polkadot", "stamp", "rainbow", "confetti", "comic", "neon", "sticker"];
    const boxStyles = ["pills", "outline", "flat", "numbered", "colorful", "dashed", "split", "tag"];
    const sectionStyles = ["divider", "tint", "outline", "soft", "highlightbar", "dashedbox", "ribbontab", "numberedsec"];
    d.heroPattern = pickWild(heroPatterns, reach);
    d.overviewTitleStyle = pickWild(titleStyles, reach);
    d.boxStyle = pickWild(boxStyles, reach);
    d.sectionStyle = pickWild(sectionStyles, reach);
  } else {
    // "Totally plain" (zany < 15) must actually MEAN plain -- it used to
    // just skip this block entirely, silently leaving whatever pattern/
    // style a PRESET shipped with (or an earlier wizard run set) in
    // place. A user who explicitly drags this slider to its stated
    // "Totally plain" label and gets a confetti hero anyway is a real
    // bug, not a quirk -- reset these 4 fields to genuinely plain values
    // rather than leaving them untouched.
    d.heroPattern = "none";
    d.overviewTitleStyle = "classic";
    d.boxStyle = "flat";
    d.sectionStyle = "plain";
  }
  if(zany >= 55){
    d.titleWeight = pickWild(["600", "700", "800"], (zany - 55) / 45);
  }
  if(zany >= 70){
    d.titleCase = pickWild(["capitalize", "uppercase"], (zany - 70) / 30);
  }
  if(zany >= 80){
    d.titleFont = FONT_OPTIONS[Math.floor(Math.random() * FONT_OPTIONS.length)].value;
  }
  if(zany > 60){
    const stickerCount = Math.round((zany - 60) / 40); // 0-1 stickers, a light sprinkle only
    if(!state.images) state.images = [];
    for(let i=0;i<stickerCount;i++){
      state.images.push({
        id: mkId(), type:"sticker", emoji: STICKER_EMOJIS[Math.floor(Math.random()*STICKER_EMOJIS.length)],
        caption:"", x: 40 + Math.random()*500, y: 120 + Math.random()*700,
        w: 50 + Math.random()*30, rotation: Math.round(Math.random()*60-30),
        shape:"square", z: state.images.length + 1, mode:"overlay", fromGuide: true
      });
    }
  }

  // --- Random: wildcard chaos layered on top of everything above —
  // jitters sticker placement/rotation further and mixes up caption
  // styles on any captioned photos, scaling with the slider.
  const rnd = guideState.random ?? 0;
  if(rnd > 10){
    const intensity = rnd / 100;
    (state.images || []).forEach(img => {
      if(img.type === "sticker" && Math.random() < intensity){
        img.rotation = Math.round(Math.random()*90-45);
        img.x += (Math.random()-0.5) * 120 * intensity;
        img.y += (Math.random()-0.5) * 120 * intensity;
      }
      if(img.caption && Math.random() < intensity){
        const styles = ["classic","handwritten","banner","sticky","stamp","neon"];
        img.captionStyle = styles[Math.floor(Math.random()*styles.length)];
      }
    });
  }

  if(guideState.title) state.content.title = guideState.title;
  if(guideState.byline) state.content.byline = guideState.byline;
  closeGuide();
  renderSidebar(); render(); reflowPageBreaks(); markDirty();
}
let __lastRenderedGuideStep = null;
// "There is no feedback for when I hit add table. It works but I don't
// know when I hit it" -- the wizard's sections list can be long enough
// that a freshly-added row lands below the current scroll position with
// nothing drawing the eye to it, so the click feels like it did nothing
// even though it worked. Scrolls the new row into view and gives it a
// brief highlight pulse so the action is unmistakable.
function flashNewGuideRow(blkIdx){
  setTimeout(() => {
    const anchor = document.querySelector(`[data-media-rm="${blkIdx}"], [data-sec-heading="${blkIdx}"]`);
    const row = anchor && anchor.closest(".guide-section-row, .guide-media-row");
    if(!row) return;
    row.scrollIntoView({block:"center", behavior:"smooth"});
    row.classList.add("guide-row-added-flash");
    setTimeout(() => row.classList.remove("guide-row-added-flash"), 1200);
  }, 0);
}
// Same scroll-into-view + flash feedback as flashNewGuideRow above, for the
// "info" step's pattern-spec rows -- "+ Add another spec" had no visible
// response at all once the list grew past the visible modal height: the
// new row rendered correctly but, sitting below the fold with no scroll or
// highlight, looked exactly like the click did nothing.
function flashNewGuideInfoRow(infoIdx){
  setTimeout(() => {
    const anchor = document.querySelector(`[data-info-rm="${infoIdx}"]`);
    const row = anchor && anchor.closest(".guide-info-row");
    if(!row) return;
    row.scrollIntoView({block:"center", behavior:"smooth"});
    row.classList.add("guide-row-added-flash");
    setTimeout(() => row.classList.remove("guide-row-added-flash"), 1200);
  }, 0);
}
function renderGuideStep(){
  const box = document.getElementById("guideBox");
  // Preserve scroll position across the innerHTML rebuild below -- every
  // single click inside the guide (adding a row, toggling bullets,
  // reordering, etc) calls this function, and replacing innerHTML always
  // resets scrollTop to 0, which reads as "getting sent back to the top
  // of the guide" on every single action. Saved/restored generically
  // here rather than only for "+Add a section" specifically, since the
  // same jump happens on every other action in this step too. Only
  // applies when re-rendering the SAME step though (guideStep unchanged
  // since last render) -- moving to a genuinely different step via
  // guideNext()/guideBack() should still start that new step scrolled to
  // the top, not carry over wherever the previous step happened to be
  // scrolled to.
  const sameStep = __lastRenderedGuideStep === guideStep;
  const savedScrollTop = sameStep ? box.scrollTop : 0;
  const savedListScrollTop = sameStep ? box.querySelector(".guide-section-list, .guide-info-list")?.scrollTop : undefined;
  __lastRenderedGuideStep = guideStep;
  const GUIDE_STEPS = currentGuideSteps();
  const key = GUIDE_STEPS[guideStep];
  const total = GUIDE_STEPS.length - 1; // exclude "done" from progress count
  const dots = GUIDE_STEPS.slice(0, total).map((s,i) => {
    const cls = i < guideStep ? "done" : (i === guideStep ? "current" : "");
    return `<div class="dot ${cls}"></div>`;
  }).join("");

  let body = "";
  const stepLabel = `<div class="guide-step-label">Step ${guideStep+1} of ${total}</div>`;
  if(key === "mode"){
    body = `
      ${stepLabel}
      <h2 class="guide-question">How much help do you want?</h2>
      <div class="guide-options guide-options-wide">
        <div class="guide-opt ${guideState.mode!=='lite'?'selected':''}" data-set="mode" data-v="heavy">
          <div class="guide-opt-title">Heavy Handed</div>
          <div class="guide-opt-sub">Full wizard — color palette, decorative flair, and prebuilt structure, all picked for you.</div>
        </div>
        <div class="guide-opt ${guideState.mode==='lite'?'selected':''}" data-set="mode" data-v="lite">
          <div class="guide-opt-title">Lite</div>
          <div class="guide-opt-sub">Skip the styling questions — straight to craft, title, specs, and sections.</div>
        </div>
      </div>`;
  } else if(key === "craft"){
    body = `
      ${stepLabel}
      <h2 class="guide-question">Is this a knitting or crochet pattern?</h2>
      <div class="guide-options">
        <div class="guide-opt ${guideState.craft==='knit'?'selected':''}" data-set="craft" data-v="knit">🥢 Knitting</div>
        <div class="guide-opt ${guideState.craft==='crochet'?'selected':''}" data-set="craft" data-v="crochet">🧶 Crochet</div>
      </div>`;
  } else if(key === "palette"){
    const swatchRows = GUIDE_PALETTES.map((p,i) => `
      <div class="guide-palette ${guideState.palette===i?'selected':''}" data-set="palette" data-v="${i}">
        <div class="swatches"><span style="background:${p.heroBg}"></span><span style="background:${p.accentColor}"></span><span style="background:${p.infoCardBg}"></span><span style="background:${p.footerBg}"></span><span style="background:${p.sectionBg}"></span></div>
        <div class="pname">${p.name}</div>
      </div>`).join("");
    body = `
      ${stepLabel}
      <h2 class="guide-question">What's the color scheme?</h2>
      <div class="guide-palette-row">${swatchRows}</div>`;
  } else if(key === "zany"){
    const v = guideState.zany ?? 20;
    const labels = ["Totally plain", "A little pizzazz", "Getting fun", "Pretty zany", "Maximum chaos"];
    body = `
      ${stepLabel}
      <h2 class="guide-question">How zany are you feeling?</h2>
      <p class="hint" style="margin-top:-6px;">Controls decorative background patterns (polka dots, stripes) and how many fun stickers get scattered onto the page for you.</p>
      <div class="guide-slider-row">
        <input type="range" class="guide-slider" id="guideZanySlider" min="0" max="100" step="1" value="${v}">
        <div class="guide-slider-label" id="guideZanyLabel">${labels[Math.min(4, Math.floor(v/21))]}</div>
      </div>`;
  } else if(key === "random"){
    const v = guideState.random ?? 0;
    const labels = ["Totally predictable", "A little wildcard", "Getting random", "Pretty unhinged", "Total chaos"];
    body = `
      ${stepLabel}
      <h2 class="guide-question">How random are you feeling?</h2>
      <p class="hint" style="margin-top:-6px;">Higher = more wildcard randomization layered on top of everything else — sticker rotation/placement gets wilder, caption styles get mixed up.</p>
      <div class="guide-slider-row">
        <input type="range" class="guide-slider" id="guideRandomSlider" min="0" max="100" step="1" value="${v}">
        <div class="guide-slider-label" id="guideRandomLabel">${labels[Math.min(4, Math.floor(v/21))]}</div>
      </div>`;
  } else if(key === "title"){
    body = `
      ${stepLabel}
      <h2 class="guide-question">What is the title?</h2>
      <input class="guide-input" id="guideTitleInput" placeholder="e.g. Sweater" value="${guideState.title||''}">`;
  } else if(key === "byline"){
    body = `
      ${stepLabel}
      <h2 class="guide-question">Who's the designer? (optional)</h2>
      <input class="guide-input" id="guideBylineInput" placeholder="e.g. by Jane Doe" value="${guideState.byline||''}">
      <div class="guide-skip" id="guideSkipByline">Skip this step</div>`;
  } else if(key === "info"){
    const infoList = state.content.info || [];
    const rows = infoList.map((item, i) => {
      const isCustom = !GUIDE_INFO_LABELS.includes(item.label);
      return `
      <div class="guide-info-row">
        <div class="guide-info-label-row">
          <select class="guide-input guide-info-select" data-info-select="${i}">
            ${GUIDE_INFO_LABELS.map(l => `<option value="${l}" ${!isCustom && item.label===l ? "selected":""}>${l}</option>`).join("")}
            <option value="__custom__" ${isCustom ? "selected":""}>Custom…</option>
          </select>
          <input class="guide-input guide-input-label" data-info-label="${i}" placeholder="Custom label" value="${escapeHtml(item.label)}" style="${isCustom ? "" : "display:none;"}">
          <div class="guide-reorder">
            <button data-reorder="info-up" data-idx="${i}" title="Move up" ${i===0?"disabled":""}>↑</button>
            <button data-reorder="info-down" data-idx="${i}" title="Move down" ${i===infoList.length-1?"disabled":""}>↓</button>
          </div>
          <button class="gmr-rm" data-info-rm="${i}" title="Delete this spec">✕</button>
        </div>
        <textarea class="guide-input guide-input-value" data-info-value="${i}" placeholder="e.g. One Size — fits 54–58 cm head circumference" rows="4">${escapeHtml(item.value)}</textarea>
      </div>`;
    }).join("");
    body = `
      ${stepLabel}
      <h2 class="guide-question">Fill in the pattern specs</h2>
      <p class="hint" style="margin-top:-6px;">Sizing, gauge, needles/hook, yarn — whatever applies to your pattern. These show up in the info boxes at the top of the page, in this order.</p>
      <div class="guide-info-list">${rows}</div>
      <div class="guide-add-row" id="guideAddInfo">+ Add another spec</div>
      ${renderGuideAbbrevBox()}`;
  } else if(key === "sections"){
    // Unified chronological list: every section/text row PLUS every
    // standalone chart/table row (one not immediately attached to a
    // section/text block — those instead show via that row's own "Chart
    // added" badge) rendered together in real document order, each with
    // its own up/down/remove controls. Previously chart/table rows were
    // split into a completely separate list below the section rows,
    // which broke chronological order visually (added first, but always
    // rendered last) -- per explicit feedback this is now one list.
    // Table blocks always get their own row now -- the "attached to a
    // preceding section" exclusion only ever made sense for the old
    // per-section "Add chart" button (removed), which could leave a
    // chart immediately following its owning section with no visible
    // row of its own. Tables are ALWAYS created standalone via the
    // "+ Add a Table section" button, appended to the end of the list --
    // which in virtually every real pattern lands right after an
    // existing section/text block, so the old exclusion check silently
    // hid every freshly-added table from this list entirely (not just a
    // feedback/scroll problem -- the row genuinely never rendered here
    // at all, even though the block was correctly added to state and
    // showed up fine on the main canvas).
    const guideItems = (state.content.blocks || []).map((b, i) => ({b, i})).filter(o => {
      return o.b.type === "section" || o.b.type === "text" || o.b.type === "table" || o.b.type === "gallery" || o.b.type === "toc";
    });
    const rows = guideItems.map(({b: blk, i: idx}, si) => {
      const isFirst = si === 0, isLast = si === guideItems.length - 1;
      const reorderHtml = `
          <div class="guide-reorder">
            <button data-reorder="sec-up" data-idx="${idx}" title="Move up" ${isFirst?"disabled":""}>↑</button>
            <button data-reorder="sec-down" data-idx="${idx}" title="Move down" ${isLast?"disabled":""}>↓</button>
          </div>`;
      if(blk.type === "chart"){
        return `
        <div class="guide-media-row guide-media-row-chart">
          <span class="gmr-icon">📊</span>
          <input class="guide-input gmr-heading-input" data-sec-heading="${idx}" value="${escapeHtml(blk.heading || "Chart")}">
          ${blk.image ? `<img class="gmr-thumb" src="${blk.image}">` : ""}
          <button class="guide-media-btn" data-sec-chart-upload="${idx}" type="button">${blk.image ? "⟳ Replace" : "+ Upload"}</button>
          ${reorderHtml}
          <button class="gmr-rm" data-media-rm="${idx}" title="Remove">✕</button>
        </div>`;
      }
      if(blk.type === "table"){
        return `
        <div class="guide-media-row guide-media-row-table">
          <div class="gmr-table-head">
            <span class="gmr-icon">📋</span>
            <input class="guide-input gmr-heading-input" data-sec-heading="${idx}" value="${escapeHtml(blk.heading || "Table")}">
            ${reorderHtml}
            <button class="gmr-rm" data-media-rm="${idx}" title="Remove">✕</button>
          </div>
          ${renderStepsTableRowsHtml(blk, idx)}
        </div>`;
      }
      if(blk.type === "toc"){
        return `
        <div class="guide-media-row guide-media-row-toc">
          <span class="gmr-icon">📑</span>
          <input class="guide-input gmr-heading-input" data-sec-heading="${idx}" value="${escapeHtml(blk.heading || "Table of Contents")}">
          <span class="hint" style="margin-left:8px;">Auto-fills from your section headings — nothing else to set here.</span>
          ${reorderHtml}
          <button class="gmr-rm" data-media-rm="${idx}" title="Remove">✕</button>
        </div>`;
      }
      if(blk.type === "gallery"){
        const imgs = blk.images || [];
        return `
        <div class="guide-media-row guide-media-row-gallery">
          <div class="gmr-table-head">
            <span class="gmr-icon">🖼️</span>
            <input class="guide-input gmr-heading-input" data-sec-heading="${idx}" value="${escapeHtml(blk.heading || "Photos")}">
            ${reorderHtml}
            <button class="gmr-rm" data-media-rm="${idx}" title="Remove">✕</button>
          </div>
          ${imgs.length ? `<div class="guide-photo-thumbs">
            ${imgs.map(img => `
              <div class="guide-photo-thumb">
                <img src="${img.src}">
                <button class="guide-photo-thumb-rm" data-sec-gallery-photo-rm="${idx}" data-photo-id="${img.id}" title="Remove photo">✕</button>
              </div>`).join("")}
          </div>` : ""}
          <button class="guide-media-btn" data-sec-gallery-upload="${idx}" type="button">${imgs.length ? "+ Add another photo" : "+ Upload photos"}</button>
        </div>`;
      }
      const isCustom = !GUIDE_SECTION_HEADINGS.includes(blk.heading);
      // A section's attached photos are any inline image anchored to this
      // block's id (state.images, mode:"inline" — same mechanism as the
      // block-controls "add photo" button in the Content tab). There's no
      // separate "add chart" button here anymore -- per explicit feedback
      // a chart is really just "a picture of a chart", so the regular
      // Add photo button already covers it; a dedicated full-width chart
      // block (resizable, its own caption/alignment) is still available
      // via the standalone "+ Add a Chart section" button below when
      // someone actually wants that distinct full-column treatment.
      // attachInlinePhoto() (what this button actually calls) creates
      // mode:"overlay" images, not "inline" -- matching only "inline"
      // here meant a freshly-added photo NEVER matched this filter and
      // never rendered a thumbnail. Match on anchorId regardless of mode.
      const sectionPhotos = (state.images || []).filter(img => img.anchorId === blk.id);
      const photoThumbsHtml = sectionPhotos.length ? `
        <div class="guide-photo-thumbs">
          ${sectionPhotos.map(img => `
            <div class="guide-photo-thumb">
              <img src="${img.src}">
              <button class="guide-photo-thumb-edit" data-sec-photo-edit="${img.id}" title="Edit photo">✎</button>
              <button class="guide-photo-thumb-rm" data-sec-photo-rm="${img.id}" title="Remove photo">✕</button>
            </div>`).join("")}
        </div>` : "";
      return `
      <div class="guide-section-row">
        <div class="guide-info-label-row">
          <select class="guide-input guide-info-select" data-sec-select="${idx}">
            ${GUIDE_SECTION_HEADINGS.map(l => `<option value="${l}" ${!isCustom && blk.heading===l ? "selected":""}>${l}</option>`).join("")}
            <option value="__custom__" ${isCustom ? "selected":""}>Custom…</option>
          </select>
          <input class="guide-input guide-input-heading" data-sec-heading="${idx}" placeholder="Custom heading" value="${escapeHtml(blk.heading)}" style="${isCustom ? "" : "display:none;"}">
          ${reorderHtml}
        </div>
        <div class="guide-input guide-input-body body-text" contenteditable="true" data-sec-body="${idx}" data-placeholder="Start typing here">${blk.body || ""}</div>
        <div class="guide-format-hint">Select text to bold/italic/underline it — a formatting toolbar pops up above your selection.</div>
        ${photoThumbsHtml}
        <div class="guide-section-media-row">
          <button class="guide-media-btn" data-sec-bullets="${idx}" type="button" title="Toggle bullet list">• Bullets</button>
          <button class="guide-media-btn" data-sec-numbers="${idx}" type="button" title="Toggle numbered list">1. Numbers</button>
          <button class="guide-media-btn" data-sec-style="${idx}" type="button" title="Font, size and color for this section">🎨 Style</button>
          <button class="guide-media-btn" data-sec-photo="${idx}" type="button">📷 ${sectionPhotos.length ? `Add another photo` : "Add photo"}</button>
        </div>
      </div>`;
    }).join("");
    body = `
      ${stepLabel}
      <h2 class="guide-question">Write your pattern sections</h2>
      <p class="hint" style="margin-top:-6px;">Materials, instructions, finishing, care — add as many as you need, in any order. You can always restructure these later in the Content tab.</p>
      <div class="guide-section-list">${rows || '<p class="hint">No sections yet — add your first one below.</p>'}</div>
      <div class="guide-add-row-group">
        <div class="guide-add-row" id="guideAddSection">+ Add a section</div>
        <div class="guide-add-row" id="guideAddTableSection">📋 + Add a Table section</div>
        <div class="guide-add-row" id="guideAddGallerySection">🖼️ + Add a Gallery section</div>
        <div class="guide-add-row" id="guideAddTocSection">📑 + Add a Table of Contents</div>
      </div>`;
  } else if(key === "done"){
    body = `
      <h2 class="guide-question">🎉 All set!</h2>
      <p class="hint" style="margin-bottom:20px;">Your pattern page is ready with your choices applied. You can fine-tune any of this later in the Style, Content, and Images tabs.</p>`;
  }

  // Used to start small and only switch to the wider size once enough
  // rows piled up (info/sections steps) — per user feedback, growing/
  // resizing mid-flow as you add sections felt unstable ("gets wider or
  // bigger"). Now just always wide, so it reads easily from the very
  // first step instead of changing size underneath you as you work.
  box.classList.add("guide-box-wide");

  box.innerHTML = `
    <div class="guide-progress">${key==='done' ? '' : dots}</div>
    ${body}
    <div class="guide-nav">
      <button class="btn" id="guideBackBtn" ${guideStep===0?'style="visibility:hidden;"':''}>← Back</button>
      <button class="btn primary" id="guideNextBtn">${key==='done' ? 'Start editing' : 'Next →'}</button>
    </div>`;

  box.scrollTop = savedScrollTop;
  const newList = box.querySelector(".guide-section-list, .guide-info-list");
  if(newList && savedListScrollTop !== undefined) newList.scrollTop = savedListScrollTop;

  document.getElementById("guideBackBtn").onclick = guideBack;
  document.getElementById("guideNextBtn").onclick = guideNext;

  box.querySelectorAll('[data-set="craft"]').forEach(el => el.onclick = () => { guideState.craft = el.dataset.v; renderGuideStep(); });
  box.querySelectorAll('[data-set="palette"]').forEach(el => el.onclick = () => { guideState.palette = +el.dataset.v; renderGuideStep(); });
  box.querySelectorAll('[data-set="mode"]').forEach(el => el.onclick = () => { guideState.mode = el.dataset.v; renderGuideStep(); });

  const ZANY_LABELS = ["Totally plain", "A little pizzazz", "Getting fun", "Pretty zany", "Maximum chaos"];
  const RANDOM_LABELS = ["Totally predictable", "A little wildcard", "Getting random", "Pretty unhinged", "Total chaos"];
  const zanySlider = document.getElementById("guideZanySlider");
  if(zanySlider) zanySlider.oninput = e => {
    guideState.zany = +e.target.value;
    document.getElementById("guideZanyLabel").textContent = ZANY_LABELS[Math.min(4, Math.floor(guideState.zany/21))];
  };
  const randomSlider = document.getElementById("guideRandomSlider");
  if(randomSlider) randomSlider.oninput = e => {
    guideState.random = +e.target.value;
    document.getElementById("guideRandomLabel").textContent = RANDOM_LABELS[Math.min(4, Math.floor(guideState.random/21))];
  };

  box.querySelectorAll('[data-reorder]').forEach(b => {
    b.onclick = () => {
      const idx = +b.dataset.idx;
      const dir = b.dataset.reorder;
      if(dir === "info-up" || dir === "info-down"){
        const list = state.content.info;
        const j = dir === "info-up" ? idx-1 : idx+1;
        if(j < 0 || j >= list.length) return;
        [list[idx], list[j]] = [list[j], list[idx]];
      } else {
        // Section/text/standalone-table blocks all live mixed in with
        // other block types (pagebreaks, toc, abbrev, gallery) at the
        // top content level, so "up"/"down" here means "swap with the
        // nearest OTHER item that also shows as its own row in this
        // wizard list", not simply idx±1 in the raw blocks array. Tables
        // are always standalone now (no more "attached to a section"
        // concept — that only existed for the removed per-section chart
        // button), so every table always counts as its own eligible row.
        const blocks = state.content.blocks;
        const eligible = blocks.map((b,i) => ({b,i})).filter(o => {
          return o.b.type === "section" || o.b.type === "text" || o.b.type === "table";
        });
        const pos = eligible.findIndex(o => o.i === idx);
        const targetPos = dir === "sec-up" ? pos-1 : pos+1;
        if(targetPos < 0 || targetPos >= eligible.length) return;
        const otherIdx = eligible[targetPos].i;
        [blocks[idx], blocks[otherIdx]] = [blocks[otherIdx], blocks[idx]];
      }
      markDirty();
      render(); reflowPageBreaks();
      renderGuideStep();
    };
  });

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
    inp.oninput = e => { state.content.info[+e.target.dataset.infoLabel].label = e.target.value; markDirty(); render(); };
  });
  box.querySelectorAll('[data-info-select]').forEach(sel => {
    sel.onchange = e => {
      const idx = +e.target.dataset.infoSelect;
      const customInput = box.querySelector(`[data-info-label="${idx}"]`);
      if(e.target.value === "__custom__"){
        customInput.style.display = "";
        customInput.value = "";
        state.content.info[idx].label = "";
        customInput.focus();
      } else {
        customInput.style.display = "none";
        state.content.info[idx].label = e.target.value;
      }
      markDirty(); render();
    };
  });
  box.querySelectorAll('[data-info-value]').forEach(inp => {
    inp.oninput = e => { state.content.info[+e.target.dataset.infoValue].value = e.target.value; markDirty(); render(); };
  });
  const addInfoBtn = document.getElementById("guideAddInfo");
  if(addInfoBtn) addInfoBtn.onclick = () => {
    // Default to the first preset label not already in use, instead of
    // a generic "New Spec" placeholder the user has to overwrite anyway.
    const used = state.content.info.map(i => i.label);
    const next = GUIDE_INFO_LABELS.find(l => !used.includes(l)) || "Custom";
    state.content.info.push({label: next, value: "", _htmlValue:true});
    markDirty(); render();
    renderGuideStep();
    flashNewGuideInfoRow(state.content.info.length - 1);
  };
  box.querySelectorAll('[data-info-rm]').forEach(btn => {
    btn.onclick = () => {
      state.content.info.splice(+btn.dataset.infoRm, 1);
      markDirty(); render();
      renderGuideStep();
    };
  });
  const addAbbrevBtn = document.getElementById("guideAddAbbrev");
  if(addAbbrevBtn) addAbbrevBtn.onclick = () => {
    state.content.blocks.push({id: mkId(), type: "abbrev", heading: "Abbreviations", columns: 2, items: []});
    markDirty(); render(); reflowPageBreaks();
    renderGuideStep();
  };
  const abbrevAddBtn = document.getElementById("guideAbbrevAdd");
  if(abbrevAddBtn) abbrevAddBtn.onclick = () => {
    openAbbrevPicker(abbrevAddBtn, +abbrevAddBtn.dataset.abbrevIdx, renderGuideStep);
  };
  box.querySelectorAll('[data-abbrev-item-rm]').forEach(btn => {
    btn.onclick = () => {
      const blk = state.content.blocks[+btn.dataset.abbrevItemRm];
      if(!blk || !blk.items) return;
      blk.items.splice(+btn.dataset.j, 1);
      markDirty(); render(); reflowPageBreaks();
      renderGuideStep();
    };
  });

  box.querySelectorAll('[data-sec-heading]').forEach(inp => {
    inp.oninput = e => { state.content.blocks[+e.target.dataset.secHeading].heading = e.target.value; markDirty(); render(); };
  });
  box.querySelectorAll('[data-sec-chart-upload]').forEach(btn => {
    btn.onclick = () => {
      const blkIdx = +btn.dataset.secChartUpload;
      pickImageFile((file) => setChartImageGlobal(blkIdx, file, renderGuideStep));
    };
  });
  box.querySelectorAll('[data-sec-select]').forEach(sel => {
    sel.onchange = e => {
      const idx = +e.target.dataset.secSelect;
      const customInput = box.querySelector(`[data-sec-heading="${idx}"]`);
      if(e.target.value === "__custom__"){
        customInput.style.display = "";
        customInput.value = "";
        state.content.blocks[idx].heading = "";
        customInput.focus();
      } else {
        customInput.style.display = "none";
        state.content.blocks[idx].heading = e.target.value;
      }
      markDirty(); render();
    };
  });
  box.querySelectorAll('[data-sec-body]').forEach(inp => {
    inp.oninput = e => { state.content.blocks[+e.target.dataset.secBody].body = sanitizeInlineHtml(e.target.innerHTML); markDirty(); render(); };
    inp.addEventListener("paste", (e) => {
      e.preventDefault();
      const html = e.clipboardData.getData("text/html");
      const plain = e.clipboardData.getData("text/plain");
      const safe = html ? sanitizeInlineHtml(html) : escapeHtml(plain).replace(/\n/g, "<br>");
      document.execCommand("insertHTML", false, safe);
      inp.dispatchEvent(new Event("input", {bubbles:true}));
    });
  });
  box.querySelectorAll('[data-sec-photo-rm]').forEach(btn => {
    btn.onclick = () => {
      const imgId = btn.dataset.secPhotoRm;
      state.images = (state.images || []).filter(img => img.id !== imgId);
      markDirty();
      render();
      renderGuideStep();
    };
  });
  const addSectionBtn = document.getElementById("guideAddSection");
  if(addSectionBtn) addSectionBtn.onclick = () => {
    addBlock("section");
    const newIdx = state.content.blocks.length - 1;
    renderGuideStep();
    flashNewGuideRow(newIdx);
  };
  // Same fix as the (removed) Chart button above — no wrapper section,
  // just the real table block directly (it already has its own editable
  // heading).
  const addTableSectionBtn = document.getElementById("guideAddTableSection");
  if(addTableSectionBtn) addTableSectionBtn.onclick = () => {
    addBlock("table");
    const newIdx = state.content.blocks.length - 1;
    markDirty();
    renderGuideStep();
    flashNewGuideRow(newIdx);
  };
  // Same direct-addBlock pattern as the table button above — a gallery/TOC
  // block already has its own editable heading, no wrapper section needed.
  const addGallerySectionBtn = document.getElementById("guideAddGallerySection");
  if(addGallerySectionBtn) addGallerySectionBtn.onclick = () => {
    addBlock("gallery");
    const newIdx = state.content.blocks.length - 1;
    markDirty();
    renderGuideStep();
    flashNewGuideRow(newIdx);
  };
  const addTocSectionBtn = document.getElementById("guideAddTocSection");
  if(addTocSectionBtn) addTocSectionBtn.onclick = () => {
    addBlock("toc");
    const newIdx = state.content.blocks.length - 1;
    markDirty();
    renderGuideStep();
    flashNewGuideRow(newIdx);
  };
  // Per-section "🎨 Style" button — reuses the exact same font/size/color/
  // list-formatting popover the Content tab's block-controls use, so the
  // wizard doesn't need its own separate styling UI (see
  // openBlockStylePanel's own doc comment for what it covers).
  box.querySelectorAll('[data-sec-style]').forEach(btn => {
    btn.onclick = () => openBlockStylePanel(btn, +btn.dataset.secStyle);
  });
  // Photo "✎ Edit" buttons (both the per-section inline-photo thumbnails
  // and the gallery block's thumbnails) open the real Photo Editor modal —
  // same crop/rotate/frame/caption/shape/background-removal tools as the
  // Images tab, reused directly rather than building a cut-down version
  // for the wizard.
  box.querySelectorAll('[data-sec-photo-edit]').forEach(btn => {
    btn.onclick = () => openPhotoEditor(btn.dataset.secPhotoEdit);
  });
  box.querySelectorAll('[data-sec-gallery-upload]').forEach(btn => {
    btn.onclick = () => {
      const blkIdx = +btn.dataset.secGalleryUpload;
      pickImageFile((files) => addFilesToGalleryGlobal(blkIdx, files, renderGuideStep), true);
    };
  });
  box.querySelectorAll('[data-sec-gallery-photo-rm]').forEach(btn => {
    btn.onclick = () => {
      const blk = state.content.blocks[+btn.dataset.secGalleryPhotoRm];
      if(!blk || !blk.images) return;
      blk.images = blk.images.filter(img => img.id !== btn.dataset.photoId);
      markDirty(); reflowPageBreaks();
      renderGuideStep();
    };
  });
  box.querySelectorAll('[data-media-rm]').forEach(btn => {
    btn.onclick = () => {
      state.content.blocks.splice(+btn.dataset.mediaRm, 1);
      markDirty();
      render(); reflowPageBreaks();
      renderGuideStep();
    };
  });
  box.querySelectorAll('[data-sec-photo]').forEach(btn => {
    btn.onclick = () => {
      const blkIdx = +btn.dataset.secPhoto;
      const blk = state.content.blocks[blkIdx];
      if(!blk) return;
      pickImageFile((file) => attachInlinePhoto(blk, file, renderGuideStep));
    };
  });
  box.querySelectorAll('[data-sec-bullets]').forEach(btn => {
    btn.onclick = () => {
      const blk = state.content.blocks[+btn.dataset.secBullets];
      if(!blk) return;
      toggleListPrefix(blk, false);
      markDirty(); render(); reflowPageBreaks();
      renderGuideStep();
    };
  });
  box.querySelectorAll('[data-sec-numbers]').forEach(btn => {
    btn.onclick = () => {
      const blk = state.content.blocks[+btn.dataset.secNumbers];
      if(!blk) return;
      toggleListPrefix(blk, true);
      markDirty(); render(); reflowPageBreaks();
      renderGuideStep();
    };
  });
  // Wires up [data-bind] contenteditable fields AND the table-row-add/
  // rm/photo-* button handlers for any table block embedded directly in
  // this step (see renderStepsTableRowsHtml) -- wireContentEvents()
  // queries the whole document, not scoped to the main canvas, so this
  // is safe/idempotent to call again here even though the main render()
  // cycle already called it for the canvas's own copies of these blocks.
  wireContentEvents();
}

document.getElementById("btnGuideMe").onclick = openGuide;

// Safety net for repagination on iPad/mobile: reflowPageBreaks() only runs
// on a content field's own "blur" event (see wireContentEvents' per-field
// listener) -- reliable for a real click/tap on another field, but some
// iOS Safari versions don't fire blur when the on-screen keyboard is
// dismissed via ITS OWN hide button rather than by tapping a different
// element on the page. This catches the narrower, still-useful case of
// tapping elsewhere ON THE PAGE (blank canvas background, another field,
// a button) while a content field is focused -- NOT the keyboard's own
// hide button, which has no page-level event to hook at all.
// Deliberately "click" in the BUBBLE phase, not "pointerdown"/capture:
// an earlier version used a capturing pointerdown, which ran BEFORE the
// clicked element's own click handler and, since blur()'s reflow triggers
// a full synchronous render() that rebuilds every canvas button, the
// original click target was destroyed mid-gesture -- browsers cancel click
// synthesis entirely once its mousedown target is detached, so clicking
// e.g. a block's own "🎨 Style" button right after typing silently did
// nothing. Listening on "click" in the bubble phase instead means the
// clicked element's OWN handler (if any) has already fully run by the
// time this fires, so there's nothing left to destroy out from under it.
document.addEventListener("click", (e) => {
  const active = document.activeElement;
  if(!active || active === document.body) return;
  if(!active.hasAttribute || !active.hasAttribute("data-bind")) return;
  const bindAttr = active.getAttribute("data-bind");
  if(!bindAttr.startsWith("content.blocks.") && !bindAttr.startsWith("content.info.")) return;
  if(active === e.target || active.contains(e.target)) return;
  // The floating selection toolbar's Bold/Italic/size/font controls rely on
  // the text Selection still being intact when THEIR OWN mousedown handler
  // runs (they call e.preventDefault() on mousedown specifically to stop
  // the field from blurring first) -- by "click" time they've already
  // applied their change, so this exclusion mostly guards against a
  // redundant/no-op blur rather than breaking anything, but skip it anyway
  // for clarity and to leave that control's own focus handling untouched.
  if(e.target.closest(".sel-toolbar")) return;
  active.blur();
}, false);
document.getElementById("guideOverlay").addEventListener("click", (e) => {
  if(e.target.id === "guideOverlay") closeGuide();
});

// About modal — explains the tool's actual purpose (help real makers
// document/share designs they made themselves, NOT an AI pattern
// generator) via a manual ℹ️ button any time, and automatically once on
// a visitor's very first-ever visit (tracked by its own localStorage key,
// independent of any pattern's saved state — so it still shows even if
// someone starts from a completely blank pattern).
const ABOUT_SEEN_KEY = "patternStudioAboutSeen";
function openAboutModal(){ document.getElementById("aboutOverlay").style.display = "flex"; }
function closeAboutModal(){
  document.getElementById("aboutOverlay").style.display = "none";
  try{ localStorage.setItem(ABOUT_SEEN_KEY, "1"); }catch(e){}
}
document.getElementById("btnAbout").onclick = openAboutModal;
document.getElementById("aboutClose").onclick = closeAboutModal;
document.getElementById("aboutCloseBtn").onclick = closeAboutModal;
document.getElementById("aboutOverlay").addEventListener("click", (e) => {
  if(e.target.id === "aboutOverlay") closeAboutModal();
});
try{
  if(!localStorage.getItem(ABOUT_SEEN_KEY)) openAboutModal();
}catch(e){}

document.getElementById("photoEditorOverlay").addEventListener("click", (e) => {
  if(e.target.id === "photoEditorOverlay") closePhotoEditor(false);
});
document.addEventListener("keydown", (e) => {
  if(e.key === "Escape" && document.getElementById("photoEditorOverlay").style.display !== "none"){
    closePhotoEditor(false);
  }
});

/* =========================================================
   INIT
   ========================================================= */
renderSidebar();
render();
reflowPageBreaks();
window.addEventListener("resize", updateGuides);
window.addEventListener("orientationchange", () => setTimeout(updateGuides, 200));
setupSelectionToolbar();
if(document.fonts && document.fonts.ready){
  document.fonts.ready.then(() => reflowPageBreaks());
}
// Same race as fonts above, for images: the initial pagination pass
// measures real DOM height right after render(), but an <img> (chart
// images especially — often the tallest element in a section) doesn't
// necessarily have its natural size resolved at that exact instant on
// first load, even from a data: URL. One follow-up repagination once every
// image already in the DOM has actually finished decoding (or failed —
// .catch(()=>{}) so one broken image doesn't block the others) self-
// corrects any page that got a stale short-image measurement.
Promise.all(
  Array.from(document.querySelectorAll("img")).map(img =>
    img.complete ? Promise.resolve() : new Promise(res => { img.addEventListener("load", res, {once:true}); img.addEventListener("error", res, {once:true}); })
  )
).then(() => reflowPageBreaks());
