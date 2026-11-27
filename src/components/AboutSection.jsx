import { Code2, ExternalLink, MessageCircle } from 'lucide-react';

export default function AboutSection() {
  return (
    <section
      className="about-root-section"
      id="About"
      aria-labelledby="about-section-heading"
    >
      <h2 className="section-display-title" id="about-section-heading">
        About Me
      </h2>
      <div className="about-container-inner">
        <div className="about-intro">
          <h2 className="about-title" id="about-title">
            <span className="about-title-greeting">Hi, I&apos;m</span>
            <span>
              Delwinro
              <br />
              Purba
            </span>
          </h2>
          <a href="#Contact" className="about-action about-action-primary">
            <MessageCircle size={17} />
            <span>Hubungi Saya</span>
          </a>
        </div>

        <div className="about-portrait-stage" aria-label="Portrait Delwinro Purba">
          <div className="about-portrait-glow" />
          <div className="about-portrait">
            <img
              className="about-person-image"
              src="/assets/profile.png"
              alt="Delwinro Purba"
              loading="lazy"
            />
          </div>
          <span className="about-portrait-orbit about-portrait-orbit-one" />
          <span className="about-portrait-orbit about-portrait-orbit-two" />
          <span className="about-portrait-spark" />
        </div>

        <div className="about-bio">
          <p>
            Saya adalah <strong>Mahasiswa Informatika</strong> dan{' '}
            <strong>Junior Developer</strong> yang berfokus pada pengembangan teknologi yang
            fungsional sekaligus menarik. Saya senang memadukan kode, desain, dan pengalaman 3D
            untuk membangun produk digital yang berkesan.
          </p>
          <p>
            Dengan React, Three.js, dan teknologi web modern, saya mengubah ide menjadi pengalaman
            digital yang intuitif, responsif, dan berdampak.
          </p>
          <a href="#Portofolio" className="about-action about-action-secondary">
            <Code2 size={17} />
            <span>Lihat Projek</span>
            <ExternalLink size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
