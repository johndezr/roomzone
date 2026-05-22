import tailwindcss from '@tailwindcss/vite';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-05-19',
  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  // shadcn-vue exporta cada componente desde index.ts (con re-exports) y desde el .vue.
  // Excluimos ui/** del auto-import; siempre se importan explícitamente desde `~/components/ui/<name>`.
  components: {
    // Auto-import desactivado para ui/** (shadcn-vue, importado explícitamente desde ~/components/ui/<name>)
    // y forms/** (importados explícitamente para evitar conflictos con la SFC importada nominalmente).
    dirs: [{ path: '~/components', ignore: ['**/ui/**', '**/forms/**'] }],
  },

  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      title: 'Roomzone',
    },
  },

  // La raíz redirige a la vista de reservas (pantalla principal del producto).
  routeRules: {
    '/': { redirect: '/reservar' },
  },

  // Nuxt mapea automáticamente `NUXT_PUBLIC_API_BASE_URL` del entorno a esta clave en runtime.
  // No leer process.env aquí — eso lo cablearía en build-time y rompería override por env en prod.
  runtimeConfig: {
    public: {
      apiBaseUrl: 'http://localhost:3001/api/v1',
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
