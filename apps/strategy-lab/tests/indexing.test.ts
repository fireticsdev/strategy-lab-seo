import { describe, expect, it } from 'vitest'

import { isJsonResource } from '../server/utils/url'

describe('JSON indexing policy', () => {
  it.each([
    '/_payload.json?_b=098cb903-c785-439b-9d64-cff37b000456',
    '/ru/aviator/predictor/_payload.json',
    '/_locales/index/ru/data.json?v=a9087f9b6a1f2803',
    '/_locales/index/en/data.json',
    '/_nuxt/builds/latest.json',
    '/data/catalog.json',
    '/tool-answers.json',
    '/research/betting-systems.json',
  ])('keeps %s out of search results', (path) => {
    expect(isJsonResource(new URL(path, 'https://probaframe.com').pathname)).toBe(true)
  })

  it.each([
    '/',
    '/plinko',
    '/ru/aviator',
    '/research/betting-systems',
    '/games?format=data.json',
    '/sitemap.xml',
    '/robots.txt',
    '/_nuxt/app.js',
    '/_nuxt/app.css',
    '/research/betting-systems-crash.svg',
  ])('does not apply the JSON rule to %s', (path) => {
    expect(isJsonResource(new URL(path, 'https://probaframe.com').pathname)).toBe(false)
  })
})
