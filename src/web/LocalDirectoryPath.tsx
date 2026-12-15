import { useLayoutEffect, useRef, useState } from 'react';
import { fitWorkspacePath } from './workspace-path.js';

/** Fit a local directory path to the space available without splitting directory names. */
export function LocalDirectoryPath({ path }: { path: string }) {
  const pathRef = useRef<HTMLElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [shownPath, setShownPath] = useState(path);
  useLayoutEffect(() => {
    const label = pathRef.current;
    const measure = measureRef.current;
    if (!label || !measure) return;
    const update = () => {
      const width = label.getBoundingClientRect().width;
      setShownPath(width > 0 ? fitWorkspacePath(path, text => {
        measure.textContent = text;
        return measure.getBoundingClientRect().width <= width;
      }) : path);
      measure.textContent = '';
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(label);
    return () => observer.disconnect();
  }, [path]);
  return <code className="twui-home-local-path" title={path} dir="ltr" ref={pathRef}>
    <span aria-hidden={shownPath !== path || undefined}>{shownPath}</span>
    {shownPath !== path && <span className="twui-sr-only">{path}</span>}
    <span ref={measureRef} className="twui-home-path-measure" aria-hidden="true" />
  </code>;
}

