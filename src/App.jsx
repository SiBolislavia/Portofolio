import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SoundProvider } from './context/SoundContext';
import { LenisProvider } from './context/LenisContext';
import ParticlesBackground from './components/ParticlesBackground';
import WelcomeScreen from './components/WelcomeScreen';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import AboutSection from './components/AboutSection';
import ExperienceSection from './components/ExperienceSection';
import SpotifySection from './components/SpotifySection';
import PortfolioSection from './components/PortfolioSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import ProjectDetailPage from './components/ProjectDetailPage';
import { PROJECTS } from './data/portfolioData';

gsap.registerPlugin(ScrollTrigger);

function useScrollReveals(containerRef, ready) {
  useEffect(() => {
    const el = containerRef.current;
    if (!ready || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const revealSection = (sectionSel, titleSel, itemsSel) => {
        const sec = el.querySelector(sectionSel);
        if (!sec) return;
        const titles = sec.querySelectorAll(titleSel);
        const items = sec.querySelectorAll(itemsSel);
        const trigger = titles[0] || sec;

        const animate = (targets, offset = 0, stagger = 0.12) => {
          if (!targets.length) return;
          gsap.fromTo(
            targets,
            { autoAlpha: 0, y: 24 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.65,
              stagger,
              ease: 'power3.out',
              scrollTrigger: {
                trigger,
                start: `top bottom-=${120 + offset}`,
                toggleActions: 'play none none reverse',
              },
            }
          );
        };
        animate(titles, 0, 0.08);
        animate(items, 90);
      };

      revealSection('.about-root-section', '.section-display-title', '.about-intro, .about-portrait-stage, .about-bio');
      revealSection('.experience-section', '.experience-group h2', '.experience-card, .experience-stat-card');
      revealSection('.spotify-section', '.spotify-copy h2', '.spotify-card');
      revealSection(
        '.portfolio-root-section',
        '.section-display-title',
        '.portfolio-tab-bar, .portfolio-projects-view, .portfolio-skills-view, .portfolio-certificates-view, .portfolio-awards-view'
      );
      revealSection('.contact-root-section', '.section-display-title', '.contact-panel');

      const commentsPanel = el.querySelector('.contact-comments-panel');
      if (commentsPanel) {
        gsap.fromTo(
          commentsPanel,
          { autoAlpha: 0, y: 24 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: commentsPanel,
              start: 'top bottom-=210',
              toggleActions: 'play none none reverse',
            },
          }
        );
      }
    }, el);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [ready, containerRef]);
}

function HomePage({ onOpenProject }) {
  const containerRef = useRef(null);
  const [introDone, setIntroDone] = useState(
    () => sessionStorage.getItem('portfolio-intro-finished') === 'true'
  );
  const [lanyardStarted, setLanyardStarted] = useState(introDone);

  useScrollReveals(containerRef, introDone);

  return (
    <div ref={containerRef} className="home-page-container">
      <div className="gsap-ambient" aria-hidden="true">
        <span className="gsap-ambient-orb gsap-ambient-orb-one" />
        <span className="gsap-ambient-orb gsap-ambient-orb-two" />
        <span className="gsap-ambient-orb gsap-ambient-orb-three" />
      </div>

      <ParticlesBackground />

      <div className="home-ui-scale">
        {!introDone && (
          <WelcomeScreen
            onComplete={() => {
              sessionStorage.setItem('portfolio-intro-finished', 'true');
              setIntroDone(true);
            }}
            onExitAnimationStart={() => setLanyardStarted(true)}
          />
        )}
        <Navbar />
        <main>
          <HeroSection lanyardIntroStarted={lanyardStarted} />
          <AboutSection />
          <ExperienceSection />
          <SpotifySection />
          <PortfolioSection onOpenProject={onOpenProject} />
          <ContactSection />
        </main>
        <Footer />
      </div>
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState(window.location.pathname);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openProject = (id) => {
    window.history.pushState({ fromPortfolio: true }, '', `/project/${id}`);
    setPathname(window.location.pathname);
    window.scrollTo(0, 0);
  };

  const goBack = () => {
    if (window.history.state?.fromPortfolio) {
      window.history.back();
    } else {
      window.history.pushState({}, '', '/#Portofolio');
      setPathname('/');
      requestAnimationFrame(() => {
        document.getElementById('Portofolio')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  };

  const match = pathname.match(/^\/project\/([^/]+)\/?$/);
  const activeProject = match
    ? PROJECTS.find((p) => p.id === decodeURIComponent(match[1]))
    : null;

  return (
    <SoundProvider>
      {activeProject ? (
        <ProjectDetailPage project={activeProject} onBack={goBack} />
      ) : (
        <LenisProvider>
          <HomePage onOpenProject={openProject} />
        </LenisProvider>
      )}
    </SoundProvider>
  );
}
