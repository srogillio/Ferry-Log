/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_POWER_APPS_ENVIRONMENT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
