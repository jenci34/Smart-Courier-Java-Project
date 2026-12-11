import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';

const MUTE_KEY = 'jenxWelcomeMuted';
export const WELCOME = {
 en: 'Welcome to JENX smart courier. Choose Book a courier to create a shipment, or Track parcel to check a delivery.',
 ta: 'JENX கூரியர் சேவைக்கு வரவேற்கிறோம். கூரியர் பதிவு செய்ய அல்லது பார்சலை கண்காணிக்க தேர்வு செய்யவும்.',
};

/**
 * Welcome voice message. Browsers block speech until the visitor interacts with the page, so the message
 * tries once on open and, if it is blocked, shows a "Play" button instead. Mute choice is remembered for this tab.
 */
export default function WelcomeVoice({ lang }) {
 const [muted, setMuted] = useState(() => sessionStorage.getItem(MUTE_KEY) === '1');
 const [blocked, setBlocked] = useState(false);
 const [speaking, setSpeaking] = useState(false);
 const started = useRef(false);

 const speak = () => {
  if (!('speechSynthesis' in window)) { setBlocked(true); return; }
  const u = new SpeechSynthesisUtterance(WELCOME[lang] || WELCOME.en);
  u.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
  u.onstart = () => { started.current = true; setBlocked(false); setSpeaking(true); };
  u.onend = () => setSpeaking(false);
  u.onerror = () => { setSpeaking(false); };
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
 };

 // Try once when the page opens, unless muted. If the browser does not start it, offer a button.
 useEffect(() => {
  if (muted) return undefined;
  const timer = setTimeout(() => {
   speak();
   setTimeout(() => { if (!started.current) setBlocked(true); }, 1200);
  }, 700);
  return () => { clearTimeout(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 const toggleMute = () => {
  const next = !muted;
  setMuted(next);
  sessionStorage.setItem(MUTE_KEY, next ? '1' : '0');
  if (next && 'speechSynthesis' in window) { speechSynthesis.cancel(); setSpeaking(false); setBlocked(false); }
 };

 return (
  <div className="welcome-voice" role="region" aria-label="Welcome voice message">
   {blocked && !muted && (
    <button type="button" className="welcome-play" onClick={() => { setBlocked(false); speak(); }}>
     <Play size={14} /> Play welcome message
    </button>
   )}
   <button type="button" className={`welcome-mute ${speaking ? 'speaking' : ''}`} onClick={toggleMute} aria-pressed={muted} title={muted ? 'Unmute welcome voice' : 'Mute welcome voice'}>
    {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
    <span>{muted ? 'Voice off' : speaking ? 'Speaking…' : 'Voice on'}</span>
   </button>
  </div>
 );
}
