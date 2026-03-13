import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => {
  // Plugin sandbox build — produces dist/code.js (IIFE, no DOM APIs)
  if (mode === 'plugin') {
    return {
      build: {
        // Figma's plugin sandbox (QuickJS) only supports ES6 —
        // this ensures ??, ?., async/await etc. are compiled down
        target: 'es6',
        rollupOptions: {
          input: path.resolve(__dirname, 'src/plugin/code.ts'),
          output: {
            format: 'iife',
            dir: 'dist',
            entryFileNames: 'code.js',
            inlineDynamicImports: true,
          },
        },
        outDir: 'dist',
        emptyOutDir: false,
      },
    }
  }

  // Default: UI build — all JS/CSS inlined into a single HTML file for Figma's sandboxed iframe
  return {
    plugins: [
      // The React and Tailwind plugins are both required for Make, even if
      // Tailwind is not being actively used – do not remove them
      react(),
      tailwindcss(),
      viteSingleFile(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
    assetsInclude: ['**/*.svg', '**/*.csv'],
    build: {
      // Inline all assets — required for Figma plugins
      assetsInlineLimit: Infinity,
    },
  }
})
