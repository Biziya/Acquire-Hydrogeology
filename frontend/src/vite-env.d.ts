/// <reference types="vite/client" />

/** The VITE_ variables the app reads. See .env.example. */
interface ImportMetaEnv {
  /** API base URL, e.g. http://localhost:5158/api. Defaults to "/api". */
  readonly VITE_API_URL?: string;
  /** Shown as a banner unless "production". Defaults to Vite's MODE. */
  readonly VITE_APP_ENV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
