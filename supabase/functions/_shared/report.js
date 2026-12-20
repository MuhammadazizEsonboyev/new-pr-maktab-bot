// =====================================================================
//  Natijalar hisoboti — PDF jadval (admin uchun).
//  Ustunlar: №, ism-familiya, telefon, test, natija, foiz, sana va vaqt.
//
//  PDF jsPDF bilan tuziladi (standart shriftlar faqat lotin harflarini biladi,
//  shuning uchun kirill ism-familiyalar lotinchaga o'giriladi).
//  jsPDF faqat kerak bo'lganda yuklanadi (Vercel / Node). Supabase Edge (Deno)
//  da PDF kerak bo'lsa, botni Vercel yoki server/index.js da ishlating.
// =====================================================================

const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'sh', ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q',
  ғ: "g'", ҳ: 'h', і: 'i', ї: 'yi', є: 'ye', ґ: 'g',
}

export function ascii(s = '') {
  return String(s)
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[—–·•]/g, '-')
    .replace(/[Ѐ-ӿ]/g, (ch) => {
      const low = ch.toLowerCase()
      const t = CYR[low] ?? ''
      return ch === low ? t : t.charAt(0).toUpperCase() + t.slice(1)
    })
    .replace(/[^\x20-\x7E]/g, '')
}

/** "20.12.2026 16:42" — berilgan vaqt mintaqasida */
export function formatDateTime(iso, timeZone = 'Asia/Tashkent') {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  )
  return `${parts.day}.${parts.month}.${parts.year} ${parts.hour}:${parts.minute}`
}

/**
 * @param {{ title: string|null, rows: Array<{test:string,name:string,phone:string|null,correct:number,total:number,percent:number|string,created_at:string}> }} report
 * @returns {Promise<Uint8Array>} PDF fayl baytlari
 */
export async function buildResultsPdf(report, { timeZone = 'Asia/Tashkent', now = new Date() } = {}) {
  const { jsPDF } = await import('jspdf')
  const rows = report.rows || []

  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 36
  const ROW = 21

  // [sarlavha, kenglik, tekislash]
  const cols = [
    { h: 'No', w: 30, align: 'left' },
    { h: 'Ism familiya', w: 175, align: 'left' },
    { h: 'Telefon', w: 105, align: 'left' },
    { h: 'Test', w: 195, align: 'left' },
    { h: "To'g'ri / jami", w: 85, align: 'left' },
    { h: 'Foiz', w: 50, align: 'left' },
    { h: 'Sana va vaqt', w: W - M * 2 - (30 + 175 + 105 + 195 + 85 + 50), align: 'left' },
  ]
  let x = M
  for (const c of cols) {
    c.x = x
    x += c.w
  }

  const fit = (text, width) => {
    let t = ascii(text)
    if (doc.getTextWidth(t) <= width) return t
    while (t.length > 1 && doc.getTextWidth(`${t}...`) > width) t = t.slice(0, -1)
    return `${t}...`
  }

  let y = M
  const header = (first) => {
    if (first) {
      doc.setFillColor(37, 99, 235)
      doc.rect(0, 0, W, 6, 'F')
      doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(15, 23, 42)
      doc.text('Test natijalari', M, (y += 22))
      doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(100, 116, 139)
      const scope = report.title ? `Test: ${ascii(report.title)}` : 'Barcha testlar'
      doc.text(`${scope}   |   Ishtirokchilar: ${rows.length}   |   Tuzildi: ${formatDateTime(now.toISOString(), timeZone)}`, M, (y += 16))
      y += 30
    }
    doc.setFillColor(15, 23, 42)
    doc.rect(M, y - 14, W - M * 2, ROW, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(255, 255, 255)
    for (const c of cols) doc.text(c.h, c.x + 6, y)
    y += ROW
  }
  header(true)

  rows.forEach((r, i) => {
    if (y > H - 44) {
      doc.addPage()
      y = M
      header(false)
    }
    if (i % 2 === 0) {
      doc.setFillColor(241, 245, 249)
      doc.rect(M, y - 14, W - M * 2, ROW, 'F')
    }
    const pct = Number(r.percent)
    const cells = [
      String(i + 1),
      r.name || '-',
      r.phone || '-',
      r.test || '-',
      `${r.correct} / ${r.total}`,
      `${Number.isFinite(pct) ? pct.toFixed(1) : '-'}%`,
      formatDateTime(r.created_at, timeZone),
    ]
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(15, 23, 42)
    cells.forEach((t, k) => {
      if (k === 5) doc.setFont('helvetica', 'bold').setTextColor(...(pct >= 50 ? [22, 163, 74] : [220, 38, 38]))
      else doc.setFont('helvetica', 'normal').setTextColor(15, 23, 42)
      doc.text(fit(t, cols[k].w - 10), cols[k].x + 6, y)
    })
    y += ROW
  })

  if (!rows.length) {
    doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(100, 116, 139)
    doc.text("Hozircha hech kim test yechmagan.", M + 6, y + 6)
  }

  // Sahifa raqamlari
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(148, 163, 184)
    doc.text(`${p} / ${pages}`, W - M, H - 18, { align: 'right' })
  }

  return new Uint8Array(doc.output('arraybuffer'))
}
