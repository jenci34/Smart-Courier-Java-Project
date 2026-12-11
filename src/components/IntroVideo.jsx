import { useState } from 'react';
import { PlayCircle } from 'lucide-react';

/** Plays /videos/jenx-intro.mp4. Shows a clear message if the file cannot be loaded. */
export default function IntroVideo({ title = 'JENX in 10 seconds', note = 'Computer-generated animation for this website.' }) {
 const [broken, setBroken] = useState(false);
 return (
  <section className="intro-video">
   <div className="intro-video-head"><span className="section-tag">WATCH</span><h2>{title}</h2></div>
   <div className="video-frame">
    {!broken ? (
     <video controls playsInline preload="metadata" poster="/videos/poster.jpg" onError={() => setBroken(true)} aria-label={title}>
      <source src="/videos/jenx-intro.mp4" type="video/mp4" />
     </video>
    ) : (
     <div className="video-missing"><PlayCircle size={40} /><p>The video file was not found. Check that frontend/public/videos/jenx-intro.mp4 exists, then refresh the page.</p></div>
    )}
   </div>
   <p className="muted video-note">{note}</p>
  </section>
 );
}
