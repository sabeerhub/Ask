/**
 * Share card for Ask, drawn on a canvas in the browser.
 * Portrait 1080 x 1350, clean white background, flat Ask Violet only,
 * ink question in large type, reply in violet below it, small ask mark
 * at the bottom. No gradients, no pink, no clutter, lots of white space.
 */

export type ShareCardResult = {
  blob: Blob
  url: string
}

const WIDTH = 1080
const HEIGHT = 1350
const INK = '#131022'
const VIOLET = '#6B4DFF'
const GREY = '#71717A'
const LINE = '#EBE9F2'
const FONT = `-apple-system, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif`

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter((word) => word.length > 0)
    if (words.length === 0) {
      lines.push('')
      continue
    }
    let line = ''
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`
      if (ctx.measureText(next).width <= maxWidth) {
        line = next
      } else {
        lines.push(line)
        line = word
      }
    }
    if (line !== '') {
      lines.push(line)
    }
  }
  return lines
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  centerX: number,
  startY: number,
  lineHeight: number,
): number {
  let y = startY
  for (const line of lines) {
    ctx.fillText(line, centerX, y)
    y += lineHeight
  }
  return y
}

function fitSize(text: string, sizes: [number, number][]): number {
  for (const [maxLength, size] of sizes) {
    if (text.length <= maxLength) {
      return size
    }
  }
  return sizes[sizes.length - 1][1]
}

export function generateShareCard(input: {
  question: string
  reply: string
  username: string
}): Promise<ShareCardResult> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const ctx = canvas.getContext('2d')
    if (ctx === null) {
      reject(new Error('Could not draw the share card. Please try again.'))
      return
    }

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'

    // Top: small ask? wordmark, left aligned with lots of air around it.
    ctx.textAlign = 'left'
    ctx.font = `800 64px ${FONT}`
    ctx.fillStyle = INK
    const askWidth = ctx.measureText('ask').width
    ctx.fillText('ask', 90, 170)
    ctx.fillStyle = VIOLET
    ctx.fillText('?', 90 + askWidth, 170)

    // Hairline under the wordmark.
    ctx.fillStyle = LINE
    ctx.fillRect(90, 220, WIDTH - 180, 1)

    // Middle: the anonymous question in large ink type, centred.
    const questionSize = fitSize(input.question, [
      [40, 76],
      [100, 64],
      [200, 54],
      [Number.POSITIVE_INFINITY, 44],
    ])
    ctx.textAlign = 'center'
    ctx.font = `700 ${questionSize}px ${FONT}`
    ctx.fillStyle = INK
    const questionLines = wrapLines(ctx, input.question, WIDTH - 180)
    const questionHeight = questionLines.length * questionSize * 1.3

    // Reply: small grey label, then the reply in violet, centred.
    const replySize = fitSize(input.reply, [
      [60, 52],
      [150, 44],
      [Number.POSITIVE_INFINITY, 36],
    ])
    ctx.font = `600 ${replySize}px ${FONT}`
    const replyLines = wrapLines(ctx, input.reply, WIDTH - 180)
    const replyHeight = replyLines.length * replySize * 1.35

    const labelHeight = 48
    const gap = 64
    const totalHeight = questionHeight + gap + labelHeight + replyHeight
    let y = (HEIGHT - totalHeight) / 2 + 80
    y = drawLines(ctx, questionLines, WIDTH / 2, y, questionSize * 1.3)

    y += gap
    ctx.font = `600 28px ${FONT}`
    ctx.fillStyle = GREY
    ctx.fillText('MY REPLY', WIDTH / 2, y)
    y += labelHeight
    ctx.font = `600 ${replySize}px ${FONT}`
    ctx.fillStyle = VIOLET
    y = drawLines(ctx, replyLines, WIDTH / 2, y, replySize * 1.35)
    void y

    // Bottom: hairline, then small ask mark and the link.
    ctx.fillStyle = LINE
    ctx.fillRect(90, HEIGHT - 220, WIDTH - 180, 1)
    ctx.font = `700 36px ${FONT}`
    ctx.fillStyle = INK
    ctx.fillText('ask', WIDTH / 2, HEIGHT - 150)
    ctx.font = `400 28px ${FONT}`
    ctx.fillStyle = GREY
    ctx.fillText(`/u/${input.username}`, WIDTH / 2, HEIGHT - 100)

    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error('Could not save the share card. Please try again.'))
        return
      }
      resolve({ blob, url: URL.createObjectURL(blob) })
    }, 'image/png')
  })
}
