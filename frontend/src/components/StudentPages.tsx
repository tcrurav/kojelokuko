import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { tr } from "../i18n";

// Flow text into viewport-sized columns. Only students need page controls.
export function StudentPages({
  children,
  teacher,
  resetKey,
}: {
  children: ReactNode;
  teacher?: boolean;
  resetKey: string;
}) {
  const view = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(1);
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const measure = () => {
      if (!el.clientWidth) return;
      const pages = Math.max(1, Math.round(el.scrollWidth / el.clientWidth));
      setCount(pages);
      setPage((current) => Math.min(current, pages - 1));
    };
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const mutations = new MutationObserver(measure);
    mutations.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    el.addEventListener("load", measure, true);
    measure();
    return () => {
      resize.disconnect();
      mutations.disconnect();
      el.removeEventListener("load", measure, true);
    };
  }, [teacher]);
  useLayoutEffect(() => setPage(0), [resetKey]);
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const align = () => {
      el.scrollLeft = page * el.clientWidth;
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(el);
    return () => observer.disconnect();
  }, [page, teacher]);
  if (teacher) return <>{children}</>;
  return (
    <>
      <div
        className="student-pages"
        ref={view}
        onFocusCapture={(event) => {
          const el = event.currentTarget;
          const x =
            event.target.getBoundingClientRect().left -
            el.getBoundingClientRect().left +
            el.scrollLeft;
          setPage(Math.max(0, Math.floor(x / el.clientWidth)));
        }}
      >
        {children}
      </div>
      {count > 1 && (
        <nav className="student-nav" aria-label={tr("Página")}>
          <button
            type="button"
            className="secondary"
            disabled={!page}
            onClick={(e) => {
              if (e.detail) e.currentTarget.blur();
              setPage(page - 1);
            }}
          >
            ← {tr("Anterior")}
          </button>
          <span aria-live="polite">
            {page + 1} / {count}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={page >= count - 1}
            onClick={(e) => {
              if (e.detail) e.currentTarget.blur();
              setPage(page + 1);
            }}
          >
            {tr("Siguiente")} →
          </button>
        </nav>
      )}
    </>
  );
}
