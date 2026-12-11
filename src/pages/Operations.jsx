import { useEffect, useMemo, useState } from 'react';
import { Truck, FileText, CheckCircle2, XCircle, Camera, RefreshCw, Save, Upload, Wallet, Package, Clock3, Boxes, UserRound } from 'lucide-react';
import { api, fileUrl } from '../lib/api';
import { guidanceForShipment } from '../lib/loadPlanner';
import Field from '../components/Field';

const label = (s) => (s || 'BOOKED').replaceAll('_', ' ');
const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const SHIP_STATUSES = ['BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
const PARTNER_STATUSES = ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const AVAIL_LABEL = { AVAILABLE: 'Available', READY_TO_WORK: 'Ready to work', BUSY: 'Busy', OFFLINE: 'Offline', ON_DELIVERY: 'On delivery' };

/* ───────────────────────── Admin ───────────────────────── */

export function AdminPage() {
 const [tab, setTab] = useState('shipments');
 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">JENX OPERATIONS</div><h1>Admin dashboard</h1><p>Monitor bookings, verify delivery partners, assign deliveries and review payouts and analytics.</p></div>
  <div className="view-toggle tabs" role="tablist">
   {[['shipments', 'Bookings & assignment'], ['partners', 'Partner verification'], ['analytics', 'Analytics & reports']].map(([id, text]) =>
    <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{text}</button>)}
  </div>
  {tab === 'shipments' && <AdminShipments />}
  {tab === 'partners' && <AdminPartners />}
  {tab === 'analytics' && <AdminAnalytics />}
 </section>;
}

function AdminShipments() {
 const [rows, setRows] = useState(null);
 const [partners, setPartners] = useState([]);
 const [msg, setMsg] = useState('');
 const [err, setErr] = useState('');

 const load = () => {
  api('/shipments').then((d) => setRows(Array.isArray(d) ? d : [])).catch((e) => { setErr(e.message); setRows([]); });
  api('/auth/partners').then((d) => setPartners(Array.isArray(d) ? d : [])).catch(() => setPartners([]));
 };
 useEffect(load, []);

 const act = async (fn, ok) => {
  setErr(''); setMsg('');
  try { await fn(); setMsg(ok); load(); }
  catch (e) { setErr(e.message); }
 };

 return <>
  <div className="admin-stats">
   {[['Total bookings', rows?.length ?? '—'], ['Booked', rows ? rows.filter((r) => r.status === 'BOOKED').length : '—'], ['In transit', rows ? rows.filter((r) => ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(r.status)).length : '—'], ['Delivered', rows ? rows.filter((r) => r.status === 'DELIVERED').length : '—']].map(([a, b]) => <div key={a}><small>{a}</small><b>{b}</b></div>)}
  </div>
  <div className="table-panel">
   <div className="table-head"><h2>Recent bookings</h2><button className="outline" onClick={load}><RefreshCw size={14} /> Refresh</button></div>
   {msg && <div className="notice success">{msg}</div>}
   {err && <div className="notice error">{err}</div>}
   <div className="table-scroll"><table><thead><tr><th>Tracking ID</th><th>Customer / receiver</th><th>Route</th><th>Parcel</th><th>Assigned partner</th><th>Status</th><th>Payout</th></tr></thead>
    <tbody>{(rows || []).map((s) => <tr key={s.id}>
     <td><b>{s.trackingNumber}</b><br /><small>{s.deliveryType}</small></td>
     <td>{s.senderName} → {s.receiverName}</td>
     <td>{s.senderCity} → {s.receiverCity}</td>
     <td>{s.material}{s.fragile ? ' · Fragile' : ''}<br /><small>{s.weightKg} kg · {money(s.amount)}</small></td>
     <td><select value={s.partnerId || ''} onChange={(e) => e.target.value && act(() => api(`/shipments/${s.id}/assign`, { method: 'PATCH', body: { partnerId: e.target.value } }), 'Partner assigned.')}>
      <option value="">Unassigned</option>
      {partners.map((p) => {
       const approved = p.verificationStatus === 'APPROVED';
       const free = ['AVAILABLE', 'READY_TO_WORK'].includes(p.availability);
       return <option key={p.partnerId} value={p.partnerId} disabled={!approved || !free}>
        {p.name} · {approved ? AVAIL_LABEL[p.availability] || p.availability : `Not approved (${p.verificationStatus})`}
       </option>;
      })}
     </select></td>
     <td><select value={s.status} onChange={(e) => act(() => api(`/shipments/${s.id}/status`, { method: 'PATCH', body: { status: e.target.value } }), 'Status updated.')}>
      {SHIP_STATUSES.map((v) => <option key={v} value={v}>{label(v)}</option>)}</select></td>
     <td>{s.status === 'DELIVERED' && s.partnerId ? <button className="outline small" onClick={() => act(() => api(`/admin/shipments/${s.id}/payout`, { method: 'PATCH', body: { status: s.payoutStatus === 'PAID' ? 'PENDING' : 'PAID' } }), 'Payout updated.')}>{s.payoutStatus === 'PAID' ? `Paid ${money(s.partnerPayout)}` : `Mark paid · ${money(s.partnerPayout)}`}</button> : <small className="muted">—</small>}</td>
    </tr>)}</tbody></table>
    {rows && !rows.length && <div className="empty">No bookings yet. Check the backend and database connection.</div>}
   </div>
  </div>
 </>;
}

function AdminPartners() {
 const [list, setList] = useState(null);
 const [openId, setOpenId] = useState(null);
 const [err, setErr] = useState('');
 const load = () => api('/auth/partners').then((d) => setList(Array.isArray(d) ? d : [])).catch((e) => { setErr(e.message); setList([]); });
 useEffect(() => { load(); }, []);

 return <div className="table-panel partner-directory">
  <div className="table-head"><h2>Delivery partners</h2><span className="muted">{list?.length ?? 0} registered</span></div>
  {err && <div className="notice error">{err}</div>}
  <div className="table-scroll"><table><thead><tr><th>Partner</th><th>Vehicle</th><th>Verification</th><th>Availability</th><th>Documents</th><th></th></tr></thead>
   <tbody>{(list || []).map((p) => <tr key={p.partnerId}>
    <td><b>{p.name}</b><br /><small>{p.email} · {p.phone}</small><br /><small>{p.partnerCode}</small></td>
    <td>{p.vehicleType} · {p.vehicleNumber || '—'}<br /><small>{p.serviceArea || '—'}</small></td>
    <td><span className={`status-pill ${p.verificationStatus === 'APPROVED' ? 'ok' : p.verificationStatus === 'REJECTED' ? 'bad' : ''}`}>{p.verificationStatus}</span></td>
    <td>{AVAIL_LABEL[p.availability] || p.availability}</td>
    <td><small>{[p.hasProfilePhoto && 'Photo', p.hasIdentityProof && 'ID proof', p.hasWorkVerification && 'Work proof'].filter(Boolean).join(' · ') || 'None uploaded'}</small></td>
    <td><button className="outline small" onClick={() => setOpenId(openId === p.partnerId ? null : p.partnerId)}>{openId === p.partnerId ? 'Close' : 'Review'}</button></td>
   </tr>)}</tbody></table>
   {list && !list.length && <div className="empty">No delivery partners have registered yet.</div>}
  </div>
  {openId && <PartnerReview id={openId} onChanged={load} />}
 </div>;
}

function PartnerReview({ id, onChanged }) {
 const [data, setData] = useState(null);
 const [note, setNote] = useState('');
 const [msg, setMsg] = useState({ text: '', error: false });
 const reload = () => api(`/admin/partners/${id}`).then((d) => { setData(d); setNote(d.verificationNote || ''); }).catch((e) => setMsg({ text: e.message, error: true }));
 useEffect(() => { setData(null); setMsg({ text: '', error: false }); reload(); }, [id]);

 const decide = async (status) => {
  try {
   await api(`/admin/partners/${id}/verification`, { method: 'PATCH', body: { status, note } });
   setMsg({ text: status === 'APPROVED' ? 'Partner approved. They can now receive assignments.' : status === 'REJECTED' ? 'Partner rejected. The reason has been saved.' : 'Status set to pending.', error: false });
   reload(); onChanged();
  } catch (e) { setMsg({ text: e.message, error: true }); }
 };
 const setAvailability = async (availability) => {
  try { await api(`/auth/partners/${id}/availability`, { method: 'PATCH', body: { availability } }); reload(); onChanged(); }
  catch (e) { setMsg({ text: e.message, error: true }); }
 };

 if (!data) return <div className="review-panel"><p className="muted">Loading partner details…</p></div>;
 return <div className="review-panel">
  <div className="review-grid">
   <div>
    <h3>Profile details</h3>
    <dl className="details">
     <dt>Full name</dt><dd>{data.name}</dd>
     <dt>Email</dt><dd>{data.email}</dd>
     <dt>Mobile</dt><dd>{data.phone}</dd>
     <dt>Vehicle</dt><dd>{data.vehicleType} · {data.vehicleNumber || '—'}</dd>
     <dt>Service area</dt><dd>{data.serviceArea || '—'}</dd>
     <dt>Expected monthly earnings</dt><dd>{data.expectedMonthlyEarnings ? money(data.expectedMonthlyEarnings) : '—'}</dd>
     <dt>Total earned</dt><dd>{money(data.totalEarnings)}</dd>
    </dl>
    <label className="field"><span>Availability (admin override)</span>
     <select value={data.availability} onChange={(e) => setAvailability(e.target.value)}>
      {['AVAILABLE', 'READY_TO_WORK', 'BUSY', 'OFFLINE', 'ON_DELIVERY'].map((v) => <option key={v} value={v}>{AVAIL_LABEL[v]}</option>)}
     </select>
    </label>
   </div>
   <div>
    <h3>Uploaded documents</h3>
    <div className="doc-grid">
     <DocPreview partnerId={id} kind="PHOTO" title="Profile photo" present={data.hasProfilePhoto} />
     <DocPreview partnerId={id} kind="IDENTITY" title="Identity proof" present={data.hasIdentityProof} />
     <DocPreview partnerId={id} kind="WORK_VERIFICATION" title="Work verification" present={data.hasWorkVerification} />
    </div>
    <h3>Verification decision</h3>
    <p className="muted">Current status: <b>{data.verificationStatus}</b>. Approval requires both the identity proof and the work verification document.</p>
    <label className="field"><span>Note to partner (required when rejecting)</span><textarea rows={3} maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} /></label>
    <div className="form-actions">
     <button className="outline" onClick={() => decide('PENDING')}>Set pending</button>
     <button className="outline bad" onClick={() => decide('REJECTED')}><XCircle size={15} /> Reject</button>
     <button className="primary" onClick={() => decide('APPROVED')}><CheckCircle2 size={15} /> Approve</button>
    </div>
   </div>
  </div>
  <h3>Assignments</h3>
  {data.assignments?.length ? <div className="table-scroll"><table><thead><tr><th>Tracking</th><th>Route</th><th>Status</th><th>Payout</th></tr></thead><tbody>
   {data.assignments.map((s) => <tr key={s.id}><td><b>{s.trackingNumber}</b></td><td>{s.senderCity} → {s.receiverCity}</td><td>{label(s.status)}</td><td>{money(s.partnerPayout)} · {s.payoutStatus}</td></tr>)}
  </tbody></table></div> : <p className="muted">No assignments yet.</p>}
  {msg.text && <div className={`notice ${msg.error ? 'error' : 'success'}`}>{msg.text}</div>}
 </div>;
}

