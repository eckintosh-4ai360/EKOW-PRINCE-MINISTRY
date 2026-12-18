import { NextResponse } from 'next/server';
import { zipSync, strToU8 } from 'fflate';
import { jsPDF } from 'jspdf';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ageFromDob } from '@/lib/records';
import { formatBeneficiaryId } from '@/lib/beneficiary-id';
export async function GET(request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const format = new URL(request.url).searchParams.get('format');
  if (!['excel', 'pdf'].includes(format))
    return NextResponse.json({ error: 'Invalid format' }, { status: 400 });
  const result = await db().query(
    "SELECT id,full_name,to_char(dob,'YYYY-MM-DD') AS dob,phone,community,status FROM widows WHERE archived=false ORDER BY full_name"
  );
  await db().query('INSERT INTO audit_logs (user_id,action) VALUES ($1,$2)', [
    user.id,
    `Exported ${format} report`,
  ]);
  const rows = result.rows.map((r) => [
    formatBeneficiaryId(r.id),
    r.full_name,
    r.dob,
    String(ageFromDob(r.dob)),
    r.phone,
    r.community,
    r.status,
  ]);
  let data, type, filename;
  if (format === 'excel') {
    const escapeXml = (value) =>
      String(value)
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    const sheetRows = [
      ['ID', 'Name', 'Date of birth', 'Age', 'Phone', 'Community', 'Status'],
      ...rows,
    ]
      .map(
        (row, index) =>
          `<row r="${index + 1}">${row.map((cell, col) => `<c r="${String.fromCharCode(65 + col)}${index + 1}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`).join('')}</row>`
      )
      .join('');
    const files = {
      '[Content_Types].xml':
        '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':
        '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':
        '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Beneficiaries" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':
        '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`,
    };
    data = Buffer.from(
      zipSync(
        Object.fromEntries(Object.entries(files).map(([name, content]) => [name, strToU8(content)]))
      )
    );
    type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    filename = 'beneficiaries.xlsx';
  } else {
    const pdf = new jsPDF({ orientation: 'landscape' });
    pdf.setFontSize(17);
    pdf.text('Ekow Prince Ministries — Beneficiary report', 14, 18);
    pdf.setFontSize(9);
    let y = 30;
    for (const row of [['ID', 'Name', 'DOB', 'Age', 'Phone', 'Community', 'Status'], ...rows]) {
      if (y > 195) {
        pdf.addPage();
        y = 18;
      }
      [14, 38, 100, 124, 136, 174, 225].forEach((x, i) =>
        pdf.text(String(row[i]).slice(0, i === 1 ? 30 : 22), x, y)
      );
      y += 7;
    }
    data = Buffer.from(pdf.output('arraybuffer'));
    type = 'application/pdf';
    filename = 'beneficiaries.pdf';
  }
  return new Response(data, {
    headers: {
      'Content-Type': type,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
