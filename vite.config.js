
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Use the correct path when deploying to GitHub Pages.
const isGitHubActions = process.env.GITHUB_ACTIONS === 'true'

export default defineConfig({
  base: isGitHubActions ? '/cabinory/' : '/',
  plugins: [react()],
})

