import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

const libraries = [
  '@fontsource-variable/pretendard',
  '@fontsource-variable/outfit',
  '@fontsource/press-start-2p',
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
]
const notices = libraries
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'license-notices',
      enforce: 'post',
      generateBundle(opts, bundle) {
        const html = bundle['index.html']
        html.source += '\n<!--\n' + notices.replaceAll('-->', '-- >') + '\n-->\n'
      },
    },
  ],
  build: { target: 'es2020', reportCompressedSize: false },
})
