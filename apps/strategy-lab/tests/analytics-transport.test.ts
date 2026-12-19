import { describe, expect, it, vi } from 'vitest'

import { sendAnalytics } from '../utils/analytics-transport'

const data = { calculator: 'mines', event: 'calculator_use', locale: 'en', page_id: 'mines' }

describe('analytics routing', () => {
  it('uses the existing edge tag once without duplicating dataLayer events', () => {
    const track = vi.fn()
    const target = { dataLayer: [], zaraz: { track } }
    sendAnalytics(target, 'auto', data)
    expect(track).toHaveBeenCalledExactlyOnceWith('calculator_use', {
      calculator: 'mines',
      locale: 'en',
      page_id: 'mines',
    })
    expect(target.dataLayer).toEqual([])
  })

  it('respects explicit app configuration and keeps a fallback queue', () => {
    const target = { dataLayer: [], zaraz: { track: vi.fn() } }
    const ga = vi.fn()
    sendAnalytics(target, ga, data)
    expect(ga).toHaveBeenCalledTimes(1)
    sendAnalytics(target, 'gtm', data)
    expect(target.dataLayer).toEqual([data])
    expect(target.zaraz.track).not.toHaveBeenCalled()
    const queue = { dataLayer: [] }
    sendAnalytics(queue, 'auto', data)
    expect(queue.dataLayer).toEqual([data])
  })

  it('isolates tag errors from the UI', async () => {
    const track = vi
      .fn()
      .mockRejectedValueOnce(new Error('blocked'))
      .mockImplementationOnce(() => {
        throw new Error('blocked')
      })
    const target = { zaraz: { track } }
    await expect(sendAnalytics(target, 'auto', data)).resolves.toBeUndefined()
    await expect(sendAnalytics(target, 'auto', data)).resolves.toBeUndefined()
  })
})
