import { ArrowUp, Terminal } from 'lucide-react';
import { useLenis } from '../context/LenisContext';
import { GithubIcon, InstagramIcon, TiktokIcon } from './SocialIcons';

export default function Footer() {
  const lenisRef = useLenis();

  const scrollToTop = () => {
    const lenis = lenisRef?.current;
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="footer-root">
      <div className="footer-container">
        <div className="footer-top-row">
          <div className="footer-brand-wrap">
            <div className="footer-logo">
              <Terminal size={18} color="#60a5fa" />
              <span className="footer-brand-title">Delwinro.dev</span>
            </div>
            <p className="footer-tagline">
              Membangun pengalaman web modern dengan presisi kode, tipografi tajam, dan dimensi 3D
              interaktif.
            </p>
          </div>

          <div className="footer-nav-col">
            <span className="footer-col-heading">Navigasi</span>
            <div className="footer-links-list">
              <a href="#Home">Beranda</a>
              <a href="#About">Tentang Saya</a>
              <a href="#Portofolio">Portofolio</a>
              <a href="#Contact">Kontak</a>
            </div>
          </div>

          <div className="footer-nav-col">
            <span className="footer-col-heading">Terhubung</span>
            <div className="footer-social-row">
              <a href="https://github.com/" target="_blank" rel="noopener noreferrer" title="GitHub">
                <GithubIcon size={16} />
              </a>
              <a
                href="https://instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                title="Instagram"
              >
                <InstagramIcon size={16} />
              </a>
              <a href="https://tiktok.com/" target="_blank" rel="noopener noreferrer" title="TikTok">
                <TiktokIcon size={16} />
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom-row">
          <p className="footer-copyright">
            &copy; {new Date().getFullYear()} Delwinro Purba. All rights reserved.
          </p>
          <button type="button" onClick={scrollToTop} className="footer-back-to-top">
            <span>Kembali ke Atas</span>
            <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}
