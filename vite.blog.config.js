import { mergeConfig } from 'vite';
import base from './vite.config.js';

// Versión del blog para la función de Vercel (api/blog.js): un paquete que ya incluye sus dependencias.
export default mergeConfig(base, {
  ssr: { noExternal: true },
  define: { 'process.env.NODE_ENV': '"production"' }, // React sin los avisos de desarrollo
  build: { ssr: 'src/entry-blog.jsx', outDir: 'dist-blog', copyPublicDir: false, emptyOutDir: true },
});
