import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Loader2,
  ShieldCheck, Zap, FileText, ExternalLink,
  ChevronLeft, ChevronRight
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import Meta from '../components/Meta';
import '../styles/Events.css';

const getReportBlocks = (report = '') => {
  const blocks = [];
  let bullets = [];
  let facts = [];

  const flushBullets = () => {
    if (bullets.length) {
      blocks.push({ type: 'list', items: bullets });
      bullets = [];
    }
  };

  const flushFacts = () => {
    if (facts.length) {
      blocks.push({ type: 'facts', items: facts });
      facts = [];
    }
  };

  report.split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      return;
    }

    const bullet = line.match(/^[-*•]\s+(.+)$/);
    if (bullet) {
      flushFacts();
      bullets.push(bullet[1]);
      return;
    }

    flushBullets();
    const fact = line.match(/^([^:]{2,40}):\s+(.+)$/);
    if (fact) {
      facts.push({ label: fact[1], value: fact[2] });
      return;
    }

    flushFacts();
    if (/^[^:]{1,80}:$/.test(line)) {
      blocks.push({ type: 'heading', text: line.slice(0, -1) });
    } else {
      blocks.push({ type: 'paragraph', text: line });
    }
  });

  flushBullets();
  flushFacts();
  return blocks;
};

const EventDetailPage = () => {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    const fetchEventData = async () => {
      try {
            const { data } = await supabase
          .from('events')
          .select('*')
          .eq('id', id)
          .single();
        
        if (data) setEvent(data);
      } catch (err) {
        console.error("Dossier Access Error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchEventData();
    window.scrollTo(0, 0);
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 text-primary font-black uppercase tracking-[1em]">
       <Loader2 className="animate-spin" size={40} />
       Decrypting Mission Intel...
    </div>
  );

  if (!event) return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-white">
       <h1 className="text-4xl font-black mb-8 italic text-primary">404_INTEL_GHOST</h1>
       <p className="text-white/40 mb-12">This mission log does not exist in the neural network.</p>
       <Link to="/events" className="px-8 py-3 bg-white/5 border border-white/10 rounded-full hover:bg-primary transition-all text-sm font-black uppercase tracking-widest">
         Return to Base
       </Link>
    </div>
  );

  const gallery = Array.isArray(event.gallery)
    ? event.gallery.filter((image) => typeof image === 'string' && image.trim())
    : [];
  const hasRegistrationLink = Boolean(event.external_link?.trim());
  const reportBlocks = getReportBlocks(event.full_description || '');

  const nextSlide = () => setActiveImageIndex((prev) => (prev + 1) % gallery.length);
  const prevSlide = () => setActiveImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length);

  return (
    <div className="event-detail-page bg-background">
      <Meta 
        title={event.title}
        description={event.description.substring(0, 160)}
        image={event.image_url}
        keywords={`${event.title}, IEEE ERU Event, ${event.location}, Engineering Workshop, ERU Mission`}
      />
      {/* 01. NAVIGATION & HEADER */}
      <header className="detail-header-refined">
        <Link to="/events" className="flex items-center gap-3 text-white/30 hover:text-primary transition-all mb-12 group">
           <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center group-hover:border-primary">
              <ArrowLeft size={16} />
           </div>
           <span className="text-[10px] font-black uppercase tracking-widest">Back to Archives</span>
        </Link>
        
        <motion.h1 
          initial={{ opacity: 0, x: -30 }} 
          animate={{ opacity: 1, x: 0 }}
          className="detail-title-new"
        >
          {event.title}
        </motion.h1>

        <div className="detail-meta-bar">
           <div className="meta-item-refined">
              <span>DEPLOYMENT_DATE</span>
              <span>{event.date}</span>
           </div>
           <div className="w-[1px] h-8 bg-white/5 hidden md:block" />
           <div className="meta-item-refined">
              <span>TARGET_LOCATION</span>
              <span>{event.location}</span>
           </div>
           <div className="w-[1px] h-8 bg-white/5 hidden md:block" />
           <div className="meta-item-refined">
              <span>MISSION_ID</span>
              <span className="text-white/40">#{String(event.id).slice(-6).toUpperCase()}</span>
           </div>
        </div>
      </header>

      {/* 02. CINEMATIC STAGE */}
      <section className="detail-visual-stage group">
        <div className="stage-hud-overlay" />
        <img src={event.image_url} alt={event.title} className="detail-main-img" />
        <div className="stage-badge">MISSION_ASSET_01</div>
        
        <div className="absolute top-8 right-8 flex gap-4">
          <div className="p-3 bg-black/40 backdrop-blur-xl border border-white/10 rounded-full text-white/40">
            <ShieldCheck size={20} />
          </div>
        </div>
      </section>

      {/* 03. MISSION INTEL REPORT */}
      <div className="detail-content-wrap">
         {event.category === 'UPCOMING_ANNOUNCEMENT' && (
            <div className="event-registration-panel">
               <div>
                  <p className="text-xs font-black uppercase tracking-widest text-primary">
                     {hasRegistrationLink ? 'Registration is open' : 'Registration link pending'}
                  </p>
                  <p className="mt-2 text-sm text-white/60">
                     {hasRegistrationLink
                       ? 'Use the link to register for this event.'
                       : 'Registration link to be added once finalized.'}
                  </p>
               </div>
               {hasRegistrationLink && (
                  <a
                    href={event.external_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="event-registration-link"
                  >
                    Register now <ExternalLink size={16} />
                  </a>
               )}
            </div>
         )}
         <motion.div 
           initial={{ opacity: 0 }} 
           whileInView={{ opacity: 1 }}
           className="detail-summary-text"
         >
            {event.description}
         </motion.div>

         <motion.article
           initial={{ opacity: 0, y: 20 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true, amount: 0.1 }}
           className="intel-block"
         >
            <div className="mb-8 flex items-center gap-4 border-b border-white/10 pb-6 text-primary sm:mb-10">
               <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <FileText size={20} />
               </div>
               <div>
                  <p className="mb-1 text-[9px] font-black uppercase tracking-[0.3em] text-white/40">
                     Event information
                  </p>
                  <h4 className="text-base font-black uppercase tracking-widest sm:text-lg">
                     Full details
                  </h4>
               </div>
            </div>
            {reportBlocks.length ? (
               <div className="event-report-content">
                  {reportBlocks.map((block, index) => {
                    if (block.type === 'facts') {
                      return (
                        <dl key={index} className="event-report-facts">
                          {block.items.map((item, itemIndex) => (
                            <div key={itemIndex}>
                              <dt>{item.label}</dt>
                              <dd>{item.value}</dd>
                            </div>
                          ))}
                        </dl>
                      );
                    }
                    if (block.type === 'heading') {
                      return <h5 key={index}>{block.text}</h5>;
                    }
                    if (block.type === 'list') {
                      return (
                        <ul key={index}>
                          {block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
                        </ul>
                      );
                    }
                    return <p key={index}>{block.text}</p>;
                  })}
               </div>
            ) : (
               <p className="text-sm leading-relaxed text-white/50">
                  More event details will be shared soon.
               </p>
            )}
         </motion.article>
      </div>

      {gallery.length > 0 && (
      <section className="max-w-7xl mx-auto mb-40 px-6">
         <div className="flex items-center justify-between mb-16">
            <h3 className="text-2xl font-black uppercase tracking-tighter">Mission <span className="text-primary italic">Visuals</span></h3>
            <div className="flex gap-4">
               <button onClick={prevSlide} className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-primary hover:border-primary transition-all text-white"><ChevronLeft size={20}/></button>
               <button onClick={nextSlide} className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-primary hover:border-primary transition-all text-white"><ChevronRight size={20}/></button>
            </div>
         </div>

         <div className="deck-viewer-wrap">
            <div className="deck-stage">
               {gallery.map((img, idx) => {
                  let position = "hidden-state";
                  if (idx === activeImageIndex) position = "active";
                  else if (idx === (activeImageIndex - 1 + gallery.length) % gallery.length) position = "prev";
                  else if (idx === (activeImageIndex + 1) % gallery.length) position = "next";

                  return (
                     <div key={idx} className={`deck-item ${position}`}>
                        <div className="scan-line" />
                        <img src={img} alt={`Slide ${idx}`} className="w-full h-full object-cover" />
                        <div className="absolute bottom-10 left-10 flex items-center gap-4">
                           <div className="w-10 h-[10px] bg-primary border-r-2 border-white/20" />
                           <span className="text-[10px] font-black text-white uppercase tracking-[0.5em]">ASSET_{idx + 1}</span>
                        </div>
                     </div>
                   );
               })}
            </div>

            <div className="deck-hud-nav">
               {gallery.map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`hud-dot ${idx === activeImageIndex ? 'active' : ''}`}
                    onClick={() => setActiveImageIndex(idx)}
                  >
                     <div className="dot-fill" />
                  </div>
               ))}
            </div>
         </div>
      </section>
      )}

      {/* 05. CALL TO ACTION */}
      <section className="max-w-5xl mx-auto text-center py-40">
         <div className="w-16 h-1 bg-primary/20 mx-auto mb-12 rounded-full" />
         <h2 className="text-3xl md:text-5xl font-black text-white uppercase mb-12 tracking-tighter">Ready for the Next <span className="text-primary">Operation?</span></h2>
         <Link to="/join" className="group relative inline-flex items-center gap-4 px-12 py-6 bg-primary text-white font-black uppercase tracking-[0.3em] rounded-full overflow-hidden">
            <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-500" />
            <span className="relative z-10">Apply Now</span>
            <Zap size={20} className="relative z-10" />
         </Link>
      </section>
    </div>
  );
};

export default EventDetailPage;
