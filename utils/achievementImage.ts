import type { MedalKind } from '../domain/achievements'
import { medalImage } from './medalArtwork'

interface AchievementImageInput {
  kind: MedalKind
  title: string
  subtitle: string
  detail: string
  date: string
  heading: string
}

const drawWrappedText = (context: CanvasRenderingContext2D, text: string, y: number, size: number, maxLines: number) => {
  context.font = `700 ${size}px sans-serif`
  const lines: string[] = []
  let line = ''
  for (const character of text) {
    if (context.measureText(line + character).width > 900) {
      lines.push(line.trim())
      line = ''
    }
    line += character
  }
  if (line.trim()) lines.push(line.trim())
  lines.slice(0, maxLines).forEach((value, index) => {
    let rendered = value
    if (index === maxLines - 1 && lines.length > maxLines) {
      while (context.measureText(`${rendered}...`).width > 900) rendered = rendered.slice(0, -1)
      rendered += '...'
    }
    context.fillText(rendered, 540, y + index * size * 1.25)
  })
}

export const createAchievementImage = async (input: AchievementImageInput): Promise<File> => {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas rendering is unavailable')
  context.fillStyle = '#f6f0ff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#e6dcfc'
  context.beginPath()
  context.arc(1020, 180, 300, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = '#e0f3db'
  context.beginPath()
  context.arc(0, 1200, 280, 0, Math.PI * 2)
  context.fill()
  context.textAlign = 'center'
  context.fillStyle = '#4f46e5'
  context.font = '700 28px sans-serif'
  context.fillText('WORKOUT TRACKER', 540, 90)
  drawWrappedText(context, input.heading, 170, 34, 1)
  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Medal artwork could not be rendered'))
    image.src = medalImage(input.kind)
  })
  context.drawImage(image, 342, 230, 396, 440)
  context.fillStyle = '#292037'
  drawWrappedText(context, input.title, 760, 62, 2)
  context.fillStyle = '#605272'
  drawWrappedText(context, input.subtitle, 940, 38, 2)
  drawWrappedText(context, input.detail, 1090, 28, 2)
  context.fillStyle = '#4f46e5'
  context.font = '600 26px sans-serif'
  context.fillText(input.date, 540, 1240)
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('PNG creation failed')), 'image/png'))
  return new File([blob], 'workout-achievement.png', { type: 'image/png' })
}

export const shareAchievementImage = async (file: File, title: string, download: () => void): Promise<'shared' | 'downloaded' | 'cancelled'> => {
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
      throw error
    }
  }
  download()
  return 'downloaded'
}
