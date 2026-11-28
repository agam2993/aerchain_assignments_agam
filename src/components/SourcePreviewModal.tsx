"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { VendorSubmission } from "@/lib/types";

interface Props {
  vendor: VendorSubmission | null;
  onClose: () => void;
}

export function SourcePreviewModal({ vendor, onClose }: Props) {
  const [emailText, setEmailText] = useState<string | null>(null);

  useEffect(() => {
    if (!vendor || vendor.format !== "email" || !vendor.filePath) {
      setEmailText(null);
      return;
    }
    let cancelled = false;
    fetch(vendor.filePath)
      .then((r) => r.text())
      .then((t) => {
        if (!cancelled) setEmailText(t);
      })
      .catch(() => {
        if (!cancelled) setEmailText("Unable to load raw email text.");
      });
    return () => {
      cancelled = true;
    };
  }, [vendor]);

  if (!vendor) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Raw Vendor Artifact — {vendor.vendorName}
            </h3>
            <p className="text-xs text-slate-500">
              {vendor.fileName} · {vendor.channel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {vendor.filePath && (
              <a
                href={vendor.filePath}
                download={vendor.fileName}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download {vendor.format.toUpperCase()}
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-50 p-4">
          {vendor.format === "jpg" && vendor.filePath && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={vendor.filePath}
              alt={vendor.fileName}
              className="mx-auto max-h-[72vh] rounded border border-slate-200 shadow"
            />
          )}
          {vendor.format === "pdf" && vendor.filePath && (
            <iframe
              src={vendor.filePath}
              title={vendor.fileName}
              className="h-[72vh] w-full rounded border border-slate-200"
            />
          )}
          {vendor.format === "email" && (
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-4 font-mono text-xs text-slate-800">
              {emailText ?? "Loading email body..."}
            </pre>
          )}
          {(vendor.format === "xlsx" || vendor.format === "docx") && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 text-xs text-slate-700 space-y-2">
              <p className="font-semibold text-slate-900">
                {vendor.format.toUpperCase()} Attachment: {vendor.fileName}
              </p>
              <p>{vendor.rawSummaryNote}</p>
              {vendor.filePath && (
                <a
                  href={vendor.filePath}
                  download={vendor.fileName}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Raw {vendor.format.toUpperCase()} File
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
