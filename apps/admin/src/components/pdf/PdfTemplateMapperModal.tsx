'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  CLAIM_MAPPABLE_FIELDS,
  SCHOLARSHIP_MAPPABLE_FIELDS,
  type PdfMappedFieldPlacement,
  type PdfTemplateSchema,
} from '@kstu-src/shared';
import { resolveAdminMediaUrl, uploadPdfTemplate } from '@/lib/image-processor';
import { PillButton } from '@/components/ui/FormControls';
import {
  Check,
  Eye,
  FileText,
  Layers,
  Loader2,
  Move,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface PdfTemplateMapperModalProps {
  open: boolean;
  kind: 'scholarship' | 'claim';
  schemeName: string;
  pdfFileKey: string | null;
  initialSchema?: PdfTemplateSchema | null;
  onClose: () => void;
  onSave: (schema: PdfTemplateSchema, newPdfFileKey?: string | null) => void;
}

/**
 * Generates an in-memory official KsTU SRC blank form template PDF so the visual
 * mapper always displays a clean, realistic PDF backdrop even if no custom PDF
 * was uploaded yet or if a legacy key was missing in R2.
 */
async function buildDefaultBlankTemplateBytes(
  kind: 'scholarship' | 'claim',
  schemeName: string,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0, 0.129, 0.278);
  const gold = rgb(0.831, 0.686, 0.216);
  const slate700 = rgb(0.25, 0.3, 0.38);
  const slate300 = rgb(0.8, 0.84, 0.89);

  // Header Banner
  page.drawRectangle({ x: 0, y: 841.89 - 74, width: 595.28, height: 74, color: navy });
  page.drawRectangle({ x: 0, y: 841.89 - 77, width: 595.28, height: 3, color: gold });

  page.drawText('KUMASI TECHNICAL UNIVERSITY — STUDENTS\' REPRESENTATIVE COUNCIL (KsTU-SRC)', {
    x: 40,
    y: 841.89 - 26,
    size: 10.5,
    font: fontBold,
    color: gold,
  });

  page.drawText(
    (schemeName || (kind === 'scholarship' ? 'SRC NEEDY SCHOLARSHIP FORM' : 'SIC LIFE INSURANCE CLAIM FORM')).toUpperCase(),
    {
      x: 40,
      y: 841.89 - 45,
      size: 12,
      font: fontBold,
      color: rgb(1, 1, 1),
    },
  );

  page.drawText('OFFICIAL APPLICATION TEMPLATE · OFFICE OF THE DEAN OF STUDENTS SUBMISSION COPY', {
    x: 40,
    y: 841.89 - 61,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.88, 0.92, 0.98),
  });

  // Draw guide lines for two-column form layout matching Auto-Place All Fields
  const fields =
    kind === 'scholarship' ? SCHOLARSHIP_MAPPABLE_FIELDS : CLAIM_MAPPABLE_FIELDS;

  fields.forEach((field, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const xPercent = col === 0 ? 18 : 56;
    const yPercent = Math.min(88, 20 + row * 6.5);
    const x = (xPercent / 100) * 595.28;
    const topY = (yPercent / 100) * 841.89;
    const y = 841.89 - topY;

    page.drawText(field.label.toUpperCase(), {
      x,
      y: y + 3,
      size: 7,
      font: fontBold,
      color: slate700,
    });

    page.drawLine({
      start: { x, y: y - 14 },
      end: { x: x + 190, y: y - 14 },
      thickness: 0.6,
      color: slate300,
    });
  });

  // Footer signature guide
  page.drawText('STUDENT SIGNATURE: _______________________     SRC WELFARE / DEAN STAMP: _______________________', {
    x: 40,
    y: 42,
    size: 8.5,
    font: fontBold,
    color: slate700,
  });

  return pdfDoc.save();
}

