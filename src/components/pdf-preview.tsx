"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

type PdfPreviewProps = {
  file: string;
  title: string;
  currentPage: number;
  navigationRequest: number;
  onPageCountChange: (pageCount: number) => void;
};

export default function PdfPreview({
  file,
  title,
  currentPage,
  navigationRequest,
  onPageCountChange,
}: PdfPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageWidth, setPageWidth] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.floor(entry.contentRect.width);
      if (width > 0) setPageWidth(width);
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!Number.isInteger(currentPage) || currentPage < 1 || currentPage > numPages) return;
    containerRef.current
      ?.querySelector<HTMLElement>(`[data-page-number="${currentPage}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [currentPage, navigationRequest, numPages, pageWidth]);

  return (
    <div ref={containerRef} className="w-full">
      {error ? (
        <div role="alert" className="py-8 text-center text-sm text-red-700">
          <p>PDFを表示できませんでした。</p>
          <p className="mt-1 break-words text-xs">{error}</p>
          <a
            href={file}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block font-semibold underline underline-offset-4"
          >
            PDFを別画面で開く
          </a>
        </div>
      ) : (
        <>
          {numPages > 0 && (
            <p className="mb-3 text-center text-xs text-stone-500">
              全 {numPages} ページ
            </p>
          )}
          <Document
            file={file}
            className="w-full"
            loading={<p className="py-8 text-center text-sm text-stone-500">PDFを読み込んでいます…</p>}
            error={<p className="py-8 text-center text-sm text-red-700">PDFを読み込めませんでした。</p>}
            onLoadSuccess={({ numPages: pageCount }) => {
              setNumPages(pageCount);
              onPageCountChange(pageCount);
              setError("");
            }}
            onLoadError={(cause) => setError(cause.message)}
            suspense={false}
          >
            {pageWidth > 0 &&
              Array.from({ length: numPages }, (_, index) => (
                <div key={`${title}-${index + 1}`} data-page-number={index + 1}>
                  <Page
                    pageNumber={index + 1}
                    width={pageWidth}
                    devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    className="mb-4 overflow-hidden rounded-lg bg-white shadow-sm last:mb-0"
                    loading={<p className="py-8 text-center text-sm text-stone-500">ページを描画しています…</p>}
                    error={<p className="py-8 text-center text-sm text-red-700">このページを描画できませんでした。</p>}
                  />
                </div>
              ))}
          </Document>
        </>
      )}
    </div>
  );
}
