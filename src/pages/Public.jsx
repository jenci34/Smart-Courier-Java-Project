import { useEffect, useState } from 'react';
import { Package, ArrowRight, MapPin, Truck, ShieldCheck, Clock3, Search, Globe2, Volume2, Camera, ChevronRight, CheckCircle2, Boxes, Mail, Phone, Star, PlayCircle, FileCheck, PlaneTakeoff, Warehouse, Ship, Home } from 'lucide-react';
import { api } from '../lib/api';
import IntroVideo from '../components/IntroVideo';
import { DESTINATIONS } from '../lib/international';
import VideoSlot from '../components/VideoSlot';
import { PhotoCard, RetryImg, DeliveryVan, DeliveryBike, ParcelIllus, DeliveryPerson } from '../components/Illustrations';

// Images already used by this project (Unsplash). If they fail to load, the drawn illustration is shown instead.
// Order: your own file in public/images (see README there), then the online image, then the drawn illustration.
const IMG = {
 truck: ['/images/truck.jpg', 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=900&q=85'],
 bike: ['/images/bike.jpg', 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=85'],
 parcel: ['/images/parcel.jpg', 'https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=900&q=85'],
 person: ['/images/delivery-person.jpg'],
};

export function HomePage({ t, lang, go, speak }) {
 const [reviews, setReviews] = useState(null);
 useEffect(() => { api('/feedback').then((d) => setReviews(Array.isArray(d) ? d.slice(0, 3) : [])).catch(() => setReviews([])); }, []);
 const heading = lang === 'en' ? 'JENX – Deliver Smarter. Track Faster.' : `JENX – ${t.hero}`;

 return <>
  <section className="hero">
   <div className="hero-copy reveal">
    <div className="eyebrow"><span /> COURIER LOGISTICS, MADE SIMPLE</div>
    <h1>{heading}</h1>
    <p>{t.sub}</p>
    <div className="hero-actions">
     <button className="primary" onClick={() => go('book')}>{t.bookNow}<ArrowRight size={17} /></button>
     <button className="outline-light" onClick={() => go('track')}><Search size={17} />{t.trackNow}</button>
     <button className="voice" onClick={speak} title="Hear the welcome message"><Volume2 size={17} /></button>
    </div>
    <div className="trust"><span><ShieldCheck /> Secure parcel handling</span><span><Clock3 /> Clear delivery updates</span></div>
   </div>
   <div className="hero-art reveal">
    <div className="art-glow" />
    <div className="route-line"><i /><i /><i /></div>
    <div className="hero-photos">
     <div className="hero-van"><DeliveryVan /></div>
     <RetryImg className="hp hp-main" sources={IMG.truck} alt="Courier delivery truck on the road" />
     <RetryImg className="hp hp-bike" sources={IMG.bike} alt="Delivery bike" />
     <RetryImg className="hp hp-parcel" sources={IMG.parcel} alt="Sealed parcel" />
    </div>
    <div className="mini-card card-top"><span className="mini-icon"><Truck /></span><span><b>On the move</b><small>Shipment visibility</small></span></div>
    <div className="mini-card card-bottom"><span className="green-dot" /><span><b>Delivery updates</b><small>At every milestone</small></span></div>
    <div className="pin pin-one"><MapPin /></div><div className="pin pin-two"><MapPin /></div>
   </div>
  </section>

  <section className="quick-actions">
   {[
    ['Book Courier', 'Create a shipment with sender, receiver and parcel details.', <Package key="a" />, 'book'],
    ['Track Parcel', 'Check the latest status with your JX tracking number.', <Search key="b" />, 'track'],
    ['International Courier', 'Destinations, sample estimates and customs guidance.', <Globe2 key="c" />, 'international'],
    ['Services', 'Standard, express and business delivery options.', <Boxes key="d" />, 'services'],
   ].map(([title, text, icon, page]) => (
    <button key={title} className="quick-card reveal" onClick={() => go(page)}>
     <span className="service-icon">{icon}</span><b>{title}</b><small>{text}</small><ChevronRight size={16} />
    </button>
   ))}
  </section>

  <section className="fleet-strip">
   <PhotoCard sources={IMG.truck} alt="Courier delivery truck" label="Smart fleet"><DeliveryVan /></PhotoCard>
   <PhotoCard sources={IMG.bike} alt="Delivery bike" label="Last-mile delivery"><DeliveryBike /></PhotoCard>
   <PhotoCard sources={IMG.parcel} alt="Sealed parcel" label="Safe parcels"><ParcelIllus /></PhotoCard>
   <PhotoCard sources={IMG.person} alt="Delivery partner" label="Verified delivery partners"><DeliveryPerson /></PhotoCard>
  </section>

  <IntroVideo />

  <section className="stats-strip"><div><b>01</b><span>Book in a few steps</span></div><div><b>02</b><span>Track with confidence</span></div><div><b>03</b><span>Stay informed</span></div><div><b>04</b><span>Deliver reliably</span></div></section>

  <section className="section intro"><div className="section-tag">ABOUT JENX</div><div className="intro-grid"><h2>{t.about}</h2><p>{t.aboutText}</p></div></section>

  <section className="section services" id="services"><div className="section-head"><div><div className="section-tag">WHAT WE DO</div><h2>{t.servicesTitle}</h2></div><p>Choose a service that fits your parcel and delivery timeline.</p></div><div className="service-grid">
   <article><span className="service-icon"><Package /></span><h3>Standard delivery</h3><p>Dependable delivery for everyday parcels and documents.</p><button onClick={() => go('book')}>Book standard <ChevronRight /></button></article>
   <article><span className="service-icon"><Truck /></span><h3>Express delivery</h3><p>Priority handling for time-sensitive shipments.</p><button onClick={() => go('book')}>Book express <ChevronRight /></button></article>
   <article><span className="service-icon"><Boxes /></span><h3>Business shipping</h3><p>Organised parcel movement for growing businesses.</p><button onClick={() => go('book')}>Explore booking <ChevronRight /></button></article>
  </div></section>

  <section className="feature-band"><div><div className="section-tag light">SMARTER DELIVERY</div><h2>{t.estimate}</h2><p>{t.estimateText}</p><button className="white-btn" onClick={() => go('book')}>Try delivery estimate <ArrowRight /></button></div>
   <div className="estimate-visual"><div className="estimate-top"><span>DELIVERY WINDOW</span><b>Route-based</b></div><div className="estimate-route"><span>Origin</span><div><i /><i /><i /></div><span>Destination</span></div><div className="estimate-bottom"><CheckCircle2 /> Estimate generated from shipment details</div></div></section>

  <section className="section features"><div className="section-tag">DESIGNED FOR EVERYONE</div><h2>Courier booking that feels easy.</h2><div className="feature-grid">
   <article><Camera /><h3>{t.photo}</h3><p>Upload a parcel photo separately after booking using your tracking number.</p><button className="text-button" onClick={() => go('photo')}>Open photo upload <ArrowRight /></button></article>
   <article><Volume2 /><h3>{t.voice}</h3><p>Speak your parcel details in a separate voice-assisted booking screen.</p><button className="text-button" onClick={() => go('voice')}>Start voice booking <ArrowRight /></button></article>
   <article><Globe2 /><h3>English & Tamil</h3><p>Switch the interface language and use Simple Mode for a clearer layout.</p></article>
  </div></section>

  <section className="section reviews-teaser"><div className="section-head"><div><div className="section-tag">CUSTOMER REVIEWS</div><h2>What customers say</h2></div><button className="outline" onClick={() => go('reviews')}>All reviews <ArrowRight size={15} /></button></div>
   {reviews === null && <p className="muted">Loading reviews…</p>}
   {reviews?.length === 0 && <div className="empty">No reviews yet. Reviews appear here after customers rate a delivered parcel.</div>}
   <div className="review-cards">{(reviews || []).map((r) => <ReviewCard key={r.id} r={r} />)}</div>
  </section>

  <section className="tutorial"><div><div className="section-tag light">JENX LEARNING CENTRE</div><h2>{t.tutorial}</h2><p>Step-by-step storyboards for booking and for the international delivery process.</p></div>
   <div className="tutorial-links"><button onClick={() => go('tutorials')}>01 <span>How to book a courier in JENX</span><ArrowRight /></button><button onClick={() => go('tutorials')}>02 <span>International delivery process</span><ArrowRight /></button><button onClick={() => go('track')}>03 <span>How to track a shipment</span><ArrowRight /></button></div></section>
 </>;
}

export function ReviewCard({ r }) {
 return <article className="review-card">
  <div className="stars" aria-label={`${r.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= r.rating ? 'on' : ''} />)}</div>
  {r.reviewText && <p>{r.reviewText}</p>}
  {r.photoPath && <img className="review-photo" src={`http://localhost:8080${r.photoPath}`} alt="Customer photo of the delivered parcel" />}
  <small>{r.displayName} · {new Date(r.createdAt).toLocaleDateString('en-IN')}</small>
 </article>;
}

export function ServicesPage({ page, go }) {
 const services = [['Standard delivery', 'Reliable shipping for everyday parcels and documents.'], ['Express delivery', 'Priority handling for urgent shipments.'], ['Business shipping', 'Structured parcel movement for business needs.']];
 const steps = [['Create a booking', 'Enter pickup, receiver and parcel details.'], ['Get an estimate', 'Review the estimated delivery window and charge.'], ['Track your parcel', 'Use the tracking number to check the latest status.']];
 const items = page === 'services' ? services : steps;
 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">{page === 'services' ? 'OUR SERVICES' : 'SIMPLE PROCESS'}</div><h1>{page === 'services' ? 'Courier services' : 'How JENX works'}</h1><p>{page === 'services' ? 'Choose a delivery option that suits your parcel.' : 'Follow these three clear steps to send a parcel with JENX.'}</p></div>
  <div className="feature-grid">{items.map(([title, desc], i) => <article key={title}><span className="service-icon">{page === 'services' ? <Truck /> : <CheckCircle2 />}</span><h3>{String(i + 1).padStart(2, '0')} · {title}</h3><p>{desc}</p><button className="text-button" onClick={() => go('book')}>Start booking <ArrowRight /></button></article>)}</div>
 </section>;
}

const INTL_STEPS = [
 ['Collection', 'JENX collects the parcel from the sender and checks the address and contact details.', <Home key="1" />],
 ['Packing & documents', 'The parcel is sealed and the invoice, ID and any licence are attached.', <Package key="2" />],
 ['Export clearance', 'Contents are declared for export. Restricted goods are stopped here.', <FileCheck key="3" />],
 ['Airport processing', 'The parcel is weighed, scanned and loaded at the origin hub.', <Warehouse key="4" />],
 ['International shipping', 'The parcel travels by air or sea freight with tracking updates.', <PlaneTakeoff key="5" />],
 ['Customs', 'The destination customs office checks the parcel and may charge duties or taxes.', <Ship key="6" />],
 ['Final delivery', 'The parcel is delivered to the receiver and the status is updated.', <CheckCircle2 key="7" />],
];

export function InternationalPage({ go }) {
 const [selected, setSelected] = useState(DESTINATIONS[0].country);
 const dest = DESTINATIONS.find((d) => d.country === selected);
 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">INTERNATIONAL COURIER</div><h1>Send parcels overseas</h1><p>Supported destinations, sample delivery estimates and the steps every international parcel follows.</p></div>

  <div className="notice warn"><b>Sample estimates only</b><p>The days shown are examples to help you plan. They are not a quote or a guarantee. JENX confirms service availability, price and timing for every international route before pickup.</p></div>

  <div className="form-panel intl-panel">
   <h2>Supported destinations</h2>
   <p className="muted">Select a destination to see its sample estimate. Destinations marked “to be confirmed” need service confirmation from JENX before booking.</p>
   <div className="dest-grid">{DESTINATIONS.map((d) => (
    <button key={d.country} className={`dest-card ${selected === d.country ? 'active' : ''}`} onClick={() => setSelected(d.country)}>
     <b>{d.country}</b><small>{d.region}</small>
    </button>
   ))}</div>
   <div className="estimate-box">
    <div><small>SAMPLE ESTIMATE · {dest.country.toUpperCase()}</small><b>{dest.days} working days</b><span className="status-pill">Requires JENX confirmation</span></div>
    <button className="primary" onClick={() => go('book')}>Request this route <ArrowRight size={16} /></button>
   </div>
  </div>

  <div className="form-panel intl-panel">
   <h2>How an international shipment works</h2>
   <ol className="intl-steps">{INTL_STEPS.map(([title, text, icon], i) => (
    <li key={title}><span className="step-icon">{icon}</span><div><b>{String(i + 1).padStart(2, '0')} · {title}</b><p>{text}</p></div></li>
   ))}</ol>
  </div>

  <div className="form-panel intl-panel">
   <h2>Customs and destination restrictions</h2>
   <p className="muted">Rules differ by country and change often. The points below are general guidance. Check the destination country's customs rules before you send.</p>
   <div className="feature-grid">
    <article><b>Documents</b><p>Usually a commercial invoice with item descriptions and values, a copy of the sender's ID, and sometimes a tax or import code from the receiver.</p></article>
    <article><b>Restricted items</b><p>Batteries, liquids, medicines, food, plants, alcohol, tobacco, cash and some electronics are often restricted or need a permit.</p></article>
    <article><b>Duties and taxes</b><p>The receiver may need to pay import duty or tax. Declare the true value of contents; false declarations can delay or seize the parcel.</p></article>
   </div>
  </div>
 </section>;
}

export function TrackPage({ tracking, setTracking }) {
 const [tracked, setTracked] = useState(null);
 const [error, setError] = useState('');
 const [loading, setLoading] = useState(false);
 const steps = ['BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];
 const label = (s) => (s || 'BOOKED').replaceAll('_', ' ');

 const track = async (e) => {
  e?.preventDefault();
  setTracked(null); setError(''); setLoading(true);
  try { setTracked(await api(`/shipments/${encodeURIComponent(tracking.trim())}`)); }
  catch (err) { setError(err.message); }
  finally { setLoading(false); }
 };

 return <section className="page-wrap track-page">
  <div className="page-heading"><div className="section-tag">SHIPMENT VISIBILITY</div><h1>Track your parcel</h1><p>Enter the JENX tracking number from your booking confirmation.</p></div>
  <form className="track-search" onSubmit={track}><Search /><input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Example: JX..." required aria-label="Tracking number" /><button className="primary" disabled={loading}>{loading ? 'Checking…' : 'Track shipment'} <ArrowRight /></button></form>
  {error && <div className="notice error">{error}</div>}
  {tracked && <div className="track-result">
   <div className="track-result-head"><div><small>TRACKING NUMBER</small><h2>{tracked.trackingNumber}</h2></div><span className="status-pill">{label(tracked.status)}</span></div>
   <div className="track-route"><div><small>FROM</small><b>{tracked.senderCity}</b><span>{tracked.senderName}</span></div><ArrowRight /><div><small>TO</small><b>{tracked.receiverCity}</b><span>{tracked.receiverName}</span></div></div>
   <div className="progress"><div className="progress-line" />{steps.map((s, i) => <div key={s} className={`progress-step ${steps.indexOf(tracked.status) >= i ? 'done' : ''}`}><i>{i + 1}</i><span>{label(s)}</span></div>)}</div>
   <p className="muted">Estimated delivery: {tracked.estimatedDelivery || 'To be confirmed'} · Service: {tracked.deliveryType}{tracked.material ? ` · Material: ${tracked.material}` : ''}{tracked.fragile ? ' · Fragile' : ''}</p>
  </div>}
 </section>;
}

// Storyboards are illustrative. They are NOT recorded videos and say so on screen.
const VIDEO_1 = { title: 'International Delivery Process', scenes: [
 ['Collection', 'A JENX rider collects the parcel from the sender and confirms the address.'],
 ['Packing', 'The parcel is sealed with cushioning, labelled and documents are attached.'],
 ['Airport processing', 'The parcel is weighed, scanned and loaded at the origin hub.'],
 ['International shipping', 'The parcel moves by air or sea freight. Tracking updates at each stage.'],
 ['Customs', 'The destination customs office checks the declaration and any duties are settled.'],
 ['Final delivery', 'The local partner delivers to the receiver and the status is set to Delivered.'],
] };
const VIDEO_2 = { title: 'How to Book a Courier in JENX', scenes: [
 ['Registration', 'Create a customer account with your name, mobile number and email.'],
 ['Login', 'Sign in with the Customer option. Your bookings are linked to your account.'],
 ['Sender & receiver details', 'Enter pickup and delivery names, phone numbers, addresses and cities.'],
 ['Material selection', 'Choose what is inside: Electronics, Glass, Plastic, Clothes, Documents, Food or Others.'],
 ['Weight & dimensions', 'Enter the weight and the length, width and height of the parcel.'],
 ['Parcel planner', 'Use the 3D preview and read the loading and handling guidance.'],
 ['Booking confirmation', 'Check the estimate and press Confirm booking. Note your tracking number.'],
 ['Tracking', 'Enter the tracking number on the Track parcel page to see each status update.'],
] };

export function TutorialsPage({ go }) {
 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">JENX LEARNING CENTRE</div><h1>Tutorials</h1><p>Watch the JENX overview video, then follow the step-by-step storyboards below.</p></div>
  <IntroVideo title="JENX overview video" note="Computer-generated overview. Booking and international delivery storyboards are below." />
  <div className="notice warn"><b>Storyboards, not videos</b><p>Recorded videos have not been added yet. The scenes below are storyboards that describe what each video will show. Use the Next button to step through them.</p></div>
  <div className="video-grid">
   <VideoSlot title="International delivery process" file="international-process.mp4" description="Collection, packing, airport processing, international shipping, customs and final delivery." />
   <VideoSlot title="How to book a courier in JENX" file="book-courier.mp4" description="Registration, login, sender and receiver details, material, dimensions, parcel planner, confirmation and tracking." />
   <VideoSlot title="Delivery partner flow" file="partner-flow.mp4" description="Document upload, admin approval, accepting a delivery and marking it delivered." />
  </div>
  <p className="muted">Until the videos are added, the storyboards below show the same steps.</p>
  <Storyboard video={VIDEO_1} label="Video 1" />
  <Storyboard video={VIDEO_2} label="Video 2" />
  <div className="booking-cta"><button className="primary" onClick={() => go('book')}>Book a courier now <ArrowRight size={16} /></button></div>
 </section>;
}

function Storyboard({ video, label }) {
 const [i, setI] = useState(0);
 const scene = video.scenes[i];
 return <div className="form-panel storyboard">
  <div className="storyboard-head"><span className="section-tag">{label.toUpperCase()}</span><span className="status-pill">STORYBOARD · NOT A RECORDED VIDEO</span></div>
  <h2>{video.title}</h2>
  <div className="scene" key={i}>
   <div className="scene-frame"><PlayCircle size={34} /><b>Scene {i + 1} of {video.scenes.length}</b></div>
   <div><h3>{scene[0]}</h3><p>{scene[1]}</p></div>
  </div>
  <div className="scene-dots">{video.scenes.map((s, n) => <button key={s[0]} className={n === i ? 'active' : ''} onClick={() => setI(n)} aria-label={`Go to scene ${n + 1}: ${s[0]}`} />)}</div>
  <div className="scene-nav">
   <button className="outline" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button>
   <button className="primary" disabled={i === video.scenes.length - 1} onClick={() => setI(i + 1)}>Next scene</button>
  </div>
 </div>;
}

export function ReviewsPage({ session, go }) {
 const isCustomer = session?.role === 'CUSTOMER';
 const [list, setList] = useState(null);
 const [eligible, setEligible] = useState([]);
 const [editing, setEditing] = useState(null);
 const [form, setForm] = useState({ shipmentId: '', rating: 0, reviewText: '' });
 const [photo, setPhoto] = useState(null);
 const [msg, setMsg] = useState({ text: '', error: false });
 const [busy, setBusy] = useState(false);

 const loadAll = () => {
  api('/feedback').then((d) => setList(Array.isArray(d) ? d : [])).catch(() => setList([]));
  if (isCustomer) api('/feedback/eligible').then((d) => setEligible(Array.isArray(d) ? d : [])).catch(() => setEligible([]));
 };
 useEffect(loadAll, [isCustomer]);

 const startEdit = (r) => {
  setEditing(r);
  setForm({ shipmentId: '', rating: r.rating, reviewText: r.reviewText || '' });
  setPhoto(null);
  setMsg({ text: 'Editing your review. Change anything and press Save changes.', error: false });
 };
 const reset = () => { setEditing(null); setForm({ shipmentId: '', rating: 0, reviewText: '' }); setPhoto(null); };

 const submit = async (e) => {
  e.preventDefault();
  if (!form.rating) { setMsg({ text: 'Choose a star rating first.', error: true }); return; }
  const fd = new FormData();
  fd.append('rating', String(form.rating));
  fd.append('reviewText', form.reviewText);
  if (photo) fd.append('photo', photo);
  setBusy(true); setMsg({ text: '', error: false });
  try {
   if (editing) await api(`/feedback/${editing.id}/update`, { method: 'POST', form: fd });
   else { fd.append('shipmentId', form.shipmentId); await api('/feedback', { method: 'POST', form: fd }); }
   setMsg({ text: editing ? 'Your review has been updated.' : 'Thank you. Your review has been published.', error: false });
   reset(); loadAll();
  } catch (err) { setMsg({ text: err.message, error: true }); }
  finally { setBusy(false); }
 };

 return <section className="page-wrap">
  <div className="page-heading"><div className="section-tag">CUSTOMER REVIEWS</div><h1>Reviews & feedback</h1><p>Only customers with a delivered shipment can leave a review. Every review here comes from a real customer.</p></div>
  <div className="reviews-layout">
   <div className="form-panel">
    {!session && <p>Sign in as a customer to leave a review.</p>}
    {session && !isCustomer && <p>Reviews are written by customers. Sign in with a customer account to add one.</p>}
    {isCustomer && <form onSubmit={submit} className="review-form">
     <h2>{editing ? 'Edit your review' : 'Rate a delivered parcel'}</h2>
     {!editing && <label className="field"><span>Delivered shipment *</span>
      <select value={form.shipmentId} onChange={(e) => setForm({ ...form, shipmentId: e.target.value })} required>
       <option value="">{eligible.length ? 'Choose a shipment' : 'No delivered shipments yet'}</option>
       {eligible.filter((s) => !s.reviewed).map((s) => <option key={s.shipmentId} value={s.shipmentId}>{s.trackingNumber} · {s.route}</option>)}
      </select></label>}
     <div className="star-input" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={form.rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= form.rating ? 'on' : ''} onClick={() => setForm({ ...form, rating: n })}><Star size={26} /></button>)}
     </div>
     <label className="field"><span>Your feedback (optional)</span>
      <textarea rows={4} maxLength={1000} value={form.reviewText} onChange={(e) => setForm({ ...form, reviewText: e.target.value })} placeholder="How was the pickup, packing and delivery?" />
     </label>
     <label className="field"><span>Photo (optional, JPG/PNG/WEBP, max 5 MB)</span>
      <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
     </label>
     {msg.text && <div className={`notice ${msg.error ? 'error' : 'success'}`}>{msg.text}</div>}
     <div className="form-actions">
      {editing && <button type="button" className="outline" onClick={() => { reset(); setMsg({ text: '', error: false }); }}>Cancel</button>}
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Submit review'}</button>
     </div>
    </form>}
   </div>

   <div className="review-list">
    {list === null && <p className="muted">Loading reviews…</p>}
    {list?.length === 0 && <div className="empty">No reviews yet.</div>}
    {(list || []).map((r) => <div key={r.id} className="review-item">
     <ReviewCard r={r} />
     {r.mine && <button className="outline small" onClick={() => startEdit(r)}>Edit my review</button>}
    </div>)}
   </div>
  </div>
  <p className="muted"><button className="text-button" onClick={() => go('home')}>Back to home</button></p>
 </section>;
}

export function Footer({ t, role, go }) {
 return <footer>
  <div className="footer-main">
   <div className="footer-brand"><div className="brand inverse"><span className="brand-mark"><Package /></span><span>JENX<small>SMART COURIER</small></span></div><p>{t.footer}</p></div>
   <div><b>Explore</b><button onClick={() => go('book')}>Book a courier</button><button onClick={() => go('track')}>Track a parcel</button><button onClick={() => go('services')}>Our services</button><button onClick={() => go('international')}>International courier</button></div>
   <div><b>Learn</b><button onClick={() => go('tutorials')}>Video tutorials</button><button onClick={() => go('how')}>How it works</button><button onClick={() => go('reviews')}>Reviews</button></div>
   <div><b>{t.contact}</b><span><Mail /> Contact information to be configured</span><span><Phone /> Business phone to be configured</span></div>
  </div>
  <div className="footer-bottom"><span>© {new Date().getFullYear()} JENX Smart Courier Management System</span><span>Built for clear, dependable delivery operations.</span></div>
 </footer>;
}