function DocPreview({ partnerId, kind, title, present }) {
 const [url, setUrl] = useState(null);
 const [failed, setFailed] = useState(false);
 useEffect(() => {
  let created = null;
  setUrl(null); setFailed(false);
  if (!present) return undefined;
  fileUrl(`/admin/partners/${partnerId}/documents/${kind}`).then((u) => { created = u; setUrl(u); }).catch(() => setFailed(true));
  return () => { if (created) URL.revokeObjectURL(created); };
 }, [partnerId, kind, present]);

 return <figure className="doc-card">
  {!present && <div className="doc-empty"><FileText /> Not uploaded</div>}
  {present && failed && <div className="doc-empty">Could not load this document.</div>}
  {present && !failed && !url && <div className="doc-empty">Loading…</div>}
  {present && url && <a href={url} target="_blank" rel="noreferrer">{kind === 'PHOTO' ? <img src={url} alt={title} /> : <span className="doc-link"><FileText /> Open document</span>}</a>}
  <figcaption>{title}</figcaption>
 </figure>;
}

function AdminAnalytics() {
 const [a, setA] = useState(null);
 const [err, setErr] = useState('');
 const load = () => api('/admin/analytics').then(setA).catch((e) => setErr(e.message));
 useEffect(() => { load(); }, []);
 if (err) return <div className="notice error">{err}</div>;
 if (!a) return <p className="muted">Loading analytics…</p>;
 const max = Math.max(1, ...Object.values(a.bookingsLast7Days));
 const bars = (obj) => {
  const top = Math.max(1, ...Object.values(obj));
  return Object.entries(obj).map(([k, v]) => <div key={k} className="bar-row"><span>{label(k)}</span><div className="bar"><i style={{ width: `${(v / top) * 100}%` }} /></div><b>{v}</b></div>);
 };
 return <>
  <div className="admin-stats">
   {[['Total bookings', a.totalShipments], ['Revenue (excl. cancelled)', money(a.revenue)], ['Express', a.expressShipments], ['Fragile', a.fragileShipments]].map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}
  </div>
  <div className="analytics-grid">
   <div className="table-panel"><h3>Bookings, last 7 days</h3><div className="week-chart">{Object.entries(a.bookingsLast7Days).map(([d, v]) => <div key={d} className="week-col"><div className="week-bar" style={{ height: `${(v / max) * 100}%` }}><b>{v}</b></div><small>{d.slice(5)}</small></div>)}</div></div>
   <div className="table-panel"><h3>Status</h3>{bars(a.statusBreakdown)}</div>
   <div className="table-panel"><h3>Parcel material</h3>{bars(a.materialBreakdown)}<p className="muted">Average weight: {a.averageWeightKg} kg</p></div>
   <div className="table-panel"><h3>Partner payouts</h3>
    <dl className="details"><dt>Total earned by partners</dt><dd>{money(a.payouts.partnerPayoutsTotal)}</dd><dt>Paid</dt><dd>{money(a.payouts.paid)}</dd><dt>Pending</dt><dd>{money(a.payouts.pending)}</dd></dl>
    <h3>Partners</h3><p className="muted">{a.partners.total} registered</p>
    {bars(a.partners.verificationBreakdown)}
    {bars(a.partners.availabilityBreakdown)}
   </div>
  </div>
  <button className="outline" onClick={load}><RefreshCw size={14} /> Refresh analytics</button>
 </>;
}

