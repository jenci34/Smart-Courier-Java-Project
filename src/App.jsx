import { useState } from 'react';
import { Package, ArrowRight, Menu, X, Globe2, LogOut, Volume2, LayoutDashboard, Settings } from 'lucide-react';
import { api, getSession, setSession, clearSession } from './lib/api';
import { copy } from './lib/i18n';
import WelcomeVoice, { WELCOME } from './components/WelcomeVoice';
import { HomePage, ServicesPage, InternationalPage, TrackPage, TutorialsPage, ReviewsPage, Footer } from './pages/Public';
import { BookingPage, VoicePage, PhotoPage, CustomerDashboard, ProfilePage, EMPTY_FORM } from './pages/Customer';
import { AdminPage, PartnerPage } from './pages/Operations';

const HOME_PAGE = { ADMIN: 'operations', PARTNER: 'partner', CUSTOMER: 'home' };
const CUSTOMER_ONLY = ['book', 'photo', 'voice', 'dashboard'];
const CUSTOMER_NAV = (t) => [['home', t.home], ['services', t.services], ['track', t.track], ['book', t.book], ['international', 'International'], ['tutorials', 'Tutorials'], ['reviews', 'Reviews'], ['dashboard', 'My dashboard']];

function speakWelcome(lang) {
 if (!('speechSynthesis' in window)) { alert('Voice guidance is not supported in this browser.'); return; }
 const u = new SpeechSynthesisUtterance(WELCOME[lang] || WELCOME.en);
 u.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
 speechSynthesis.cancel();
 speechSynthesis.speak(u);
}

function MainApp({ account, lang, setLang, onSession, onSignOut }) {
 const [simple, setSimple] = useState(false);
 const [page, setPage] = useState(HOME_PAGE[account.role] || 'home');
 const [mobile, setMobile] = useState(false);
 const [tracking, setTracking] = useState('');
 const [photoTracking, setPhotoTracking] = useState('');
 const [form, setForm] = useState(EMPTY_FORM);
 const t = copy[lang];
 const role = account.role;

 const go = (p) => {
  if (CUSTOMER_ONLY.includes(p) && role !== 'CUSTOMER') { setPage(HOME_PAGE[role]); return; }
  if (p === 'operations' && role !== 'ADMIN') { setPage(HOME_PAGE[role]); return; }
  if (p === 'partner' && role !== 'PARTNER') { setPage(HOME_PAGE[role]); return; }
  setPage(p); setMobile(false);
  window.scrollTo({ top: 0, behavior: 'smooth' });
 };

 const nav = role === 'CUSTOMER' ? CUSTOMER_NAV(t) : role === 'ADMIN' ? [['operations', 'Admin dashboard']] : [['partner', 'Partner dashboard']];
 const speak = () => speakWelcome(lang);

 let content;
 switch (page) {
  case 'home': content = <HomePage t={t} lang={lang} go={go} speak={speak} />; break;
  case 'services': case 'how': content = <ServicesPage page={page} go={go} />; break;
  case 'international': content = <InternationalPage go={go} />; break;
  case 'tutorials': content = <TutorialsPage go={go} />; break;
  case 'reviews': content = <ReviewsPage session={account} go={go} />; break;
  case 'track': content = <TrackPage tracking={tracking} setTracking={setTracking} />; break;
  case 'book': content = <BookingPage form={form} setForm={setForm} go={go} setTracking={setTracking} setPhotoTracking={setPhotoTracking} />; break;
  case 'voice': content = <VoicePage form={form} setForm={setForm} go={go} lang={lang} />; break;
  case 'photo': content = <PhotoPage photoTracking={photoTracking} setPhotoTracking={setPhotoTracking} />; break;
  case 'dashboard': content = <CustomerDashboard session={account} go={go} setTracking={setTracking} />; break;
  case 'profile': content = <ProfilePage session={account} lang={lang} setLang={setLang} simple={simple} setSimple={setSimple} speak={speak} />; break;
  case 'operations': content = <AdminPage session={account} />; break;
  case 'partner': content = <PartnerPage session={account} onSession={onSession} />; break;
  default: content = <HomePage t={t} lang={lang} go={go} speak={speak} />;
 }

 return <div className={simple ? 'app simple' : 'app'}>
  <header className="topbar">
   <button className="brand" onClick={() => go(HOME_PAGE[role])}><span className="brand-mark"><Package size={21} /></span><span>JENX<small>SMART COURIER</small></span></button>
   <nav className="desktop-nav">{nav.map(([id, text]) => <button key={id} className={page === id ? 'active' : ''} onClick={() => go(id)}>{text}</button>)}</nav>
   <div className="header-actions">
    <span className="user-chip" title={account.email}><b>{account.name}</b><small>{account.role.toLowerCase()}</small></span>
    <button className="lang" onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}><Globe2 size={16} />{lang === 'en' ? 'தமிழ்' : 'English'}</button>
    <button className="simple-btn" onClick={() => setSimple(!simple)}>{t.simple}: {simple ? 'ON' : 'OFF'}</button>
    {role === 'CUSTOMER' && <button className="primary small" onClick={() => go('book')}>{t.bookNow}<ArrowRight size={15} /></button>}
    <button className="signout" onClick={onSignOut} title="Sign out"><LogOut size={15} /></button>
    <button className="mobile-menu" onClick={() => setMobile(!mobile)} aria-label="Menu">{mobile ? <X /> : <Menu />}</button>
   </div>
  </header>
  {mobile && <div className="mobile-nav">{nav.map(([id, text]) => <button key={id} onClick={() => go(id)}>{text}</button>)}<button onClick={() => go('profile')}>Profile & settings</button></div>}
  <main key={page}>{content}</main>
  <Footer t={t} role={role} go={go} />
  <div className="quick-tools">
   <button title="Voice guidance" onClick={speak}><Volume2 /></button>
   {role === 'ADMIN' && <button title="Admin dashboard" onClick={() => go('operations')}><LayoutDashboard /></button>}
   <button title="Profile settings" onClick={() => go('profile')}><Settings /></button>
  </div>
 </div>;
}

