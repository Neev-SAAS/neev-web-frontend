import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [vue(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: false,
          xfwd: true,
          configure: (proxy, _options) => {
            proxy.on('proxyReq', (proxyReq, req, _res) => {
              // Get the actual host from original request
              const forwardedHost = req.headers['x-forwarded-host'] || req.headers.host || '';
              const firstHost = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost;
              // Remove any port suffix from host to keep it clean (e.g. host:3000 -> host)
              const cleanHost = firstHost.split(':')[0];
              
              if (cleanHost) {
                proxyReq.setHeader('Host', cleanHost);
                proxyReq.setHeader('X-Forwarded-Host', cleanHost);
              }
              
              // Force forwarded protocol to https for cloud environments
              const protoHeader = req.headers['x-forwarded-proto'] || 'https';
              proxyReq.setHeader('X-Forwarded-Proto', protoHeader);
              
              // Set forwarded port to 443 to avoid backend appending 3000 or 8000 to the redirect_uri
              proxyReq.setHeader('X-Forwarded-Port', '443');
            });
          }
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
