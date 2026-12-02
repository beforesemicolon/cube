import { defineConfig } from 'vite'

export default defineConfig({
    optimizeDeps: {
        // Browser contract tests import the public entry through a variable.
        // Discover its dependencies up front, rather than reloading the page
        // (and discarding consumer markup) when that import is first exercised.
        entries: ['tests/browser/*.html', 'components/index.ts', 'stories/controls.ts', 'stories/helpers.ts'],
        include: [
            '@beforesemicolon/web-component', 'echarts', 'lit', 'parse5',
            'highlight.js/lib/core', 'highlight.js/lib/languages/bash',
            'highlight.js/lib/languages/css', 'highlight.js/lib/languages/javascript',
            'highlight.js/lib/languages/json', 'highlight.js/lib/languages/typescript', 'highlight.js/lib/languages/xml',
        ],
    },
})
