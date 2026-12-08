const { Linter } = require('eslint');
const reactHooks = require('eslint-plugin-react-hooks');

const linter = new Linter();
const config = [{
  files: ['**/*.jsx'],
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
    globals: { crypto: 'readonly' },
  },
  plugins: { 'react-hooks': reactHooks },
  rules: { 'react-hooks/purity': 'error' },
}];

const cases = [
  {
    name: 'Math.random in render (control)',
    shouldReport: true,
    source: 'export default function Example() { return <div>{Math.random()}</div>; }',
  },
  {
    name: 'Date.now in render (control)',
    shouldReport: true,
    source: 'export default function Example() { return <div>{Date.now()}</div>; }',
  },
  {
    name: 'crypto.randomUUID in render',
    shouldReport: true,
    source: 'export default function Example() { return <div>{crypto.randomUUID()}</div>; }',
  },
  {
    name: 'crypto.randomUUID in useMemo',
    shouldReport: true,
    source: 'import { useMemo } from "react"; export default function Example() { const id = useMemo(() => crypto.randomUUID(), []); return <div>{id}</div>; }',
  },
  {
    name: 'crypto.randomUUID in event handler',
    shouldReport: false,
    source: 'export default function Example() { return <button onClick={() => console.log(crypto.randomUUID())}>Create</button>; }',
  },
  {
    name: 'crypto.randomUUID in lazy useState initializer',
    shouldReport: false,
    source: 'import { useState } from "react"; export default function Example() { const [id] = useState(() => crypto.randomUUID()); return <div>{id}</div>; }',
  },
];

let mismatches = 0;
let configurationErrors = 0;
const results = cases.map(({ name, source, shouldReport }, index) => {
  const messages = linter.verify(source, config, { filename: `Example${index}.jsx` });
  const diagnostics = messages.filter(message => message.ruleId === 'react-hooks/purity');
  const otherMessages = messages.filter(message => message.ruleId !== 'react-hooks/purity');
  if (otherMessages.length) {
    configurationErrors += otherMessages.length;
    console.error(name, otherMessages);
  }
  const reported = diagnostics.length > 0;
  const matches = reported === shouldReport;
  if (!matches) mismatches++;
  return {
    case: name,
    expected: shouldReport ? 'diagnostic' : 'no diagnostic',
    actual: reported ? 'diagnostic' : 'no diagnostic',
    result: matches ? 'OK' : shouldReport ? 'MISSING' : 'UNEXPECTED',
  };
});

console.log(`Node ${process.version}`);
console.log(`eslint ${require('eslint/package.json').version}`);
console.log(`eslint-plugin-react-hooks ${require('eslint-plugin-react-hooks/package.json').version}`);
console.table(results);

if (configurationErrors) {
  console.error(`The reproduction encountered ${configurationErrors} configuration or parsing error(s).`);
  process.exitCode = 2;
} else if (mismatches) {
  console.error(`${mismatches} purity expectation(s) were not met. The affected version is expected to exit with code 1.`);
  process.exitCode = 1;
} else {
  console.log('All purity expectations were met.');
}
