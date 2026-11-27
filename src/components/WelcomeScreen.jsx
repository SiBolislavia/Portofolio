import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const ASSETS_TO_PRELOAD = [
  '/assets/frontCard.png',
  '/assets/backCard.png',
  '/assets/band.png',
];

function preloadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

export default function WelcomeScreen({ onComplete, onExitAnimationStart }) {
  const [leaving, setLeaving] = useState(false);
  const [percent, setPercent] = useState(0);
  const doneRef = useRef(false);
  const unlockRef = useRef(null);

  useLayoutEffect(() => {
    const { body, documentElement } = document;
    const prev = {
      htmlOverflow: documentElement.style.overflow,
      bodyOverflow: body.style.overflow,
    };
    window.scrollTo(0, 0);
    documentElement.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    const unlock = () => {
      documentElement.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
    };
    unlockRef.current = unlock;
    return () => {
      unlock();
      unlockRef.current = null;
    };
  }, []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    unlockRef.current?.();
    setLeaving(true);
    window.setTimeout(() => onExitAnimationStart?.(), 200);
    window.setTimeout(() => onComplete?.(), 700);
  }, [onComplete, onExitAnimationStart]);

  useEffect(() => {
    let active = true;
    let completed = 0;

    Promise.all(
      ASSETS_TO_PRELOAD.map(async (url) => {
        await preloadImage(url);
        if (!active) return;
        completed += 1;
        setPercent(Math.floor((completed / ASSETS_TO_PRELOAD.length) * 95));
      })
    ).then(() => {
      if (!active) return;
      setPercent(100);
      window.setTimeout(finish, 180);
    });

    return () => {
      active = false;
    };
  }, [finish]);

  return (
    <div className={`welcome-screen-root${leaving ? ' is-leaving' : ''}`}>
      <div className="welcome-loader">
        <span
          className="welcome-loader-number"
          role="status"
          aria-live="polite"
          aria-label={`Memuat aset portfolio ${percent}%`}
        >
          {percent}
          <span>%</span>
        </span>
        <div className="welcome-progress-track" aria-hidden="true">
          <span style={{ transform: `scaleX(${percent / 100})` }} />
        </div>
        <span className="welcome-loader-count">Memuat assets...</span>
      </div>
    </div>
  );
}
