import {bragg,squareLatticeSpacing} from "./model.mjs";
import {finitePlaneInterference,finitePlaneScan,predictedBraggOrders,waveFields} from "./scan-model.mjs";
const el=id=>document.getElementById(id);
const num=id=>el(id).value.trim()===""?NaN:Number(el(id).value);
const f=(v,n=2)=>Number(v).toFixed(n);
let selected=22.2, peaks=[], curve=[], key="", choicesKey="";
let follow=false, initializeNearPeak=true;
function conditions(){
  const wavelength=num("wavelength");
  let spacing;
  if(!el("advancedPanel").open){
    const a=num("latticeA");
    if(!Number.isFinite(a)||a<2||a>12) throw Error("Choose a lattice parameter from 2 to 12 Å.");
    spacing=squareLatticeSpacing({a,plane:el("planeFamily").value}).d;
  } else if(el("mode").value==="spacing") {
    // d is still meaningful when the chosen Bragg order is not physically reachable.
    spacing=num("value");
  } else {
    spacing=bragg({mode:el("mode").value,value:num("value"),wavelength,order:num("order")}).spacing;
  }
  if(![spacing,wavelength].every(Number.isFinite)||spacing<=0||wavelength<=0)
    throw Error("Enter a positive plane spacing and wavelength.");
  return {spacing,wavelength,planes:Number(el("scanPlanes").value)};
}
function plot(points,result,orders){
  const x=a=>48+340*a/120,y=i=>174-146*i;
  const svg=[];
  for(const level of [0,.5,1]){
    svg.push('<path d="M48 '+y(level)+'H388" stroke="#ccd9e8" fill="none"/><text x="39" y="'+(y(level)+4)+'" text-anchor="end">'+level+'</text>');
  }
  for(const a of [0,30,60,90,120]){
    svg.push('<path d="M'+x(a)+' 174v5" stroke="#1c3049"/><text x="'+x(a)+'" y="196" text-anchor="middle">'+a+'°</text>');
  }
  svg.push('<path d="M48 28V174H388" fill="none" stroke="#1c3049"/>');
  svg.push('<path d="'+points.map((p,i)=>(i?"L":"M")+f(x(p.twoTheta))+" "+f(y(p.normalizedIntensity))).join(" ")+'" stroke="#084b9e" stroke-width="2" stroke-linejoin="round" fill="none"/>');
  for(const p of orders){
    svg.push('<path d="M'+f(x(p.twoTheta))+' 28V174" stroke="#087e48" stroke-dasharray="3 4" opacity=".7"/><circle cx="'+f(x(p.twoTheta))+'" cy="28" r="3" fill="#087e48"/>');
  }
  svg.push('<path d="M'+f(x(result.twoTheta))+' 28V174" stroke="#9e382e" stroke-width="2"/><circle cx="'+f(x(result.twoTheta))+'" cy="'+f(y(result.normalizedIntensity))+'" r="4.5" fill="#9e382e" stroke="white"/>');
  svg.push('<text x="218" y="216" text-anchor="middle">Scattering angle, 2θ</text><text x="13" y="100" transform="rotate(-90 13 100)" text-anchor="middle">Relative response</text>');
  el("scanIntensity").innerHTML=svg.join("");
}
function waves(result){
  const rows=[
    {key:"first",label:"Plane 1",base:38,color:"#084b9e"},
    {key:"second",label:"Plane 2",base:92,color:"#084b9e",dash:' stroke-dasharray="5 3"'},
    {key:"combined",label:"Combined wave · all "+result.planes+" planes",base:146,color:"#9e382e"}
  ];
  const out=[];
  for(const row of rows){
    out.push('<rect x="8" y="'+(row.base-20)+'" width="304" height="40" rx="3" fill="'+(row.key==="combined"?"#fdf3f0":"#edf3fb")+'"/>');
    out.push('<text x="12" y="'+(row.base-23)+'" font-size="13" font-weight="700" fill="#1c3049">'+row.label+'</text>');
    out.push('<path d="M12 '+row.base+'H308" stroke="#a7b6c7" stroke-dasharray="3 4" fill="none"/>');
    const path=Array.from({length:161},(_,i)=>{
      const t=4*Math.PI*i/160;
      return (i?"L":"M")+f(12+296*i/160)+" "+f(row.base-17*waveFields(result,t)[row.key]);
    }).join(" ");
    out.push('<path class="scan-wave-trace scan-wave-'+row.key+'" d="'+path+'" stroke="'+row.color+'"'+(row.dash||"")+' stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>');
  }
  el("scanWaves").innerHTML=out.join("");
}
function render(){
  try{
    const c=conditions();
    const nextKey=[c.spacing,c.wavelength,c.planes].join("|");
    if(key!==nextKey){
      const nextPeaks=predictedBraggOrders(c);
      const nextCurve=finitePlaneScan(c);
      peaks=nextPeaks;curve=nextCurve;key=nextKey;
    }
    const selector=el("scanPeakSelect"),prior=Number(selector.value);
    const nextChoices=peaks.map(p=>p.order+":"+p.twoTheta).join("|");
    if(choicesKey!==nextChoices||!selector.innerHTML){
      selector.innerHTML=peaks.length?peaks.map(p=>'<option value="'+p.order+'">n = '+p.order+' · '+f(p.twoTheta,3)+'°</option>').join(""):'<option value="">No positive order in range</option>';
      selector.value=String(peaks.some(p=>p.order===prior)?prior:peaks[0]?.order??"");
      choicesKey=nextChoices;
    }
    selector.disabled=el("scanSnap").disabled=el("scanWaveSnap").disabled=!peaks.length;
    if(initializeNearPeak){
      // Start just below a reinforcement maximum so varying N has a visible effect.
      // If no positive order exists, use a fractional phase within the scan instead.
      const cycles=Math.min(.96, (2*c.spacing/c.wavelength)*Math.sin(Math.PI/3)*.96);
      selected=360/Math.PI*Math.asin(cycles*c.wavelength/(2*c.spacing));
      initializeNearPeak=false;
    }
    if(follow&&peaks.length){
      selected=(peaks.find(p=>p.order===Number(selector.value))??peaks[0]).twoTheta;
    }
    // Do not write to a slider if it already holds the current value: this preserves dragging.
    for(const id of ["scanTwoTheta","scanWaveAngle"]){
      if(Number(el(id).value)!==selected)el(id).value=String(selected);
    }
    const r=finitePlaneInterference({...c,twoTheta:selected});
    el("scanAngleValue").textContent=el("scanWaveAngleValue").textContent=f(selected,3)+"°";
    el("scanPlanesValue").textContent=el("scanWaveCount").textContent=String(c.planes);
    el("scanResponse").textContent=f(r.normalizedIntensity*100,2)+"%";
    el("scanContext").textContent="d = "+f(c.spacing,3)+" Å · λ = "+f(c.wavelength,4)+" Å · adjacent path difference = "+f(r.cycles,4)+"λ";
    const phaseDegrees=360*(r.cycles-Math.round(r.cycles));
    el("scanPhaseValue").textContent=f(phaseDegrees,1)+"°";
    el("scanObservation").textContent=Math.abs(phaseDegrees)<1e-8?"All waves align. The combined wave has maximum normalized amplitude, so the normalized response remains 100%. Move the angle slightly to see the waves shift.":r.normalizedIntensity>0.99?"The contributions nearly align and reinforce.":r.normalizedIntensity<0.01?"The waves nearly cancel: the combined wave is almost flat.":"The waves are out of step, so the combined wave is smaller.";
    el("scanPlaneDots").innerHTML=Array.from({length:c.planes},()=>'<span class="scan-plane-dot"></span>').join("");
    el("scanPeakNote").textContent=peaks.length?peaks.length+" positive-order Bragg positions in the displayed range.":"No positive-order Bragg position in this range; 0° is forward scattering.";
    el("scanError").textContent="";el("scanPanels").hidden=false;
    plot(curve,r,peaks);waves(r);
  }catch(e){
    key="";el("scanError").textContent=e.message;el("scanPanels").hidden=true;
    el("scanPeakSelect").disabled=el("scanSnap").disabled=el("scanWaveSnap").disabled=true;
  }
}
for(const id of ["scanTwoTheta","scanWaveAngle"]){
  const changeAngle=()=>{selected=Number(el(id).value);follow=false;render();};
  el(id).addEventListener("input",changeAngle);
  el(id).addEventListener("change",changeAngle);
}
// Changing plane count never silently changes the selected scattering angle.
const changePlanes=()=>{follow=false;render();};
el("scanPlanes").addEventListener("input",changePlanes);
el("scanPlanes").addEventListener("change",changePlanes);
el("scanPeakSelect").addEventListener("change",()=>{follow=false;});
for(const id of ["scanSnap","scanWaveSnap"])el(id).addEventListener("click",()=>{if(peaks.length){follow=true;render();}});
for(const id of ["latticeA","latticeSlider","planeFamily","wavelength","preset","mode","value","order","spacing-slider"]){
  el(id).addEventListener("input",render);el(id).addEventListener("change",render);
}
el("advancedPanel").addEventListener("toggle",render);
for(const id of ["reset","tryMeasuredPeak"]) el(id).addEventListener("click",()=>{follow=false;initializeNearPeak=true;el("scanPlanes").value="8";el("scanPeakSelect").value="1";render();});
render();
