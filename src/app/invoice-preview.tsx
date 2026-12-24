import { useEffect, useRef, useState } from "react";
import { Eye, X, Download } from "lucide-react";

function InvoicePage({ url }: { url: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Открываем счёт…");
  useEffect(() => {
    let stopped = false;
    let dispose = () => {};
    async function render() {
      const pdf = await import("pdfjs-dist");
      if (stopped) return;
      pdf.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      const task = pdf.getDocument({ url });
      dispose = () => {
        void task.destroy();
      };
      const file = await task.promise;
      const page = await file.getPage(1);
      const canvas = ref.current;
      if (stopped || !canvas) return;
      const viewport = page.getViewport({ scale: 2.5 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      if (!stopped) setStatus("");
    }
    render().catch(() => {
      if (!stopped) setStatus("Не удалось открыть документ. Скачайте PDF.");
    });
    return () => {
      stopped = true;
      dispose();
    };
  }, [url]);
  return (
    <>
      {status && <p role="status">{status}</p>}
      <canvas
        ref={ref}
        aria-label="Счёт на оплату"
        style={{ display: status ? "none" : "block" }}
      />
    </>
  );
}
export function InvoicePreview({
  url,
  number,
  paid,
}: {
  url: string;
  number: string;
  paid: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="preview"
        aria-label="Просмотр счёта"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <Eye size={18} />
        <span>Просмотр</span>
      </button>
      <dialog
        ref={dialog}
        className="pdf-window"
        aria-label="Просмотр счёта"
        onClose={() => setOpen(false)}
      >
        <div className="pdf-head">
          <h2>Счёт №{number}</h2>
          <a href={url} download={"Счёт-" + number + ".pdf"}>
            <Download size={16} /> PDF
          </a>
          <button aria-label="Закрыть" onClick={() => dialog.current?.close()}>
            <X size={18} />
          </button>
        </div>
        {paid && <p className="pdf-note">В демо счёт оплачен. В исходном PDF сохранён статус «Не оплачен» на дату выставления.</p>}
        {open && <InvoicePage url={url} />}
      </dialog>
    </>
  );
}
