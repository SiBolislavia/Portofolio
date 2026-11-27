export const PROJECTS = [
  {
    id: 'portfolio-3d',
    title: 'Interactive 3D Portfolio',
    category: 'fullstack',
    categoryLabel: 'Web 3D',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #0369a1 50%, #0284c7 100%)',
    image: '/assets/project1.png',
    description:
      'Website portofolio interaktif dengan simulasi fisika lanyard 3D berbasis Three.js, animasi GSAP, dan desain glassmorphism modern.',
    longDesc:
      'Website portofolio personal yang dibangun menggunakan React, Three.js, GSAP, dan Lenis smooth scroll. Menghadirkan kartu ID lanyard 3D dengan simulasi fisika tali real-time yang dapat ditarik, dilempar, dan dibalik secara interaktif.',
    tags: ['React', 'JavaScript', 'CSS', 'HTML', 'Vite', 'Vercel'],
  },
  {
    id: 'bot-artikel',
    title: 'Bot Generate Artikel',
    category: 'bot',
    categoryLabel: 'Automatisasi',
    image: '/assets/project2.png',
    gradient: 'linear-gradient(135deg, #091e3a 0%, #1e3a8a 50%, #3b82f6 100%)',
    description:
      'Aplikasi dashboard otomatisasi pembuatan artikel berbasis AI untuk menghasilkan, mengelola, dan memantau proses publikasi artikel secara efisien.',
    longDesc:
      'Website otomatisasi pembuatan artikel yang memanfaatkan kecerdasan buatan (AI) untuk membuat artikel secara otomatis berdasarkan kata kunci atau topik yang ditentukan, lengkap dengan optimasi SEO, pengelolaan konten, dan penjadwalan publikasi dalam satu dashboard.',
    tags: ['Python', 'HTML', 'CSS', 'JavaScript', 'Gemini'],
  },
  {
    id: 'manajemen-data',
    title: 'Manajemen Data Mahasiswa',
    category: 'db',
    categoryLabel: 'Database',
    image: '/assets/project3.png',
    gradient: 'linear-gradient(135deg, #091e3a 0%, #1e3a8a 50%, #3b82f6 100%)',
    description:
      'Platform dashboard berbasis website untuk memantau, mencari, dan mengelola data akademik secara terpusat dan real-time.',
    longDesc:
      'Aplikasi Dashboard Manajemen Data berbasis website yang dirancang untuk memantau data akademik secara terpusat. Sistem ini memudahkan pencatatan identitas, pengelolaan data kelas, pencarian informasi, serta pelaporan status secara cepat, terstruktur, dan responsif.',
    tags: ['PHP', 'HTML', 'CSS', 'JavaScript', 'XAMPP', 'MySQL'],
  },
];

export const SKILL_GROUPS = [
  {
    category: 'Frontend Development',
    skills: [
      { name: 'React', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg' },
      { name: 'JavaScript', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg' },
      { name: 'HTML5', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg' },
      { name: 'CSS3', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg' },
      { name: 'Three.js', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/threejs/threejs-original.svg', logoClass: 'is-light' },
    ],
  },
  {
    category: 'Backend & Database',
    skills: [
      { name: 'Python', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg' },
      { name: 'PHP', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/php/php-original.svg' },
      { name: 'MySQL', icon: '/assets/mysql-logo-svgrepo-com-BQqVCOl5.svg' },
      { name: 'Node.js', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg' },
      { name: 'Firebase', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/firebase/firebase-plain.svg' },
      { name: 'XAMPP', icon: '/assets/xampp-svgrepo-com-CyJx88TA.svg' },
    ],
  },
  {
    category: 'Tools & DevOps',
    skills: [
      { name: 'Git', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg' },
      { name: 'GitHub', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/github/github-original.svg', logoClass: 'is-light' },
      { name: 'Vite', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vitejs/vitejs-original.svg' },
      { name: 'VS Code', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vscode/vscode-original.svg' },
    ],
  },
];

export const TECH_ICONS = {
  React: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg',
  JavaScript: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg',
  HTML: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg',
  CSS: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg',
  Python: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg',
  PHP: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/php/php-original.svg',
  MySQL: '/assets/mysql-logo-svgrepo-com-BQqVCOl5.svg',
  XAMPP: '/assets/xampp-svgrepo-com-CyJx88TA.svg',
  Vite: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vitejs/vitejs-original.svg',
  Vercel: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vercel/vercel-original.svg',
  'Android Studio': '/assets/android-studio-icon-7CEbVhV6.svg',
};

export const CERTIFICATES = [
  { id: 'cert-1', title: 'Sertifikat Web Development & Modern JavaScript', image: '/assets/cert1.png' },
  { id: 'cert-2', title: 'Certificate Frontend React & Interactive 3D Web', image: '/assets/cert2.png' },
  { id: 'cert-3', title: 'Sertifikat Database Management & Backend API', image: '/assets/cert3.png' },
];

export const AWARDS = [
  {
    id: 'award-1',
    title: 'Finalis Inovasi Teknologi Informatika',
    event: 'Kompetisi Pengembangan Aplikasi Informatika',
    year: '2025',
    image: '/assets/award1.png',
  },
];
