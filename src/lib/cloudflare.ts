import type { D1Database, R2Bucket } from "@cloudflare/workers-types";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function getCloudflareEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env;
}

export async function getDB(): Promise<D1Database> {
  const env = await getCloudflareEnv();
  if (!env.DB) {
    throw new Error("D1 database binding 'DB' is not configured.");
  }
  return env.DB;
}

export async function getR2(): Promise<R2Bucket> {
  const env = await getCloudflareEnv();
  if (!env.R2_BUCKET) {
    throw new Error("R2 bucket binding 'R2_BUCKET' is not configured.");
  }
  return env.R2_BUCKET;
}
