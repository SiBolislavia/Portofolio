export default function GlassSurface({
  children,
  width = 'auto',
  height = 'auto',
  borderRadius = 20,
  backgroundOpacity = 0.08,
  saturation = 1.4,
  className = '',
  style = {},
}) {
  return (
    <div
      className={`glass-surface glass-surface--fallback ${className}`.trim()}
      style={{
        ...style,
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
        borderRadius: `${borderRadius}px`,
        '--glass-frost': backgroundOpacity,
        '--glass-saturation': saturation,
      }}
    >
      <span className="glass-surface__sheen" aria-hidden="true" />
      <span className="glass-surface__rim" aria-hidden="true" />
      <div className="glass-surface__content">{children}</div>
    </div>
  );
}
