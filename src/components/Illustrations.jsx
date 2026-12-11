import { useState } from 'react';

/**
 * A photo with fallbacks. Tries each source in order (local file first, then online image). If none load,
 * the drawn illustration passed as children is shown so the layout never has an empty box.
 */
export function PhotoCard({ sources = [], alt, label, children }) {
 const [index, setIndex] = useState(0);
 const usable = sources.filter(Boolean);
 const current = usable[index];
 return (
  <figure className="photo-card">
   {current ? <img src={current} alt={alt} loading="lazy" onError={() => setIndex(index + 1)} /> : children}
   <figcaption>{label}</figcaption>
  </figure>
 );
}

export function DeliveryVan() {
 return (
  <svg viewBox="0 0 320 200" role="img" aria-label="Delivery van illustration" className="illus">
   <rect x="20" y="40" width="190" height="105" rx="10" fill="#f2e8f5" stroke="#51245f" strokeWidth="3" />
   <path d="M210 70h55l35 40v35h-90z" fill="#75458f" />
   <path d="M222 80h30l22 30h-52z" fill="#dce8f6" />
   <rect x="58" y="62" width="110" height="18" rx="4" fill="#75458f" opacity=".85" />
   <text x="62" y="76" fill="#fff" fontSize="12" fontWeight="800" letterSpacing="2">JENX</text>
   <rect x="58" y="92" width="62" height="34" rx="4" fill="#ffffff" stroke="#c9b3d4" />
   <rect x="128" y="92" width="32" height="34" rx="4" fill="#ffffff" stroke="#c9b3d4" />
   <circle cx="80" cy="162" r="22" fill="#291d35" /><circle cx="80" cy="162" r="8" fill="#c9b3d4" />
   <circle cx="250" cy="162" r="22" fill="#291d35" /><circle cx="250" cy="162" r="8" fill="#c9b3d4" />
  </svg>
 );
}

export function DeliveryBike() {
 return (
  <svg viewBox="0 0 320 200" role="img" aria-label="Delivery bike illustration" className="illus">
   <circle cx="80" cy="140" r="36" fill="none" stroke="#291d35" strokeWidth="8" />
   <circle cx="240" cy="140" r="36" fill="none" stroke="#291d35" strokeWidth="8" />
   <path d="M80 140 130 80 190 80 240 140M130 80 150 140 80 140M190 80 175 55h22" fill="none" stroke="#75458f" strokeWidth="7" strokeLinejoin="round" />
   <rect x="34" y="34" width="72" height="52" rx="6" fill="#75458f" />
   <text x="42" y="66" fill="#fff" fontSize="13" fontWeight="800">PARCEL</text>
   <circle cx="210" cy="115" r="9" fill="#291d35" />
  </svg>
 );
}

export function ParcelIllus() {
 return (
  <svg viewBox="0 0 320 200" role="img" aria-label="Parcel illustration" className="illus">
   <path d="M60 80 160 50 260 80 260 150 160 180 60 150z" fill="#c9b3d4" />
   <path d="M60 80 160 110 260 80" fill="none" stroke="#51245f" strokeWidth="3" />
   <path d="M160 110v70" stroke="#51245f" strokeWidth="3" />
   <path d="M60 80 160 50 260 80 160 110z" fill="#f2e8f5" stroke="#51245f" strokeWidth="2" />
   <rect x="135" y="62" width="50" height="20" fill="#75458f" opacity=".9" />
   <text x="140" y="77" fill="#fff" fontSize="11" fontWeight="800">FRAGILE</text>
  </svg>
 );
}

export function DeliveryPerson() {
 return (
  <svg viewBox="0 0 200 240" role="img" aria-label="Delivery partner illustration" className="illus">
   <circle cx="100" cy="50" r="26" fill="#e7c3a8" />
   <path d="M74 44a26 26 0 0 1 52 0z" fill="#51245f" />
   <rect x="74" y="42" width="52" height="8" rx="3" fill="#75458f" />
   <path d="M66 82h68l12 90H54z" fill="#75458f" />
   <rect x="82" y="92" width="36" height="20" rx="3" fill="#fff" opacity=".9" />
   <path d="M70 90 40 140M130 90l26 40" stroke="#75458f" strokeWidth="18" strokeLinecap="round" />
   <path d="M76 172 68 236M124 172l8 64" stroke="#291d35" strokeWidth="18" strokeLinecap="round" />
   <rect x="22" y="128" width="42" height="36" rx="4" fill="#c9b3d4" stroke="#51245f" strokeWidth="2" />
  </svg>
 );
}

/** Image that tries each source in turn and renders nothing if all of them fail. */
export function RetryImg({ sources = [], alt, className }) {
 const [index, setIndex] = useState(0);
 const list = sources.filter(Boolean);
 if (!list[index]) return null;
 return <img className={className} src={list[index]} alt={alt} loading="lazy" onError={() => setIndex(index + 1)} />;
}
