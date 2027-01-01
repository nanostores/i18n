import { delay } from 'nanodelay'
import { atom, STORE_UNMOUNT_DELAY } from 'nanostores'
import { equal } from 'node:assert'
import { test } from 'node:test'

import { type ComponentsJSON, createI18n, createProcessor } from '../index.js'

let locale = atom('en')

test('uses size processor', () => {
  let screenSize = atom('big')
  let size = createProcessor(screenSize)

  let i18n = createI18n(locale, {
    get() {
      return Promise.resolve({})
    },
    processors: [size]
  })

  let messages = i18n('templates', {
    title: size({
      big: 'big screen',
      small: 'small screen'
    })
  })
  equal(messages.get().title(), 'big screen')
  screenSize.set('small')
  equal(messages.get().title(), 'small screen')
})

test('uses updated locale when processor changes after locale switch', async () => {
  let currentLocale = atom<'en' | 'ru'>('en')
  let screenSize = atom('big')
  let size = createProcessor(screenSize)
  let resolveGet: (translations: ComponentsJSON) => void = () => {}

  let i18n = createI18n(currentLocale, {
    get() {
      return new Promise<ComponentsJSON>(resolve => {
        resolveGet = resolve
      })
    },
    processors: [size]
  })

  let messages = i18n('templates', {
    title: size({
      big: 'big screen',
      small: 'small screen'
    })
  })
  let unbind = messages.listen(() => {})

  currentLocale.set('ru')
  resolveGet({
    templates: {
      title: {
        big: 'большой экран',
        small: 'маленький экран'
      }
    }
  })
  await Promise.resolve()
  equal(messages.get().title(), 'большой экран')

  screenSize.set('small')
  equal(messages.get().title(), 'маленький экран')

  unbind()
  await delay(STORE_UNMOUNT_DELAY)
})

test('falls back to base locale when processor changes while locale is loading', async () => {
  let currentLocale = atom<'en' | 'ru'>('ru')
  let screenSize = atom('big')
  let size = createProcessor(screenSize)
  let resolveGet: (translations: ComponentsJSON) => void = () => {}

  let i18n = createI18n(currentLocale, {
    get() {
      return new Promise<ComponentsJSON>(resolve => {
        resolveGet = resolve
      })
    },
    processors: [size]
  })

  let messages = i18n('templates', {
    title: size({
      big: 'big screen',
      small: 'small screen'
    })
  })
  let unbind = messages.listen(() => {})

  screenSize.set('small')
  equal(messages.get().title(), 'small screen')

  resolveGet({
    templates: {
      title: {
        big: 'большой экран',
        small: 'маленький экран'
      }
    }
  })
  await Promise.resolve()
  equal(messages.get().title(), 'маленький экран')

  unbind()
  await delay(STORE_UNMOUNT_DELAY)
})

test('removes processor listeners on unmount', async () => {
  let currentLocale = atom('en')
  let screenSize = atom('big')
  let size = createProcessor(screenSize)

  let i18n = createI18n(currentLocale, {
    get() {
      return Promise.resolve({})
    },
    processors: [size]
  })

  let messages = i18n('templates', {
    title: size({
      big: 'big screen',
      small: 'small screen'
    })
  })
  let unbind = messages.listen(() => {})
  equal(screenSize.lc, 1)

  unbind()
  await delay(STORE_UNMOUNT_DELAY)
  equal(screenSize.lc, 0)
})
