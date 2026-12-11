import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    // TypeScript files must win when a module exists as both .jsx and .tsx.
    // Without this, Vite's default order picks the older ThemeContext.jsx,
    // silently bypassing the typed ThemeContext.tsx (no persistence, no dark
    // class). Practice Lab imports its .jsx files with explicit extensions, so
    // this ordering only affects ambiguous extensionless imports.
    extensions: ['.mjs', '.ts', '.tsx', '.js', '.jsx', '.json'],
    tsconfigPaths: true
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true
      }
    }
  }
})