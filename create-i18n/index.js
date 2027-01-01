import { atom, onMount } from 'nanostores'

function getPrefix(name) {
  return name.split('/')[0]
}

export function createI18n(locale, opts) {
  let baseLocale = opts.baseLocale || 'en'
  let processors = opts.processors || []
  let preprocessors = opts.preprocessors || []
  let mounted = []
  let requested = new Set()
  let rerenders = new Set()

  function preprocess(translations) {
    return preprocessors.reduce((prev, i) => i(prev), translations)
  }

  function save(code, response, missing) {
    let translations = preprocess(Object.assign({}, ...[response].flat()))
    define.cache[code] = { ...missing, ...define.cache[code], ...translations }
    return translations
  }

  function rerender(code) {
    rerenders.forEach(cb => cb(code))
    define.loading.set(false)
  }

  async function getTranslation(code, components) {
    let newComponents = components.filter(
      name => !requested.has(getPrefix(name))
    )
    if (!newComponents.length) return
    define.loading.set(true)

    for (let name of newComponents) requested.add(getPrefix(name))
    let response = await opts.get(code, newComponents)
    for (let name in save(code, response)) {
      requested.delete(getPrefix(name))
    }

    if (code === locale.get() && !requested.size) rerender(code)
  }

  /* @__NO_SIDE_EFFECTS__ */
  function define(componentName, base) {
    let transforms = {}
    let baseTranslation = {}
    for (let i in base) {
      if (base[i].transform) {
        transforms[i] = base[i].transform
        baseTranslation[i] = base[i].input
      } else {
        baseTranslation[i] = base[i]
      }
    }
    baseTranslation = preprocess(baseTranslation)

    let t = atom()
    t.i18n = define

    if (process.env.NODE_ENV !== 'production') {
      t.base = base
      t.component = componentName
      if (define.cache[baseLocale][componentName]) {
        let isHMR = import.meta && (import.meta.hot || import.meta.webpackHot)
        if (isHMR && !opts.isSSR) {
          /* c8 ignore next 3 */
          for (let i in define.cache) {
            delete define.cache[i][componentName]
          }
        } else if (!opts.isSSR) {
          // eslint-disable-next-line no-console
          console.warn(
            `I18n component ${componentName} was defined multiple times. ` +
              'It could lead to cache issues. Try to move i18n definition ' +
              'from component’s render function.'
          )
        }
      }
    }

    define.cache[baseLocale][componentName] = baseTranslation

    function setTranslation(code) {
      let translations = {
        ...define.cache[baseLocale][componentName],
        ...define.cache[code][componentName]
      }
      for (let i in transforms) {
        let nodeTransform = transforms[i]
        let input = translations[i]
        translations[i] = (...args) => nodeTransform(code, input, args)
      }
      t.set(translations)
    }

    function setCurrentTranslation() {
      let code = locale.get()
      setTranslation(define.cache[code]?.[componentName] ? code : baseLocale)
    }

    setCurrentTranslation()

    onMount(t, () => {
      mounted.push(componentName)
      let code = locale.get()
      if (define.cache[code]?.[componentName]) {
        setTranslation(code)
      } else {
        getTranslation(code, [componentName])
      }
      let unbinds = processors.map(i => i.from.listen(setCurrentTranslation))
      rerenders.add(setTranslation)
      return () => {
        mounted = mounted.filter(i => i !== componentName)
        rerenders.delete(setTranslation)
        for (let i of unbinds) i()
      }
    })
    return t
  }

  define.cache = {
    ...opts.cache,
    [baseLocale]: {}
  }
  define.loading = atom(false)

  define.load = async code => {
    let missing = {}
    for (let name in define.cache[baseLocale]) {
      if (!define.cache[code]?.[name]) missing[name] = {}
    }
    let components = Object.keys(missing)
    if (components.length) {
      save(code, await opts.get(code, components), missing)
    }
  }

  locale.subscribe(code => {
    requested.clear()
    let nonCached = mounted.filter(name => !define.cache[code]?.[name])
    if (nonCached.length) {
      getTranslation(code, nonCached)
    } else {
      rerender(code)
    }
  })

  return define
}
