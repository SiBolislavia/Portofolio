import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import { GithubIcon, InstagramIcon, TiktokIcon } from './SocialIcons';

const Lanyard = lazy(() => import('./Lanyard'));

const ROLES = [
  'Mahasiswa Informatika',
  'React & Laravel Enthusiast',
  'Junior Developer',
];

function HeroLanyard({ introFinished }) {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <section
      className={`lanyard-card-container${isMobile ? ' is-mobile' : ''}`}
      aria-label="Interactive 3D Lanyard"
    >
      <div className="lanyard-viewport">
        {introFinished && (
          <Suspense fallback={null}>
            <Lanyard
              frontImage="/assets/frontCard.png"
              backImage="/assets/backCard.png"
              strapImage="/assets/band.png"
              cardColor="#04010e"
              imagePadding={0.035}
              strapColor="#111827"
              finish="glossy"
              anchor={isMobile ? 'center' : 'right'}
              orientation="portrait"
              size={0.62}
              cornerRadius={0.25}
              strapLength={0.59}
              strapWidth={0.62}
              gravity={1.2}
              damping={0.35}
              elasticity={0.7}
              breeze={0.1}
              interactive={true}
              autoFlip={true}
              metal="silver"
              intro={introFinished}
            />
          </Suspense>
        )}
      </div>
    </section>
  );
}

export default function HeroSection({ lanyardIntroStarted }) {
  const sectionRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(true);
  const [roleIdx, setRoleIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const step = useCallback(() => {
    const phrase = ROLES[roleIdx];
    if (typing) {
      if (charIdx < phrase.length) {
        setText((prev) => prev + phrase[charIdx]);
        setCharIdx((c) => c + 1);
      }
    } else if (charIdx > 0) {
      setText((prev) => prev.slice(0, -1));
      setCharIdx((c) => c - 1);
    } else {
      setRoleIdx((i) => (i + 1) % ROLES.length);
      setTyping(true);
    }
  }, [charIdx, typing, roleIdx]);

  useEffect(() => {
    if (!visible) return;
    const phrase = ROLES[roleIdx];
    const pause = typing && charIdx >= phrase.length;
    const timer = setTimeout(() => {
      if (pause) setTyping(false);
      else step();
    }, pause ? 2000 : typing ? 90 : 45);
    return () => clearTimeout(timer);
  }, [charIdx, step, visible, typing, roleIdx]);

  return (
    <section ref={sectionRef} className="hero-root-section" id="Home">
      <HeroLanyard introFinished={lanyardIntroStarted} />
      <div className="hero-container-inner">
        <div className="hero-text-col">
          <div className="hero-heading-group">
            <h1 className="hero-h1-gradient">Welcome to</h1>
            <h1 className="hero-h1-white">My Portfolio</h1>
          </div>
          <div className="hero-typewriter-row">
            <span className="hero-typewriter-text">{text}</span>
            <span className="hero-typewriter-cursor" />
          </div>
          <p className="hero-description-copy">
            Berawal dari rasa penasaran, sekarang jadi passion. Aku suka bereksperimen dengan kode,
            mengeksplorasi teknologi baru, dan mengubah ide menjadi sesuatu yang nyata. Dari tampilan
            web yang menarik sampai interaksi 3D yang seru, aku selalu berusaha bikin sesuatu yang
            bukan cuma keren dilihat, tapi juga nyaman digunakan.
          </p>
          <div className="hero-action-row">
            <a href="#Portofolio" className="hero-btn-primary">
              <span>Lihat Projek</span>
              <ArrowRight size={16} />
            </a>
            <a href="#Contact" className="hero-btn-secondary">
              <span>Hubungi Saya</span>
              <Send size={15} />
            </a>
          </div>
          <div className="hero-find-me-wrap">
            <span className="hero-find-me-label">Find me</span>
            <div className="hero-social-buttons">
              {[
                { icon: GithubIcon, link: 'https://github.com/', label: 'GitHub' },
                { icon: InstagramIcon, link: 'https://instagram.com/', label: 'Instagram' },
                { icon: TiktokIcon, link: 'https://tiktok.com/', label: 'TikTok' },
              ].map(({ icon: Icon, link, label }) => (
                <a
                  key={label}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-social-icon-btn"
                  aria-label={label}
                  title={label}
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
