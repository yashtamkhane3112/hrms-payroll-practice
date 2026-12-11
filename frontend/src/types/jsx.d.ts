// CONCEPT: Ambient module declaration for plain-JSX files
// The Practice Lab demos are authored in .jsx (not .tsx) because they teach
// raw JSX before TypeScript is introduced. This shim tells TypeScript that any
// '*.jsx' import resolves to a React component with a default export, so the
// router can lazy-load PracticeLab without a "declaration file not found" error.
declare module '*.jsx' {
  import type { ComponentType } from 'react';
  const Component: ComponentType<Record<string, unknown>>;
  export default Component;
}
