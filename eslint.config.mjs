// Flat ESLint config for Next.js (eslint-config-next 16 native flat exports).
//
// TypeScript note: this project compiles with the native TypeScript 7
// distribution (`typescript` >= 7), which no longer ships the classic JS API.
// typescript-eslint (pulled in by eslint-config-next) still requires the JS API
// (peer range >=4.8.4 <6.1.0), so the lint toolchain gets its own copy under
// the `typescript6` alias (npm:typescript@^6.0.3) and the require resolution
// below redirects only the typescript-eslint stack to it. The project compiler
// (`tsc` / `npm run typecheck`) keeps using the root typescript@7.
import { createRequire } from 'node:module';
import Module from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

const TYPESCRIPT_REQUEST = 'typescript';
const ALIAS = 'typescript6';
const STACK_MARKERS = [
  `${path.sep}node_modules${path.sep}typescript-eslint${path.sep}`,
  `${path.sep}node_modules${path.sep}@typescript-eslint${path.sep}`,
  `${path.sep}node_modules${path.sep}ts-api-utils${path.sep}`,
];

const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function resolveFilename(request, parent, isMain, options) {
  const fromLintStack =
    request.startsWith(`${TYPESCRIPT_REQUEST}/`) ||
    request === TYPESCRIPT_REQUEST;
  if (
    fromLintStack &&
    parent?.filename &&
    STACK_MARKERS.some((marker) => parent.filename.includes(marker))
  ) {
    // Redirect `typescript`/`typescript/*` to the TS 6 alias so the
    // typescript-eslint stack sees a supported JS API.
    return originalResolveFilename.call(
      this,
      `${ALIAS}${request.slice(TYPESCRIPT_REQUEST.length)}`,
      parent,
      isMain,
      options,
    );
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

// Sanity check: the alias must be installed.
require.resolve(ALIAS);

// Dynamic imports: static imports are hoisted and would run before the
// resolution redirect above is installed.
const [nextCoreWebVitals, nextTypescript] = await Promise.all([
  import('eslint-config-next/core-web-vitals'),
  import('eslint-config-next/typescript'),
]);

const eslintConfig = [
  ...nextCoreWebVitals.default,
  ...nextTypescript.default,
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'],
  },
  {
    rules: {
      // 播放器与 ArtPlayer/hls.js 交互处存在少量受控的 any（第三方类型未覆盖），
      // 保留告警即可，不阻塞构建
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
];

export default eslintConfig;
