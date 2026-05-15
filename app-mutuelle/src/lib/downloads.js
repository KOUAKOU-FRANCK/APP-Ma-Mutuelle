function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function escapePdfText(value) {
  return normalizeText(value)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

export function downloadCsv(filename, rows) {
  const headers = Object.keys(rows[0] || {})
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((header) => {
          const cell = String(row[header] ?? '')
          const escaped = cell.replace(/"/g, '""')
          return /[",\n]/.test(cell) ? `"${escaped}"` : escaped
        })
        .join(','),
    ),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function downloadPdf(filename, title, lines) {
  const normalizedLines = [normalizeText(title), ...lines.map(normalizeText)]
  const contentLines = ['BT', '/F1 14 Tf', '50 790 Td', `(${escapePdfText(normalizedLines[0])}) Tj`, '/F1 10 Tf', '0 -22 Td']

  normalizedLines.slice(1).forEach((line) => {
    contentLines.push(`(${escapePdfText(line)}) Tj`)
    contentLines.push('0 -14 Td')
  })

  contentLines.push('ET')
  const content = contentLines.join('\n')

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = ['0000000000 65535 f ']

  objects.forEach((object) => {
    offsets.push(`${String(pdf.length).padStart(10, '0')} 00000 n `)
    pdf += `${object}\n`
  })

  const startXref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += `${offsets.join('\n')}\n`
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\n`
  pdf += `startxref\n${startXref}\n%%EOF`

  const blob = new Blob([pdf], { type: 'application/pdf' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
