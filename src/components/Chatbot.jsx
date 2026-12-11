import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { api } from '../lib/api';
import { MATERIALS } from '../lib/loadPlanner';

/**
 * Rule-based help assistant. It matches keywords to fixed answers and looks up tracking numbers in the JENX API.
 * It does not use a language model, and the panel says so.
 */
const TOPICS = [
 { id: 'book', words: ['book', 'booking', 'schedule', 'pickup', 'pick up', 'send a parcel', 'ship a parcel'],
  reply: 'To book: open "Book a courier", fill sender and receiver details, choose the material and size of your parcel, check the estimate, then press Confirm booking. Your tracking number appears straight after booking.' },
 { id: 'packing', words: ['pack', 'packing', 'bubble', 'wrap', 'box', 'tape', 'cushion', 'fragile'],
  reply: 'Packing tips: use a sturdy box, wrap items in bubble wrap or paper on all sides, fill empty space so nothing shifts, seal every seam with strong tape, and mark FRAGILE if the contents break easily. For glass, double-box it.' },
 { id: 'material', words: ['material', 'materials', 'glass', 'electronics', 'plastic', 'clothes', 'food', 'document'],
  reply: `Choose the material that matches what is inside: ${MATERIALS.join(', ')}. Glass and electronics are treated as fragile, which adds handling care and a small surcharge.` },
 { id: 'price', words: ['price', 'cost', 'amount', 'fee', 'charge', 'how much'],
  reply: 'The booking amount is rules-based: a base charge, plus weight (volumetric weight is used when the box is large), plus a surcharge for express or fragile parcels. Click "Calculate delivery estimate" on the booking form to see the figure before you confirm.' },
 { id: 'time', words: ['how long', 'days', 'time', 'when', 'estimate', 'eta'],
  reply: 'Standard delivery usually takes 1 to 5 days depending on the route and weight. Express is one day faster where possible. The estimate is a planning guide and can change with weather and traffic.' },
 { id: 'photo', words: ['photo', 'picture', 'image'],
  reply: 'After booking, open "Photo upload", enter your tracking number and choose a clear photo of the parcel (JPG, PNG, WEBP or GIF, up to 5 MB). Only the customer who booked the parcel can upload its photo.' },
 { id: 'cancel', words: ['cancel', 'change address', 'edit booking'],
  reply: 'Please contact JENX operations to cancel or change a booking, because a partner may already be assigned. Keep your tracking number ready.' },
 { id: 'review', words: ['review', 'rating', 'feedback', 'star'],
  reply: 'You can rate a delivered shipment from the Reviews page. Each delivered shipment can have one review, and you can edit your own review later.' },
 { id: 'international', words: ['international', 'abroad', 'overseas', 'customs', 'export', 'foreign'],
  reply: 'International shipments need extra documents and may be subject to customs duties and restrictions. See the International Courier page for supported destinations and steps. Final availability is confirmed by JENX.' },
 { id: 'greet', words: ['hi', 'hello', 'hey', 'vanakkam', 'help'],
  reply: 'Hello! I can help with booking, parcel materials, packing, delivery time, prices, photo upload, reviews, international shipping and tracking. Paste a tracking number (starts with JX) to check a parcel.' },
];

const SUGGESTIONS = ['How do I book?', 'How should I pack glass?', 'How long does delivery take?', 'Track my parcel'];

// Whole-word matching, so "hi" does not match "this" and "time" does not match "sometime".
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function matchTopic(text) {
 const q = text.toLowerCase();
 return TOPICS.find((t) => t.words.some((w) => new RegExp('\\b' + escapeRegex(w) + '\\b').test(q))) || null;
}

async function answer(text) {
 const code = (text.match(/\bJX[A-Z0-9]{4,}\b/i) || [])[0];
 if (code) {
  try {
   const s = await api(`/shipments/${encodeURIComponent(code.toUpperCase())}`);
   return `Parcel ${s.trackingNumber} is ${String(s.status).replaceAll('_', ' ').toLowerCase()}. Route: ${s.senderCity} to ${s.receiverCity}. Estimated delivery: ${s.estimatedDelivery || 'to be confirmed'}.`;
  } catch (e) {
   return e.message;
  }
 }
 if (/track|where.*parcel|parcel.*status|my parcel/i.test(text)) {
  return 'Enter your tracking number (it starts with JX) in the chat, or open "Track parcel" from the menu. I will show the latest status here.';
 }
 const topic = matchTopic(text);
 if (topic) return topic.reply;
 return 'I did not understand that. I can help with booking, materials, packing, delivery time, prices, photo upload, reviews, international shipping and tracking. Try one of the suggestions below.';
}

export default function Chatbot() {
 const [open, setOpen] = useState(false);
 const [input, setInput] = useState('');
 const [busy, setBusy] = useState(false);
 const [messages, setMessages] = useState([
  { from: 'bot', text: 'Hi, I am the JENX help assistant. I can answer common questions and check a tracking number.' },
 ]);
 const endRef = useRef(null);

 useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, open]);

 const send = async (text) => {
  const clean = text.trim();
  if (!clean || busy) return;
  setMessages((m) => [...m, { from: 'user', text: clean }]);
  setInput('');
  setBusy(true);
  const reply = await answer(clean);
  setMessages((m) => [...m, { from: 'bot', text: reply }]);
  setBusy(false);
 };

 return (
  <div className="chatbot">
   {open && (
    <div className="chat-panel" role="dialog" aria-label="JENX help assistant">
     <div className="chat-head">
      <div><b>JENX help assistant</b><small>Rule-based answers · not an AI model</small></div>
      <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="Close chat"><X size={16} /></button>
     </div>
     <div className="chat-body">
      {messages.map((m, i) => <div key={i} className={`chat-msg ${m.from}`}>{m.text}</div>)}
      {busy && <div className="chat-msg bot muted">Checking…</div>}
      <div ref={endRef} />
     </div>
     <div className="chat-suggestions">
      {SUGGESTIONS.map((s) => <button type="button" key={s} onClick={() => send(s)}>{s}</button>)}
     </div>
     <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
      <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about booking, packing or tracking" aria-label="Type your question" />
      <button type="submit" className="primary small" disabled={busy || !input.trim()} aria-label="Send"><Send size={15} /></button>
     </form>
    </div>
   )}
   <button type="button" className="chat-fab" onClick={() => setOpen(!open)} aria-expanded={open}>
    <MessageCircle size={18} /><span>Help</span>
   </button>
  </div>
 );
}
