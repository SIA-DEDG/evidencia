import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { dashboardApiPlugin } from './server/dashboardApiPlugin.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Na VPS o preview fica atrás de um proxy e recebe o domínio público no Host.
  const allowedHosts = env.ALLOWED_HOSTS?.split(',').map((host) => host.trim()).filter(Boolean)

  return {
    plugins: [react(), dashboardApiPlugin(env.SUPABASE_URL)],
    preview: { allowedHosts: allowedHosts?.length ? allowedHosts : undefined },
  }
})
