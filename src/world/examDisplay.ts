// Treat the device clock as an instant, independent of the player's time zone.
// The school calendar uses UTC+8 and a June 7 first exam day.
const dayMs = 86400000
export const campusDay = (now: number) => Math.floor((now + 8 * 3600000) / dayMs)

export function examCountdown(day: number) {
  let year = new Date(day * dayMs).getUTCFullYear()
  let exam = Date.UTC(year, 5, 7) / dayMs
  if (exam < day) exam = Date.UTC(++year, 5, 7) / dayMs
  return { year, days: exam - day }
}

// One canvas for the metal faceplate, the LED grid and the lit text. Only
// repaint on a date change, even if the campus stays open across midnight.
export function paintExamDisplay(ctx: CanvasRenderingContext2D, day: number) {
  const { year, days } = examCountdown(day)
  const { width, height } = ctx.canvas
  ctx.save()
  const rim = ctx.createLinearGradient(0, 0, 0, height)
  rim.addColorStop(0, '#e8e1d2')
  rim.addColorStop(0.09, '#8b8b85')
  rim.addColorStop(0.75, '#6d7374')
  rim.addColorStop(1, '#45474b')
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#161219'
  ctx.fillRect(13, 13, width - 26, height - 26)
  for (const x of [7, width - 7])
    for (const y of [7, height - 7]) {
      ctx.fillStyle = '#454547'
      ctx.beginPath()
      ctx.arc(x, y, 2.8, 0, Math.PI * 2)
      ctx.fill()
    }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ff7358'
  ctx.shadowColor = '#ff2412'
  ctx.shadowBlur = 13
  ctx.font = 'bold 100px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('距 ' + year + ' 年高考还有', width / 2, 94, width - 90)
  const digits = String(days)
  const start = width / 2 - (digits.length * 113 + 122) / 2
  ctx.fillText('天', start + digits.length * 113 + 72, 258)
  ctx.fillStyle = '#ffb34e'
  ctx.shadowColor = '#ff5300'
  ctx.font = 'bold 185px monospace'
  ctx.fillText(digits, start + digits.length * 56.5, 243)
  ctx.shadowBlur = 0
  // Screen-door pattern resolves into individual diodes only at close range.
  ctx.fillStyle = '#1b0b1299'
  for (let i = 18; i < width - 17; i += 6) ctx.fillRect(i, 14, 1.5, height - 28)
  for (let i = 18; i < height - 17; i += 6) ctx.fillRect(14, i, width - 28, 1.5)
  ctx.restore()
}
