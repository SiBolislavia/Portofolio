import { useCallback, useRef } from 'react';

const POSITIONS = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'];
const VARS = [
  '--gradient-one',
  '--gradient-two',
  '--gradient-three',
  '--gradient-four',
  '--gradient-five',
  '--gradient-six',
  '--gradient-seven',
];
const COLOR_IDX = [0, 1, 2, 0, 1, 2, 1];

function parseHsl(str) {
  const m = str.match(/([\d.]+)\s+([\d.]+)%?\s+([\d.]+)%?/);
  return m
    ? { h: parseFloat(m[1]), s: parseFloat(m[2]), l: parseFloat(m[3]) }
    : { h: 40, s: 80, l: 80 };
}

function buildGlowVars(glowColor, intensity) {
  const { h, s, l } = parseHsl(glowColor);
  const alphas = [100, 60, 50, 40, 30, 20, 10];
  const suffixes = ['', '-60', '-50', '-40', '-30', '-20', '-10'];
  return Object.fromEntries(
    alphas.map((a, i) => [`--glow-color${suffixes[i]}`, `hsl(${h}deg ${s}% ${l}% / ${Math.min(a * intensity, 100)}%)`])
  );
}

function buildGradientVars(colors) {
  const cols = colors.length ? colors : ['#c084fc'];
  const out = Object.fromEntries(
    VARS.map((v, i) => {
      const c = cols[Math.min(COLOR_IDX[i], cols.length - 1)];
      return [v, `radial-gradient(at ${POSITIONS[i]}, ${c} 0px, transparent 50%)`];
    })
  );
  out['--gradient-base'] = `linear-gradient(${cols[0]} 0 100%)`;
  return out;
}

export default function BorderGlowCard({
  as: Tag = 'div',
  children,
  className = '',
  style,
  edgeSensitivity = 30,
  glowColor = '40 80 80',
  backgroundColor = '#0e1625',
  borderRadius = 20,
  glowRadius = 28,
  glowIntensity = 2.2,
  coneSpread = 23,
  colors = ['#c084fc', '#f472b6', '#38bdf8'],
  fillOpacity = 0.5,
  ...rest
}) {
  const ref = useRef(null);

  const handleMove = useCallback((e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const kx = dx === 0 ? Infinity : cx / Math.abs(dx);
    const ky = dy === 0 ? Infinity : cy / Math.abs(dy);
    const prox = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
    const angle = dx === 0 && dy === 0 ? 0 : ((180 / Math.PI) * Math.atan2(dy, dx) + 450) % 360;
    el.style.setProperty('--edge-proximity', `${(prox * 100).toFixed(3)}`);
    el.style.setProperty('--cursor-angle', `${angle.toFixed(3)}deg`);
  }, []);

  return (
    <Tag
      ref={ref}
      onPointerMove={handleMove}
      className={`border-glow-card${className ? ` ${className}` : ''}`}
      style={{
        '--card-bg': backgroundColor,
        '--edge-sensitivity': Math.min(Math.max(edgeSensitivity, 0), 79),
        '--border-radius': `${borderRadius}px`,
        '--glow-padding': `${glowRadius}px`,
        '--cone-spread': Math.min(Math.max(coneSpread, 0), 100),
        '--fill-opacity': Math.min(Math.max(fillOpacity, 0), 1),
        ...buildGlowVars(glowColor, Math.max(0, glowIntensity)),
        ...buildGradientVars(colors),
        ...style,
      }}
      {...rest}
    >
      <span className="edge-light" aria-hidden="true" />
      <div className="border-glow-inner">{children}</div>
    </Tag>
  );
}
