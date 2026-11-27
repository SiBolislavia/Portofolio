import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { Menu, Send, Volume2, VolumeX, X } from 'lucide-react';
import GlassSurface from './GlassSurface';
import { useSound } from '../context/SoundContext';
import { useLenis } from '../context/LenisContext';

const NAV_ITEMS = [
  { name: 'Home', href: '#Home' },
  { name: 'About', href: '#About' },
  { name: 'Portfolio', section: 'Portofolio', href: '#Portofolio' },
  { name: 'Contact', href: '#Contact' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('Home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const { soundEnabled, toggleSound } = useSound();
  const lenisRef = useLenis();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      const ids = ['Home', 'About', 'Portofolio', 'Contact'];
      const threshold = window.innerHeight * 0.38;
      let current = ids[0];
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = id;
        }
      });
      setActive(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pill = document.querySelector('.navbar-link-item.is-active .navbar-active-pill');
    if (!pill) return;
    const tween = gsap.fromTo(
      pill,
      { autoAlpha: 0, scale: 0.82 },
      { autoAlpha: 1, scale: 1, duration: 0.55, ease: 'back.out(2)' }
    );
    return () => {
      tween.kill();
      gsap.set(pill, { clearProps: 'all' });
    };
  }, [active]);

  const scrollTo = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      const lenis = lenisRef?.current;
      if (lenis) lenis.scrollTo(target);
      else target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className={`navbar-root ${scrolled ? 'navbar-scrolled' : ''}`}>
      <GlassSurface
        className="navbar-container"
        width="var(--navbar-width)"
        height="auto"
        borderRadius={999}
        backgroundOpacity={scrolled ? 0.12 : 0.08}
      >
        <nav className="navbar-links">
          {NAV_ITEMS.map((item) => {
            const isActive = active === (item.section || item.name);
            return (
              <a
                key={item.name}
                href={item.href}
                onClick={(e) => scrollTo(e, item.href)}
                className={`navbar-link-item ${isActive ? 'is-active' : ''}`}
              >
                <span>{item.name}</span>
                {isActive && <span className="navbar-active-pill" />}
              </a>
            );
          })}
        </nav>

        <span className="navbar-mobile-brand" aria-label="DelwinroDev.">
          DelwinroDev.
        </span>

        <div className="navbar-actions">
          <span className="navbar-actions-divider" aria-hidden="true" />
          <button
            type="button"
            onClick={toggleSound}
            className="navbar-icon-btn"
            title={soundEnabled ? 'Matikan Suara SFX' : 'Nyalakan Suara SFX'}
            aria-label={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
            aria-pressed={soundEnabled}
          >
            {soundEnabled ? <Volume2 size={16} color="#60a5fa" /> : <VolumeX size={16} />}
          </button>
          <button
            type="button"
            className="navbar-mobile-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </GlassSurface>

      <div className={`navbar-mobile-menu ${mobileOpen ? 'is-open' : ''}`}>
        <GlassSurface
          className="navbar-mobile-glass"
          width="100%"
          height="auto"
          borderRadius={20}
          backgroundOpacity={0.08}
        >
          <div className="navbar-mobile-inner">
            {NAV_ITEMS.map((item) => {
              const isActive = active === (item.section || item.name);
              return (
                <a
                  key={item.name}
                  href={item.href}
                  onClick={(e) => scrollTo(e, item.href)}
                  className={`navbar-mobile-link ${isActive ? 'is-active' : ''}`}
                >
                  <span>{item.name}</span>
                  {isActive && <span className="navbar-mobile-indicator" />}
                </a>
              );
            })}
            <div className="navbar-mobile-footer">
              <a
                href="#Contact"
                onClick={(e) => scrollTo(e, '#Contact')}
                className="navbar-mobile-cta"
              >
                <span>Hubungi Saya</span>
                <Send size={14} />
              </a>
            </div>
          </div>
        </GlassSurface>
      </div>
    </header>
  );
}
