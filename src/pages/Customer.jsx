import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck, Volume2, Camera, Search, Package, UserRound, Star } from 'lucide-react';
import { api } from '../lib/api';
import Field from '../components/Field';
import LoadPlanner from '../components/LoadPlanner';
import Chatbot from '../components/Chatbot';
import { DESTINATIONS } from '../lib/international';

const EMPTY_FORM = {
 senderName: '', senderPhone: '', senderAddress: '', senderCity: '',
 receiverName: '', receiverPhone: '', receiverAddress: '', receiverCity: '',
 parcelType: 'Documents', weightKg: '1', description: '', deliveryType: 'STANDARD',
 material: 'Others', lengthCm: '20', widthCm: '15', heightCm: '10', fragile: false,
 shipmentType: 'DOMESTIC', destinationCountry: 'Singapore', declaredValue: '', contentsDescription: '', restrictedItemsConfirmed: false,
};
export { EMPTY_FORM };

const statusLabel = (s) => (s || 'BOOKED').replaceAll('_', ' ');

export function BookingPage({ form, setForm, go, setTracking, setPhotoTracking }) {
 const [estimate, setEstimate] = useState(null);
 const [booking, setBooking] = useState(null);
 const [busy, setBusy] = useState(false);
 const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

 const payload = () => ({
  ...form,
  weightKg: Number(form.weightKg),
  lengthCm: Number(form.lengthCm),
  widthCm: Number(form.widthCm),
  heightCm: Number(form.heightCm),
  declaredValue: form.shipmentType === 'INTERNATIONAL' ? Number(form.declaredValue) : null,
 });
 const intl = form.shipmentType === 'INTERNATIONAL';

 const getEstimate = async () => {
  try { setEstimate(await api('/ai/estimate', { method: 'POST', body: payload() })); }
  catch (e) { setEstimate({ message: e.message }); }
 };

 const submit = async (e) => {
  e.preventDefault();
  setBooking(null); setBusy(true);
  try { setBooking(await api('/shipments', { method: 'POST', body: payload() })); }
  catch (err) { setBooking({ error: err.message }); }
  finally { setBusy(false); }
 };

 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">SHIPMENT BOOKING</div><h1>Book a courier</h1><p>Enter sender and receiver details. Required fields are marked with an asterisk.</p></div>
  <form className="booking-layout" onSubmit={submit}>
   <div className="form-panel">
    <div className="view-toggle shipment-type" role="group" aria-label="Shipment type">
     <button type="button" className={!intl ? 'active' : ''} onClick={() => update('shipmentType', 'DOMESTIC')}>Domestic courier</button>
     <button type="button" className={intl ? 'active' : ''} onClick={() => update('shipmentType', 'INTERNATIONAL')}>International courier</button>
    </div>
    <div className="form-title"><span>01</span><div><h2>Sender details</h2><p>Where should the parcel be collected?</p></div></div>
    <div className="form-grid">
     <Field label="Sender name" name="senderName" value={form.senderName} onChange={(v) => update('senderName', v)} />
     <Field label="Phone number" name="senderPhone" type="tel" value={form.senderPhone} onChange={(v) => update('senderPhone', v)} />
     <Field label="Pickup address" name="senderAddress" value={form.senderAddress} onChange={(v) => update('senderAddress', v)} />
     <Field label="Pickup city" name="senderCity" value={form.senderCity} onChange={(v) => update('senderCity', v)} />
    </div>
    <div className="form-title second"><span>02</span><div><h2>Receiver details</h2><p>{intl ? 'Who receives the parcel abroad?' : 'Where should the parcel be delivered?'}</p></div></div>
    <div className="form-grid">
     <Field label="Receiver name" name="receiverName" value={form.receiverName} onChange={(v) => update('receiverName', v)} />
     <Field label="Phone number" name="receiverPhone" type="tel" value={form.receiverPhone} onChange={(v) => update('receiverPhone', v)} />
     <Field label="Delivery address" name="receiverAddress" value={form.receiverAddress} onChange={(v) => update('receiverAddress', v)} />
     {intl ? (
      <label className="field"><span>Destination country *</span><select value={form.destinationCountry} onChange={(e) => update('destinationCountry', e.target.value)}>
       {DESTINATIONS.map((d) => <option key={d.country} value={d.country}>{d.country}</option>)}
      </select></label>
     ) : <Field label="Delivery city" name="receiverCity" value={form.receiverCity} onChange={(v) => update('receiverCity', v)} />}
    </div>
    <div className="form-title second"><span>03</span><div><h2>Parcel information</h2><p>Tell us what you are sending.</p></div></div>
    <div className="form-grid">
     <label className="field"><span>Parcel type *</span><select value={form.parcelType} onChange={(e) => update('parcelType', e.target.value)}><option>Documents</option><option>Clothing</option><option>Electronics</option><option>Fragile goods</option><option>Other</option></select></label>
     <Field label="Weight (kg)" name="weightKg" type="number" min="0.1" step="0.1" value={form.weightKg} onChange={(v) => update('weightKg', v)} />
     <label className="field"><span>Delivery service *</span><select value={form.deliveryType} onChange={(e) => update('deliveryType', e.target.value)}><option value="STANDARD">Standard</option><option value="EXPRESS">Express</option></select></label>
     <Field label="Parcel description" name="description" required={false} value={form.description} onChange={(v) => update('description', v)} />
    </div>

    {intl && <div className="intl-fields">
     <div className="form-title second"><span>04</span><div><h2>Customs details</h2><p>Needed for export and import clearance.</p></div></div>
     <div className="form-grid">
      <Field label="Declared value (₹)" name="declaredValue" type="number" min="1" step="1" value={form.declaredValue} onChange={(v) => update('declaredValue', v)} />
      <Field label="Contents description" name="contentsDescription" placeholder="e.g. Cotton clothing, 2 books" value={form.contentsDescription} onChange={(v) => update('contentsDescription', v)} />
     </div>
     <label className="fragile-toggle restricted-check"><input type="checkbox" checked={form.restrictedItemsConfirmed} onChange={(e) => update('restrictedItemsConfirmed', e.target.checked)} />
      <span><b>I confirm there are no restricted items</b><small>No batteries, liquids, medicines, food, cash or items needing a permit, unless I have the permit.</small></span>
     </label>
     <p className="muted">International prices and transit days are samples. JENX confirms the route and final price before pickup.</p>
    </div>}
    <LoadPlanner form={form} update={update} />

    <div className="form-actions">
     <button type="button" className="outline" onClick={getEstimate}>Calculate delivery estimate</button>
     <button className="primary" type="submit" disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'} <ArrowRight /></button>
    </div>
    {estimate && <div className="notice"><b>Delivery estimate</b><p>{estimate.estimatedDays ? `${estimate.estimatedDays} day(s) · ${estimate.estimatedDelivery}` : estimate.message}</p><small>{estimate.explanation}</small></div>}
    {booking && <div className={booking.error ? 'notice error' : 'notice success'}>
     <b>{booking.error ? 'Booking not completed' : 'Booking successful'}</b>
     <p>{booking.error || `Your tracking number is ${booking.trackingNumber}. Amount: ₹${booking.amount}. Chargeable weight is used for pricing.`}</p>
     {booking.international && !booking.error && <p className="muted">International booking to {booking.destinationCountry}. Sample estimate: JENX will confirm the route before pickup.</p>}
     {booking.trackingNumber && <>
      <button type="button" className="text-button" onClick={() => { setTracking(booking.trackingNumber); go('track'); }}>Track this parcel <ArrowRight /></button>
      <button type="button" className="text-button" onClick={() => { setPhotoTracking(booking.trackingNumber); go('photo'); }}>Upload parcel photo <Camera /></button>
     </>}
    </div>}
   </div>
   <aside className="booking-aside"><div className="aside-icon"><ShieldCheck /></div><h3>Before you book</h3><ul><li>Keep sender and receiver phone numbers ready.</li><li>Enter the full pickup and delivery address.</li><li>Measure the parcel's real length, width and height.</li></ul><div className="aside-note">Your booking is saved to the JENX database. You can upload its parcel photo separately after booking.</div></aside>
  </form>
 </section>;
}

