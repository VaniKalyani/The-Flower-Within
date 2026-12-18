import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// Lists whatever is in public/icons and public/music at start-up/build time,
// so the app can find your artwork and music without hard-coded file names.
function listDir(rel) {
  try { return fs.readdirSync(path.resolve('public', rel)).filter((f) => !f.startsWith('.')) } catch { return [] }
}

// https://vite.dev/config/
export default defineConfig({
  base: '/The-Flower-Within/',
  plugins: [react()],
  define: {
    __ICON_FILES__: JSON.stringify(listDir('icons')),
    __MUSIC_FILES__: JSON.stringify(listDir('music')),
  },
})
