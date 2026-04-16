import "server-only";

import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_DB_URL: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),
  APP_URL: z.string().url().optional(),
  HOCUSPOCUS_URL: z.string().url().optional(),
  LIVEKIT_API_KEY: z.string().min(1).optional(),
  LIVEKIT_API_SECRET: z.string().min(1).optional(),
  LIVEKIT_URL: z.string().url().optional(),
  GROQ_API_KEY: z.string().min(1).optional(),
  GROQ_MODEL_NAME: z.string().min(1).default("llama-3.3-70b-versatile"),
  COLLAB_TOKEN_SECRET: z.string().min(24).optional(),
  COLLAB_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development")
});

const parsed = serverEnvSchema.safeParse({
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_DB_URL: process.env.SUPABASE_DB_URL ?? process.env.DATABASE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  APP_URL: process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL,
  HOCUSPOCUS_URL: process.env.HOCUSPOCUS_URL ?? process.env.NEXT_PUBLIC_HOCUSPOCUS_URL,
  LIVEKIT_API_KEY: process.env.LIVEKIT_API_KEY,
  LIVEKIT_API_SECRET: process.env.LIVEKIT_API_SECRET,
  LIVEKIT_URL: process.env.LIVEKIT_URL,
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL_NAME: process.env.GROQ_MODEL_NAME,
  COLLAB_TOKEN_SECRET: process.env.COLLAB_TOKEN_SECRET,
  COLLAB_TOKEN_TTL_SECONDS: process.env.COLLAB_TOKEN_TTL_SECONDS,
  NODE_ENV: process.env.NODE_ENV
});

if (!parsed.success) {
  throw new Error(`Invalid server environment variables: ${parsed.error.message}`);
}

export const serverEnv = parsed.data;

export function getCollabTokenSecret() {
  if (serverEnv.COLLAB_TOKEN_SECRET) {
    return serverEnv.COLLAB_TOKEN_SECRET;
  }

  if (serverEnv.NODE_ENV === "development") {
    return "dev-collab-token-secret-change-before-production";
  }

  throw new Error("COLLAB_TOKEN_SECRET is required in non-development environments");
}

export function getLiveKitServerConfig() {
  if (!serverEnv.LIVEKIT_API_KEY || !serverEnv.LIVEKIT_API_SECRET || !serverEnv.LIVEKIT_URL) {
    const error = new Error("LiveKit is not configured on the server");
    Object.assign(error, { status: 500 });
    throw error;
  }

  return {
    apiKey: serverEnv.LIVEKIT_API_KEY,
    apiSecret: serverEnv.LIVEKIT_API_SECRET,
    url: serverEnv.LIVEKIT_URL
  };
}
