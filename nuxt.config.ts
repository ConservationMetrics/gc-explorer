import { defineNuxtConfig } from "nuxt/config";

import { readBuildIdentity } from "./server/buildIdentity";
import { viewTypes } from "./types";

export { viewTypes };

const buildIdentity = readBuildIdentity();

export default defineNuxtConfig({
  compatibilityDate: "2025-05-15",
  appConfig: {
    viewTypes: [...viewTypes],
  },
  app: {
    head: {
      charset: "utf-8",
      viewport: "width=device-width, initial-scale=1",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "description", content: "" },
        { name: "format-detection", content: "telephone=no" },
      ],
      link: [{ rel: "icon", type: "image/x-icon", href: "/favicon.ico" }],
    },
  },

  // Preserve Nuxt 3 TypeScript indexing behavior; Nuxt 4 defaults this to true.
  typescript: {
    tsConfig: {
      compilerOptions: {
        noUncheckedIndexedAccess: false,
      },
    },
    nodeTsConfig: {
      compilerOptions: {
        noUncheckedIndexedAccess: false,
      },
    },
    sharedTsConfig: {
      compilerOptions: {
        noUncheckedIndexedAccess: false,
      },
    },
    serverTsConfig: {
      compilerOptions: {
        noUncheckedIndexedAccess: false,
      },
    },
  },

  devtools: { enabled: true },

  // Nuxt scans only the top level of composables/. Nested folders need an explicit glob.
  imports: {
    dirs: ["composables/**"],
  },

  nitro: {
    plugins: ["@/server/index.ts"],
    compressPublicAssets: { gzip: true, brotli: true },
    routeRules: {
      "/api/**": {
        cors: true,
      },
    },
  },

  modules: [
    "nuxt-auth-utils",
    "@nuxt/eslint",
    "@nuxtjs/i18n",
    "@nuxtjs/tailwindcss",
    "@nuxt/test-utils/module",
    "reka-ui/nuxt",
    "@nuxt/image",
  ],

  image: {
    // Image presets for common use cases
    presets: {
      // Gallery images - responsive with good quality
      gallery: {
        modifiers: {
          format: "webp",
          quality: 80,
          fit: "cover",
        },
      },
      // Logo images - high quality for branding
      logo: {
        modifiers: {
          format: "webp",
          quality: 85,
          fit: "contain",
        },
      },
      // Icon images - optimized for small sizes
      icon: {
        modifiers: {
          format: "webp",
          quality: 90,
          fit: "contain",
        },
      },
      // Thumbnail images - smaller size for previews
      thumbnail: {
        modifiers: {
          format: "webp",
          quality: 75,
          width: 300,
          height: 200,
          fit: "cover",
        },
      },
    },

    // Domain whitelist for external images
    domains: [],

    // Format priority for modern browsers
    format: ["webp", "avif", "jpeg"],

    // Default quality
    quality: 80,
  },

  css: [
    "@/assets/overlay.css",
    "@/assets/config-tags.css",
    "@/assets/config-form.css",
  ],

  i18n: {
    locales: [
      { code: "en", name: "English", language: "en-US", file: "en.json" },
      { code: "es", name: "Español", language: "es-ES", file: "es.json" },
      { code: "pt", name: "Português", language: "pt-PT", file: "pt.json" },
      { code: "nl", name: "Nederlands", language: "nl-NL", file: "nl.json" },
      { code: "sw", name: "Swahili", language: "sw-KE", file: "sw.json" },
      { code: "th", name: "ไทย", language: "th-TH", file: "th.json" },
    ],
    defaultLocale: "en",
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: "i18n_redirected",
      alwaysRedirect: true,
      redirectOn: "all",
    },
    strategy: "no_prefix",
  },

  runtimeConfig: {
    configDatabase: "guardianconnector",
    database: "",
    dbHost: "",
    dbUser: "",
    dbPassword: "",
    dbPort: "5432",
    dbSsl: true,
    dbTable: "",
    port: "8080",
    // Build identity for GET /_info. Tag is the Docker image tag YYYYMMDD-<run>.
    deploy: buildIdentity,
    // Session secret for nuxt-auth-utils
    sessionSecret: "your-session-secret-key-change-in-production",
    // OAuth configuration for nuxt-auth-utils
    oauth: {
      auth0: {
        clientId: "",
        clientSecret: "",
        domain: "",
      },
    },
    public: {
      // Max rows returned by dataset view APIs (map, gallery, alerts, etc.).
      rowLimit: 10_000,
      allowedFileExtensions: {
        image: ["jpg", "jpeg", "png", "webp"],
        audio: ["mp3", "ogg", "wav", "m4a"],
        video: ["mov", "mp4", "avi", "mkv"],
      },
      authStrategy: "none",
      baseUrl: "http://localhost:8080",
      communityName: "community",
    },
  },
});
