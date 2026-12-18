import type { D1Database, R2Bucket, KVNamespace } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    R2_BUCKET: R2Bucket;
    KV_CACHE?: KVNamespace;
    APP_ENV?: string;
    NEXT_PUBLIC_APP_URL?: string;
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string;
    CLERK_SECRET_KEY?: string;
  }
}

export {};
