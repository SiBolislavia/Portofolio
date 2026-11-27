import { Award, BadgeCheck, Briefcase, Code2, GraduationCap } from 'lucide-react';
import BorderGlowCard from './BorderGlowCard';

const STATS = [
  { label: 'Projects', detail: 'Karya yang dibuat', value: '3', Icon: Code2 },
  { label: 'Certificates', detail: 'Skill yang divalidasi', value: '3', Icon: BadgeCheck },
  { label: 'Awards', detail: 'Pencapaian diraih', value: '1', Icon: Award },
];

export default function ExperienceSection() {
  return (
    <section className="experience-section" aria-labelledby="experience-section-heading">
      <div className="experience-container">
        <div className="experience-columns">
          <div className="experience-group">
            <h2>Education</h2>
            <article className="experience-card">
              <div className="experience-logo experience-logo-badge">
                <GraduationCap size={30} color="#60a5fa" />
              </div>
              <div className="experience-card-copy">
                <h3>Program Studi Informatika</h3>
                <p>S1 Informatika / Ilmu Komputer</p>
                <span className="experience-date">Sekarang</span>
              </div>
            </article>
            <article className="experience-card">
              <div className="experience-logo experience-logo-badge">
                <Code2 size={28} color="#38bdf8" />
              </div>
              <div className="experience-card-copy">
                <h3>Sekolah Menengah Atas</h3>
                <p>Pendidikan Menengah</p>
                <span className="experience-date">Lulus</span>
              </div>
            </article>
          </div>

          <div className="experience-group">
            <h2>Experience</h2>
            <article className="experience-card">
              <div className="experience-logo experience-logo-badge">
                <Briefcase size={28} color="#818cf8" />
              </div>
              <div className="experience-card-copy">
                <h3>Creative Web Developer</h3>
                <p>Freelance &amp; Proyek Akademik Informatika</p>
                <span className="experience-date">2024 – Sekarang</span>
              </div>
            </article>
          </div>
        </div>

        <div className="experience-stats" aria-label="Portfolio statistics">
          {STATS.map(({ label, detail, value, Icon }) => (
            <BorderGlowCard
              key={label}
              as="article"
              className="experience-stat-card"
              edgeSensitivity={15}
              glowColor="215 90 70"
              backgroundColor="#0d1424"
              borderRadius={20}
              glowRadius={26}
              glowIntensity={1.6}
              colors={['#2c67ed', '#38bdf8', '#818cf8']}
            >
              <div className="experience-stat-top">
                <span className="experience-stat-icon">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <strong>{value}</strong>
              </div>
              <h3>{label}</h3>
              <p>{detail}</p>
            </BorderGlowCard>
          ))}
        </div>
      </div>
    </section>
  );
}
