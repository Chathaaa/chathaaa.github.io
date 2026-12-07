import { scope, svgElement, localPoint, clamp } from "./shared.js";

const UNIT = 80, HALF = 400, THICKNESS = 80;
export function rulerPoint({x, y, rotation}, [u, v]) {
  const angle = rotation * Math.PI / 180;
  return [x + u * Math.cos(angle) - v * Math.sin(angle), y + u * Math.sin(angle) + v * Math.cos(angle)];
}
export function measurementTargets(width, height, scale) {return {length: width * scale, perimeter: 2 * (width + height) * scale};}

export function mount(root, {width = 6.5, height = 3, scale = 400, tolerance = 0.03} = {}) {
  if (!Number.isFinite(width) || width < 2 || width > 9 || !Number.isFinite(height) || height < 1 || height > 4 ||
      !Number.isFinite(scale) || scale <= 0 || scale > 100000 || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 0.1)
    throw new RangeError("Use a map width of 2–9 units, height of 1–4, positive scale up to 100000, and tolerance of 0–10%.");
  const life = scope(root), initial = {x: 600, y: 730, rotation: 0};
  let state = {...initial}, drag = null;
  const targets = measurementTargets(width, height, scale);
  root.innerHTML = `<div class="transformation-layout"><div class="ruler-stage stage"></div><div><p><strong>Your challenge:</strong> Estimate the length of Meadow Reserve and the distance around its rectangular boundary, in feet.</p><p class="instructions">Drag the ruler's body to move it. Drag the round corner handle to rotate it about its center. Align the zero mark and the measuring edge with the map. Compare the ruler with the scale bar, then measure both sides.</p><p class="instructions">The ruler's units are diagram units, not physical inches on your screen. Small ticks divide each unit into tenths.</p><details class="dilation-keyboard"><summary>Keyboard controls</summary><div class="instrument-controls"><label>Horizontal position <input data-x type="range" min="0" max="1200" step="1" aria-label="Ruler horizontal position"></label><label>Vertical position <input data-y type="range" min="0" max="900" step="1" aria-label="Ruler vertical position"></label><label>Rotation <input data-rotation type="range" min="-180" max="180" step="1" aria-label="Ruler rotation"><output></output></label></div><p class="instructions">Focus the ruler body and use arrow keys to move it. Focus the corner handle and use arrow keys to rotate it one degree.</p></details><form class="ruler-answers"><label>Length in feet <input data-length type="number" min="0" step="any" required></label><label>Perimeter in feet <input data-perimeter type="number" min="0" step="any" required></label><div class="controls"><button class="primary">Check estimates</button><button data-reset type="button">Reset</button></div></form><p class="feedback" role="status"></p></div></div>`;
  const svg = svgElement("svg", {viewBox:"0 0 1200 900", "aria-label":"Map of Meadow Reserve with scale bar and movable ruler"});
  root.querySelector(".ruler-stage").append(svg);
  const text = (parent, content, x, y, attrs = {}) => {
    const node = svgElement("text", {x, y, fill:"#263e33", "font-size":24, "text-anchor":"middle", ...attrs});
    node.textContent = content; parent.append(node); return node;
  };
  const left = 600 - width * UNIT / 2, top = 160, bottom = top + height * UNIT, right = left + width * UNIT;
  text(svg, "Meadow Reserve", 600, 110, {"font-size":44, "font-family":"Georgia, serif"});
  svg.append(svgElement("rect", {x:left, y:top, width:width*UNIT, height:height*UNIT, fill:"#dce9d4", stroke:"#49694d", "stroke-width":3}));
  // Original vector map artwork, sized in the same coordinate system as the ruler.
  const map = svgElement("g", {transform:`translate(${left} ${top}) scale(${width*UNIT} ${height*UNIT})`});
  map.append(svgElement("path", {d:"M.15 .2 C.3 .07 .43 .28 .32 .45 C.2 .67 .07 .42 .15 .2 Z M.65 .42 C.9 .2 .94 .7 .77 .8 C.61 .89 .53 .6 .65 .42 Z",fill:"#91bdc2"}));
  map.append(svgElement("path", {d:"M.06 .82 Q.4 .75 .49 .35 T.94 .17",fill:"none",stroke:"#f8f5e8","stroke-width":0.035}));
  svg.append(map);
  const scaleY = bottom + 55;
  for (let i=0;i<4;i++) svg.append(svgElement("rect", {x:right-UNIT+i*UNIT/4,y:scaleY,width:UNIT/4,height:12,fill:i%2?"white":"#263e33",stroke:"#263e33","stroke-width":1}));
  text(svg, `${scale} ft`, right-UNIT/2, scaleY+51, {"font-size":38});
  const body = svgElement("g", {"data-ruler-part":"body",tabindex:0,role:"button","aria-label":"Move ruler. Use arrow keys to translate."});
  body.append(svgElement("rect", {x:-HALF,y:-THICKNESS/2,width:HALF*2,height:THICKNESS,rx:3,fill:"#fffdf3","fill-opacity":0.94,stroke:"#263e33","stroke-width":3}));
  for (let i=0;i<=100;i++) {
    const x = -HALF+i*UNIT/10, tick = i%10===0 ? 30 : i%5===0 ? 21 : 12;
    body.append(svgElement("line", {x1:x,y1:-40,x2:x,y2:-40+tick,stroke:"#263e33","stroke-width":i%10===0?2:1}));
    if(i%10===0) text(body, String(i/10), x+(i===0?14:i===100?-25:0), 30, {"font-size":38});
  }
  svg.append(body);
  const handle = svgElement("g", {"data-ruler-part":"rotate",tabindex:0,role:"button","aria-label":"Rotate ruler. Use arrow keys to rotate."});
  handle.append(svgElement("circle", {r:28,fill:"transparent",class:"ruler-handle-hit"}), svgElement("circle",{r:11,fill:"#62b9bb",stroke:"#263e33","stroke-width":3}));
  svg.append(handle);
  const feedback = root.querySelector(".feedback");
  function paint() {
    // Keep the center reachable without shifting the pivot during rotation.
    state.x = clamp(state.x, 30, 1170); state.y = clamp(state.y, 30, 870);
    body.setAttribute("transform", `translate(${state.x} ${state.y}) rotate(${state.rotation})`);
    const corner = rulerPoint(state, [-HALF, THICKNESS/2]); handle.setAttribute("transform",`translate(${corner[0]} ${corner[1]})`);
    for(const key of ["x","y","rotation"]) root.querySelector(`[data-${key}]`).value = state[key];
    root.querySelector("output").textContent = `${Math.round(state.rotation)}°`;
  }
  life.on(svg,"pointerdown",e=>{
    if(drag || (e.pointerType==="mouse" && e.button!==0)) return;
    const target = e.target.closest("[data-ruler-part]"); if(!target) return;
    e.preventDefault(); target.focus({preventScroll:true});
    const p = localPoint(svg,e);
    drag = {id:e.pointerId,mode:target.dataset.rulerPart,start:{...state},point:p};
    svg.setPointerCapture(e.pointerId);
  });
  life.on(svg,"pointermove",e=>{
    if(!drag || drag.id!==e.pointerId) return;
    const p = localPoint(svg,e);
    if(drag.mode==="body") state = {...drag.start,x:drag.start.x+p.x-drag.point.x,y:drag.start.y+p.y-drag.point.y};
    else {
      const a = Math.atan2(p.y-drag.start.y,p.x-drag.start.x);
      const original = Math.atan2(drag.point.y-drag.start.y,drag.point.x-drag.start.x);
      const degrees = drag.start.rotation+(a-original)*180/Math.PI;
      state = {...drag.start,rotation:((degrees+180)%360+360)%360-180};
    }
    feedback.textContent="";paint();
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"]) life.on(svg,event,e=>{if(drag?.id===e.pointerId)drag=null;});
  life.on(window,"blur",()=>{drag=null;});
  for(const [node,rotate] of [[body,false],[handle,true]]) life.on(node,"keydown",e=>{
    const delta={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];if(!delta)return;
    e.preventDefault();if(rotate)state.rotation=((state.rotation+(e.key==="ArrowLeft"||e.key==="ArrowUp"?-1:1)+180+360)%360)-180;
    else{state.x+=delta[0];state.y+=delta[1];} feedback.textContent="";paint();
  });
  for(const key of ["x","y","rotation"])life.on(root.querySelector(`[data-${key}]`),"input",e=>{state[key]=Number(e.target.value);feedback.textContent="";paint();});
  life.on(root.querySelector("form"),"submit",e=>{
    e.preventDefault(); const length=root.querySelector("[data-length]").valueAsNumber, perimeter=root.querySelector("[data-perimeter]").valueAsNumber;
    const matches=(n,expected)=>Number.isFinite(n)&&Math.abs(n-expected)<=expected*tolerance+1e-9;
    feedback.textContent = matches(length,targets.length)&&matches(perimeter,targets.perimeter)
      ? `Good estimates. The map represents a length of ${targets.length} ft and a perimeter of ${targets.perimeter} ft. Estimates within ${tolerance*100}% are accepted.`
      : !matches(length,targets.length) ? "Check the long side first. Align zero with one end, read the other end, and use the scale bar to convert to feet."
      : "Your length estimate works. Measure the short side too; the perimeter is twice the sum of the two side lengths.";
  });
  life.on(root.querySelector("form"),"input",()=>{feedback.textContent="";});
  function reset(){drag=null;state={...initial};root.querySelector("form").reset();feedback.textContent="";paint();}
  life.on(root.querySelector("[data-reset]"),"click",reset);paint();
  return {reset,getState:()=>({...state}),destroy(){drag=null;life.destroy();}};
}
