'use client';

import { useEffect, useRef } from 'react';
import { animate, inView } from 'motion/react';

// Keep server-rendered content visible, including when JavaScript is unavailable.
export default function Reveal({ as: Tag = 'div', children, delay = 0, ...props }) {
  const element = useRef(null);

  useEffect(() => {
    const target = element.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!target || preference.matches) return;

    let animation;
    const stop = inView(
      target,
      () => {
        animation = animate(
          target,
          { opacity: [0.75, 1], transform: ['translateY(16px)', 'translateY(0px)'] },
          { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }
        );
      },
      { margin: '0px 0px -40px 0px' }
    );
    const onPreferenceChange = (event) => {
      if (event.matches) {
        stop();
        animation?.complete();
      }
    };
    preference.addEventListener('change', onPreferenceChange);
    return () => {
      stop();
      animation?.stop();
      preference.removeEventListener('change', onPreferenceChange);
    };
  }, [delay]);

  return (
    <Tag ref={element} {...props}>
      {children}
    </Tag>
  );
}
