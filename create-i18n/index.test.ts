import { delay } from 'nanodelay'
import { restoreAll, spyOn } from 'nanospy'
import { atom, STORE_UNMOUNT_DELAY, type StoreValue } from 'nanostores'
import { deepStrictEqual, equal, match, rejects } from 'node:assert'
import { afterEach, test } from 'node:test'

import {
  type ComponentsJSON,
  count,
  createI18n,
  eachMessage,
  params
} from '../index.js'

let getCalls: string[] = []
let resolveGet: (translations: ComponentsJSON) => void = () => {}
let requestsByLocale: Record<string, typeof resolveGet> = {}

function get(code: string): Promise<ComponentsJSON> {
  getCalls.push(code)
  return new Promise(resolve => {
    requestsByLocale[code] = resolve
    resolveGet = resolve
  })
}

function getResponse(
  translations: ComponentsJSON,
  code?: string
): Promise<void> {
  if (code) {
    requestsByLocale[code]!(translations)
  } else {
    resolveGet(translations)
  }
  return Promise.resolve()
}

afterEach(() => {
  getCalls = []
  restoreAll()
})

test('is loaded from the start', () => {
  let locale = atom('en')
  let i18n = createI18n(locale, { get })

  equal(i18n.loading.get(), false)
  deepStrictEqual(getCalls, [])

  let messages = i18n('component', { title: 'Title' })
  deepStrictEqual(messages.get(), { title: 'Title' })
})

test('loads locale', async () => {
  let locale = atom<'en' | 'fr' | 'ru'>('ru')
  let i18n = createI18n(locale, { get })

  equal(i18n.loading.get(), false)
  deepStrictEqual(getCalls, [])

  let messages = i18n('component', { title: 'Title' })
  let events: string[] = []
  messages.subscribe(t => {
    events.push(t.title)
  })
  equal(i18n.loading.get(), true)
  deepStrictEqual(getCalls, ['ru'])
  deepStrictEqual(events, ['Title'])

  await getResponse({
    component: { title: 'Заголовок' }
  })
  deepStrictEqual(events, ['Title', 'Заголовок'])
  deepStrictEqual(messages.get(), { title: 'Заголовок' })

  locale.set('en')
  equal(i18n.loading.get(), false)
  deepStrictEqual(events, ['Title', 'Заголовок', 'Title'])

  locale.set('ru')
  equal(i18n.loading.get(), false)
  deepStrictEqual(getCalls, ['ru'])
  deepStrictEqual(events, ['Title', 'Заголовок', 'Title', 'Заголовок'])

  locale.set('fr')
  equal(i18n.loading.get(), true)
  deepStrictEqual(getCalls, ['ru', 'fr'])
  deepStrictEqual(events, ['Title', 'Заголовок', 'Title', 'Заголовок'])

  await getResponse({
    component: { title: 'Titre' }
  })
  equal(i18n.loading.get(), false)
  deepStrictEqual(events, ['Title', 'Заголовок', 'Title', 'Заголовок', 'Titre'])
})

test('is ready for locale change in the middle of request', async () => {
  let locale = atom<'en' | 'fr' | 'ru'>('en')
  let i18n = createI18n(locale, { get })
  let messages = i18n('component', { title: 'Title' })
  let events: string[] = []
  messages.subscribe(t => {
    events.push(t.title)
  })

  locale.set('ru')
  locale.set('fr')
  await getResponse({ component: { title: 'Titre' } })
  equal(i18n.loading.get(), false)
  deepStrictEqual(events, ['Title', 'Titre'])
})

test('is ready for wrong response order', async () => {
  let locale = atom<'en' | 'fr' | 'ru'>('en')
  let i18n = createI18n(locale, { get })
  let messages = i18n('component', { title: 'Title' })
  let events: string[] = []
  messages.subscribe(t => {
    events.push(t.title)
  })

  locale.set('ru')
  locale.set('fr')

  await getResponse({ component: { title: 'Заголовок' } }, 'ru')
  deepStrictEqual(i18n.cache.ru, { component: { title: 'Заголовок' } })
  equal(i18n.loading.get(), true)
  deepStrictEqual(events, ['Title'])

  await getResponse({ component: { title: 'Titre' } }, 'fr')
  equal(i18n.loading.get(), false)
  deepStrictEqual(events, ['Title', 'Titre'])
})

test('changes base locale', () => {
  let locale = atom('ru')
  let i18n = createI18n(locale, { baseLocale: 'ru', get })

  equal(i18n.loading.get(), false)
  deepStrictEqual(getCalls, [])

  let messages = i18n('component', { title: 'Заголовок' })
  deepStrictEqual(messages.get(), { title: 'Заголовок' })
})

test('removes listeners', async () => {
  let locale = atom('en')
  let i18n = createI18n(locale, { get })
  let prevLocale = locale.lc
  let prevLoading = i18n.loading.lc

  let messages = i18n('component', { title: 'Заголовок' })
  let unbind = messages.listen(() => {})
  unbind()

  await delay(STORE_UNMOUNT_DELAY)
  equal(locale.lc, prevLocale)
  equal(i18n.loading.lc, prevLoading)
})

