# Change Log

This project adheres to [Semantic Versioning](http://semver.org/).

## 2.1.1

- Fixed processor using old locale (by @ZhenyangZent).

## 2.1.0

- Added `I18n#load` method to preload messages.

## 2.0.0

- Added `ru-RU` to `ru` fallback to `browser()`.
- Fixed `browser()` using server’s locale during SSR.
- Removed Node.js 20 support.
- Removed locale detection in Web Workers from `browser()`.

## 1.3.4

- Fixed `$` and `{param}` in `params()` values (by @trackoor).
- Added npm provenance.

## 1.3.3

- Fixed Astro support (by @openscript).

## 1.3.2

- Fixed plural rules for some locales (by @lunarW1TCH).

## 1.3.1

- Fixed `loadTranslations` helper (by @lunarW1TCH).

## 1.3.0

- Added `loadTranslations` helper (by @lunarW1TCH).

## 1.2.2

- Fixed translations three-shaking.

## 1.2.1

- Fixed setting cache with `isSSR` option (by @openscript).

## 1.2.0

- Added `isSSR` option (by @openscript).

## 1.1.2

- Fixed `Preprocessor` export.

## 1.1.1

- Fixed double run on translation preprocessors.

## 1.1.0

- Added translation preprocessors.

## 1.0.1

- Fixed types to be able to miss `as const` in `browser()`.

## 1.0.0

- Added Nano Stores 1.0 support.
- Removed Node.js 18 support.

## 0.12.2

- Added Nano Stores 0.11 support.

## 0.12.1

- Added Nano Stores 0.10 support.

## 0.12

- Added `relativeTime()` (by Eduard Aksamitov).

## 0.11

- Added automatic type generation for `params()` (by Daniil Demenev).

## 0.10

- Moved to Nano Stores 0.9.
- Fixed wrong language on first use (by Sergey Kozlov).
- Fixed types (by Sergey Kozlov).

## 0.9

- Moved to Nano Stores 0.8.
- Removed Node.js 14 support.

## 0.8

- Added `cache` option for SSR (by Vladislav Andryushin).

## 0.7.1

- Fixed cache cleaning (by Azat S).

## 0.7

- Moved to Nano Stores 0.7.

## 0.6

- Dropped Node.js 12 support.
- Moved to Nano Stores 0.6.

## 0.5.1

- Fixed `t.component` error in production.

## 0.5

- Added `translationsLoading` helper.

## 0.4

- Added hot reload support.

## 0.3

- Added partial translation loading (by Ivan Baklanov).
- Fixed types with new TypeScript features (by Alexey Berezin).

## 0.2.1

- Fixed `params()` and `count()` in pure JS.
- Fixed `formatter` types.

## 0.2

- Added translation processors (by Sergey Korolev).
- Fixed docs (by Dmitry Rybin).

## 0.1.1

- Cleaned debug types (by Eduard Aksamitov).

## 0.1

- Initial release.
