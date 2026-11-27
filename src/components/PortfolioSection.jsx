import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Award, BadgeCheck, Code2, Cpu, Eye, X } from 'lucide-react';
import BorderGlowCard from './BorderGlowCard';
import { AWARDS, CERTIFICATES, PROJECTS, SKILL_GROUPS } from '../data/portfolioData';

gsap.registerPlugin(ScrollTrigger);

const TABS = [
  { id: 'projects', label: 'Projects', icon: Code2 },
  { id: 'certificates', label: 'Certificates', icon: BadgeCheck },
  { id: 'awards', label: 'Achievements', icon: Award },
  { id: 'skills', label: 'Tech Stack', icon: Cpu },
];

export default function PortfolioSection({ onOpenProject }) {
  const sectionRef = useRef(null);
  const prevTabRef = useRef(null);
  const [activeTab, setActiveTab] = useState('projects');
  const [viewerItem, setViewerItem] = useState(null);

  useEffect(() => {
    const prev = prevTabRef.current;
    prevTabRef.current = activeTab;
    if (!prev || prev === activeTab) return;

    const root = sectionRef.current;
    const view = root?.querySelector(`.portfolio-${activeTab}-view`);
    const selector =
      activeTab === 'projects'
        ? '.portfolio-project-card'
        : activeTab === 'skills'
        ? '.portfolio-skill-card'
        : '.portfolio-cert-card';
    const cards = view?.querySelectorAll(selector);
    if (!cards?.length) return;

    const desktop = !window.matchMedia('(max-width: 767px)').matches;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 28, scale: 0.94, ...(desktop ? { filter: 'blur(5px)' } : {}) },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          ...(desktop ? { filter: 'blur(0px)' } : {}),
          duration: 0.52,
          stagger: { each: 0.065, from: 'start' },
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility,filter',
        }
      );
      const tabBtn = root.querySelector('.portfolio-tab-btn.is-active');
      if (tabBtn) {
        gsap.fromTo(tabBtn, { scale: 0.95 }, { scale: 1, duration: 0.35, ease: 'back.out(2)' });
      }
    }, root);

    return () => ctx.revert();
  }, [activeTab]);

  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [activeTab]);

  useEffect(() => {
    if (!viewerItem) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setViewerItem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [viewerItem]);

  return (
    <section
      ref={sectionRef}
      className="portfolio-root-section"
      id="Portofolio"
      aria-labelledby="portfolio-section-heading"
    >
      <div className="portfolio-container-inner">
        <h2 className="section-display-title" id="portfolio-section-heading">
          Portfolio
        </h2>

        <div className="portfolio-tab-bar">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`portfolio-tab-btn ${activeTab === id ? 'is-active' : ''}`}
            >
              <Icon size={22} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'projects' && (
          <div className="portfolio-projects-view">
            <div className="portfolio-cards-grid">
              {PROJECTS.map((project) => (
                <BorderGlowCard
                  key={project.id}
                  as="article"
                  className="portfolio-project-card"
                  edgeSensitivity={15}
                  glowColor="215 90 70"
                  backgroundColor="#0d1424"
                  borderRadius={16}
                  glowRadius={26}
                  glowIntensity={1.5}
                  colors={['#2c67ed', '#38bdf8', '#818cf8']}
                >
                  <div className="portfolio-project-card-content">
                    <div
                      className="portfolio-card-thumbnail"
                      style={{ background: project.image ? '#000' : project.gradient }}
                    >
                      {project.image && (
                        <img
                          className="portfolio-card-thumbnail-image"
                          src={project.image}
                          alt={`Thumbnail ${project.title}`}
                          loading="lazy"
                        />
                      )}
                    </div>
                    <div className="portfolio-card-body">
                      <h3 className="portfolio-card-title">{project.title}</h3>
                      <p className="portfolio-card-desc">{project.description}</p>
                      <button
                        type="button"
                        className="portfolio-details-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenProject(project.id);
                        }}
                      >
                        <span>Details</span>
                        <ArrowRight size={20} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </BorderGlowCard>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="portfolio-skills-view">
            <div className="portfolio-skills-grid">
              {SKILL_GROUPS.flatMap((g) => g.skills).map((skill) => (
                <BorderGlowCard
                  key={skill.name}
                  as="article"
                  className="portfolio-skill-card"
                  edgeSensitivity={0}
                  glowColor="40 80 80"
                  backgroundColor="#0e1625"
                  borderRadius={20}
                  glowRadius={28}
                  glowIntensity={2.2}
                  coneSpread={23}
                  colors={['#c084fc', '#f472b6', '#38bdf8']}
                >
                  <div className="portfolio-skill-card-content">
                    <div className="portfolio-skill-mark">
                      <img
                        className={`portfolio-skill-logo ${skill.logoClass || ''}`}
                        src={skill.icon}
                        alt=""
                        loading="lazy"
                      />
                    </div>
                    <h3 className="portfolio-skill-name">{skill.name}</h3>
                  </div>
                </BorderGlowCard>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'certificates' && (
          <div className="portfolio-certificates-view">
            <div className="portfolio-certificates-grid">
              {CERTIFICATES.map((cert) => (
                <article
                  key={cert.id}
                  className="portfolio-cert-card"
                  role="button"
                  tabIndex={0}
                  aria-label={`Lihat sertifikat ${cert.title}`}
                  onClick={() => setViewerItem(cert)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setViewerItem(cert);
                    }
                  }}
                >
                  <div className="portfolio-cert-preview">
                    <img
                      className="portfolio-cert-preview-image"
                      src={cert.image}
                      alt={`Preview ${cert.title}`}
                      loading="lazy"
                    />
                    <span className="portfolio-cert-preview-overlay">
                      Lihat sertifikat
                      <Eye size={18} aria-hidden="true" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'awards' && (
          <div className="portfolio-awards-view">
            <div className="portfolio-certificates-grid">
              {AWARDS.map((award) => (
                <article
                  key={award.id}
                  className="portfolio-cert-card"
                  role="button"
                  tabIndex={0}
                  aria-label={`Lihat piagam ${award.title}`}
                  onClick={() => setViewerItem(award)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setViewerItem(award);
                    }
                  }}
                >
                  <div className="portfolio-cert-preview">
                    <img
                      className="portfolio-cert-preview-image"
                      src={award.image}
                      alt={`Piagam ${award.title}`}
                      loading="lazy"
                    />
                    <span className="portfolio-cert-preview-overlay">
                      Lihat piagam
                      <Eye size={18} aria-hidden="true" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {viewerItem &&
        createPortal(
          <div className="portfolio-cert-viewer-backdrop" onClick={() => setViewerItem(null)}>
            <button
              type="button"
              className="portfolio-cert-viewer-close"
              onClick={() => setViewerItem(null)}
              aria-label="Tutup sertifikat"
            >
              <X size={30} />
            </button>
            <div
              className="portfolio-cert-viewer"
              role="dialog"
              aria-modal="true"
              aria-label={viewerItem.title}
              onClick={(e) => e.stopPropagation()}
            >
              <img
                className="portfolio-cert-viewer-image"
                src={viewerItem.image}
                alt={viewerItem.title}
              />
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