export function VoicePage({ form, setForm, go, lang }) {
 const [voiceMsg, setVoiceMsg] = useState('');
 const [activeField, setActiveField] = useState('');
 const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

 const capture = (key) => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { setVoiceMsg('Voice recognition is not supported in this browser. Please use Chrome or type the details.'); return; }
  const rec = new SR();
  rec.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
  rec.continuous = false;
  rec.interimResults = true;
  setActiveField(key);
  setVoiceMsg('Listening...');
  rec.onresult = (e) => {
   const transcript = Array.from(e.results).map((x) => x[0]?.transcript || '').join(' ').trim();
   update(key, transcript);
   if (e.results[e.results.length - 1]?.isFinal) setVoiceMsg('Captured. You can edit the field if needed.');
  };
  rec.onerror = () => setVoiceMsg('Could not recognise speech. Tap the microphone and try again.');
  rec.onend = () => setActiveField('');
  rec.start();
 };

 const fields = [['senderName', 'Sender name', 'text'], ['senderPhone', 'Sender phone number', 'tel'], ['senderAddress', 'Pickup address', 'text'], ['senderCity', 'Pickup city', 'text'], ['receiverName', 'Receiver name', 'text'], ['receiverPhone', 'Receiver phone number', 'tel'], ['receiverAddress', 'Delivery address', 'text'], ['receiverCity', 'Delivery city', 'text'], ['parcelType', 'Parcel type', 'text'], ['weightKg', 'Weight in kg', 'number']];

 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">VOICE-ASSISTED BOOKING</div><h1>Book with your voice</h1><p>Tap the microphone beside each field and speak the detail. Check the captured text, then continue to confirm your booking.</p></div>
  <div className="form-panel voice-panel">
   <div className="voice-instructions"><Volume2 /><div><b>Voice booking assistant</b><p>Speak each item separately. Use Tamil or English and edit any field before continuing.</p><small>Browser speech recognition is used. Microphone permission may be requested.</small></div></div>
   <div className="voice-fields">{fields.map(([key, label, type]) => <label className="field voice-field" key={key}><span>{label}</span><div>
    <input type={type} value={form[key]} onChange={(e) => update(key, e.target.value)} placeholder={`Enter ${label.toLowerCase()}`} />
    <button type="button" className={activeField === key ? 'primary listening' : 'outline'} onClick={() => capture(key)} title={`Speak ${label}`}><Volume2 size={17} />{activeField === key ? 'Listening' : 'Speak'}</button>
   </div></label>)}</div>
   {voiceMsg && <div className="notice">{voiceMsg}</div>}
   <button className="primary" onClick={() => go('book')}>Review and confirm booking <ArrowRight /></button>
   <p className="muted">Voice input only fills the fields. The parcel is not booked until you review and press Confirm booking on the next screen.</p>
  </div>
 </section>;
}

