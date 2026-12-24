import { defineConfig } from 'vitepress'

const favicon =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%231b4d3e'/%3E%3Ctext x='16' y='23' font-family='Georgia,serif' font-size='20' font-weight='700' text-anchor='middle' fill='white'%3EAa%3C/text%3E%3C/svg%3E"

// Set by the Pages workflow (e.g. /fontpick/); local dev and preview serve from /
const base = process.env.BASE ?? '/'

// Build date: the site is rebuilt and deployed on every push to main
const updated = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export default defineConfig({
  title: 'fontpick',
  base,
  description: 'Test, compare and visualize Google Fonts',
  cleanUrls: true,
  srcExclude: ['README.md'],
  rewrites: { 'CHANGELOG.md': 'changelog.md' },
  head: [
    ['link', { rel: 'icon', href: favicon }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    // The site's own typeface
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700&display=swap' }]
  ],
  themeConfig: {
    siteTitle: 'fontpick',
    footer: {
      message: `Fonts via <a href="https://fonts.google.com" target="_blank" rel="noopener">Google Fonts</a> · Updated ${updated}`,
      copyright:
        `© ${new Date().getFullYear()} Roy Francis · <a href="https://github.com/royfrancis/fontpick" target="_blank" rel="noopener">GitHub</a> · <a href="${base}changelog">Changelog</a> · Built with <a href="https://vitepress.dev" target="_blank" rel="noopener">VitePress</a>`
    },
    nav: [
      { text: 'Sans Serif', link: '/' },
      { text: 'Serif', link: '/serif' },
      { text: 'Print', link: '/print' },
      { text: 'Monospaced', link: '/mono' }
    ]
  }
})
