import { useEffect, useState } from "react";
import { PixelIcon, type PixelIconName } from "./pixel-icon";

/** Labels match the section headings, so navigation and content use the same names. */
export const SECTIONS: { id: string; label: string; icon: PixelIconName }[] = [
  { id: "about", label: "About", icon: "head" },
  { id: "skills", label: "Skills", icon: "bag" },
  { id: "experience", label: "Experience", icon: "scroll" },
  { id: "portfolio", label: "Projects", icon: "house" },
  { id: "articles", label: "Articles", icon: "book" },
  { id: "contact", label: "Contact", icon: "mail" },
];

function scrollToId(id: string | null) {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
  if (id) document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
  else window.scrollTo({ top: 0, behavior });
  history.replaceState(null, "", id ? `#${id}` : location.pathname);
}

/**
 * Sticky section navigation. Hidden on the title screen and slides in once
 * the visitor scrolls into the content. Highlights the section in view.
 */
export function SiteNav() {
  const [active, setActive] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });

    const header = document.querySelector(".hero");
    const headerIo = new IntersectionObserver(([e]) => {
      setVisible(!e.isIntersecting);
      if (e.isIntersecting) setActive(null);
    }, { rootMargin: "0px 0px -85% 0px" });
    if (header) headerIo.observe(header);

    return () => {
      io.disconnect();
      headerIo.disconnect();
    };
  }, []);

  return (
    <nav className={`site-nav${visible ? " is-visible" : ""}`} aria-label="Sections">
      <a
        href="#"
        className="site-nav-brand"
        onClick={(e) => {
          e.preventDefault();
          scrollToId(null);
        }}
      >
        <span className="site-nav-brand-mark" aria-hidden="true">MW</span>
        <span className="site-nav-brand-name">Muhammad Wildan</span>
        <span className="visually-hidden"> – back to top</span>
      </a>
      <ul className="site-nav-links">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className="site-nav-link"
              aria-current={active === s.id ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                scrollToId(s.id);
              }}
            >
              <PixelIcon name={s.icon} size={18} />
              <span>{s.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
