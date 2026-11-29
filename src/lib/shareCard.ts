/**
 * Share card for Ask, drawn on a canvas in the browser.
 * Portrait 1080 x 1350, a full flat Ask Violet poster: white question
 * in very large bold type, then the reply in a clean white card with
 * ink type, ask? at the top and ask /u/<username> at the bottom.
 * No gradients, no pink, no blue, no shadows, no illustrations,
 * no emoji. High contrast, big type, safe margins on every side,
 * so it reads on Instagram Stories, WhatsApp Status and Facebook.
 */

export type ShareCardResult = {
  blob: Blob
  url: string
}

const WIDTH = 1080
const HEIGHT = 1350
const INK = '#131022'
const VIOLET = '#6B4DFF'
const WHITE = '#FFFFFF'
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

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.arcTo(x + width, y, x + width, y + radius, radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius)
  ctx.lineTo(x + radius, y + height)
  ctx.arcTo(x, y + height, x, y + height - radius, radius)
  ctx.lineTo(x, y + radius)
  ctx.arcTo(x, y, x + radius, y, radius)
  ctx.closePath()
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

    const margin = 80
    const contentWidth = WIDTH - margin * 2

    // Full flat violet background. One colour, edge to edge.
    ctx.fillStyle = VIOLET
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'

    // Top: ask? wordmark, large and centred, all white.
    ctx.textAlign = 'left'
    ctx.font = `800 72px ${FONT}`
    ctx.fillStyle = WHITE
    const askWidth = ctx.measureText('ask?').width
    ctx.fillText('ask?', (WIDTH - askWidth) / 2, 168)

    // Thin white hairline under the wordmark.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.fillRect(margin, 218, contentWidth, 2)

    // Measure the question and the reply first, so the middle block
    // is balanced with no huge empty gaps. If a very long question
    // and reply would overflow the middle, shrink the type step by
    // step until the whole block fits above the footer.
    const middleTop = 268
    const middleBottom = HEIGHT - 268
    const middleAvailable = middleBottom - middleTop
    const labelHeight = 44
    const gapAfterQuestion = 56
    const gapAfterLabel = 28

    const measure = (questionSize: number, replySize: number, cardPadding: number) => {
      ctx.font = `700 ${questionSize}px ${FONT}`
      const questionLines = wrapLines(ctx, input.question, contentWidth)
      const questionLineHeight = questionSize * 1.28
      const questionHeight = questionLines.length * questionLineHeight
      ctx.font = `700 ${replySize}px ${FONT}`
      const replyLines = wrapLines(ctx, input.reply, contentWidth - 96)
      const replyLineHeight = replySize * 1.35
      const replyTextHeight = replyLines.length * replyLineHeight
      const replyCardHeight = replyTextHeight + cardPadding * 2
      const middleHeight =
        questionHeight + gapAfterQuestion + labelHeight + gapAfterLabel + replyCardHeight
      return {
        questionLines,
        questionLineHeight,
        questionHeight,
        replyLines,
        replyLineHeight,
        replyCardHeight,
        middleHeight,
      }
    }

    let questionSize = fitSize(input.question, [
      [40, 84],
      [100, 72],
      [200, 60],
      [Number.POSITIVE_INFINITY, 48],
    ])
    let replySize = fitSize(input.reply, [
      [60, 56],
      [150, 46],
      [Number.POSITIVE_INFINITY, 38],
    ])
    let replyCardPadding = 52
    let layout = measure(questionSize, replySize, replyCardPadding)
    while (
      layout.middleHeight > middleAvailable &&
      (questionSize > 28 || replySize > 24)
    ) {
      if (questionSize > replySize) {
        questionSize = Math.max(28, questionSize - 4)
      } else {
        replySize = Math.max(24, replySize - 4)
      }
      layout = measure(questionSize, replySize, replyCardPadding)
    }
    if (layout.middleHeight > middleAvailable) {
      replyCardPadding = 36
      layout = measure(questionSize, replySize, replyCardPadding)
    }
    const {
      questionLines,
      questionLineHeight,
      replyLines,
      replyLineHeight,
      replyCardHeight,
    } = layout
    let y = middleTop + Math.max(0, (middleAvailable - layout.middleHeight) / 2)

    // Eyebrow above the question, small white uppercase.
    ctx.textAlign = 'center'
    ctx.font = `700 24px ${FONT}`
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    ctx.fillText('ANONYMOUS QUESTION', WIDTH / 2, y + 24)
    y += 24 + 48

    // The anonymous question in very large bold white type, centred.
    ctx.font = `700 ${questionSize}px ${FONT}`
    ctx.fillStyle = WHITE
    y = drawLines(ctx, questionLines, WIDTH / 2, y + questionSize * 0.9, questionLineHeight)

    // MY REPLY label, small white uppercase.
    y += gapAfterQuestion
    ctx.font = `700 26px ${FONT}`
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.fillText('MY REPLY', WIDTH / 2, y)
    y += labelHeight + gapAfterLabel

    // The reply in a clean white card, ink type, so it pops off the violet.
    const cardX = margin
    const cardY = y - replySize * 0.9
    roundRect(ctx, cardX, cardY, contentWidth, replyCardHeight, 32)
    ctx.fillStyle = WHITE
    ctx.fill()
    ctx.font = `700 ${replySize}px ${FONT}`
    ctx.fillStyle = INK
    drawLines(
      ctx,
      replyLines,
      WIDTH / 2,
      cardY + replyCardPadding + replySize * 0.9,
      replyLineHeight,
    )

    // Bottom: hairline, then ask and the link in clean white, centred.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.fillRect(margin, HEIGHT - 218, contentWidth, 2)
    ctx.font = `800 38px ${FONT}`
    ctx.fillStyle = WHITE
    ctx.fillText('ask', WIDTH / 2, HEIGHT - 148)
    ctx.font = `400 28px ${FONT}`
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.fillText(`/u/${input.username}`, WIDTH / 2, HEIGHT - 98)

    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error('Could not save the share card. Please try again.'))
        return
      }
      resolve({ blob, url: URL.createObjectURL(blob) })
    }, 'image/png')
  })
}
