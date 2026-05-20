import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach } from 'vitest';

// happy-dom provides localStorage. We just clear it between tests so each
// test starts from a clean slate without one bleeding into the next.
beforeEach(() => {
  globalThis.localStorage?.clear();
});

afterEach(() => {
  globalThis.localStorage?.clear();
});
