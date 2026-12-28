import { useWorkspace } from "../../state/workspace-store";
import { ErrorPanel } from "./ErrorPanel";
import { PdfViewer } from "./PdfViewer";

/** The compiled PDF, with the errors and warnings under it. */
export function PdfPane() {
  const pdf = useWorkspace((s) => s.pdf);
  const isOld = useWorkspace(
    (s) => s.compile.status === "crashed" || (s.compile.status === "done" && !s.compile.ok),
  );
  const isIdle = useWorkspace((s) => s.compile.status === "idle");

  return (
    <section className="pane pdf" aria-label="PDF preview">
      {pdf ? (
        <PdfViewer data={pdf} isOld={isOld} />
      ) : (
        <div className="pdf-empty">
          {isIdle && (
            <p>
              Press Compile to build the PDF. The first compile downloads TeX (about 80 MB); your
              browser keeps it.
            </p>
          )}
        </div>
      )}
      <ErrorPanel />
    </section>
  );
}
