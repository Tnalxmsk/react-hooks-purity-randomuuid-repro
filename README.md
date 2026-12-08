# Missing `react-hooks/purity` diagnostics for `crypto.randomUUID()`

This repository reproduces a static-lint false negative in `eslint-plugin-react-hooks@7.1.1`. No React app, browser, network service, environment variables, or React runtime is required. ESLint parses the snippets; it does not execute them.

The [React `purity` documentation](https://react.dev/reference/eslint-plugin-react-hooks/lints/purity) explicitly lists `crypto.randomUUID()` as an impure API that should not be called during render. However, the rule reports `Math.random()` and `Date.now()` while accepting `crypto.randomUUID()` in the same position.

## Run

Tested with Node.js 24.2.0 and npm 11.3.0. Dependency versions and the lockfile are pinned.

```sh
git clone https://github.com/Tnalxmsk/react-hooks-purity-randomuuid-repro.git
cd react-hooks-purity-randomuuid-repro
npm ci
npm run reproduce
```

On the affected version, the command **exits with code 1 intentionally**, because two expected diagnostics are missing. Exit code 2 indicates an ESLint configuration or parsing problem instead.

## Expected and actual results

| Case | Expected | Actual with 7.1.1 |
| --- | --- | --- |
| `Math.random()` in render | Diagnostic | Diagnostic |
| `Date.now()` in render | Diagnostic | Diagnostic |
| `crypto.randomUUID()` in render | Diagnostic | **No diagnostic** |
| `crypto.randomUUID()` in `useMemo` | Diagnostic | **No diagnostic** |
| `crypto.randomUUID()` in an event handler | No diagnostic | No diagnostic |
| `crypto.randomUUID()` in a lazy `useState` initializer | No diagnostic | No diagnostic |

The first two cases confirm that the rule is enabled and working. The last two are valid controls, including the lazy-state pattern shown in the React documentation. The missing render-time diagnostics are the subject of this report.

The core case is:

```jsx
export default function Example() {
  return <div>{crypto.randomUUID()}</div>;
}
```

Only `react-hooks/purity` is enabled. The `crypto` global is explicitly declared read-only, and all cases use the same ESLint configuration.

## Scope

This is a missing lint diagnostic, not a claim that valid React runtime code renders incorrectly. Render-time random values can produce unstable output, which is why the rule documents them as invalid.

The same missing diagnostics were separately reproduced with the TypeScript compiler built from React main at [`ec57b8ff4b6e9ae7f2de1f71968648c99b252130`](https://github.com/react/react/commit/ec57b8ff4b6e9ae7f2de1f71968648c99b252130), with `validateNoImpureFunctionsInRender: true`. This repository isolates the published ESLint package and does not build React main.

Related work: [react/react#38647](https://github.com/react/react/pull/38647) adds the corresponding signature for `URL.createObjectURL()`. This reproduction concerns `crypto.randomUUID()`.
