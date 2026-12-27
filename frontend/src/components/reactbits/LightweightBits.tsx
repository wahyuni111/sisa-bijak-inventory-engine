import React, { useEffect, useRef, useState } from 'react';

/**
 * Shared one-shot IntersectionObserver hook.
 * Fires once and disconnects immediately so there is zero ongoing scroll overhead.
 */
function useInViewOnce<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, threshold]);

  return { ref, inView };
}

/* -------------------------------------------------------------------------- */
/* 1. SplitText (React Bits inspired — pure transform + opacity, zero blur)   */
/* -------------------------------------------------------------------------- */
interface SplitTextProps {
  text: string;
  className?: string;
  delayStepMs?: number;
  baseDelayMs?: number;
}

export const SplitText: React.FC<SplitTextProps> = ({
  text,
  className = '',
  delayStepMs = 45,
  baseDelayMs = 40,
}) => {
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.1);
  const words = text.split(' ');

  return (
    <span ref={ref} className={`inline-flex flex-wrap gap-x-[0.28em] ${className}`}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden py-[0.06em]">
          <span
            className="inline-block transition-transform duration-500 ease-out"
            style={{
              transform: inView ? 'translate3d(0, 0, 0)' : 'translate3d(0, 105%, 0)',
              opacity: inView ? 1 : 0,
              transitionDelay: `${baseDelayMs + idx * delayStepMs}ms`,
              transitionProperty: 'transform, opacity',
            }}
          >
            {word}
          </span>
        </span>
      ))}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. RotatingText (React Bits inspired — crisp vertical word switcher)       */
/* -------------------------------------------------------------------------- */
interface RotatingTextProps {
  words: string[];
  intervalMs?: number;
  className?: string;
}

export const RotatingText: React.FC<RotatingTextProps> = ({
  words,
  intervalMs = 2600,
  className = '',
}) => {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (words.length <= 1) return;
    let swapTimeout: number | undefined;
    const timer = window.setInterval(() => {
      setVisible(false);
      swapTimeout = window.setTimeout(() => {
        setIndex((prev) => (prev + 1) % words.length);
        setVisible(true);
      }, 220);
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
      if (swapTimeout) window.clearTimeout(swapTimeout);
    };
  }, [words.length, intervalMs]);

  return (
    <span className={`inline-flex overflow-hidden align-bottom ${className}`}>
      <span
        className="inline-block transition-all duration-300 ease-out"
        style={{
          transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, -35%, 0)',
          opacity: visible ? 1 : 0,
        }}
      >
        {words[index]}
      </span>
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. ShinyText (React Bits inspired — pure CSS shimmer, zero JS overhead)    */
/* -------------------------------------------------------------------------- */
interface ShinyTextProps {
  text: string;
  variant?: 'dark' | 'light';
  className?: string;
}

export const ShinyText: React.FC<ShinyTextProps> = ({
  text,
  variant = 'dark',
  className = '',
}) => {
  return (
    <span
      className={`${variant === 'light' ? 'sb-shiny-text-light' : 'sb-shiny-text'} ${className}`}
    >
      {text}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. DecryptedText (React Bits inspired — fast one-shot scramble reveal)     */
/* -------------------------------------------------------------------------- */
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%';

interface DecryptedTextProps {
  text: string;
  className?: string;
  speedMs?: number;
}

export const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  className = '',
  speedMs = 28,
}) => {
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.2);
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!inView) return;
    let iteration = 0;
    const interval = window.setInterval(() => {
      setDisplay(
        text
          .split('')
          .map((char, idx) => {
            if (char === ' ' || char === '-' || char === '.' || char === '·') return char;
            if (idx < iteration) return text[idx];
            return SCRAMBLE_CHARS[(idx + Math.floor(iteration * 3)) % SCRAMBLE_CHARS.length];
          })
          .join('')
      );
      iteration += 1.2;
      if (iteration >= text.length) {
        setDisplay(text);
        window.clearInterval(interval);
      }
    }, speedMs);

    return () => window.clearInterval(interval);
  }, [inView, text, speedMs]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. CountUp (React Bits inspired — smooth one-shot numeric counter)         */
/* -------------------------------------------------------------------------- */
interface CountUpProps {
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

export const CountUp: React.FC<CountUpProps> = ({
  to,
  decimals = 0,
  prefix = '',
  suffix = '',
  durationMs = 950,
  className = '',
}) => {
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.2);
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(to * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setValue(to);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, to, durationMs]);

  const formatted =
    decimals > 0
      ? value.toFixed(decimals)
      : Math.round(value).toLocaleString('id-ID');

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. AnimatedContent (React Bits inspired — lightweight scroll reveal)       */
/* -------------------------------------------------------------------------- */
interface AnimatedContentProps {
  children: React.ReactNode;
  delayMs?: number;
  distancePx?: number;
  className?: string;
}

export const AnimatedContent: React.FC<AnimatedContentProps> = ({
  children,
  delayMs = 0,
  distancePx = 22,
  className = '',
}) => {
  const { ref, inView } = useInViewOnce<HTMLDivElement>(0.12);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: inView ? 'translate3d(0, 0, 0)' : `translate3d(0, ${distancePx}px, 0)`,
        opacity: inView ? 1 : 0,
        transition: `transform 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, opacity 460ms ease-out ${delayMs}ms`,
      }}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. MarqueeStrip (React Bits LogoLoop inspired — pure CSS translate3d)      */
/* -------------------------------------------------------------------------- */
interface MarqueeStripProps {
  items: string[];
}

export const MarqueeStrip: React.FC<MarqueeStripProps> = ({ items }) => {
  return (
    <div className="sb-marquee-container overflow-hidden select-none">
      <div className="sb-marquee-track">
        {[0, 1].map((loopIdx) => (
          <div key={loopIdx} className="flex items-center shrink-0">
            {items.map((item, idx) => (
              <div key={`${loopIdx}-${idx}`} className="flex items-center shrink-0">
                <span className="text-xs font-semibold tracking-wide text-stone-600 whitespace-nowrap px-5">
                  {item}
                </span>
                <span className="w-1 h-1 rounded-full bg-stone-300 shrink-0" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
