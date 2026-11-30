import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  srcDir: 'src',
  publicDir: 'src/public',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    name: 'Automation Studio',
    description: 'Local-first browser automation workspace.',
    commands: { 'open-workspace': { description: 'Open Automation Studio workspace' }, 'emergency-stop': { description: 'Stop all automation runs and disable schedules' }, 'run-workflow': { description: 'Run the configured saved workflow on the active tab' } },
    minimum_chrome_version: '120',
    permissions: ['alarms','storage','debugger','activeTab','scripting','webNavigation','tabs','offscreen','sidePanel'],
    icons: { 16: 'icons/16.png', 32: 'icons/32.png', 48: 'icons/48.png', 128: 'icons/128.png' },
    content_security_policy: { extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" },
  },
});
