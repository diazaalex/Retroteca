import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "npm run build"      -> carpeta dist/ normal, para subir a un hosting.
// "npm run un-archivo" -> dist-un-archivo/index.html: todo el juego en un solo
//                         archivo que abre con doble clic, sin instalar nada.
export default defineConfig(({ mode }) => {
  const unArchivo = mode === 'un-archivo';
  return {
    base: './',
    plugins: unArchivo ? [viteSingleFile()] : [],
    publicDir: unArchivo ? false : 'public',
    server: { host: true, port: 5173 },
    build: {
      target: 'es2020',
      outDir: unArchivo ? 'dist-un-archivo' : 'dist',
      chunkSizeWarningLimit: 1500,
      assetsInlineLimit: unArchivo ? 100000000 : 4096,
    },
  };
});
