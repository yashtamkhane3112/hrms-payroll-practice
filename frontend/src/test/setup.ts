// Global test setup: extends Vitest's expect() with DOM matchers such as
// toBeInTheDocument(), toBeDisabled(), and toHaveTextContent().
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest runs with globals disabled, so Testing Library cannot auto-register
// its afterEach cleanup. Register it explicitly; otherwise each render stays
// mounted and later queries find duplicate elements across tests.
afterEach(() => {
  cleanup();
});
