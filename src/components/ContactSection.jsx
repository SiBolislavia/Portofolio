import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Mail,
  MessageSquare,
  Send,
  User,
} from 'lucide-react';
import { GithubIcon, InstagramIcon, TiktokIcon } from './SocialIcons';

const STORAGE_KEY = 'delwinro-portfolio-comments';

function loadComments() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function timeAgo(iso) {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return 'Baru saja';
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return 'Baru saja';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  return `${Math.floor(hr / 24)} hari lalu`;
}

function resizeAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        if (!ctx) return reject(new Error('Canvas unavailable'));
        canvas.width = 128;
        canvas.height = 128;
        ctx.drawImage(
          img,
          (img.naturalWidth - side) / 2,
          (img.naturalHeight - side) / 2,
          side,
          side,
          0,
          0,
          128,
          128
        );
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const SOCIALS = [
  {
    name: 'Instagram',
    label: 'Instagram',
    sub: '@delwinropurba',
    url: 'https://instagram.com/',
    Icon: InstagramIcon,
  },
  {
    name: 'TikTok',
    label: 'TikTok',
    sub: '@delwinropurba',
    url: 'https://tiktok.com/',
    Icon: TiktokIcon,
  },
  {
    name: 'GitHub',
    label: 'GitHub',
    sub: '@delwinropurba',
    url: 'https://github.com/',
    Icon: GithubIcon,
  },
];

export default function ContactSection() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const [comments, setComments] = useState(() => loadComments());
  const [cForm, setCForm] = useState({ name: '', message: '', photo: '', photoName: '' });
  const [cError, setCError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
    } catch {}
  }, [comments]);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSent(true);
      setForm({ name: '', email: '', message: '' });
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#2c67ed', '#38bdf8', '#818cf8', '#00f0ff'],
        });
      } catch {}
      setTimeout(() => setSent(false), 5000);
    }, 500);
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCError('Pilih file gambar yang valid.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCError('Ukuran foto maksimal 5 MB.');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await resizeAvatar(file);
      setCForm((prev) => ({ ...prev, photo: dataUrl, photoName: file.name }));
      setCError('');
    } catch {
      setCError('Foto tidak dapat dibaca. Coba pilih gambar lain.');
    }
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    const name = cForm.name.trim();
    const message = cForm.message.trim();
    if (!name || !message) return;
    const item = {
      id: Date.now(),
      name,
      message,
      photo: cForm.photo || '',
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [item, ...prev]);
    setCForm({ name: '', message: '', photo: '', photoName: '' });
    setCError('');
  };

  return (
    <section
      className="contact-root-section"
      id="Contact"
      aria-labelledby="contact-section-heading"
    >
      <div className="contact-container-inner">
        <h2 className="section-display-title" id="contact-section-heading">
          Hubungi saya
        </h2>

        <div className="contact-main-grid contact-layout">
          <div className="contact-panel contact-message-panel">
            <h2 className="contact-section-title">Hubungi</h2>
            <p className="contact-panel-intro">
              Ada yang mau didiskusikan? Langsung kirim pesan aja ya...
            </p>
            <form onSubmit={handleContactSubmit} className="contact-actual-form">
              <div className="contact-form-field">
                <label htmlFor="user-name">Nama</label>
                <div className="contact-input-wrap">
                  <User size={17} aria-hidden="true" />
                  <input
                    id="user-name"
                    name="name"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Nama Anda"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
              </div>
              <div className="contact-form-field">
                <label htmlFor="user-email">Email</label>
                <div className="contact-input-wrap">
                  <Mail size={17} aria-hidden="true" />
                  <input
                    id="user-email"
                    name="email"
                    type="email"
                    required
                    maxLength={320}
                    placeholder="Email Anda"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="contact-form-field">
                <label htmlFor="user-msg">Pesan</label>
                <div className="contact-input-wrap contact-textarea-wrap">
                  <MessageSquare size={17} aria-hidden="true" />
                  <textarea
                    id="user-msg"
                    name="message"
                    rows={4}
                    required
                    maxLength={5000}
                    placeholder="Pesan Anda"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" disabled={sending} className="contact-submit-btn">
                <Send size={16} aria-hidden="true" />
                <span>{sending ? 'Mengirim...' : 'Kirim Pesan'}</span>
              </button>
              {sent && (
                <div className="contact-success-toast" role="status">
                  <CheckCircle2 size={18} />
                  <span>Pesan berhasil dikirim. Terima kasih!</span>
                </div>
              )}
            </form>

            <div className="contact-find-me">
              <h3>FIND ME</h3>
              <div className="contact-social-grid">
                {SOCIALS.map(({ name, label, sub, url, Icon }) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`contact-social-card contact-social-card--${name.toLowerCase()}`}
                  >
                    <span className="contact-social-icon-box">
                      <Icon size={28} />
                    </span>
                    <span className="contact-social-text">
                      <span className="contact-social-label">{label}</span>
                      <span className="contact-social-sub">{sub}</span>
                    </span>
                    <ExternalLink size={16} className="contact-social-arrow" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="contact-comments-panel">
            <div className="contact-comments-header">
              <span className="contact-comments-icon">
                <MessageSquare size={19} />
              </span>
              <h2>
                Komentar <span>({comments.length.toLocaleString('id-ID')})</span>
              </h2>
            </div>

            <form onSubmit={handleCommentSubmit} className="contact-comment-form">
              <div className="contact-form-field">
                <label htmlFor="comment-name">Nama</label>
                <input
                  id="comment-name"
                  type="text"
                  required
                  maxLength={50}
                  placeholder="Masukkan nama kamu"
                  value={cForm.name}
                  onChange={(e) => setCForm({ ...cForm, name: e.target.value })}
                />
              </div>
              <div className="contact-form-field">
                <label htmlFor="comment-message">Komentar</label>
                <textarea
                  id="comment-message"
                  required
                  maxLength={500}
                  rows={4}
                  placeholder="Tulis komentar kamu di sini..."
                  value={cForm.message}
                  onChange={(e) => setCForm({ ...cForm, message: e.target.value })}
                />
              </div>
              <div className="contact-form-field">
                <label htmlFor="comment-photo">Foto Profil (opsional)</label>
                <label className="contact-photo-picker" htmlFor="comment-photo">
                  <ImagePlus size={17} aria-hidden="true" />
                  <span>{cForm.photoName || 'Pilih Foto Profil'}</span>
                </label>
                <input
                  className="contact-photo-input"
                  id="comment-photo"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                />
                <span className="contact-photo-hint">Ukuran file maksimal 5 MB</span>
              </div>
              {cError && (
                <p className="contact-comment-error" role="alert">
                  {cError}
                </p>
              )}
              <button type="submit" className="contact-submit-btn">
                <Send size={15} aria-hidden="true" />
                <span>Kirim Komentar</span>
              </button>
            </form>

            <div className="contact-comments-list" aria-live="polite">
              {comments.length ? (
                comments.map((item) => (
                  <article key={item.id} className="contact-comment-item">
                    {item.photo ? (
                      <img className="contact-comment-avatar" src={item.photo} alt="" />
                    ) : (
                      <span className="contact-comment-avatar contact-comment-avatar-fallback">
                        <User size={17} aria-hidden="true" />
                      </span>
                    )}
                    <div className="contact-comment-content">
                      <div className="contact-comment-meta">
                        <strong>{item.name}</strong>
                        <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
                      </div>
                      <p>{item.message}</p>
                    </div>
                  </article>
                ))
              ) : (
                <p className="contact-comments-empty">
                  Belum ada komentar. Jadilah yang pertama!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
