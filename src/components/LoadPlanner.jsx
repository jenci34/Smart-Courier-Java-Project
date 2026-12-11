import { useMemo, useState } from 'react';
import { RotateCw, AlertTriangle, Truck, Package } from 'lucide-react';
import { MATERIALS, planLoad } from '../lib/loadPlanner';
import Field from './Field';

// Floor-bay footprints in cm for the suggested vehicle type (length x width).
const BAY = {
 'Two-wheeler delivery box': { w: 60, l: 60 },
 'Three-wheeler or small van': { w: 130, l: 180 },
 'Four-wheeler or van': { w: 170, l: 300 },
};

/**
 * Parcel packing and loading planner. Inputs update the guidance live.
 * Views: a 3D parcel bag, a 3D box drawn to the entered proportions (drag the slider to rotate), and a top-down
 * vehicle bay showing where the parcel should go.
 */
export default function LoadPlanner({ form, update }) {
 const [view, setView] = useState('box');
 const [angle, setAngle] = useState(-28);

 const plan = useMemo(() => planLoad({
  material: form.material, fragile: form.fragile, weightKg: form.weightKg,
  lengthCm: form.lengthCm, widthCm: form.widthCm, heightCm: form.heightCm,
 }), [form.material, form.fragile, form.weightKg, form.lengthCm, form.widthCm, form.heightCm]);

 const dims = [Number(form.lengthCm) || 10, Number(form.widthCm) || 10, Number(form.heightCm) || 10];
 const maxSide = Math.max(...dims);
 const px = (v) => Math.max(20, Math.round((v / maxSide) * 130));
 const [bx, by, bz] = [px(dims[0]), px(dims[1]), px(dims[2])];
 const face = (w, h, transform, cls, label) => (
  <div className={`box-face ${cls}`} style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform }}>{label}</div>
 );

 const bay = BAY[plan.vehicle] || BAY['Four-wheeler or van'];
 const footW = Number(form.widthCm) || 0, footL = Number(form.lengthCm) || 0;

 return (
  <div className="load-planner">
   <div className="load-planner-head">
    <div>
     <span className="section-tag">SMART PACKING</span>
     <h3>3D Bag / Vehicle Load Planner</h3>
     <p>Choose what is inside your parcel and its size. The guidance below updates as you type.</p>
    </div>
    <span className="planner-chip">LIVE PREVIEW</span>
   </div>

   <div className="planner-layout">
    <div className="planner-visual">
     <div className="view-toggle" role="group" aria-label="Preview type">
      {[['box', 'Parcel 3D'], ['bag', 'Courier bag'], ['vehicle', 'Vehicle bay']].map(([id, label]) => (
       <button type="button" key={id} className={view === id ? 'active' : ''} onClick={() => setView(id)}>{label}</button>
      ))}
     </div>

     {view === 'bag' && (
      <div className="bag-stage" aria-label="3D courier bag">
       <div className="bag-orbit"></div><div className="bag-handle"></div>
       <div className="bag-body"><div className="bag-flap"></div><div className="bag-front-mark">JENX</div><div className="bag-pocket"></div></div>
       <div className="bag-shadow"></div>
       <span className="bag-float bag-float-one">SAFE PACK</span>
       <span className="bag-float bag-float-two">{plan.isFragile ? 'FRAGILE' : 'LOAD READY'}</span>
      </div>
     )}

     {view === 'box' && (
      <div className="box-stage">
       <div className="box-scene">
        <div className="box-3d" style={{ transform: `rotateX(-18deg) rotateY(${angle}deg)` }}>
         {face(bx, bz, `translateZ(${by / 2}px)`, 'front', plan.isFragile ? 'FRAGILE' : form.material)}
         {face(bx, bz, `rotateY(180deg) translateZ(${by / 2}px)`, 'back', '')}
         {face(by, bz, `rotateY(-90deg) translateZ(${bx / 2}px)`, 'side', '')}
         {face(by, bz, `rotateY(90deg) translateZ(${bx / 2}px)`, 'side', '')}
         {face(bx, by, `rotateX(90deg) translateZ(${bz / 2}px)`, 'top', 'TOP')}
         {face(bx, by, `rotateX(-90deg) translateZ(${bz / 2}px)`, 'bottom', '')}
        </div>
       </div>
       <label className="rotate-control"><RotateCw size={15} /><span>Rotate</span>
        <input type="range" min="-180" max="180" value={angle} onChange={(e) => setAngle(Number(e.target.value))} aria-label="Rotate parcel preview" />
       </label>
      </div>
     )}

     {view === 'vehicle' && (
      <div className="vehicle-stage">
       <div className="vehicle-meta"><Truck size={16} /> {plan.vehicle}</div>
       <div className="bay" style={{ aspectRatio: `${bay.w} / ${bay.l}` }}>
        <div className="bay-cab">CABIN</div>
        <div
         className={`bay-parcel ${plan.isFragile ? 'fragile' : ''}`}
         style={{
          width: `${Math.min(100, (footW / bay.w) * 100)}%`,
          height: `${Math.min(100, (footL / bay.l) * 100)}%`,
         }}
        >
         <Package size={16} />
         <small>{footL && footW ? `${footL}×${footW} cm` : 'Enter size'}</small>
        </div>
        <div className="bay-door">DOOR</div>
       </div>
       <p className="muted">Heavy items toward the front and bottom. Fragile parcels stay near the cabin, away from the door.</p>
      </div>
     )}
    </div>

    <div className="planner-fields">
     <label className="field"><span>Material inside parcel *</span>
      <select value={form.material} onChange={(e) => update('material', e.target.value)}>
       {MATERIALS.map((m) => <option key={m}>{m}</option>)}
      </select>
     </label>
     <div className="dimension-fields">
      <Field label="Length (cm)" name="lengthCm" type="number" min="0.1" step="0.1" value={form.lengthCm} onChange={(v) => update('lengthCm', v)} />
      <Field label="Width (cm)" name="widthCm" type="number" min="0.1" step="0.1" value={form.widthCm} onChange={(v) => update('widthCm', v)} />
      <Field label="Height (cm)" name="heightCm" type="number" min="0.1" step="0.1" value={form.heightCm} onChange={(v) => update('heightCm', v)} />
     </div>
     <label className="fragile-toggle"><input type="checkbox" checked={form.fragile} onChange={(e) => update('fragile', e.target.checked)} />
      <span><b>Fragile / Handle with care</b><small>Glass, delicate electronics and breakable items</small></span>
     </label>

     <div className="plan-stats">
      <div><small>Volume</small><b>{plan.volumeCm3 ? Math.round(plan.volumeCm3).toLocaleString('en-IN') : '0'} cm³</b></div>
      <div><small>Chargeable</small><b>{plan.chargeableKg.toFixed(2)} kg</b></div>
      <div><small>Max layers</small><b>{plan.layers}</b></div>
     </div>

     {plan.warnings.map((w) => (
      <div key={w} className="planner-warning"><AlertTriangle size={15} /><span>{w}</span></div>
     ))}

     <div className="planner-tip"><b>Arrangement in the vehicle</b>
      <ul>{plan.arrangement.map((x) => <li key={x}>{x}</li>)}</ul>
     </div>
     <div className="planner-tip"><b>Handling instructions</b>
      <ul>{plan.handling.map((x) => <li key={x}>{x}</li>)}</ul>
     </div>
    </div>
   </div>
  </div>
 );
}