function AuthScreen({ onSignedIn }) {
 const [mode, setMode] = useState('login');
 const [role, setRole] = useState('CUSTOMER');
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState('');
 const [data, setData] = useState({ fullName: '', phone: '', email: '', password: '', vehicleType: 'Two Wheeler', vehicleNumber: '', serviceArea: '' });
 const change = (k, v) => setData((d) => ({ ...d, [k]: v }));

 const submit = async (e) => {
  e.preventDefault();
  setBusy(true); setError('');
  try {
   const body = mode === 'register' ? { ...data, role } : { email: data.email, password: data.password, role };
   const result = await api(mode === 'register' ? '/auth/register' : '/auth/login', { method: 'POST', body });
   setSession(result);
   onSignedIn(result);
  } catch (ex) { setError(ex.message); }
  finally { setBusy(false); }
 };

 return <div className="auth-screen">
  <div className="auth-glow" />
  <div className="auth-photo auth-photo-truck"><span>SMART FLEET</span></div>
  <div className="auth-photo auth-photo-bike"><span>LAST-MILE DELIVERY</span></div>
  <div className="auth-photo auth-photo-parcel"><span>SAFE PARCELS</span></div>
  <div className="auth-card">
   <div className="auth-brand"><span className="brand-mark"><Package size={24} /></span><span>JENX<small>SMART COURIER</small></span></div>
   <div className="section-tag">SECURE COURIER WORKSPACE</div>
   <h1>{mode === 'register' ? 'Create your account' : 'Welcome back'}</h1>
   <p>Sign in to book, manage or deliver parcels.</p>
   <div className="auth-roles">{[['CUSTOMER', 'Customer'], ['PARTNER', 'Delivery Partner'], ['ADMIN', 'Admin']].map(([v, l]) => <button type="button" key={v} className={role === v ? 'selected' : ''} onClick={() => { setRole(v); setMode('login'); setError(''); }}>{l}</button>)}</div>
   <form onSubmit={submit} className="auth-form">
    {mode === 'register' && <>
     <label>Full name<input required value={data.fullName} onChange={(e) => change('fullName', e.target.value)} placeholder="Your full name" autoComplete="name" /></label>
     <label>Mobile number<input required value={data.phone} onChange={(e) => change('phone', e.target.value)} placeholder="Mobile number" autoComplete="tel" /></label>
     {role === 'PARTNER' && <>
      <label>Vehicle type<select value={data.vehicleType} onChange={(e) => change('vehicleType', e.target.value)}><option>Two Wheeler</option><option>Three Wheeler</option><option>Four Wheeler</option><option>Van</option></select></label>
      <label>Vehicle number<input value={data.vehicleNumber} onChange={(e) => change('vehicleNumber', e.target.value)} placeholder="TN XX XX 0000" /></label>
      <label>Service area<input value={data.serviceArea} onChange={(e) => change('serviceArea', e.target.value)} placeholder="City / service area" /></label>
     </>}
    </>}
    <label>Email address<input required type="email" value={data.email} onChange={(e) => change('email', e.target.value)} placeholder="you@example.com" autoComplete="email" /></label>
    <label>Password<input required minLength="8" type="password" value={data.password} onChange={(e) => change('password', e.target.value)} placeholder="At least 8 characters" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} /></label>
    {error && <div className="notice error">{error}</div>}
    <button className="primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></button>
   </form>
   {role !== 'ADMIN' && <p className="auth-switch">{mode === 'login' ? "Don't have an account?" : 'Already registered?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Register' : 'Sign in'}</button></p>}
  </div>
 </div>;
}

export default function App() {
 const [account, setAccount] = useState(() => getSession());
 const [lang, setLang] = useState('en');

 const onSession = (patch) => setAccount((a) => {
  const next = { ...a, ...patch };
  setSession(next);
  return next;
 });
 const signOut = async () => {
  try { await api('/auth/logout', { method: 'POST' }); } catch { /* signing out locally anyway */ }
  clearSession();
  setAccount(null);
 };

 return <>
  {account
   ? <MainApp key={account.id} account={account} lang={lang} setLang={setLang} onSession={onSession} onSignOut={signOut} />
   : <AuthScreen onSignedIn={setAccount} />}
  <WelcomeVoice lang={lang} />
 </>;
}
