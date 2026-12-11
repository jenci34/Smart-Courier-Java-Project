import { useState } from 'react';
import { PlayCircle } from 'lucide-react';

/**
 * A video that plays from /videos/<file>. If the file is not there yet, a clear placeholder shows
 * the exact file name to add, so the page never looks broken.
 */
export default function VideoSlot({ title, file, description, poster }) {
 const [state, setState] = useState('ready'); // ready | missing
 const src = `/videos/${file}`;
 return (
  <div className="video-slot">
   <div className="video-slot-head"><b>{title}</b><small>{file}</small></div>
   <div className="video-frame">
    {state === 'ready' ? (
     <video controls playsInline preload="metadata" poster={poster} onError={() => setState('missing')} aria-label={title}>
      <source src={src} type="video/mp4" />
     </video>
    ) : (
     <div className="video-missing">
      <PlayCircle size={40} />
      <p>Video not added yet. Put <b>{file}</b> in <code>frontend/public/videos/</code> and refresh the page.</p>
     </div>
    )}
   </div>
   {description && <p className="muted video-note">{description}</p>}
  </div>
 );
}
