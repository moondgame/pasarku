import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function SplitHeading({
  as = 'h2',
  text,
  className = '',
  immediate = false,
  delay = 0,
  stagger = 0.055,
}) {
  const ref = useRef(null);
  const Tag = as;
  const words = String(text || '').split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const ctx = gsap.context(() => {
      const targets = el.querySelectorAll('.split-word-inner');
      if (!targets.length) return;

      const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        gsap.set(targets, { yPercent: 0, opacity: 1, rotate: 0 });
        return;
      }

      if (immediate) {
        gsap.fromTo(
          targets,
          { yPercent: 112, opacity: 0, rotate: 2 },
          {
            yPercent: 0,
            opacity: 1,
            rotate: 0,
            duration: 0.72,
            delay,
            stagger,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );
      } else {
        gsap.fromTo(
          targets,
          { yPercent: 110, opacity: 0, rotate: 1.8 },
          {
            yPercent: 0,
            opacity: 1,
            rotate: 0,
            duration: 0.68,
            stagger,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              end: 'bottom 15%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      }
    }, el);

    return () => ctx.revert();
  }, [text, immediate, delay, stagger]);

  return (
    <Tag ref={ref} className={`split-heading ${className}`} aria-label={text}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="split-word-mask" aria-hidden="true">
          <span className="split-word-inner">{word}</span>
        </span>
      ))}
    </Tag>
  );
}
