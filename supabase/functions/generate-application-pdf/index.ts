/**
 * Supabase Edge Function: `generate-application-pdf`
 *
 * Generates an official, print-ready filled PDF for a submitted Scholarship
 * Application or Welfare/Insurance Claim using `pdf-lib`:
 * 1. If the scheme (`scholarship_types` / `claim_types`) has an uploaded PDF
 *    template (`pdf_file`), loads the base PDF from R2, fills any matching
 *    AcroForm fields, overlays all admin-mapped coordinate fields from
 *    `pdf_template_schema`, and appends an official KsTU SRC / Dean of Students
 *    verification & signature page.
 * 2. If the scheme has no uploaded PDF template, generates a complete,
 *    publication-grade official KsTU SRC / Dean of Students Dossier PDF.
 * 3. Stores the generated PDF inside the private Cloudflare R2 vault
 *    (`kstu-src-scholarships` / `kstu-src-claims`), records `generated_pdf_path`
 *    on the application row and an `application_documents` / `claim_documents`
 *    entry (`GENERATED_APPLICATION_PDF`), and returns a presigned download URL.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import {
  PDFDocument,
  PDFFont,
  PDFPage,
  StandardFonts,
  rgb,
} from 'https://esm.sh/pdf-lib@1.17.1';
import {
  createR2PresignedGetUrl,
  createR2PresignedPutUrl,
} from '../_shared/aws-sigv4.ts';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

interface PdfMappedFieldPlacement {
  fieldKey: string;
  label: string;
  page: number;
  xPercent: number;
  yPercent: number;
  fontSize: number;
  maxWidthPercent: number;
  fieldType?: 'text' | 'checkbox';
  checkSymbol?: 'tick' | 'x';
  acroFieldName?: string | null;
}

function drawCheckboxMark(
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

interface PdfTemplateSchema {
  version: 1;
  pageCount?: number;
  pageDimensions?: Array<{ width: number; height: number }>;
  appendOfficialEndorsementPage?: boolean;
  placements: PdfMappedFieldPlacement[];
}

interface GeneratePdfBody {
  kind?: 'scholarship' | 'claim';
  applicationId?: number | string;
}

function sanitizePdfText(input: unknown): string {
  const raw = input === null || input === undefined ? '' : String(input);
  // WinAnsiEncoding safe normalization for StandardFonts.Helvetica
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ')
    .trim();
}

function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  const cleaned = sanitizePdfText(text);
  if (!cleaned) return ['—'];
  const paragraphs = cleaned.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }

  return lines.length > 0 ? lines : ['—'];
}

function resolveTemplateUrl(
  r2PublicUrl: string,
  folder: 'scholarship_pdfs' | 'claim_pdfs',
  rawKey?: string | null,
): string | null {
  if (!rawKey || rawKey === '1') return null;
  if (/^https?:\/\//i.test(rawKey)) return rawKey;
  const clean = rawKey.replace(/^\/+/, '');
  if (clean.startsWith(`${folder}/`) || clean.startsWith('forms/')) {
    return `${r2PublicUrl}/${clean}`;
  }
  return `${r2PublicUrl}/${folder}/${clean}`;
}

function drawOfficialDossierPage(
  pdfDoc: PDFDocument,
  fontRegular: PDFFont,
  fontBold: PDFFont,
  options: {
    kind: 'scholarship' | 'claim';
    referenceNumber: string;
    schemeName: string;
    status: string;
    submittedDate: string;
    approvedBy: string;
    approvedDate: string;
    rejectionReason: string;
    sections: Array<{
      title: string;
      rows: Array<[string, string]>;
    }>;
    longTextSection?: { title: string; body: string } | null;
    attachedDocs: Array<{ type: string; filename: string }>;
  },
): PDFPage {
  const PAGE_WIDTH = 595.28; // A4 width in pt
  const PAGE_HEIGHT = 841.89; // A4 height in pt
  const MARGIN = 40;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const navy = rgb(0, 0.129, 0.278); // #002147 KsTU Navy
  const gold = rgb(0.831, 0.686, 0.216); // #D4AF37 KsTU Gold
  const slate900 = rgb(0.06, 0.09, 0.16);
  const slate600 = rgb(0.39, 0.45, 0.55);
  const slate200 = rgb(0.88, 0.91, 0.94);
  const bgLight = rgb(0.97, 0.98, 0.99);

  // Top Header Banner
  const headerHeight = 76;
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - headerHeight,
    width: PAGE_WIDTH,
    height: headerHeight,
    color: navy,
  });
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - headerHeight - 3,
    width: PAGE_WIDTH,
    height: 3,
    color: gold,
  });

  page.drawText('KUMASI TECHNICAL UNIVERSITY — STUDENTS\' REPRESENTATIVE COUNCIL (KsTU-SRC)', {
    x: MARGIN,
    y: PAGE_HEIGHT - 26,
    size: 10.5,
    font: fontBold,
    color: gold,
  });

  const docMainTitle =
    options.kind === 'scholarship'
      ? 'OFFICIAL STUDENT SCHOLARSHIP APPLICATION & DEAN OF STUDENTS DOSSIER'
      : 'OFFICIAL STUDENT WELFARE / SIC INSURANCE CLAIM & DEAN OF STUDENTS DOSSIER';

  page.drawText(docMainTitle, {
    x: MARGIN,
    y: PAGE_HEIGHT - 44,
    size: 11.5,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(
    `Scheme: ${sanitizePdfText(options.schemeName)}   |   Ref: ${sanitizePdfText(options.referenceNumber)}`,
    {
      x: MARGIN,
      y: PAGE_HEIGHT - 61,
      size: 9,
      font: fontRegular,
      color: rgb(0.88, 0.92, 0.98),
    },
  );

  let cursorY = PAGE_HEIGHT - headerHeight - 20;

  // Summary Metadata Bar
  const metaBoxHeight = 44;
  page.drawRectangle({
    x: MARGIN,
    y: cursorY - metaBoxHeight,
    width: CONTENT_WIDTH,
    height: metaBoxHeight,
    color: bgLight,
    borderColor: slate200,
    borderWidth: 1,
  });

  const metaCols: Array<[string, string]> = [
    ['REFERENCE NO.', options.referenceNumber],
    ['DATE SUBMITTED', options.submittedDate],
    ['APPLICATION STATUS', options.status.toUpperCase()],
    ['REVIEWED BY', options.approvedBy || 'Pending SRC Review'],
  ];

  const colW = CONTENT_WIDTH / metaCols.length;
  metaCols.forEach(([label, val], idx) => {
    const colX = MARGIN + idx * colW + 10;
    page.drawText(label, {
      x: colX,
      y: cursorY - 16,
      size: 7,
      font: fontBold,
      color: slate600,
    });
    page.drawText(sanitizePdfText(val).slice(0, 26) || '—', {
      x: colX,
      y: cursorY - 31,
      size: 9.5,
      font: fontBold,
      color: slate900,
    });
  });

  cursorY -= metaBoxHeight + 16;

  // Render Key-Value Sections in 2-Column Grid
  for (const section of options.sections) {
    page.drawRectangle({
      x: MARGIN,
      y: cursorY - 18,
      width: CONTENT_WIDTH,
      height: 18,
      color: rgb(0.93, 0.95, 0.98),
    });
    page.drawText(sanitizePdfText(section.title).toUpperCase(), {
      x: MARGIN + 8,
      y: cursorY - 13,
      size: 8.5,
      font: fontBold,
      color: navy,
    });
    cursorY -= 24;

    const pairs = section.rows;
    const halfW = (CONTENT_WIDTH - 16) / 2;
    for (let i = 0; i < pairs.length; i += 2) {
      const left = pairs[i];
      const right = pairs[i + 1];

      page.drawText(sanitizePdfText(left[0]), {
        x: MARGIN + 4,
        y: cursorY - 9,
        size: 7.5,
        font: fontBold,
        color: slate600,
      });
      const leftLines = wrapTextLines(left[1] || '—', fontRegular, 9.5, halfW - 8);
      page.drawText(leftLines[0], {
        x: MARGIN + 4,
        y: cursorY - 21,
        size: 9.5,
        font: fontRegular,
        color: slate900,
      });

      if (right) {
        const rightX = MARGIN + halfW + 16;
        page.drawText(sanitizePdfText(right[0]), {
          x: rightX,
          y: cursorY - 9,
          size: 7.5,
          font: fontBold,
          color: slate600,
        });
        const rightLines = wrapTextLines(right[1] || '—', fontRegular, 9.5, halfW - 8);
        page.drawText(rightLines[0], {
          x: rightX,
          y: cursorY - 21,
          size: 9.5,
          font: fontRegular,
          color: slate900,
        });
      }

      page.drawLine({
        start: { x: MARGIN, y: cursorY - 27 },
        end: { x: MARGIN + CONTENT_WIDTH, y: cursorY - 27 },
        thickness: 0.5,
        color: slate200,
      });
      cursorY -= 31;
    }

    cursorY -= 6;
  }

  // Long text section (e.g. Reason for Financial Assistance)
  if (options.longTextSection && cursorY > 210) {
    page.drawRectangle({
      x: MARGIN,
      y: cursorY - 18,
      width: CONTENT_WIDTH,
      height: 18,
      color: rgb(0.93, 0.95, 0.98),
    });
    page.drawText(sanitizePdfText(options.longTextSection.title).toUpperCase(), {
      x: MARGIN + 8,
      y: cursorY - 13,
      size: 8.5,
      font: fontBold,
      color: navy,
    });
    cursorY -= 26;

    const lines = wrapTextLines(
      options.longTextSection.body,
      fontRegular,
      9,
      CONTENT_WIDTH - 16,
    ).slice(0, 6);

    for (const line of lines) {
      page.drawText(line, {
        x: MARGIN + 6,
        y: cursorY - 10,
        size: 9,
        font: fontRegular,
        color: slate900,
      });
      cursorY -= 13;
    }
    cursorY -= 8;
  }

  // Supporting Documents Checklist
  if (cursorY > 175) {
    page.drawRectangle({
      x: MARGIN,
      y: cursorY - 18,
      width: CONTENT_WIDTH,
      height: 18,
      color: rgb(0.93, 0.95, 0.98),
    });
    page.drawText('ATTACHED SUPPORTING DOCUMENTS ON FILE', {
      x: MARGIN + 8,
      y: cursorY - 13,
      size: 8.5,
      font: fontBold,
      color: navy,
    });
    cursorY -= 24;

    const docEntries = options.attachedDocs.filter(
      (d) => d.type !== 'GENERATED_APPLICATION_PDF',
    );
    if (docEntries.length === 0) {
      page.drawText('No additional attachments uploaded.', {
        x: MARGIN + 6,
        y: cursorY - 10,
        size: 8.5,
        font: fontRegular,
        color: slate600,
      });
      cursorY -= 16;
    } else {
      for (const doc of docEntries.slice(0, 4)) {
        page.drawText(
          `[X] ${sanitizePdfText(doc.type)}: ${sanitizePdfText(doc.filename).slice(0, 60)}`,
          {
            x: MARGIN + 6,
            y: cursorY - 10,
            size: 8.5,
            font: fontRegular,
            color: slate900,
          },
        );
        cursorY -= 13;
      }
    }
  }

  // Official Signature & Stamp Blocks at Bottom (for Dean of Students submission)
  const sigBoxY = 52;
  const sigBoxHeight = 74;
  const sigBoxWidth = (CONTENT_WIDTH - 20) / 3;

  const sigTitles = [
    ['1. STUDENT APPLICANT', 'Signature & Date'],
    ['2. KsTU SRC WELFARE / EXEC', 'Signature, Stamp & Date'],
    ['3. DEAN OF STUDENTS OFFICE', 'Official Endorsement & Stamp'],
  ];

  sigTitles.forEach(([title, sub], idx) => {
    const boxX = MARGIN + idx * (sigBoxWidth + 10);
    page.drawRectangle({
      x: boxX,
      y: sigBoxY,
      width: sigBoxWidth,
      height: sigBoxHeight,
      color: bgLight,
      borderColor: slate200,
      borderWidth: 1,
    });
    page.drawText(title, {
      x: boxX + 8,
      y: sigBoxY + sigBoxHeight - 14,
      size: 7.5,
      font: fontBold,
      color: navy,
    });
    page.drawLine({
      start: { x: boxX + 8, y: sigBoxY + 22 },
      end: { x: boxX + sigBoxWidth - 8, y: sigBoxY + 22 },
      thickness: 0.7,
      color: slate600,
    });
    page.drawText(sub, {
      x: boxX + 8,
      y: sigBoxY + 9,
      size: 7,
      font: fontRegular,
      color: slate600,
    });
  });

  // Footer
  page.drawText(
    `Generated by KsTU SRC Connect Official Platform · Reference ${sanitizePdfText(options.referenceNumber)} · Verify at admin.src-kstu.com`,
    {
      x: MARGIN,
      y: 26,
      size: 7.5,
      font: fontRegular,
      color: slate600,
    },
  );

  return page;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, {}, req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const r2AccountId = Deno.env.get('R2_ACCOUNT_ID');
  const r2AccessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const r2SecretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
  const r2ScholarshipsBucket =
    Deno.env.get('R2_SCHOLARSHIPS_BUCKET') || 'kstu-src-scholarships';
  const r2ClaimsBucket =
    Deno.env.get('R2_CLAIMS_BUCKET') || 'kstu-src-claims';
  const r2PublicUrl = (
    Deno.env.get('R2_PUBLIC_URL') ||
    'https://pub-65427695b0e5424880c56569c6cf0692.r2.dev'
  ).replace(/\/+$/, '');

  if (
    !supabaseUrl ||
    !supabaseAnonKey ||
    !supabaseServiceKey ||
    !r2AccountId ||
    !r2AccessKeyId ||
    !r2SecretAccessKey
  ) {
    return jsonResponse(
      { error: 'PDF generation service environment not configured' },
      500,
      {},
      req,
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401, {}, req);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const adminClient = createClient(supabaseUrl, supabaseServiceKey);

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Invalid or expired session token' }, 401, {}, req);
  }

  let body: GeneratePdfBody;
  try {
    body = (await req.json()) as GeneratePdfBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, {}, req);
  }

  const kind = body.kind === 'claim' ? 'claim' : 'scholarship';
  const appId = Number(body.applicationId);
  if (!Number.isFinite(appId) || appId <= 0) {
    return jsonResponse({ error: 'Valid applicationId is required' }, 400, {}, req);
  }

  const { data: callerProfile, error: callerProfileError } = await adminClient
    .from('profiles')
    .select('id, role, status')
    .eq('id', user.id)
    .maybeSingle();

  if (callerProfileError || !callerProfile || callerProfile.status !== 1) {
    return jsonResponse({ error: 'An active account is required to access application files.' }, 403, {}, req);
  }

  const isStaff =
    callerProfile.role === 'admin' || callerProfile.role === 'exec';

  let studentId = '';
  let schemeName = '';
  let schemePdfFile: string | null = null;
  let schemeTemplate: PdfTemplateSchema | null = null;
  let fieldValues: Record<string, string> = {};
  let dossierSections: Array<{ title: string; rows: Array<[string, string]> }> = [];
  let longTextSection: { title: string; body: string } | null = null;
  let attachedDocs: Array<{ type: string; filename: string }> = [];
  let referenceNumber = '';
  let statusStr = 'pending';
  let submittedDate = '';
  let approvedBy = '';
  let approvedDate = '';
  let rejectionReason = '';

  if (kind === 'scholarship') {
    const { data: appRow, error: appErr } = await adminClient
      .from('scholarship_applications')
      .select('*, scholarship_types(*), application_documents(*)')
      .eq('id', appId)
      .maybeSingle();

    if (appErr || !appRow) {
      return jsonResponse({ error: 'Scholarship application not found' }, 404, {}, req);
    }

    studentId = String(appRow.student_id);
    if (studentId !== user.id && !isStaff) {
      return jsonResponse({ error: 'Forbidden' }, 403, {}, req);
    }

    const scheme = appRow.scholarship_types as {
      name?: string;
      pdf_file?: string | null;
      pdf_template_schema?: PdfTemplateSchema | null;
    } | null;

    const year = new Date(appRow.created_at || Date.now()).getFullYear();
    referenceNumber = `SRC-SCH-${year}-${String(appRow.id).padStart(4, '0')}`;
    schemeName = scheme?.name || 'KsTU SRC Scholarship';
    schemePdfFile = scheme?.pdf_file ?? null;
    schemeTemplate = scheme?.pdf_template_schema ?? null;
    statusStr = String(appRow.application_status || 'pending');
    submittedDate = new Date(appRow.created_at || Date.now())
      .toISOString()
      .slice(0, 10);
    approvedBy = String(appRow.approved_by_name || '');
    approvedDate = appRow.approved_at
      ? new Date(appRow.approved_at).toISOString().slice(0, 10)
      : '';
    rejectionReason = String(appRow.rejection_reason || '');

    const parentAlive = Boolean(appRow.is_parent_alive);
    const benefitedPrev = Boolean(appRow.benefited_previously);

    fieldValues = {
      reference_number: referenceNumber,
      scheme_name: schemeName,
      student_full_name: String(appRow.student_full_name || ''),
      student_number: String(appRow.student_number || ''),
      contact_number: String(appRow.contact_number || ''),
      student_department: String(appRow.student_department || ''),
      student_programme: String(appRow.student_programme || ''),
      parent_guardian_name: String(appRow.parent_guardian_name || ''),
      occupation: String(appRow.occupation || ''),
      is_parent_alive_text: parentAlive ? 'Alive' : 'Deceased',
      is_parent_alive_yes_check: parentAlive ? 'true' : '',
      is_parent_alive_no_check: !parentAlive ? 'true' : '',
      number_of_siblings: String(appRow.number_of_siblings ?? 0),
      benefited_previously_text: benefitedPrev ? 'Yes' : 'No',
      benefited_previously_yes_check: benefitedPrev ? 'true' : '',
      benefited_previously_no_check: !benefitedPrev ? 'true' : '',
      needy_reason: String(appRow.needy_reason || ''),
      submitted_date: submittedDate,
      application_status_upper: statusStr.toUpperCase(),
      approved_by_name: approvedBy || 'Pending Review',
    };

    dossierSections = [
      {
        title: '1. Applicant Personal & Academic Particulars',
        rows: [
          ['Full Name', fieldValues.student_full_name],
          ['Index Number', fieldValues.student_number],
          ['Contact Phone', fieldValues.contact_number],
          ['Department', fieldValues.student_department],
          ['Academic Programme', fieldValues.student_programme],
          ['Previously Benefited?', fieldValues.benefited_previously_text],
        ],
      },
      {
        title: '2. Parent / Guardian & Household Particulars',
        rows: [
          ['Parent / Guardian Name', fieldValues.parent_guardian_name],
          ['Guardian Occupation', fieldValues.occupation],
          ['Is Parent / Guardian Alive?', fieldValues.is_parent_alive_text],
          ['Number of Siblings', fieldValues.number_of_siblings],
        ],
      },
    ];

    longTextSection = {
      title: '3. Statement of Financial Need',
      body: fieldValues.needy_reason || '—',
    };

    const docs = (appRow.application_documents ?? []) as Array<{
      document_type: string;
      original_filename: string;
    }>;
    attachedDocs = docs.map((d) => ({
      type: d.document_type,
      filename: d.original_filename,
    }));
  } else {
    const { data: claimRow, error: claimErr } = await adminClient
      .from('claims')
      .select('*, claim_types(*), claim_documents(*)')
      .eq('id', appId)
      .maybeSingle();

    if (claimErr || !claimRow) {
      return jsonResponse({ error: 'Welfare claim not found' }, 404, {}, req);
    }

    studentId = String(claimRow.student_id);
    if (studentId !== user.id && !isStaff) {
      return jsonResponse({ error: 'Forbidden' }, 403, {}, req);
    }

    const scheme = claimRow.claim_types as {
      name?: string;
      pdf_file?: string | null;
      pdf_template_schema?: PdfTemplateSchema | null;
    } | null;

    const year = new Date(claimRow.created_at || Date.now()).getFullYear();
    referenceNumber = `SRC-CLM-${year}-${String(claimRow.id).padStart(4, '0')}`;
    schemeName = scheme?.name || 'KsTU SRC / SIC Life Insurance Claim';
    schemePdfFile = scheme?.pdf_file ?? null;
    schemeTemplate = scheme?.pdf_template_schema ?? null;
    statusStr = String(claimRow.application_status || 'pending');
    submittedDate = new Date(claimRow.created_at || Date.now())
      .toISOString()
      .slice(0, 10);
    approvedBy = String(claimRow.approved_by_name || '');
    approvedDate = claimRow.approved_at
      ? new Date(claimRow.approved_at).toISOString().slice(0, 10)
      : '';
    rejectionReason = String(claimRow.rejection_reason || '');

    const docs = (claimRow.claim_documents ?? []) as Array<{
      document_type: string;
      original_filename: string;
    }>;
    attachedDocs = docs.map((d) => ({
      type: d.document_type,
      filename: d.original_filename,
    }));

    const docTypesSet = new Set(docs.map((d) => d.document_type));
    const hasBuried = Boolean(claimRow.has_body_been_buried);
    const hasMortuary = Boolean(String(claimRow.mortuary_name || '').trim());
    const hasHospital =
      Boolean(String(claimRow.hospital_name || '').trim()) ||
      /hospital|clinic|medical|kath|centre|center/i.test(
        String(claimRow.place_of_death || ''),
      );
    const isHomeDeath =
      !hasHospital && /home|house|residence/i.test(String(claimRow.place_of_death || ''));

    fieldValues = {
      reference_number: referenceNumber,
      scheme_name: schemeName,
      institution_name: 'Kumasi Technical University SRC',
      student_full_name: String(claimRow.student_full_name || ''),
      student_number: String(claimRow.student_number || ''),
      level: String(claimRow.level || ''),
      contact_number: String(claimRow.contact_number || ''),
      date_of_birth: String(claimRow.date_of_birth || ''),
      student_department: String(claimRow.student_department || ''),
      student_programme: String(claimRow.student_programme || ''),
      name_of_deceased: String(claimRow.name_of_deceased || ''),
      relation_to_deceased: String(claimRow.relation_to_deceased || ''),
      date_of_death: String(claimRow.date_of_death || ''),
      place_of_death: String(claimRow.place_of_death || ''),
      place_of_death_home_check: isHomeDeath ? 'true' : '',
      place_of_death_hospital_check: hasHospital ? 'true' : '',
      hospital_name: String(claimRow.hospital_name || ''),
      doctor_name: String(claimRow.doctor_name || ''),
      mortuary_name: String(claimRow.mortuary_name || ''),
      mortuary_deposited_yes_check: hasMortuary ? 'true' : '',
      mortuary_deposited_no_check: !hasMortuary ? 'true' : '',
      religious_body_name: String(claimRow.religious_body_name || ''),
      has_body_been_buried_text: hasBuried ? 'Yes' : 'No',
      has_body_been_buried_yes_check: hasBuried ? 'true' : '',
      has_body_been_buried_no_check: !hasBuried ? 'true' : '',
      burial_location: String(claimRow.burial_location || ''),
      burial_date: String(claimRow.burial_date || ''),
      doc_medical_report_check: docTypesSet.has('MEDICAL_REPORT') ? 'true' : '',
      doc_death_certificate_check: docTypesSet.has('DEATH_CERTIFICATE') ? 'true' : '',
      doc_police_report_check: docTypesSet.has('POLICE_REPORT') ? 'true' : '',
      submitted_date: submittedDate,
      application_status_upper: statusStr.toUpperCase(),
      approved_by_name: approvedBy || 'Pending Review',
    };

    dossierSections = [
      {
        title: '1. Student Claimant Particulars',
        rows: [
          ['Full Name', fieldValues.student_full_name],
          ['Index Number', fieldValues.student_number],
          ['Academic Level', fieldValues.level],
          ['Contact Phone', fieldValues.contact_number],
          ['Date of Birth', fieldValues.date_of_birth],
          ['Department', fieldValues.student_department],
          ['Academic Programme', fieldValues.student_programme],
          ['Submission Date', fieldValues.submitted_date],
        ],
      },
      {
        title: '2. Deceased, Medical & Burial Particulars',
        rows: [
          ['Name of Deceased', fieldValues.name_of_deceased],
          ['Relation to Deceased', fieldValues.relation_to_deceased],
          ['Date of Death', fieldValues.date_of_death],
          ['Place of Death', fieldValues.place_of_death],
          ['Hospital Name', fieldValues.hospital_name],
          ['Attending Doctor', fieldValues.doctor_name],
          ['Mortuary Name', fieldValues.mortuary_name],
          ['Religious Body', fieldValues.religious_body_name],
          ['Has Body Been Buried?', fieldValues.has_body_been_buried_text],
          [
            'Burial Location & Date',
            [fieldValues.burial_location, fieldValues.burial_date]
              .filter(Boolean)
              .join(' · ') || '—',
          ],
        ],
      },
    ];
  }

  // Build PDF Document
  let pdfDoc: PDFDocument | null = null;
  let loadedTemplate = false;

  const templateFolder =
    kind === 'scholarship' ? 'scholarship_pdfs' : 'claim_pdfs';
  const templateUrl = resolveTemplateUrl(
    r2PublicUrl,
    templateFolder,
    schemePdfFile,
  );

  if (templateUrl) {
    try {
      const tplRes = await fetch(templateUrl);
      if (tplRes.ok) {
        const tplBytes = new Uint8Array(await tplRes.arrayBuffer());
        pdfDoc = await PDFDocument.load(tplBytes, { ignoreEncryption: true });
        loadedTemplate = true;
      }
    } catch {
      pdfDoc = null;
      loadedTemplate = false;
    }
  }

  if (!pdfDoc) {
    pdfDoc = await PDFDocument.create();
  }

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  if (loadedTemplate) {
    // 1. Fill any matching AcroForm fields in the template PDF
    try {
      const form = pdfDoc.getForm();
      const fields = form.getFields();
      for (const f of fields) {
        const rawName = f.getName();
        const normalized = rawName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const directMatch =
          fieldValues[rawName] ??
          fieldValues[normalized] ??
          schemeTemplate?.placements
            ?.filter((p) => p.acroFieldName === rawName)
            .map((p) => fieldValues[p.fieldKey])[0];

        if (directMatch !== undefined) {
          const maybeText = f as unknown as {
            setText?: (v: string) => void;
          };
          if (typeof maybeText.setText === 'function') {
            maybeText.setText(sanitizePdfText(directMatch));
          }
        }
      }
    } catch {
      // Ignore AcroForm errors on flat PDFs
    }

    // 2. Overlay coordinate-mapped fields & checkboxes from `pdf_template_schema`
    const pages = pdfDoc.getPages();
    const placements = schemeTemplate?.placements ?? [];
    for (const p of placements) {
      const targetPage = pages[p.page] ?? pages[0];
      if (!targetPage) continue;
      const rawVal = fieldValues[p.fieldKey] ?? '';
      const isCheckbox =
        p.fieldType === 'checkbox' || p.fieldKey.endsWith('_check');

      const { width: pageW, height: pageH } = targetPage.getSize();
      const fontSize = Math.min(Math.max(Number(p.fontSize) || 10, 6), 28);
      const x = Math.max(0, Math.min(pageW - 12, (Number(p.xPercent) / 100) * pageW));
      const topY = (Number(p.yPercent) / 100) * pageH;
      let y = pageH - topY - fontSize;

      if (isCheckbox) {
        const isChecked =
          rawVal === 'true' ||
          rawVal === '1' ||
          rawVal.toLowerCase() === 'yes' ||
          rawVal.toLowerCase() === 'checked';
        if (isChecked) {
          drawCheckboxMark(
            targetPage,
            x,
            Math.max(8, y),
            fontSize,
            p.checkSymbol,
            fontBold,
          );
        }
        continue;
      }

      const val = sanitizePdfText(rawVal);
      if (!val) continue;

      const maxW = Math.max(
        40,
        ((Number(p.maxWidthPercent) || 40) / 100) * pageW,
      );

      const lines = wrapTextLines(val, fontRegular, fontSize, maxW);
      for (const line of lines.slice(0, 6)) {
        if (y < 12) break;
        targetPage.drawText(line, {
          x,
          y,
          size: fontSize,
          font: fontRegular,
          color: rgb(0.05, 0.08, 0.14),
        });
        y -= fontSize + 2;
      }
    }

    // 3. Append the official KsTU SRC & Dean of Students Dossier & Endorsement Sheet
    if (schemeTemplate?.appendOfficialEndorsementPage !== false) {
      drawOfficialDossierPage(pdfDoc, fontRegular, fontBold, {
        kind,
        referenceNumber,
        schemeName,
        status: statusStr,
        submittedDate,
        approvedBy,
        approvedDate,
        rejectionReason,
        sections: dossierSections,
        longTextSection,
        attachedDocs,
      });
    }
  } else {
    // No template PDF attached to the scheme: generate the full official dossier page
    drawOfficialDossierPage(pdfDoc, fontRegular, fontBold, {
      kind,
      referenceNumber,
      schemeName,
      status: statusStr,
      submittedDate,
      approvedBy,
      approvedDate,
      rejectionReason,
      sections: dossierSections,
      longTextSection,
      attachedDocs,
    });
  }

  const pdfBytes = await pdfDoc.save();
  const targetBucket =
    kind === 'scholarship' ? r2ScholarshipsBucket : r2ClaimsBucket;
  const fileName = `FILLED_FORM_${referenceNumber}.pdf`;
  const objectKey = `${studentId}/${appId}/${fileName}`;

  const uploadUrl = await createR2PresignedPutUrl({
    accountId: r2AccountId,
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    bucketName: targetBucket,
    objectKey,
    contentType: 'application/pdf',
    expiresInSeconds: 300,
  });

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/pdf' },
    body: pdfBytes as unknown as BodyInit,
  });

  if (!putRes.ok) {
    return jsonResponse(
      { error: `Failed to store generated PDF in R2 (HTTP ${putRes.status})` },
      500,
      {},
      req,
    );
  }

  // Persist `generated_pdf_path` and document row in Supabase
  if (kind === 'scholarship') {
    await adminClient
      .from('scholarship_applications')
      .update({
        generated_pdf_path: objectKey,
        updated_at: new Date().toISOString(),
      })
      .eq('id', appId);

    const { data: existingDoc } = await adminClient
      .from('application_documents')
      .select('id')
      .eq('application_id', appId)
      .eq('document_type', 'GENERATED_APPLICATION_PDF')
      .maybeSingle();

    if (existingDoc?.id) {
      await adminClient
        .from('application_documents')
        .update({
          storage_path: objectKey,
          original_filename: fileName,
          file_size: pdfBytes.byteLength,
          mime_type: 'application/pdf',
        })
        .eq('id', existingDoc.id);
    } else {
      await adminClient.from('application_documents').insert({
        application_id: appId,
        document_type: 'GENERATED_APPLICATION_PDF',
        storage_path: objectKey,
        original_filename: fileName,
        file_size: pdfBytes.byteLength,
        mime_type: 'application/pdf',
      });
    }
  } else {
    await adminClient
      .from('claims')
      .update({
        generated_pdf_path: objectKey,
        updated_at: new Date().toISOString(),
      })
      .eq('id', appId);

    const { data: existingDoc } = await adminClient
      .from('claim_documents')
      .select('id')
      .eq('claim_id', appId)
      .eq('document_type', 'GENERATED_APPLICATION_PDF')
      .maybeSingle();

    if (existingDoc?.id) {
      await adminClient
        .from('claim_documents')
        .update({
          storage_path: objectKey,
          original_filename: fileName,
          file_size: pdfBytes.byteLength,
          mime_type: 'application/pdf',
        })
        .eq('id', existingDoc.id);
    } else {
      await adminClient.from('claim_documents').insert({
        claim_id: appId,
        document_type: 'GENERATED_APPLICATION_PDF',
        storage_path: objectKey,
        original_filename: fileName,
        file_size: pdfBytes.byteLength,
        mime_type: 'application/pdf',
      });
    }
  }

  const signedUrl = await createR2PresignedGetUrl({
    accountId: r2AccountId,
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    bucketName: targetBucket,
    objectKey,
    expiresInSeconds: 300,
  });

  return jsonResponse(
    {
      success: true,
      storagePath: objectKey,
      fileName,
      signedUrl,
    },
    200,
    {},
    req,
  );
});
