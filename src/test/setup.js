// Vitest global setup: adds jest-dom matchers (toBeInTheDocument, etc.) and
// gives every test a clean DOM between cases.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});
