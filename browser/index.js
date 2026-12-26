import { atom, onStart } from 'nanostores'

export function browser(opts) {
  let fallback = opts.fallback || 'en'

  let store = atom(fallback)

  onStart(store, () => {
    if (typeof window !== 'undefined') {
      let languages = navigator.languages || [navigator.language || fallback]

      for (let language of languages) {
        let parts = language.split('-')
        while (parts.length > 0) {
          let locale = parts.join('-')
          if (opts.available.includes(locale)) {
            store.set(locale)
            return
          }
          parts.pop()
        }
      }
    }
  })

  return store
}