export function PhotoPage({ photoTracking, setPhotoTracking }) {
 const [photo, setPhoto] = useState(null);
 const [msg, setMsg] = useState('');
 const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
 useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

 const upload = async () => {
  setMsg('Uploading...');
  const fd = new FormData();
  fd.append('photo', photo);
  try {
   await api(`/shipments/${encodeURIComponent(photoTracking.trim())}/photo`, { method: 'POST', form: fd });
   setMsg('Photo uploaded successfully.');
   setPhoto(null);
  } catch (e) { setMsg(e.message); }
 };

 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">SEPARATE PARCEL PHOTO</div><h1>Upload parcel photo</h1><p>First complete your booking. Then enter its tracking number and upload a clear parcel image.</p></div>
  <form className="form-panel media-panel" onSubmit={(e) => { e.preventDefault(); upload(); }}>
   <label className="field"><span>Tracking number *</span><input value={photoTracking} onChange={(e) => setPhotoTracking(e.target.value.toUpperCase())} placeholder="JX..." required /></label>
   <label className="field"><span>Choose parcel image *</span><input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} required /></label>
   {preview && <div className="photo-preview"><img src={preview} alt="Selected parcel" /><span>{photo.name}</span></div>}
   <button className="primary" disabled={!photo || !photoTracking.trim()}>Upload photo <ArrowRight /></button>
   {msg && <div className="notice">{msg}</div>}
   <p className="muted">JPG, PNG, WEBP or GIF · Maximum 5 MB · Only the customer who booked the parcel can upload its photo.</p>
  </form>
 </section>;
}