export function PdfTemplateMapperModal({
  open,
  kind,
  schemeName,
  pdfFileKey,
  initialSchema,
  onClose,
  onSave,
}: PdfTemplateMapperModalProps) {
  const mappableFields =
    kind === 'scholarship' ? SCHOLARSHIP_MAPPABLE_FIELDS : CLAIM_MAPPABLE_FIELDS;
  const folder = kind === 'scholarship' ? 'scholarship_pdfs' : 'claim_pdfs';

  const [activePdfKey, setActivePdfKey] = useState<string | null>(pdfFileKey);
  const [uploadingNewPdf, setUploadingNewPdf] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [pageCount, setPageCount] = useState<number>(initialSchema?.pageCount || 1);
  const [pageDimensions, setPageDimensions] = useState<
    Array<{ width: number; height: number }>
  >(initialSchema?.pageDimensions || [{ width: 595.28, height: 841.89 }]);
  const [acroFields, setAcroFields] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [placements, setPlacements] = useState<PdfMappedFieldPlacement[]>(
    initialSchema?.placements || [],
  );
  const [appendEndorsementPage, setAppendEndorsementPage] = useState<boolean>(
    initialSchema?.appendOfficialEndorsementPage !== false,
  );
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(
    initialSchema?.placements?.[0]?.fieldKey || mappableFields[2]?.key || null,
  );
  const [inspectingPdf, setInspectingPdf] = useState<boolean>(false);
  const [previewingPdf, setPreviewingPdf] = useState<boolean>(false);
  const [pdfBytesCache, setPdfBytesCache] = useState<Uint8Array | null>(null);
  const [backdropBlobUrl, setBackdropBlobUrl] = useState<string | null>(null);
  const [usingGeneratedTemplate, setUsingGeneratedTemplate] =
    useState<boolean>(false);
  const [draggingFieldKey, setDraggingFieldKey] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setActivePdfKey(pdfFileKey);
    setPlacements(initialSchema?.placements || []);
    setAppendEndorsementPage(
      initialSchema?.appendOfficialEndorsementPage !== false,
    );
    setCurrentPage(0);
    setUploadNotice(null);
  }, [open, pdfFileKey, initialSchema]);

  useEffect(() => {
    if (!open) return;

    let active = true;
    let objectUrlToRevoke: string | null = null;

    async function loadOrFallbackTemplate() {
      setInspectingPdf(true);
      const resolvedUrl = resolveAdminMediaUrl(folder, activePdfKey);
      let bytes: Uint8Array | null = null;
      let isFallback = false;

      if (resolvedUrl) {
        try {
          const res = await fetch(resolvedUrl);
          if (res.ok) {
            const candidate = new Uint8Array(await res.arrayBuffer());
            // Verify valid PDF header
            await PDFDocument.load(candidate, { ignoreEncryption: true });
            bytes = candidate;
          }
        } catch {
          bytes = null;
        }
      }

      if (!bytes) {
        bytes = await buildDefaultBlankTemplateBytes(kind, schemeName);
        isFallback = true;
      }

      try {
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pages = doc.getPages();
        const dims = pages.map((p) => p.getSize());
        let detectedAcro: string[] = [];
        try {
          detectedAcro = doc
            .getForm()
            .getFields()
            .map((f) => f.getName());
        } catch {
          detectedAcro = [];
        }

        const blob = new Blob([bytes.buffer as ArrayBuffer], {
          type: 'application/pdf',
        });
        objectUrlToRevoke = URL.createObjectURL(blob);

        if (active) {
          setPdfBytesCache(bytes);
          setBackdropBlobUrl(objectUrlToRevoke);
          setUsingGeneratedTemplate(isFallback);
          setPageCount(Math.max(1, pages.length));
          setPageDimensions(
            dims.length > 0 ? dims : [{ width: 595.28, height: 841.89 }],
          );
          setAcroFields(detectedAcro);
        }
      } finally {
        if (active) setInspectingPdf(false);
      }
    }

    void loadOrFallbackTemplate();
    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [open, folder, activePdfKey, kind, schemeName]);

  if (!open) return null;

  const activePlacement = placements.find((p) => p.fieldKey === selectedFieldKey);

  const addOrSelectField = (fieldKey: string) => {
    const fieldMeta = mappableFields.find((f) => f.key === fieldKey);
    if (!fieldMeta) return;

    const existing = placements.find((p) => p.fieldKey === fieldKey);
    if (existing) {
      setSelectedFieldKey(fieldKey);
      setCurrentPage(existing.page);
      return;
    }

    const fieldsOnPage = placements.filter((p) => p.page === currentPage);
    const defaultY = Math.min(88, 18 + fieldsOnPage.length * 5.5);

    const nextPlacement: PdfMappedFieldPlacement = {
      fieldKey: fieldMeta.key,
      label: fieldMeta.label,
      page: currentPage,
      xPercent: 18,
      yPercent: Number(defaultY.toFixed(1)),
      fontSize: 10,
      maxWidthPercent: fieldMeta.key === 'needy_reason' ? 62 : 36,
      acroFieldName: null,
    };

    setPlacements((prev) => [...prev, nextPlacement]);
    setSelectedFieldKey(fieldKey);
  };

  const removeField = (fieldKey: string) => {
    setPlacements((prev) => prev.filter((p) => p.fieldKey !== fieldKey));
    if (selectedFieldKey === fieldKey) {
      setSelectedFieldKey(null);
    }
  };

  const updateActivePlacement = (
    patch: Partial<PdfMappedFieldPlacement>,
  ) => {
    if (!selectedFieldKey) return;
    setPlacements((prev) =>
      prev.map((p) => (p.fieldKey === selectedFieldKey ? { ...p, ...patch } : p)),
    );
  };

  const autoPlaceStandardLayout = () => {
    const autoList: PdfMappedFieldPlacement[] = mappableFields.map(
      (field, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        return {
          fieldKey: field.key,
          label: field.label,
          page: 0,
          xPercent: col === 0 ? 18 : 56,
          yPercent: Number(Math.min(88, 20 + row * 6.5).toFixed(1)),
          fontSize: 10,
          maxWidthPercent: field.key === 'needy_reason' ? 74 : 36,
          acroFieldName: null,
        };
      },
    );
    setPlacements(autoList);
    setCurrentPage(0);
    setSelectedFieldKey(autoList[0]?.fieldKey || null);
  };

  const updateCoordsFromPointer = (
    clientX: number,
    clientY: number,
    targetFieldKey: string,
  ) => {
    const box = canvasRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || box.height <= 0) return;

    const rawX = ((clientX - box.left) / box.width) * 100;
    const rawY = ((clientY - box.top) / box.height) * 100;
    const clampedX = Number(Math.max(2, Math.min(92, rawX)).toFixed(1));
    const clampedY = Number(Math.max(2, Math.min(95, rawY)).toFixed(1));

    setPlacements((prev) =>
      prev.map((p) =>
        p.fieldKey === targetFieldKey
          ? { ...p, page: currentPage, xPercent: clampedX, yPercent: clampedY }
          : p,
      ),
    );
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedFieldKey) return;
    const exists = placements.some((p) => p.fieldKey === selectedFieldKey);
    if (!exists) {
      addOrSelectField(selectedFieldKey);
    }
    updateCoordsFromPointer(e.clientX, e.clientY, selectedFieldKey);
  };

  const handleDirectPdfUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingNewPdf(true);
    setUploadNotice(null);
    const res = await uploadPdfTemplate(folder, file);
    setUploadingNewPdf(false);
    e.target.value = '';
    if (res.error) {
      setUploadNotice(`Upload error: ${res.error}`);
    } else {
      setActivePdfKey(res.objectKey);
      setUploadNotice(`Uploaded ${file.name} to R2.`);
    }
  };

  const handlePreviewSamplePdf = async () => {
    setPreviewingPdf(true);
    try {
      let pdfDoc: PDFDocument;
      if (pdfBytesCache) {
        pdfDoc = await PDFDocument.load(pdfBytesCache, {
          ignoreEncryption: true,
        });
      } else {
        const fallbackBytes = await buildDefaultBlankTemplateBytes(
          kind,
          schemeName,
        );
        pdfDoc = await PDFDocument.load(fallbackBytes);
      }

      const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const sampleMap: Record<string, string> = {};
      for (const f of mappableFields) {
        sampleMap[f.key] = f.sample;
      }
      sampleMap.scheme_name = schemeName || sampleMap.scheme_name;

      try {
        const form = pdfDoc.getForm();
        for (const p of placements) {
          if (p.acroFieldName) {
            const field = form
              .getFields()
              .find((f) => f.getName() === p.acroFieldName);
            const maybeText = field as unknown as {
              setText?: (v: string) => void;
            };
            if (typeof maybeText?.setText === 'function') {
              maybeText.setText(sampleMap[p.fieldKey] || '');
            }
          }
        }
      } catch {
        // Ignore on flat PDFs
      }

      const pages = pdfDoc.getPages();
      for (const p of placements) {
        const page = pages[p.page] ?? pages[0];
        if (!page) continue;
        const { width: pageW, height: pageH } = page.getSize();
        const fontSize = Math.min(Math.max(Number(p.fontSize) || 10, 6), 24);
        const x = (p.xPercent / 100) * pageW;
        const y = pageH - (p.yPercent / 100) * pageH - fontSize;
        const text = sampleMap[p.fieldKey] || p.label;

        page.drawText(text, {
          x,
          y: Math.max(12, y),
          size: fontSize,
          font: fontRegular,
          color: rgb(0.05, 0.08, 0.14),
        });
      }

      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], {
        type: 'application/pdf',
      });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      alert(
        err instanceof Error
          ? `Could not generate sample PDF preview: ${err.message}`
          : 'Could not generate sample PDF preview.',
      );
    } finally {
      setPreviewingPdf(false);
    }
  };

  const handleSave = () => {
    onSave(
      {
        version: 1,
        pageCount,
        pageDimensions,
        appendOfficialEndorsementPage: appendEndorsementPage,
        placements,
      },
      activePdfKey,
    );
    onClose();
  };

  const currentDim = pageDimensions[currentPage] || {
    width: 595.28,
    height: 841.89,
  };
  const aspectRatio = `${currentDim.width} / ${currentDim.height}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Map PDF Form Fields"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#1E45FB]" />
              <h2 className="text-lg font-display text-slate-900">
                PDF Template Field Mapper — {schemeName || 'Untitled Scheme'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Click a student database field on the left, then click or drag it onto the exact line/section of the PDF template.
              {uploadNotice ? (
                <span className="ml-2 font-semibold text-[#1E45FB]">
                  {uploadNotice}
                </span>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="mapper-direct-pdf-upload"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer transition-colors"
            >
              {uploadingNewPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1E45FB]" />
              ) : (
                <Upload className="h-3.5 w-3.5 text-[#1E45FB]" />
              )}
              <span>
                {uploadingNewPdf ? 'Uploading PDF…' : 'Upload Custom PDF'}
              </span>
            </label>
            <input
              id="mapper-direct-pdf-upload"
              type="file"
              accept="application/pdf,.pdf"
              disabled={uploadingNewPdf}
              onChange={(e) => void handleDirectPdfUpload(e)}
              className="hidden"
            />
            <PillButton
              type="button"
              variant="subtle"
              onClick={autoPlaceStandardLayout}
            >
              <Layers className="h-4 w-4" />
              <span>Auto-Place All Fields</span>
            </PillButton>
            <PillButton
              type="button"
              variant="subtle"
              disabled={previewingPdf}
              onClick={() => void handlePreviewSamplePdf()}
            >
              {previewingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
              <span>Preview Sample Filled PDF</span>
            </PillButton>
            <PillButton type="button" variant="primary" onClick={handleSave}>
              <Check className="h-4 w-4" />
              <span>Save Field Mapping ({placements.length})</span>
            </PillButton>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mapper"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Workspace */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left Panel: Field Catalog & Properties */}
          <div className="lg:col-span-4 border-r border-slate-200 flex flex-col min-h-0 bg-white">
            <div className="p-4 border-b border-slate-100 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={appendEndorsementPage}
                  onChange={(e) => setAppendEndorsementPage(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1E45FB] focus:ring-[#1E45FB]"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 block">
                    Append Official KsTU SRC &amp; Dean of Students Endorsement Sheet
                  </strong>
                  Attaches a print-ready summary &amp; signature page (Student, SRC Welfare, and Dean of Students stamp boxes) to every generated PDF.
                </span>
              </label>
            </div>

            {/* Active Field Inspector */}
            {activePlacement ? (
              <div className="p-4 bg-[#EEF2FF]/60 border-b border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#1E45FB]">
                    Selected: {activePlacement.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeField(activePlacement.fieldKey)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="text-slate-500 block mb-1">X (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={98}
                      step={0.5}
                      value={activePlacement.xPercent}
                      onChange={(e) =>
                        updateActivePlacement({
                          xPercent: Number(e.target.value),
                        })
                      }
                      className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-1">Y (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={98}
                      step={0.5}
                      value={activePlacement.yPercent}
                      onChange={(e) =>
                        updateActivePlacement({
                          yPercent: Number(e.target.value),
                        })
                      }
                      className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-1">Font (pt)</label>
                    <input
                      type="number"
                      min={7}
                      max={20}
                      value={activePlacement.fontSize}
                      onChange={(e) =>
                        updateActivePlacement({
                          fontSize: Number(e.target.value),
                        })
                      }
                      className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-1">Width (%)</label>
                    <input
                      type="number"
                      min={10}
                      max={95}
                      value={activePlacement.maxWidthPercent}
                      onChange={(e) =>
                        updateActivePlacement({
                          maxWidthPercent: Number(e.target.value),
                        })
                      }
                      className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>

                {acroFields.length > 0 ? (
                  <div className="text-xs">
                    <label className="text-slate-500 block mb-1">
                      Bind to Embedded PDF AcroForm Field (optional)
                    </label>
                    <select
                      value={activePlacement.acroFieldName || ''}
                      onChange={(e) =>
                        updateActivePlacement({
                          acroFieldName: e.target.value || null,
                        })
                      }
                      className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-slate-900"
                    >
                      <option value="">Coordinate Placement Only</option>
                      {acroFields.map((af) => (
                        <option key={af} value={af}>
                          {af}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Field List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              <p className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Available Student Form Fields ({mappableFields.length})
              </p>
              {mappableFields.map((f) => {
                const placed = placements.find((p) => p.fieldKey === f.key);
                const isSelected = selectedFieldKey === f.key;
                return (
                  <div
                    key={f.key}
                    onClick={() => addOrSelectField(f.key)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#1E45FB] bg-[#EEF2FF]/70 text-slate-900'
                        : placed
                          ? 'border-emerald-200 bg-emerald-50/40 text-slate-900 hover:border-emerald-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{f.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        e.g. {f.sample}
                      </p>
                    </div>
                    {placed ? (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                        P{placed.page + 1} · {placed.xPercent}%,{placed.yPercent}%
                      </span>
                    ) : (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                        <Plus className="h-3 w-3" />
                        Place
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Visual PDF Page Canvas */}
          <div className="lg:col-span-8 bg-slate-100 flex flex-col min-h-0">
            {/* Page Switcher Toolbar */}
            <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">
                  Template Page:
                </span>
                {Array.from({ length: pageCount }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentPage(idx)}
                    className={`h-7 px-3 rounded-md font-semibold cursor-pointer ${
                      currentPage === idx
                        ? 'bg-[#1E45FB] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Page {idx + 1}
                  </button>
                ))}
                {inspectingPdf ? (
                  <span className="inline-flex items-center gap-1 text-slate-500 ml-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading PDF Template…
                  </span>
                ) : null}
              </div>

              <span className="text-slate-500">
                {usingGeneratedTemplate
                  ? 'Official KsTU SRC Standard Template active · Upload a custom PDF anytime'
                  : 'Custom R2 PDF template loaded · Click or drag badges to position fields'}
              </span>
            </div>

            {/* Interactive Page Overlay */}
            <div
              className="flex-1 overflow-auto p-6 flex justify-center items-start"
              onMouseMove={(e) => {
                if (draggingFieldKey) {
                  updateCoordsFromPointer(
                    e.clientX,
                    e.clientY,
                    draggingFieldKey,
                  );
                }
              }}
              onMouseUp={() => setDraggingFieldKey(null)}
              onMouseLeave={() => setDraggingFieldKey(null)}
            >
              <div
                ref={canvasRef}
                onClick={handleCanvasClick}
                style={{ aspectRatio }}
                className="relative w-full max-w-[640px] bg-white shadow-xl border border-slate-300 select-none overflow-hidden cursor-crosshair"
              >
                {/* Validated In-Memory Blob PDF Backdrop (never 404s!) */}
                {backdropBlobUrl ? (
                  <iframe
                    src={`${backdropBlobUrl}#page=${currentPage + 1}&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                    title="PDF Template Backdrop"
                    className="absolute inset-0 w-full h-full pointer-events-none border-0"
                  />
                ) : null}

                {/* Subtle Alignment Grid */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-15"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                    backgroundSize: '5% 5%',
                  }}
                />

                {/* Placed Field Badges on Current Page */}
                {placements
                  .filter((p) => p.page === currentPage)
                  .map((p) => {
                    const isSelected = selectedFieldKey === p.fieldKey;
                    const meta = mappableFields.find(
                      (m) => m.key === p.fieldKey,
                    );
                    return (
                      <div
                        key={p.fieldKey}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFieldKey(p.fieldKey);
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          setSelectedFieldKey(p.fieldKey);
                          setDraggingFieldKey(p.fieldKey);
                        }}
                        style={{
                          left: `${p.xPercent}%`,
                          top: `${p.yPercent}%`,
                          maxWidth: `${p.maxWidthPercent}%`,
                        }}
                        className={`absolute z-10 px-2 py-1 rounded border text-[11px] leading-tight shadow-sm flex items-center gap-1.5 cursor-move transition-shadow ${
                          isSelected
                            ? 'bg-[#1E45FB] text-white border-[#1E45FB] ring-2 ring-[#1E45FB]/30'
                            : 'bg-amber-50/95 text-slate-900 border-amber-500 hover:bg-amber-100'
                        }`}
                      >
                        <Move className="h-3 w-3 shrink-0 opacity-75" />
                        <span className="font-semibold truncate">
                          {p.label}
                        </span>
                        <span
                          className={`text-[10px] truncate opacity-80 ${
                            isSelected ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          ({meta?.sample.slice(0, 14) || p.fieldKey})
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