test('mixes translations with base', async () => {
  let locale = atom('ru')
  let i18n = createI18n(locale, { get })
  equal(i18n.loading.get(), false)

  let messages = i18n('component', { other: 'Other', title: 'Title' })
  let events: string[] = []
  messages.subscribe(t => {
    events.push(t.other)
  })
  equal(i18n.loading.get(), true)

  await getResponse({
    component: { title: 'Заголовок' },
    post: { name: 'Публикация' }
  })
  equal(i18n.loading.get(), false)
  deepStrictEqual(events, ['Other', 'Other'])

  let messages2 = i18n('post', { name: 'Post', page: 'Page' })
  deepStrictEqual(messages2.get(), { name: 'Публикация', page: 'Page' })
})

test('applies transforms', async () => {
  let locale = atom('en')
  let i18n = createI18n(locale, { get })
  let messages = i18n('component', {
    pages: params<{ category: number }>(
      count({
        many: '{count} pages in {category}',
        one: 'One page in {category}'
      })
    )
  })

  let t: StoreValue<typeof messages> | undefined
  messages.subscribe(value => {
    t = value
  })
  if (typeof t === 'undefined') throw new Error('t was not set')

  equal(t.pages({ category: 10 })(2), '2 pages in 10')

  locale.set('ru')
  await getResponse({
    component: {
      pages: {
        few: '{count} страницы в {category}',
        many: '{count} страниц в {category}',
        one: '{count} страница в {category}'
      }
    }
  })
  equal(t.pages({ category: 10 })(2), '2 страницы в 10')
})

test('supports reverse transform', () => {
  let locale = atom('en')
  let i18n = createI18n(locale, { get })
  let messages = i18n('component', {
    reverse: count(
      params<{ category: number }>({
        many: '{count} pages in {category}',
        one: 'One page in {category}'
      })
    )
  })

  let t: StoreValue<typeof messages> | undefined
  messages.subscribe(value => {
    t = value
  })
  if (typeof t === 'undefined') throw new Error('t was not set')

  equal(t.reverse(1)({ category: 10 }), 'One page in 10')
})

test('tracks double definition', () => {
  let warn = spyOn(console, 'warn', () => {})
  let locale = atom('en')
  let i18n = createI18n(locale, { get })

  i18n('double', {})
  equal(warn.callCount, 0)

  i18n('double', {})
  equal(warn.callCount, 1)
  match(warn.calls[0]![0], /defined multiple times/)
})

test('prevents double definition warning when SSR', () => {
  let warn = spyOn(console, 'warn', () => {})
  let locale = atom('en')
  let i18n = createI18n(locale, { get, isSSR: true })

  i18n('double', {})
  equal(warn.callCount, 0)

  i18n('double', {})
  equal(warn.callCount, 0)
})

test('cache is used on first use', () => {
  let locale = atom('ru')
  let i18n = createI18n(locale, {
    cache: {
      ru: { games: { title: 'Игры' } }
    },
    get
  })
  let gamesWithCache = i18n('games', { title: 'Games' })
  equal(gamesWithCache.value?.title, 'Игры')
})

test('loads all components before locale change', async () => {
  let locale = atom<'en' | 'ru'>('en')
  let requested: string[][] = []
  let i18n = createI18n(locale, {
    get(code, components) {
      requested.push([code, ...components])
      return Promise.resolve<ComponentsJSON[]>([
        { games: { title: 'Игры' } },
        { users: { title: 'Люди' } }
      ])
    },
    preprocessors: [eachMessage(str => str + '!')]
  })
  let games = i18n('games', { title: 'Games' })
  let users = i18n('users', { title: 'Users' })
  let posts = i18n('posts', { title: 'Posts' })

  await i18n.load('ru')
  deepStrictEqual(requested, [['ru', 'games', 'users', 'posts']])
  equal(locale.get(), 'en')
  equal(games.get().title, 'Games!')

  locale.set('ru')
  equal(i18n.loading.get(), false)
  equal(games.get().title, 'Игры!')
  equal(users.get().title, 'Люди!')
  equal(posts.get().title, 'Posts!')

  await i18n.load('ru')
  await i18n.load('en')
  equal(requested.length, 1)

  i18n('late', { title: 'Late' })
  await i18n.load('ru')
  deepStrictEqual(requested[1], ['ru', 'late'])
})

test('allows to load translations again after error', async () => {
  let locale = atom<'en' | 'ru'>('en')
  let answer: Promise<ComponentsJSON> = Promise.reject(new Error('Offline'))
  let i18n = createI18n(locale, { get: () => answer })
  let games = i18n('games', { title: 'Games' })

  await rejects(i18n.load('ru'), /Offline/)
  equal(games.get().title, 'Games')

  answer = Promise.resolve({ games: { title: 'Игры' } })
  await i18n.load('ru')
  locale.set('ru')
  equal(games.get().title, 'Игры')
})
