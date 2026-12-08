import { afterEach, describe, expect, it, vi } from 'vitest'
import { shareAchievementImage } from '../utils/achievementImage'

afterEach(() => vi.unstubAllGlobals())

describe('achievement image sharing', () => {
  const file = new File(['image'], 'workout-achievement.png', { type: 'image/png' })

  it('uses native file sharing when supported, without downloading', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const download = vi.fn()
    vi.stubGlobal('navigator', { canShare: vi.fn().mockReturnValue(true), share })
    expect(await shareAchievementImage(file, 'My medal', download)).toBe('shared')
    expect(share).toHaveBeenCalledWith({ files: [file], title: 'My medal' })
    expect(download).not.toHaveBeenCalled()
  })

  it('downloads the image when native file sharing is unavailable', async () => {
    for (const navigator of [{}, { canShare: () => false, share: vi.fn() }]) {
      vi.stubGlobal('navigator', navigator)
      const download = vi.fn()
      expect(await shareAchievementImage(file, 'My medal', download)).toBe('downloaded')
      expect(download).toHaveBeenCalledOnce()
    }
  })

  it('respects cancelled shares and surfaces other sharing errors', async () => {
    const download = vi.fn()
    vi.stubGlobal('navigator', { canShare: () => true, share: vi.fn().mockRejectedValue(new DOMException('Cancelled', 'AbortError')) })
    expect(await shareAchievementImage(file, 'My medal', download)).toBe('cancelled')
    vi.stubGlobal('navigator', { canShare: () => true, share: vi.fn().mockRejectedValue(new Error('Permission denied')) })
    await expect(shareAchievementImage(file, 'My medal', download)).rejects.toThrow('Permission denied')
    expect(download).not.toHaveBeenCalled()
  })
})
