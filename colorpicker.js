// Custom color picker — replaces native OS color input with a designed swatch + popover.
// Usage: const picker = mountColor(containerEl, "#ffffff", (hex)=>{...});
//        picker.setValue(newHex) to update programmatically.

const PALETTE = [
  "#1c1c22","#333333","#5c4433","#8a6d3b","#a9644a","#c97b5f","#d8a48f",
  "#e9dcc8","#f4ede4","#ffffff","#4a5a6b","#6b8f71","#3f6b52","#7c6a9c",
  "#b85c7e","#d64545","#e3b23c","#2e7d6b"
];

function mountColor(container, initial, onChange){
  container.innerHTML = "";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "swatch-btn";
  btn.style.background = initial || "#ffffff";
  container.appendChild(btn);

  let pop = null;

  function closePop(){
    if(pop){ pop.remove(); pop = null; document.removeEventListener("mousedown", onDocClick, true); }
  }
  function onDocClick(e){
    if(pop && !pop.contains(e.target) && e.target !== btn) closePop();
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if(pop){ closePop(); return; }
    pop = document.createElement("div");
    pop.className = "color-popover";
    const rect = btn.getBoundingClientRect();
    pop.style.top = Math.min(rect.bottom + 6, window.innerHeight - 320) + "px";
    pop.style.left = Math.min(rect.left, window.innerWidth - 220) + "px";

    const grid = document.createElement("div");
    grid.className = "palette-grid";
    PALETTE.forEach(hex => {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "palette-swatch";
      sw.style.background = hex;
      sw.title = hex;
      sw.onclick = () => { btn.style.background = hex; onChange(hex); closePop(); };
      grid.appendChild(sw);
    });
    pop.appendChild(grid);

    // ---- color wheel (SV square + hue slider) ----
    const startHex = btn.style.background ? rgbToHex(btn.style.background) : (toFullHex(initial) || "#ffffff");
    const hsv = hexToHsv(startHex);

    const wheelWrap = document.createElement("div");
    wheelWrap.className = "wheel-wrap";
    const svCanvas = document.createElement("canvas");
    svCanvas.width = 180; svCanvas.height = 110;
    svCanvas.className = "sv-canvas";
    const svMarker = document.createElement("div");
    svMarker.className = "sv-marker";
    const svBox = document.createElement("div");
    svBox.className = "sv-box";
    svBox.appendChild(svCanvas);
    svBox.appendChild(svMarker);
    wheelWrap.appendChild(svBox);

    const hueSlider = document.createElement("input");
    hueSlider.type = "range"; hueSlider.min = 0; hueSlider.max = 360; hueSlider.value = hsv.h;
    hueSlider.className = "hue-slider";
    wheelWrap.appendChild(hueSlider);
    pop.appendChild(wheelWrap);

    function drawSV(hue){
      const ctx = svCanvas.getContext("2d");
      const w = svCanvas.width, h = svCanvas.height;
      const satGrad = ctx.createLinearGradient(0,0,w,0);
      satGrad.addColorStop(0, "#fff");
      satGrad.addColorStop(1, `hsl(${hue},100%,50%)`);
      ctx.fillStyle = satGrad; ctx.fillRect(0,0,w,h);
      const valGrad = ctx.createLinearGradient(0,0,0,h);
      valGrad.addColorStop(0, "rgba(0,0,0,0)");
      valGrad.addColorStop(1, "#000");
      ctx.fillStyle = valGrad; ctx.fillRect(0,0,w,h);
    }
    function placeMarker(s, v){
      svMarker.style.left = (s * svCanvas.width) + "px";
      svMarker.style.top = ((1-v) * svCanvas.height) + "px";
    }
    function fromSV(clientX, clientY){
      const r = svCanvas.getBoundingClientRect();
      let s = (clientX - r.left) / r.width;
      let v = 1 - (clientY - r.top) / r.height;
      s = Math.max(0, Math.min(1, s));
      v = Math.max(0, Math.min(1, v));
      const hex = hsvToHex(+hueSlider.value, s, v);
      btn.style.background = hex; onChange(hex); hexInput.value = hex;
      placeMarker(s, v);
    }
    drawSV(hsv.h);
    placeMarker(hsv.s, hsv.v);
    let svDragging = false;
    svCanvas.addEventListener("pointerdown", (e) => { svDragging = true; svCanvas.setPointerCapture(e.pointerId); fromSV(e.clientX, e.clientY); });
    svCanvas.addEventListener("pointermove", (e) => { if(svDragging) fromSV(e.clientX, e.clientY); });
    svCanvas.addEventListener("pointerup", () => { svDragging = false; });
    svCanvas.addEventListener("pointercancel", () => { svDragging = false; });
    hueSlider.addEventListener("input", () => {
      drawSV(+hueSlider.value);
      const r = svCanvas.getBoundingClientRect();
      const s = parseFloat(svMarker.style.left)/svCanvas.width || hsv.s;
      const v = 1 - (parseFloat(svMarker.style.top)/svCanvas.height || (1-hsv.v));
      const hex = hsvToHex(+hueSlider.value, s, v);
      btn.style.background = hex; onChange(hex); hexInput.value = hex;
    });

    const row = document.createElement("div");
    row.className = "hex-row";
    const hexInput = document.createElement("input");
    hexInput.type = "text";
    hexInput.className = "hex-input";
    hexInput.value = startHex;
    hexInput.placeholder = "#rrggbb";
    const apply = () => {
      let v = hexInput.value.trim();
      if(!v.startsWith("#")) v = "#" + v;
      if(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(v)){
        btn.style.background = v; onChange(v);
        const nh = hexToHsv(toFullHex(v));
        drawSV(nh.h); placeMarker(nh.s, nh.v); hueSlider.value = nh.h;
      }
    };
    hexInput.addEventListener("change", apply);
    hexInput.addEventListener("keydown", e => { if(e.key === "Enter") apply(); });
    row.appendChild(hexInput);

    pop.appendChild(row);
    document.body.appendChild(pop);
    setTimeout(() => document.addEventListener("mousedown", onDocClick, true), 0);
  });

  return {
    setValue(hex){ btn.style.background = hex; },
  };
}

