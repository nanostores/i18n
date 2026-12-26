import { equal } from 'node:assert'
import { afterEach, test } from 'node:test'

import { browser } from '../index.js'

function setNavigator(navigator: object): void {
  // @ts-expect-error
  global.window = {}
  // @ts-expect-error
  global.navigator = navigator
}

function setLanguages(languages: string[]): void {
  setNavigator({ languages })
}

afterEach(() => {
  // @ts-expect-error
  delete global.window
  // @ts-expect-error
  delete global.navigator
})

test('uses default in SSR', () => {
  equal(browser({ available: ['fr', 'en'], fallback: 'fr' }).get(), 'fr')
})

test('ignores server locale in SSR', () => {
  // @ts-expect-error
  global.navigator = { language: 'en-US', languages: ['en-US'] }
  equal(browser({ available: ['fr', 'en'], fallback: 'fr' }).get(), 'fr')
})

test('uses English as default fallback', () => {
  equal(browser({ available: ['fr', 'en'] as const }).get(), 'en')
})

test('finds first available locale', () => {
  setLanguages(['fr_CA', 'pt_BR', 'fr', 'pt'])
  equal(browser({ available: ['fr', 'pt', 'en'] as const }).get(), 'fr')
})

test('uses language without region', () => {
  setLanguages(['ru-RU'])
  equal(browser({ available: ['en', 'ru'] as const }).get(), 'ru')
})

test('removes subtags one by one', () => {
  setLanguages(['zh-Hant-TW'])
  equal(
    browser({ available: ['en', 'zh', 'zh-Hant'] as const }).get(),
    'zh-Hant'
  )
  equal(browser({ available: ['en', 'zh'] as const }).get(), 'zh')
})

test('prefers exact locale', () => {
  setLanguages(['pt-BR', 'pt'])
  equal(browser({ available: ['en', 'pt', 'pt-BR'] as const }).get(), 'pt-BR')
})

test('keeps user order on using language without region', () => {
  setLanguages(['ru-RU', 'en-US', 'en'])
  equal(browser({ available: ['en', 'ru'] as const }).get(), 'ru')
})

test('does not match other region or language prefix', () => {
  setLanguages(['pt-PT', 'fil-PH'])
  equal(browser({ available: ['en', 'pt-BR', 'fi'] as const }).get(), 'en')
})

test('returns fallback on no matches', () => {
  setLanguages(['fr_CA', 'pt_BR', 'fr', 'pt'])
  equal(browser({ available: ['ru', 'uk', 'en'] as const }).get(), 'en')
})

test('is ready for lack of languages support', () => {
  setNavigator({ language: 'fr' })
  equal(browser({ available: ['fr', 'pt', 'en'] as const }).get(), 'fr')
})

test('is ready for lack of any language in navigator', () => {
  setNavigator({})
  equal(browser({ available: ['fr', 'en'], fallback: 'fr' }).get(), 'fr')
})
