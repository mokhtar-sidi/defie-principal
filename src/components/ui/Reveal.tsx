"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Apparition au scroll (IntersectionObserver + CSS). Sans JS ou avec « réduire les animations »,
 * le contenu est visible tout de suite (voir globals.css).
 *   <Reveal delay={0.1} y={24}> … </Reveal>
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  y = 18,
  className,
  once = true,
}: {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          if (once) io.disconnect();
        } else if (!once) setShown(false);
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  const style = { "--reveal-delay": `${delay}s`, "--reveal-y": `${y}px` } as CSSProperties;
  return (
    <Tag ref={ref} className={className} data-reveal="" data-revealed={shown} style={style}>
      {children}
    </Tag>
  );
}
