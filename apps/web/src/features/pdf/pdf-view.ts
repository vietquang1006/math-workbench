/**
 * PDF.js without React: shows a PDF in a host element, and swaps it for a newer one with no flash.
 * This file is loaded only when there is a PDF to show.
 */
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "pdfjs-dist/web/pdf_viewer.css";
import type { PDFViewer } from "pdfjs-dist/web/pdf_viewer.mjs";

/** "page-width", "page-fit" or a number: 1 = 100%. */
export type Zoom = "page-width" | "page-fit" | number;

/** Show the new PDF after this time, also when its first page is not drawn yet. */
const SWAP_TIMEOUT_MS = 3000;

interface Layer {
  container: HTMLDivElement;
  viewer: PDFViewer;
  task: pdfjs.PDFDocumentLoadingTask;
}

export class PdfView {
  private current: Layer | null = null;
  private next: Layer | null = null;
  private worker: pdfjs.PDFWorker;
  private readonly resize: ResizeObserver;

  constructor(
    private readonly host: HTMLElement,
    private zoom: Zoom,
  ) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    // One worker for all documents: a new one for each compile costs time.
    this.worker = new pdfjs.PDFWorker();
    this.resize = new ResizeObserver(() => {
      if (typeof this.zoom === "string") this.applyZoom();
    });
    this.resize.observe(host);
  }

  setZoom(zoom: Zoom): void {
    this.zoom = zoom;
    this.applyZoom();
  }

  /** The zoom that is on the screen now, as a number. */
  get scale(): number {
    return this.current?.viewer.currentScale ?? 1;
  }

  private applyZoom(): void {
    if (this.current?.viewer.pagesCount) this.current.viewer.currentScaleValue = String(this.zoom);
  }

  /** Draw the PDF out of sight, then replace the old one at the same scroll position. */
  async show(data: Uint8Array): Promise<void> {
    if (this.next) this.remove(this.next);
    // The viewer reads the library from a global variable that "pdfjs-dist" sets.
    const { EventBus, PDFLinkService, PDFViewer } = await import("pdfjs-dist/web/pdf_viewer.mjs");

    const container = document.createElement("div");
    container.className = "pdf-layer";
    container.style.opacity = "0";
    container.tabIndex = 0;
    const pages = document.createElement("div");
    pages.className = "pdfViewer";
    container.append(pages);
    this.host.append(container);

    const eventBus = new EventBus();
    const linkService = new PDFLinkService({ eventBus, externalLinkTarget: 2 }); // 2 = new tab
    const viewer = new PDFViewer({ container, viewer: pages, eventBus, linkService });
    linkService.setViewer(viewer);
    // PDF.js moves the bytes to its worker: give it a copy.
    const task = pdfjs.getDocument({ data: data.slice(), worker: this.worker });
    const layer: Layer = { container, viewer, task };
    this.next = layer;

    try {
      const pdf = await task.promise;
      const isDrawn = new Promise<void>((resolve) => {
        eventBus.on("pagesinit", () => {
          viewer.currentScaleValue = String(this.zoom);
          const old = this.current?.container;
          if (old) container.scrollTo(old.scrollLeft, old.scrollTop);
        });
        eventBus.on("pagerendered", ({ pageNumber }: { pageNumber: number }) => {
          if (pageNumber === viewer.currentPageNumber) resolve();
        });
        window.setTimeout(resolve, SWAP_TIMEOUT_MS);
      });
      viewer.setDocument(pdf);
      linkService.setDocument(pdf);
      await isDrawn;
    } catch (e) {
      if (this.next !== layer) return; // a newer PDF came
      this.remove(layer);
      throw e;
    }
    if (this.next !== layer) return;

    const old = this.current;
    // The user can scroll the old PDF while the new one is drawn.
    if (old) container.scrollTo(old.container.scrollLeft, old.container.scrollTop);
    container.style.opacity = "";
    this.current = layer;
    this.next = null;
    if (old) this.remove(old);
  }

  destroy(): void {
    this.resize.disconnect();
    for (const layer of [this.next, this.current]) if (layer) this.remove(layer);
    this.worker.destroy();
  }

  private remove(layer: Layer): void {
    if (this.next === layer) this.next = null;
    if (this.current === layer) this.current = null;
    // Only this removes the listeners of the viewer on window and document. Its cleanup() does not.
    layer.viewer.setDocument(null);
    layer.container.remove();
    void layer.task.destroy();
  }
}
