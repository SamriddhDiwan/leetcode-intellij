import { defineManifest } from '@crxjs/vite-plugin'
import pkg from './package.json'

export default defineManifest({
  manifest_version: 3,
  name: pkg.name,
  version: pkg.version,
  icons: {
    48: 'public/logo.png',
  },
  permissions: [
    'sidePanel',
    'contentSettings',
    'storage'
  ],
  host_permissions: [
    'https://*/*'
  ],
  action: {
    default_icon: {
      48: 'public/logo.png',
    },
    default_popup: 'src/popup/index.html',
  },
  content_scripts: [{
    js: ['src/content/main.jsx'],
    matches: ['https://*/*']
  }],
  side_panel: {
    default_path: 'src/sidepanel/index.html',
    run_at: "document_idle" // Ensures the page is mostly loaded before we look for Monaco
  },
  web_accessible_resources: [{
    resources: ['src/content/spy.js'],
    matches: ['https://leetcode.com/*'],
  }]
})
