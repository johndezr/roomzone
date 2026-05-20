import tailwindcss from '@tailwindcss/vite';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-05-19',
  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  // shadcn-vue exporta cada componente desde index.ts (con re-exports) y desde el .vue.
  // Excluimos ui/** del auto-import; siempre se importan explícitamente desde `~/components/ui/<name>`.
  components: {
    dirs: [{ path: '~/components', ignore: ['**/ui/**'] }],
  },

  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      title: 'Roomzone',
    },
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
