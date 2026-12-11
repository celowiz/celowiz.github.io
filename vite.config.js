import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'
import { booksSummary } from './scripts/lib/books.mjs'

function spaFallback404() {
  return {
    name: 'spa-fallback-404',
    closeBundle() {
      const indexPath = path.resolve(__dirname, 'dist/index.html')
      const fallbackPath = path.resolve(__dirname, 'dist/404.html')
      if (fs.existsSync(indexPath)) {
        fs.copyFileSync(indexPath, fallbackPath)
      }
    },
  }
}

/**
 * /books/: resumo com a contagem de livros nas metas (description, og, twitter), lido do
 * public/books.json no build (o workflow roda sync-books antes). Sem dados, sai sem número.
 */
function booksMetaSummary() {
  return {
    name: 'books-meta-summary',
    transformIndexHtml(html) {
      if (!html.includes('__BOOKS_SUMMARY__')) return html
      let count
      try {
        const books = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'public/books.json'), 'utf8'))
        if (Array.isArray(books)) count = books.length
      } catch {
        count = undefined
      }
      return html.replaceAll('__BOOKS_SUMMARY__', booksSummary(count))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), booksMetaSummary(), spaFallback404()],
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@config': path.resolve(__dirname, './src/config'),
    },
  },
  build: {
    rollupOptions: {
      // Duas páginas: o portfólio (/) e o Second Brain (/second-brain/), que vira
      // dist/second-brain/index.html e abre direto no GitHub Pages.
      input: {
        main: path.resolve(__dirname, 'index.html'),
        secondBrain: path.resolve(__dirname, 'second-brain/index.html'),
        lab: path.resolve(__dirname, 'lab/index.html'),
        mercadoHoje: path.resolve(__dirname, 'mercado-hoje/index.html'),
        resultados: path.resolve(__dirname, 'resultados/index.html'),
        books: path.resolve(__dirname, 'books/index.html'),
        about: path.resolve(__dirname, 'about/index.html'),
        projects: path.resolve(__dirname, 'projects/index.html'),
      },
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          // Keep particles on the delayed dynamic-import path (not entry/modulepreload).
          if (id.includes('@tsparticles') || id.includes('tsparticles')) return
          // One shared React instance. Do not split react-i18next / i18next into a
          // sibling chunk: that created a react-vendor ↔ i18n-vendor cycle and
          // crashed at runtime (createContext on undefined → blank page).
          if (
            /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)
          ) {
            return 'react-vendor'
          }
          if (
            id.includes('lucide-react') ||
            id.includes('react-icons') ||
            id.includes('framer-motion') ||
            id.includes('motion-dom') ||
            id.includes('motion-utils')
          ) {
            return 'ui-vendor'
          }
        },
      },
    },
    cssCodeSplit: true,
    sourcemap: false,
    minify: 'esbuild',
    chunkSizeWarningLimit: 1000,
    modulePreload: {
      polyfill: false,
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) => !dep.includes('tsparticles') && !dep.includes('ParticlesBackground')
        )
      },
    },
  },
  // dev: /resultados lê dados e logos do Quant Terminal publicado no mesmo domínio
  server: {
    proxy: { '/quant-terminal': { target: 'https://celowiz.github.io', changeOrigin: true } },
  },
  optimizeDeps: {
    include: ['react', 'react-dom'],
  },
})
