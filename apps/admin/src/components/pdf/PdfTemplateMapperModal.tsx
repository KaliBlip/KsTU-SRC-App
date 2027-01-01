'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import {
  CLAIM_MAPPABLE_FIELDS,
  SCHOLARSHIP_MAPPABLE_FIELDS,
  type MappableFieldDefinition,
  type PdfMappedFieldPlacement,
  type PdfTemplateSchema,
} from '@kstu-src/shared';
import { resolveAdminMediaUrl, uploadPdfTemplate } from '@/lib/image-processor';
import { toast } from '@/lib/toast';
import { PillButton } from '@/components/ui/FormControls';
import {
  Check,
  CheckSquare,
  Eye,
  FileText,
  Layers,
  Loader2,
  Move,
  Plus,
  Trash2,
  Type,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from '@/components/icons';

interface PdfTemplateMapperModalProps {
  open: boolean;
  kind: 'scholarship' | 'claim';
  schemeName: string;
  pdfFileKey: string | null;
  initialSchema?: PdfTemplateSchema | null;
  onClose: () => void;
  onSave: (schema: PdfTemplateSchema, newPdfFileKey?: string | null) => void;
}

function isCheckboxField(
  placementOrDef: { fieldKey?: string; key?: string; fieldType?: 'text' | 'checkbox' },
): boolean {
  if (placementOrDef.fieldType === 'checkbox') return true;
  if (placementOrDef.fieldType === 'text') return false;
  const k = placementOrDef.fieldKey || placementOrDef.key || '';
  return k.endsWith('_check');
}

function drawCheckboxMarkOnPage(
  page: PDFPage,
  x: number,
  y: number,
  size: number,
  symbol: 'tick' | 'x' | undefined,
  fontBold: PDFFont,
): void {
  const color = rgb(0.04, 0.08, 0.18);
  if (symbol === 'x') {
    page.drawText('X', {
      x: x + size * 0.1,
      y: y + size * 0.05,
      size: size * 0.95,
      font: fontBold,
      color,
    });
    return;
  }
  const thickness = Math.max(1.5, size * 0.15);
  page.drawLine({
    start: { x: x + size * 0.14, y: y + size * 0.46 },
    end: { x: x + size * 0.42, y: y + size * 0.14 },
    thickness,
    color,
  });
  page.drawLine({
    start: { x: x + size * 0.39, y: y + size * 0.14 },
    end: { x: x + size * 0.88, y: y + size * 0.84 },
    thickness,
    color,
  });
}

function getOfficialPresetPlacements(
  kind: 'scholarship' | 'claim',
): PdfMappedFieldPlacement[] {
  if (kind === 'scholarship') {
    return [
      { fieldKey: 'student_full_name', label: 'Student Full Name', page: 0, xPercent: 26, yPercent: 18.2, fontSize: 10, maxWidthPercent: 60, fieldType: 'text' },
      { fieldKey: 'student_department', label: 'Department', page: 0, xPercent: 21, yPercent: 20.8, fontSize: 10, maxWidthPercent: 32, fieldType: 'text' },
      { fieldKey: 'student_programme', label: 'Academic Programme', page: 0, xPercent: 27, yPercent: 23.5, fontSize: 10, maxWidthPercent: 46, fieldType: 'text' },
      { fieldKey: 'student_number', label: 'Student Index Number', page: 0, xPercent: 24.5, yPercent: 26.1, fontSize: 10, maxWidthPercent: 28, fieldType: 'text' },
      { fieldKey: 'contact_number', label: 'Contact Phone Number', page: 0, xPercent: 26.5, yPercent: 28.8, fontSize: 10, maxWidthPercent: 55, fieldType: 'text' },
      { fieldKey: 'parent_guardian_name', label: 'Parent / Guardian Name', page: 0, xPercent: 31, yPercent: 31.4, fontSize: 10, maxWidthPercent: 55, fieldType: 'text' },
      { fieldKey: 'is_parent_alive_text', label: 'Parent Alive / Deceased (Text)', page: 0, xPercent: 25.5, yPercent: 34.0, fontSize: 10, maxWidthPercent: 55, fieldType: 'text' },
      { fieldKey: 'occupation', label: 'Parent / Guardian Occupation', page: 0, xPercent: 34.5, yPercent: 36.7, fontSize: 10, maxWidthPercent: 52, fieldType: 'text' },
      { fieldKey: 'number_of_siblings', label: 'Number of Siblings', page: 0, xPercent: 26.5, yPercent: 39.3, fontSize: 10, maxWidthPercent: 10, fieldType: 'text' },
      { fieldKey: 'needy_reason', label: 'Reason for Financial Assistance', page: 0, xPercent: 37.5, yPercent: 41.9, fontSize: 9.5, maxWidthPercent: 50, fieldType: 'text' },
      { fieldKey: 'benefited_previously_yes_check', label: 'Benefited Previously — YES Checkbox [✓]', page: 0, xPercent: 53.8, yPercent: 54.4, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
      { fieldKey: 'benefited_previously_no_check', label: 'Benefited Previously — NO Checkbox [✓]', page: 0, xPercent: 66.4, yPercent: 54.4, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
      { fieldKey: 'submitted_date', label: 'Submission Date', page: 0, xPercent: 25, yPercent: 72.3, fontSize: 9.5, maxWidthPercent: 20, fieldType: 'text' },
    ];
  }

  return [
    { fieldKey: 'institution_name', label: '1. Name of Group / Institution', page: 0, xPercent: 27.5, yPercent: 17.0, fontSize: 10, maxWidthPercent: 55, fieldType: 'text' },
    { fieldKey: 'name_of_deceased', label: '2. Name of Deceased', page: 0, xPercent: 20.5, yPercent: 25.3, fontSize: 10, maxWidthPercent: 42, fieldType: 'text' },
    { fieldKey: 'date_of_birth', label: '2. Date of Birth', page: 0, xPercent: 74.5, yPercent: 25.3, fontSize: 10, maxWidthPercent: 20, fieldType: 'text' },
    { fieldKey: 'student_number', label: '2. Student Index / Staff ID', page: 0, xPercent: 20.5, yPercent: 27.6, fontSize: 10, maxWidthPercent: 28, fieldType: 'text' },
    { fieldKey: 'student_department', label: '2. Department / Branch', page: 0, xPercent: 55.5, yPercent: 27.6, fontSize: 10, maxWidthPercent: 38, fieldType: 'text' },
    { fieldKey: 'date_of_death', label: '3. Date of Death', page: 0, xPercent: 19.0, yPercent: 33.9, fontSize: 10, maxWidthPercent: 26, fieldType: 'text' },
    { fieldKey: 'place_of_death_home_check', label: '3. Place of Death: Home — Checkbox [✓]', page: 0, xPercent: 63.4, yPercent: 33.6, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'place_of_death_hospital_check', label: '3. Place of Death: Hospital — Checkbox [✓]', page: 0, xPercent: 75.2, yPercent: 33.6, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'place_of_death', label: '3. Place of Death (Text / Others)', page: 0, xPercent: 83.5, yPercent: 33.9, fontSize: 9, maxWidthPercent: 14, fieldType: 'text' },
    { fieldKey: 'hospital_name', label: '3. Hospital Name', page: 0, xPercent: 19.0, yPercent: 36.2, fontSize: 10, maxWidthPercent: 32, fieldType: 'text' },
    { fieldKey: 'doctor_name', label: '3. Name of Doctor', page: 0, xPercent: 63.5, yPercent: 36.2, fontSize: 10, maxWidthPercent: 30, fieldType: 'text' },
    { fieldKey: 'mortuary_deposited_yes_check', label: '4. Body Deposited at Mortuary: YES — Checkbox [✓]', page: 0, xPercent: 36.9, yPercent: 44.1, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'mortuary_deposited_no_check', label: '4. Body Deposited at Mortuary: NO — Checkbox [✓]', page: 0, xPercent: 46.6, yPercent: 44.1, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'mortuary_name', label: '4. Name of Mortuary', page: 0, xPercent: 21.0, yPercent: 46.7, fontSize: 10, maxWidthPercent: 38, fieldType: 'text' },
    { fieldKey: 'has_body_been_buried_yes_check', label: '4. Has Deceased Been Buried: YES — Checkbox [✓]', page: 0, xPercent: 32.4, yPercent: 48.5, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'has_body_been_buried_no_check', label: '4. Has Deceased Been Buried: NO — Checkbox [✓]', page: 0, xPercent: 44.6, yPercent: 48.5, fontSize: 12, maxWidthPercent: 5, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'burial_date', label: '4. Date of Burial', page: 0, xPercent: 61.5, yPercent: 49.0, fontSize: 10, maxWidthPercent: 28, fieldType: 'text' },
    { fieldKey: 'burial_location', label: '4. Name of Cemetery / Burial Location', page: 0, xPercent: 37.5, yPercent: 51.3, fontSize: 10, maxWidthPercent: 55, fieldType: 'text' },
    { fieldKey: 'religious_body_name', label: '4. Religious Body That Conducted Burial', page: 0, xPercent: 44.5, yPercent: 53.6, fontSize: 10, maxWidthPercent: 48, fieldType: 'text' },
    { fieldKey: 'doc_medical_report_check', label: '5(i) Doc Checklist: Medical Certificate — Checkbox [✓]', page: 0, xPercent: 79.4, yPercent: 62.1, fontSize: 11, maxWidthPercent: 4, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'doc_death_certificate_check', label: '5(ii) Doc Checklist: Death Certificate — Checkbox [✓]', page: 0, xPercent: 79.4, yPercent: 64.1, fontSize: 11, maxWidthPercent: 4, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'doc_police_report_check', label: '5(iii) Doc Checklist: Police Report — Checkbox [✓]', page: 0, xPercent: 79.4, yPercent: 66.1, fontSize: 11, maxWidthPercent: 4, fieldType: 'checkbox', checkSymbol: 'tick' },
    { fieldKey: 'student_full_name', label: '6. Claim Lodged By (Student Full Name)', page: 0, xPercent: 19.0, yPercent: 80.7, fontSize: 10, maxWidthPercent: 32, fieldType: 'text' },
    { fieldKey: 'submitted_date', label: '6. Date Lodged', page: 0, xPercent: 78.0, yPercent: 80.7, fontSize: 10, maxWidthPercent: 16, fieldType: 'text' },
    { fieldKey: 'contact_number', label: '6. Mobile Number', page: 0, xPercent: 19.0, yPercent: 83.0, fontSize: 10, maxWidthPercent: 40, fieldType: 'text' },
  ];
}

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

  page.drawRectangle({ x: 0, y: 841.89 - 74, width: 595.28, height: 74, color: navy });
  page.drawRectangle({ x: 0, y: 841.89 - 77, width: 595.28, height: 3, color: gold });

  page.drawText("KUMASI TECHNICAL UNIVERSITY — STUDENTS' REPRESENTATIVE COUNCIL (KsTU-SRC)", {
    x: 40,
    y: 841.89 - 26,
    size: 10.5,
    font: fontBold,
    color: gold,
  });

  page.drawText(
    (
      schemeName ||
      (kind === 'scholarship'
        ? 'SRC NEEDY SCHOLARSHIP FORM'
        : 'SIC LIFE INSURANCE CLAIM FORM')
    ).toUpperCase(),
    {
      x: 40,
      y: 841.89 - 45,
      size: 12,
      font: fontBold,
      color: rgb(1, 1, 1),
    },
  );

  page.drawText(
    'OFFICIAL APPLICATION TEMPLATE · OFFICE OF THE DEAN OF STUDENTS SUBMISSION COPY',
    {
      x: 40,
      y: 841.89 - 61,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.88, 0.92, 0.98),
    },
  );

  const fields = (
    kind === 'scholarship' ? SCHOLARSHIP_MAPPABLE_FIELDS : CLAIM_MAPPABLE_FIELDS
  ).filter((f) => f.fieldType !== 'checkbox');

  fields.forEach((field, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const xPercent = col === 0 ? 18 : 56;
    const yPercent = Math.min(88, 18 + row * 6.0);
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

  page.drawText(
    'STUDENT SIGNATURE: _______________________     SRC WELFARE / DEAN STAMP: _______________________',
    {
      x: 40,
      y: 42,
      size: 8.5,
      font: fontBold,
      color: slate700,
    },
  );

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
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'text' | 'checkbox'>('all');
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  const [pageCount, setPageCount] = useState<number>(initialSchema?.pageCount || 1);
  const [pageDimensions, setPageDimensions] = useState<
    Array<{ width: number; height: number }>
  >(initialSchema?.pageDimensions || [{ width: 595.28, height: 841.89 }]);
  const [acroFields, setAcroFields] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [placements, setPlacements] = useState<PdfMappedFieldPlacement[]>(
    initialSchema?.placements?.length
      ? initialSchema.placements
      : getOfficialPresetPlacements(kind),
  );
  const [appendEndorsementPage, setAppendEndorsementPage] = useState<boolean>(
    initialSchema?.appendOfficialEndorsementPage !== false,
  );
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(
    initialSchema?.placements?.[0]?.fieldKey || mappableFields[0]?.key || null,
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
    const initialList = initialSchema?.placements?.length
      ? initialSchema.placements
      : getOfficialPresetPlacements(kind);
    setPlacements(initialList);
    setAppendEndorsementPage(
      initialSchema?.appendOfficialEndorsementPage !== false,
    );
    setCurrentPage(0);
    setUploadNotice(null);
    setSelectedFieldKey(initialList[0]?.fieldKey || mappableFields[0]?.key || null);
  }, [open, pdfFileKey, initialSchema, kind, mappableFields]);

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

    const isCheck = isCheckboxField(fieldMeta);
    const fieldsOnPage = placements.filter((p) => p.page === currentPage);
    const defaultY = Math.min(88, 18 + fieldsOnPage.length * 4.5);

    const nextPlacement: PdfMappedFieldPlacement = {
      fieldKey: fieldMeta.key,
      label: fieldMeta.label,
      page: currentPage,
      xPercent: isCheck ? 50 : 24,
      yPercent: Number(defaultY.toFixed(1)),
      fontSize: isCheck ? 12 : 10,
      maxWidthPercent: isCheck ? 5 : fieldMeta.key === 'needy_reason' ? 55 : 38,
      fieldType: isCheck ? 'checkbox' : 'text',
      checkSymbol: 'tick',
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
    const preset = getOfficialPresetPlacements(kind);
    setPlacements(preset);
    setCurrentPage(0);
    setSelectedFieldKey(preset[0]?.fieldKey || null);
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
    const clampedX = Number(Math.max(1, Math.min(96, rawX)).toFixed(1));
    const clampedY = Number(Math.max(1, Math.min(96, rawY)).toFixed(1));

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
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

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
        const fontSize = Math.min(Math.max(Number(p.fontSize) || 10, 6), 28);
        const x = (p.xPercent / 100) * pageW;
        const y = pageH - (p.yPercent / 100) * pageH - fontSize;

        if (isCheckboxField(p)) {
          const sampleVal = (sampleMap[p.fieldKey] || '').toLowerCase();
          const shouldTick =
            sampleVal === 'true' ||
            sampleVal === '1' ||
            sampleVal === 'yes' ||
            p.fieldKey === selectedFieldKey;
          if (shouldTick) {
            drawCheckboxMarkOnPage(
              page,
              x,
              Math.max(8, y),
              fontSize,
              p.checkSymbol,
              fontBold,
            );
          }
          continue;
        }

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
      toast.error(
        'Sample Preview Failed',
        err instanceof Error
          ? err.message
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

  const filteredCatalog: MappableFieldDefinition[] = mappableFields.filter(
    (f) => {
      if (catalogFilter === 'all') return true;
      const isCheck = isCheckboxField(f);
      return catalogFilter === 'checkbox' ? isCheck : !isCheck;
    },
  );

  const currentDim = pageDimensions[currentPage] || {
    width: 595.28,
    height: 841.89,
  };
  const aspectRatio = `${currentDim.width} / ${currentDim.height}`;
  const canvasWidthPx = Math.round(760 * (zoomPercent / 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Map PDF Form Fields"
      className="fixed inset-0 z-50 w-screen h-screen bg-white flex flex-col overflow-hidden"
    >
      {/* Full-Screen Top Bar */}
      <div className="px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-[#1E45FB]" />
            <h2 className="text-lg font-display text-slate-900">
              PDF Template Field Mapper — {schemeName || 'Untitled Scheme'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EEF2FF] text-[#1E45FB]">
              Full-Screen Designer
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a Text Field or Yes/No Checkbox on the left, then click or drag it onto the exact line or checkbox square on the PDF.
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
            <span>Reset Official Preset Layout</span>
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
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Exit Full Screen</span>
          </button>
        </div>
      </div>

      {/* Full-Screen Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* Left Sidebar: Field Catalog & Properties */}
        <div className="lg:col-span-4 xl:col-span-3 border-r border-slate-200 flex flex-col min-h-0 bg-white">
          <div className="p-3.5 border-b border-slate-100">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={appendEndorsementPage}
                onChange={(e) => setAppendEndorsementPage(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1E45FB] focus:ring-[#1E45FB]"
              />
              <span className="text-xs text-slate-700 leading-snug">
                <strong className="text-slate-900 block">
                  Append Official KsTU SRC &amp; Dean of Students Endorsement Sheet
                </strong>
                Attaches a print-ready summary &amp; signature page (Student, SRC Welfare, and Dean of Students stamp boxes) to every generated PDF.
              </span>
            </label>
          </div>

          {/* Active Field Inspector */}
          {activePlacement ? (
            <div className="p-3.5 bg-[#EEF2FF]/60 border-b border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E45FB] truncate">
                  {activePlacement.label}
                </span>
                <button
                  type="button"
                  onClick={() => removeField(activePlacement.fieldKey)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>

              {/* Field Type & Checkbox Style Switcher */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">Field Mode</label>
                  <select
                    value={isCheckboxField(activePlacement) ? 'checkbox' : 'text'}
                    onChange={(e) => {
                      const nextMode = e.target.value as 'text' | 'checkbox';
                      updateActivePlacement({
                        fieldType: nextMode,
                        fontSize: nextMode === 'checkbox' ? 12 : 10,
                        maxWidthPercent:
                          nextMode === 'checkbox'
                            ? 5
                            : activePlacement.maxWidthPercent || 35,
                      });
                    }}
                    className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-slate-900 font-medium"
                  >
                    <option value="text">Text Value</option>
                    <option value="checkbox">Yes/No Checkbox [✓]</option>
                  </select>
                </div>

                {isCheckboxField(activePlacement) ? (
                  <div>
                    <label className="text-slate-500 block mb-1">
                      Checkmark Symbol
                    </label>
                    <select
                      value={activePlacement.checkSymbol || 'tick'}
                      onChange={(e) =>
                        updateActivePlacement({
                          checkSymbol: e.target.value as 'tick' | 'x',
                        })
                      }
                      className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-slate-900 font-medium"
                    >
                      <option value="tick">Checkmark Tick (✓)</option>
                      <option value="x">Bold Cross (X)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-slate-500 block mb-1">
                      Max Width (%)
                    </label>
                    <input
                      type="number"
                      min={5}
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
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">X (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={98}
                    step={0.2}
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
                    step={0.2}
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
                  <label className="text-slate-500 block mb-1">
                    {isCheckboxField(activePlacement)
                      ? 'Tick Size (pt)'
                      : 'Font (pt)'}
                  </label>
                  <input
                    type="number"
                    min={7}
                    max={24}
                    value={activePlacement.fontSize}
                    onChange={(e) =>
                      updateActivePlacement({
                        fontSize: Number(e.target.value),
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

          {/* Catalog Filter Pills */}
          <div className="px-3 pt-2.5 pb-1.5 border-b border-slate-100 flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${mappableFields.length})` },
                {
                  id: 'text',
                  label: `Text (${mappableFields.filter((f) => !isCheckboxField(f)).length})`,
                },
                {
                  id: 'checkbox',
                  label: `Yes/No Checkboxes (${mappableFields.filter((f) => isCheckboxField(f)).length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCatalogFilter(tab.id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  catalogFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Field List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {filteredCatalog.map((f) => {
              const placed = placements.find((p) => p.fieldKey === f.key);
              const isSelected = selectedFieldKey === f.key;
              const isCheck = isCheckboxField(placed || f);
              return (
                <div
                  key={f.key}
                  onClick={() => addOrSelectField(f.key)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-[background-color,border-color,color] duration-150 ease-[var(--ease-out)] cursor-pointer ${
                    isSelected
                      ? 'border-[#1E45FB] bg-[#EEF2FF]/70 text-slate-900'
                      : placed
                        ? 'border-emerald-200 bg-emerald-50/40 text-slate-900 hover:border-emerald-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {isCheck ? (
                      <CheckSquare className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                    ) : (
                      <Type className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{f.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {isCheck
                          ? 'Stamps [✓] inside PDF checkbox square'
                          : `e.g. ${f.sample}`}
                      </p>
                    </div>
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

        {/* Right Panel: Full-Screen Visual PDF Page Canvas */}
        <div className="lg:col-span-8 xl:col-span-9 bg-slate-100 flex flex-col min-h-0">
          {/* Page & Zoom Switcher Toolbar */}
          <div className="px-5 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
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

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setZoomPercent((z) => Math.max(75, z - 15))}
                  title="Zoom out"
                  className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-white text-slate-700 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-semibold text-slate-700 tabular-nums">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomPercent((z) => Math.min(160, z + 15))}
                  title="Zoom in"
                  className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-white text-slate-700 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              <span className="text-slate-500 hidden sm:inline">
                {usingGeneratedTemplate
                  ? 'Official KsTU SRC Standard Template active'
                  : 'Official R2 PDF Template loaded · Drag fields or [✓] checkboxes onto the form'}
              </span>
            </div>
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
              style={{
                aspectRatio,
                width: `${canvasWidthPx}px`,
                maxWidth: '100%',
              }}
              className="relative bg-white shadow-2xl border border-slate-300 select-none overflow-hidden cursor-crosshair shrink-0"
            >
              {/* Validated In-Memory Blob PDF Backdrop */}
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

              {/* Placed Field & Checkbox Badges on Current Page */}
              {placements
                .filter((p) => p.page === currentPage)
                .map((p) => {
                  const isSelected = selectedFieldKey === p.fieldKey;
                  const isCheck = isCheckboxField(p);
                  const meta = mappableFields.find(
                    (m) => m.key === p.fieldKey,
                  );

                  if (isCheck) {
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
                        }}
                        className="absolute z-20 flex items-center gap-1 cursor-move group"
                      >
                        <div
                          className={`w-5 h-5 rounded-xs border-2 flex items-center justify-center text-xs font-bold shadow-xs transition-[background-color,border-color,color] duration-150 ease-[var(--ease-out)] ${
                            isSelected
                              ? 'bg-[#1E45FB] text-white border-[#1E45FB] ring-2 ring-[#1E45FB]/40'
                              : 'bg-purple-600/90 text-white border-purple-700 hover:bg-purple-700'
                          }`}
                        >
                          {p.checkSymbol === 'x' ? 'X' : '✓'}
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap shadow-xs ${
                            isSelected
                              ? 'bg-[#1E45FB] text-white'
                              : 'bg-purple-950/85 text-white'
                          }`}
                        >
                          {p.label.replace(/—?\s*Checkbox\s*\[✓\]/i, '').trim()}
                        </span>
                      </div>
                    );
                  }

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
                      className={`absolute z-10 px-2 py-0.5 rounded border text-[11px] leading-tight shadow-xs flex items-center gap-1.5 cursor-move transition-shadow ${
                        isSelected
                          ? 'bg-[#1E45FB] text-white border-[#1E45FB] ring-2 ring-[#1E45FB]/30'
                          : 'bg-amber-50/95 text-slate-900 border-amber-500 hover:bg-amber-100'
                      }`}
                    >
                      <Move className="h-3 w-3 shrink-0 opacity-75" />
                      <span className="font-semibold truncate">{p.label}</span>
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
  );
}
