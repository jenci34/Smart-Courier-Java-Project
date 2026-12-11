// Rules-based parcel packing and loading guidance. Not an AI model: every output follows from the inputs below.

export const MATERIALS = ['Electronics', 'Glass', 'Plastic', 'Clothes', 'Documents', 'Food', 'Others'];

const RULES = {
 Electronics: { layers: 2, fragile: true, handling: ['Keep in original packaging and upright. Keep away from water and heat.', 'Pack with at least 3 cm of cushioning on every side.'] },
 Glass: { layers: 1, fragile: true, handling: ['Double-box: place the item in a rigid inner box, then cushion it in an outer box.', 'Never stack anything on top. Keep upright where the label shows.'] },
 Plastic: { layers: 3, fragile: false, handling: ['Check for sharp edges and wrap them before sealing.'] },
 Clothes: { layers: 3, fragile: false, handling: ['Keep dry. Use a waterproof bag if the parcel may be outdoors.'] },
 Documents: { layers: 3, fragile: false, handling: ['Use a rigid envelope so papers do not bend.', 'Keep dry and flat. Do not place heavy parcels on top.'] },
 Food: { layers: 1, fragile: true, handling: ['Keep upright and sealed. Do not tilt or turn over.', 'Keep away from heavy items and do not stack more than one layer.'] },
 Others: { layers: 2, fragile: false, handling: ['Check the contents are secured and cannot shift inside the parcel.'] },
};

export function planLoad({ material = 'Others', fragile = false, weightKg = 0, lengthCm = 0, widthCm = 0, heightCm = 0 } = {}) {
 const L = Number(lengthCm) || 0, W = Number(widthCm) || 0, H = Number(heightCm) || 0, kg = Number(weightKg) || 0;
 const rule = RULES[material] || RULES.Others;
 const volumeCm3 = L * W * H;
 const volumetricKg = volumeCm3 / 5000;
 const chargeableKg = Math.max(kg, volumetricKg);
 const isFragile = fragile || rule.fragile;

 const warnings = [];
 if (!L || !W || !H) warnings.push('Enter length, width and height to get exact loading guidance.');
 if (Math.max(L, W, H) > 120) warnings.push('One side is over 120 cm. Book as oversize and confirm with JENX before pickup.');
 if (kg > 25) warnings.push('Heavy parcel: use a two-person lift and load it near the vehicle floor.');
 if (kg > 0 && volumetricKg > kg) warnings.push(`Volumetric weight (${volumetricKg.toFixed(1)} kg) is higher than the actual weight, so it is used for pricing.`);

 const arrangement = [];
 if (kg >= 5) arrangement.push('Place this parcel at the bottom of the load, toward the front of the vehicle.');
 else arrangement.push('Place this parcel on top of heavier parcels so it is not crushed.');
 if (rule.layers === 1) arrangement.push('Load alone or on the top layer only. Nothing should be placed on top of it.');
 else arrangement.push(`Stack no more than ${rule.layers} layer(s) high.`);
 if (isFragile) arrangement.push('Mark FRAGILE on all sides and keep it away from the vehicle wall and the loading door.');
 if (material === 'Food') arrangement.push('Keep this parcel upright in the cabin area, not in the open load bay.');

 const handling = [...rule.handling];
 if (isFragile) handling.unshift('Handle with care. Do not drop, slide or throw this parcel.');
 if (fragile && material !== 'Glass') handling.push('Use cushioning material (bubble wrap or paper) on all sides before sealing.');

 let vehicle;
 if (chargeableKg <= 5 && volumeCm3 <= 15000) vehicle = 'Two-wheeler delivery box';
 else if (chargeableKg <= 30) vehicle = 'Three-wheeler or small van';
 else vehicle = 'Four-wheeler or van';

 return {
  volumeCm3, volumetricKg, chargeableKg, isFragile, layers: rule.layers,
  vehicle, arrangement, handling, warnings,
  packingSummary: `${material}${isFragile ? ' · Fragile' : ''} · ${chargeableKg ? chargeableKg.toFixed(1) : '0.0'} kg chargeable`,
 };
}

/** Human-readable guidance for a saved shipment (used by delivery partners). */
export function guidanceForShipment(s) {
 return planLoad({
  material: s.material || 'Others',
  fragile: !!s.fragile,
  weightKg: s.weightKg,
  lengthCm: s.lengthCm,
  widthCm: s.widthCm,
  heightCm: s.heightCm,
 });
}