export function CustomerDashboard({ session, go, setTracking }) {
 const [rows, setRows] = useState(null);
 const [err, setErr] = useState('');
 useEffect(() => { api('/shipments/mine').then((d) => setRows(Array.isArray(d) ? d : [])).catch((e) => { setErr(e.message); setRows([]); }); }, []);
 const count = (fn) => (rows || []).filter(fn).length;

 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">CUSTOMER DASHBOARD</div><h1>Hello, {session.name.split(' ')[0]}</h1><p>Your bookings and deliveries, loaded from the JENX database.</p></div>
  <div className="admin-stats">
   {[['My bookings', rows ? rows.length : '—'], ['In transit', rows ? count((s) => ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(s.status)) : '—'], ['Delivered', rows ? count((s) => s.status === 'DELIVERED') : '—'], ['Booked', rows ? count((s) => s.status === 'BOOKED') : '—']].map(([a, b]) => <div key={a}><small>{a}</small><b>{b}</b></div>)}
  </div>
  <div className="quick-row">
   <button className="primary" onClick={() => go('book')}><Package size={16} /> Book a courier</button>
   <button className="outline" onClick={() => go('track')}><Search size={16} /> Track parcel</button>
   <button className="outline" onClick={() => go('reviews')}><Star size={16} /> Rate a delivery</button>
   <button className="outline" onClick={() => go('international')}>International courier</button>
  </div>
  <div className="table-panel">
   <div className="table-head"><h2>My bookings</h2></div>
   {err && <div className="notice error">{err}</div>}
   <div className="table-scroll"><table><thead><tr><th>Tracking ID</th><th>Receiver</th><th>Route</th><th>Material</th><th>Status</th><th>Amount</th><th></th></tr></thead>
    <tbody>{(rows || []).map((s) => <tr key={s.id}>
     <td><b>{s.trackingNumber}</b></td><td>{s.receiverName}</td><td>{s.senderCity} → {s.receiverCity}</td>
     <td>{s.material}{s.fragile ? ' · Fragile' : ''}</td><td><span className="status-pill">{statusLabel(s.status)}</span></td>
     <td>₹{s.amount}</td>
     <td><button className="text-button" onClick={() => { setTracking(s.trackingNumber); go('track'); }}>Track</button></td>
    </tr>)}</tbody></table>
    {rows && !rows.length && <div className="empty">No bookings yet. <button className="text-button" onClick={() => go('book')}>Book your first courier</button></div>}
   </div>
  </div>
  <Chatbot />
 </section>;
}

export function ProfilePage({ session, lang, setLang, simple, setSimple, speak }) {
 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">ACCOUNT</div><h1>Profile & settings</h1><p>Account preferences and accessibility settings.</p></div>
  <div className="profile-panel"><UserRound /><div><h2>{session.name}</h2><p>{session.email} · {session.role.toLowerCase()}</p><p>Your account is securely stored in the JENX database. Passwords are protected using BCrypt hashing.</p>
   <div className="settings-row"><span>Interface language</span><button className="outline" onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}>{lang === 'en' ? 'Switch to Tamil' : 'Switch to English'}</button></div>
   <div className="settings-row"><span>Simple Mode</span><button className="outline" onClick={() => setSimple(!simple)}>{simple ? 'Disable' : 'Enable'}</button></div>
   <div className="settings-row"><span>Voice guidance</span><button className="outline" onClick={speak}>Listen</button></div>
  </div></div>
 </section>;
}
