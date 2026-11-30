import { defineConfig } from 'vitest/config';
export default defineConfig({test:{include:['tests/integration/**/*.test.{ts,tsx}','tests/ui/**/*.test.tsx'],environment:'node'}});