/* ───────────────────────── Delivery partner ───────────────────────── */

export function PartnerPage({ session, onSession }) {
 const [tab, setTab] = useState('dashboard');
 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">DELIVERY NETWORK</div><h1>Delivery partner workspace</h1><p>Your deliveries, earnings, availability, profile and verification documents.</p></div>
  <div className="view-toggle tabs" role="tablist">
   {[['dashboard', 'Dashboard'], ['profile', 'Profile & documents']].map(([id, text]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{text}</button>)}
  </div>
  {tab === 'dashboard' ? <PartnerDashboard /> : <PartnerProfile onSession={onSession} />}
 </section>;
}

function PartnerDashboard() {
 const [data, setData] = useState(null);
 const [err, setErr] = useState('');
 const [msg, setMsg] = useState('');
 const [open, setOpen] = useState(null);
 const load = () => api('/partner/dashboard').then(setData).catch((e) => setErr(e.message));
 useEffect(() => { load(); }, []);

 if (err) return <div className="notice error">{err}</div>;
 if (!data) return <p className="muted">Loading your dashboard…</p>;
 const { profile, assigned, completed, history, totals } = data;

 const setAvailability = async (availability) => {
  setMsg('');
  try { await api(`/auth/partners/${profile.partnerId}/availability`, { method: 'PATCH', body: { availability } }); setMsg('Availability updated.'); load(); }
  catch (e) { setMsg(e.message); }
 };
 const setStatus = async (id, status) => {
  setMsg('');
  try { await api(`/shipments/${id}/status`, { method: 'PATCH', body: { status } }); setMsg('Delivery status updated.'); load(); }
  catch (e) { setMsg(e.message); }
 };

 const monthlyGoal = Number(totals.expectedMonthlyEarnings || 0);
 const progress = monthlyGoal ? Math.min(100, (Number(totals.thisMonthEarnings) / monthlyGoal) * 100) : 0;

 return <>
  <div className="partner-card">
   <div className="partner-avatar"><Truck /></div>
   <div>
    <h2>{profile.name}</h2>
    <p>{profile.partnerCode} · {profile.vehicleType} {profile.vehicleNumber ? `· ${profile.vehicleNumber}` : ''} · {profile.serviceArea || 'Service area not set'}</p>
    <span className={`status-pill ${profile.verificationStatus === 'APPROVED' ? 'ok' : ''}`}>Verification: {profile.verificationStatus}</span>
    {profile.verificationNote && profile.verificationStatus === 'REJECTED' && <p className="notice error">Reason: {profile.verificationNote}</p>}
    {profile.verificationStatus !== 'APPROVED' && <p className="muted">You will receive deliveries after an admin approves your documents.</p>}
    <div className="partner-availability"><label htmlFor="av">Availability</label>
     <select id="av" value={profile.availability} onChange={(e) => setAvailability(e.target.value)} disabled={profile.availability === 'ON_DELIVERY'}>
      <option value="AVAILABLE">Available</option><option value="READY_TO_WORK">Ready to Work</option><option value="BUSY">Busy</option><option value="OFFLINE">Offline</option>
      {profile.availability === 'ON_DELIVERY' && <option value="ON_DELIVERY">On delivery</option>}
     </select>
    </div>
   </div>
  </div>

  {msg && <div className="notice">{msg}</div>}

  <div className="admin-stats partner-stats">
   {[['Assigned deliveries', totals.assignedCount, Package], ['Completed', totals.completedCount, CheckCircle2], ['Total earnings', money(totals.totalEarnings), Wallet], ['Pending payments', money(totals.pendingPayments), Clock3]].map(([k, v, Icon]) => <div key={k}><small><Icon size={14} /> {k}</small><b>{v}</b></div>)}
  </div>

  <div className="table-panel goal-panel">
   <div className="table-head"><h2>This month</h2><span className="muted">Earned {money(totals.thisMonthEarnings)} · partner share {totals.partnerSharePercent}%</span></div>
   {monthlyGoal > 0 ? <>
    <div className="goal-bar"><i style={{ width: `${progress}%` }} /></div>
    <p className="muted">{progress.toFixed(0)}% of your expected {money(monthlyGoal)} monthly earnings</p>
   </> : <p className="muted">Set an expected monthly earnings figure in Profile & documents to track progress here.</p>}
  </div>

  <div className="table-panel">
   <div className="table-head"><h2>Assigned deliveries</h2><button className="outline" onClick={load}><RefreshCw size={14} /> Refresh</button></div>
   <div className="table-scroll"><table><thead><tr><th>Tracking ID</th><th>Receiver</th><th>Route</th><th>Status</th><th>Update</th><th>Handling</th></tr></thead>
    <tbody>{assigned.map((s) => <tr key={s.id}>
     <td><b>{s.trackingNumber}</b>{s.fragile && <><br /><span className="status-pill bad">FRAGILE</span></>}</td>
     <td>{s.receiverName} · {s.receiverPhone}</td>
     <td>{s.senderCity} → {s.receiverCity}</td>
     <td>{label(s.status)}</td>
     <td><select value={s.status} onChange={(e) => setStatus(s.id, e.target.value)}>{PARTNER_STATUSES.map((v) => <option key={v} value={v}>{label(v)}</option>)}</select></td>
     <td><button className="outline small" onClick={() => setOpen(open === s.id ? null : s.id)}>{open === s.id ? 'Hide' : 'Guidance'}</button></td>
    </tr>)}</tbody></table>
    {!assigned.length && <div className="empty">No deliveries assigned yet.</div>}
   </div>
   {assigned.filter((s) => s.id === open).map((s) => <Guidance key={s.id} s={s} />)}
  </div>

  <div className="table-panel">
   <div className="table-head"><h2>Completed deliveries</h2><span className="muted">{completed.length} delivered</span></div>
   <div className="table-scroll"><table><thead><tr><th>Tracking ID</th><th>Delivered on</th><th>Route</th><th>Your payout</th><th>Payment status</th></tr></thead>
    <tbody>{completed.map((s) => <tr key={s.id}><td><b>{s.trackingNumber}</b></td><td>{s.deliveredAt ? new Date(s.deliveredAt).toLocaleDateString('en-IN') : '—'}</td><td>{s.senderCity} → {s.receiverCity}</td><td>{money(s.partnerPayout)}</td><td><span className={`status-pill ${s.payoutStatus === 'PAID' ? 'ok' : ''}`}>{s.payoutStatus === 'PAID' ? 'Paid' : 'Pending'}</span></td></tr>)}</tbody></table>
    {!completed.length && <div className="empty">No completed deliveries yet.</div>}
   </div>
  </div>

  <div className="table-panel">
   <div className="table-head"><h2>Delivery history</h2><span className="muted">{history.length} total</span></div>
   <div className="table-scroll"><table><thead><tr><th>Tracking ID</th><th>Status</th><th>Booked</th><th>Amount</th></tr></thead>
    <tbody>{history.map((s) => <tr key={s.id}><td><b>{s.trackingNumber}</b></td><td>{label(s.status)}</td><td>{new Date(s.createdAt).toLocaleDateString('en-IN')}</td><td>{money(s.amount)}</td></tr>)}</tbody></table>
    {!history.length && <div className="empty">Your delivery history will appear here.</div>}
   </div>
  </div>
 </>;
}

function Guidance({ s }) {
 const g = useMemo(() => guidanceForShipment(s), [s]);
 return <div className="guidance-panel">
  <h3><Boxes size={16} /> Loading and handling guidance · {s.trackingNumber}</h3>
  <p className="muted">{g.packingSummary} · Suggested vehicle: {g.vehicle}</p>
  {g.warnings.map((w) => <div key={w} className="planner-warning"><span>{w}</span></div>)}
  <div className="guidance-grid">
   <div className="planner-tip"><b>Arrangement</b><ul>{g.arrangement.map((x) => <li key={x}>{x}</li>)}</ul></div>
   <div className="planner-tip"><b>Handling</b><ul>{g.handling.map((x) => <li key={x}>{x}</li>)}</ul></div>
  </div>
 </div>;
}

function PartnerProfile({ onSession }) {
 const [profile, setProfile] = useState(null);
 const [form, setForm] = useState(null);
 const [msg, setMsg] = useState({ text: '', error: false });
 const [busy, setBusy] = useState(false);
 const [docMsg, setDocMsg] = useState('');

 const load = () => api('/auth/my-profile').then((p) => { setProfile(p); setForm(toForm(p)); }).catch((e) => setMsg({ text: e.message, error: true }));
 useEffect(() => { load(); }, []);
 const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

 const save = async (e) => {
  e.preventDefault();
  setBusy(true); setMsg({ text: '', error: false });
  try {
   const p = await api('/partner/profile', { method: 'PUT', body: form });
   setProfile(p); setForm(toForm(p));
   setMsg({ text: 'Profile saved.', error: false });
   onSession?.({ name: p.name, email: p.email });
  } catch (err) { setMsg({ text: err.message, error: true }); }
  finally { setBusy(false); }
 };

 const upload = async (kind, file) => {
  if (!file) return;
  setDocMsg('Uploading…');
  const fd = new FormData();
  fd.append('file', file);
  try {
   const p = await api(`/partner/documents/${kind}`, { method: 'POST', form: fd });
   setProfile(p); setForm(toForm(p));
   setDocMsg(kind === 'PHOTO' ? 'Profile photo uploaded.' : 'Document uploaded. It will be reviewed by admin.');
  } catch (err) { setDocMsg(err.message); }
 };

 if (!form) return <p className="muted">{msg.error ? msg.text : 'Loading your profile…'}</p>;
 return <>
  <div className="profile-panel"><UserRound /><div><h2>Verification status: {profile.verificationStatus}</h2>
   <p>{profile.verificationStatus === 'APPROVED' ? 'Your documents are approved.' : profile.verificationStatus === 'REJECTED' ? `Rejected: ${profile.verificationNote || 'please upload corrected documents.'}` : 'Upload both verification documents so admin can review your profile.'}</p>
  </div></div>

  <div className="booking-layout">
   <form className="form-panel" onSubmit={save}>
    <div className="form-title"><span>01</span><div><h2>Partner details</h2><p>Keep these up to date. Admin sees them for verification.</p></div></div>
    <div className="form-grid">
     <Field label="Full name" value={form.fullName} onChange={(v) => update('fullName', v)} />
     <Field label="Mobile number" type="tel" value={form.phone} onChange={(v) => update('phone', v)} />
     <Field label="Email" type="email" value={form.email} onChange={(v) => update('email', v)} />
     <label className="field"><span>Vehicle type *</span><select value={form.vehicleType} onChange={(e) => update('vehicleType', e.target.value)}>{['Two Wheeler', 'Three Wheeler', 'Four Wheeler', 'Van'].map((v) => <option key={v}>{v}</option>)}</select></label>
     <Field label="Vehicle number" required={false} placeholder="TN XX XX 0000" value={form.vehicleNumber} onChange={(v) => update('vehicleNumber', v)} />
     <Field label="Service area" required={false} placeholder="City / area" value={form.serviceArea} onChange={(v) => update('serviceArea', v)} />
     <Field label="Expected monthly earnings (₹)" required={false} type="number" min="0" step="100" value={form.expectedMonthlyEarnings} onChange={(v) => update('expectedMonthlyEarnings', v)} />
    </div>
    <div className="form-actions"><button className="primary" disabled={busy}><Save size={15} /> {busy ? 'Saving…' : 'Save profile'}</button></div>
    {msg.text && <div className={`notice ${msg.error ? 'error' : 'success'}`}>{msg.text}</div>}
   </form>

   <div className="form-panel">
    <div className="form-title"><span>02</span><div><h2>Documents</h2><p>Images or PDF, up to 5 MB each. Files are stored privately.</p></div></div>
    <DocUpload title="Profile photo" present={profile.hasProfilePhoto} kind="PHOTO" accept="image/*" onFile={upload} />
    <DocUpload title="Identity proof (Aadhaar, licence or passport)" present={profile.hasIdentityProof} kind="IDENTITY" accept="image/*,application/pdf" onFile={upload} />
    <DocUpload title="Work verification (vehicle RC, insurance or work ID)" present={profile.hasWorkVerification} kind="WORK_VERIFICATION" accept="image/*,application/pdf" onFile={upload} />
    {docMsg && <div className="notice">{docMsg}</div>}
   </div>
  </div>
 </>;
}

function DocUpload({ title, present, kind, accept, onFile }) {
 const [preview, setPreview] = useState(null);
 useEffect(() => {
  let created = null;
  setPreview(null);
  if (present && kind === 'PHOTO') fileUrl('/partner/documents/PHOTO').then((u) => { created = u; setPreview(u); }).catch(() => {});
  return () => { if (created) URL.revokeObjectURL(created); };
 }, [present, kind]);
 return <div className="doc-upload">
  <div className="doc-upload-head">{preview ? <img src={preview} alt="Your profile" className="avatar-preview" /> : <Camera />}<div><b>{title}</b><small>{present ? 'Uploaded' : 'Not uploaded yet'}</small></div></div>
  <label className="upload-btn"><Upload size={14} /> {present ? 'Replace' : 'Upload'}<input type="file" accept={accept} onChange={(e) => onFile(kind, e.target.files?.[0])} /></label>
 </div>;
}

function toForm(p) {
 return {
  fullName: p.name || '', phone: p.phone || '', email: p.email || '',
  vehicleType: p.vehicleType || 'Two Wheeler', vehicleNumber: p.vehicleNumber || '', serviceArea: p.serviceArea || '',
  expectedMonthlyEarnings: p.expectedMonthlyEarnings ?? '',
 };
}

