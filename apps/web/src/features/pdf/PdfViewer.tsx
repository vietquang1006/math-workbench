import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { PdfView, Zoom } from "./pdf-view";

const PERCENTS = [50, 75, 100, 125, 150, 200, 300];
const toZoom = (value: string): Zoom =>
  value === "page-width" || value === "page-fit" ? value : Number(value);

/**
 * React wrapper of PdfView. React owns the outer <div>; PDF.js owns all inside it.
 * PDF.js loads with the first PDF, so it does not slow down the start of the app.
 */
export function PdfViewer({ data, isOld }: { data: Uint8Array; isOld: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<PdfView | null>(null);
  const [zoom, setZoom] = useState<Zoom>("page-width");
  const [error, setError] = useState<string | null>(null);
  const firstZoom = useEffectEvent(() => zoom);

  useEffect(() => {
    let created: PdfView | null = null;
    let isGone = false;
    import("./pdf-view").then(
      (m) => {
        if (isGone || !host.current) return;
        created = new m.PdfView(host.current, firstZoom());
        setView(created);
      },
      (e: unknown) => setError(`Could not load the PDF viewer: ${String(e)}`),
    );
    return () => {
      isGone = true;
      created?.destroy();
      setView(null);
    };
  }, []);

  useEffect(() => {
    view?.show(data).then(
      () => setError(null),
      (e: unknown) => setError(`Could not show the PDF: ${String(e)}`),
    );
  }, [view, data]);

  const changeZoom = (next: Zoom) => {
    setZoom(next);
    view?.setZoom(next);
  };
  const step = (factor: number) => {
    const next = Math.round((view?.scale ?? 1) * factor * 100) / 100;
    changeZoom(Math.min(Math.max(next, 0.25), 5));
  };
  const isCustom = typeof zoom === "number" && !PERCENTS.includes(Math.round(zoom * 100));

  return (
    <div className="pdf-viewer">
      <div className="pdf-toolbar">
        {isOld && <span className="old-pdf">From the last good compile</span>}
        <button type="button" aria-label="Zoom out" onClick={() => step(1 / 1.2)}>
          −
        </button>
        <select
          aria-label="Zoom"
          value={String(zoom)}
          onChange={(e) => changeZoom(toZoom(e.target.value))}
        >
          <option value="page-width">Fit width</option>
          <option value="page-fit">Fit page</option>
          {isCustom && <option value={String(zoom)}>{Math.round(zoom * 100)}%</option>}
          {PERCENTS.map((p) => (
            <option key={p} value={String(p / 100)}>
              {p}%
            </option>
          ))}
        </select>
        <button type="button" aria-label="Zoom in" onClick={() => step(1.2)}>
          +
        </button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div ref={host} className="pdf-host" />
    </div>
  );
}