function toFullHex(hex){
  if(/^#([0-9a-fA-F]{3})$/.test(hex)){
    return "#" + hex.slice(1).split("").map(c=>c+c).join("");
  }
  return hex;
}
function rgbToHex(rgbOrHex){
  if(rgbOrHex.startsWith("#")) return rgbOrHex;
  const m = rgbOrHex.match(/\d+/g);
  if(!m) return "#000000";
  return "#" + m.slice(0,3).map(n => (+n).toString(16).padStart(2,"0")).join("");
}

function hexToHsv(hex){
  hex = toFullHex(hex);
  const r = parseInt(hex.slice(1,3),16)/255, g = parseInt(hex.slice(3,5),16)/255, b = parseInt(hex.slice(5,7),16)/255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max - min;
  let h = 0;
  if(d !== 0){
    if(max === r) h = 60 * (((g-b)/d) % 6);
    else if(max === g) h = 60 * ((b-r)/d + 2);
    else h = 60 * ((r-g)/d + 4);
  }
  if(h < 0) h += 360;
  const s = max === 0 ? 0 : d/max;
  const v = max;
  return {h, s, v};
}
function hsvToHex(h, s, v){
  const c = v * s, x = c * (1 - Math.abs((h/60) % 2 - 1)), m = v - c;
  let r,g,b;
  if(h < 60){ [r,g,b] = [c,x,0]; }
  else if(h < 120){ [r,g,b] = [x,c,0]; }
  else if(h < 180){ [r,g,b] = [0,c,x]; }
  else if(h < 240){ [r,g,b] = [0,x,c]; }
  else if(h < 300){ [r,g,b] = [x,0,c]; }
  else { [r,g,b] = [c,0,x]; }
  const toHex = n => Math.round((n+m)*255).toString(16).padStart(2,"0");
  return "#" + toHex(r) + toHex(g) + toHex(b);
}
