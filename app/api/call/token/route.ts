import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { AccessToken } from "livekit-server-sdk";

import { publicEnv } from "@/lib/env";
import { getLiveKitServerConfig } from "@/lib/env.server";
import type { Database } from "@/types/supabase";

interface TokenPayload {
  documentId?: string;
}

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as TokenPayload | null;
  const documentId = payload?.documentId?.trim() ?? "";

  if (!documentId) {
    return badRequest("Missing documentId");
  }

  const cookieStore = cookies();

  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: "", ...options });
        }
      }
    }
  );

  const {
    data: { session },
    error: sessionError
  } = await supabase.auth.getSession();

  console.info("[call-token] session object", {
    session,
    sessionError
  });

  const userId = session?.user?.id ?? null;

  console.info("[call-token] request start", {
    userId,
    documentId,
    query: "select id from public.documents where id = :documentId (RLS-enforced)"
  });

  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { data: queryData, error: queryError } = await supabase
    .schema("public")
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .single<{ id: string }>();

  console.info("[call-token] query response", {
    data: queryData,
    error: queryError
  });

  if (!queryData || queryError) {
    return NextResponse.json(
      {
        error: "forbidden",
        debug: {
          userId,
          documentId,
          queryData,
          queryError
        }
      },
      { status: 403 }
    );
  }

  try {
    const liveKit = getLiveKitServerConfig();
    const roomName = `call-${documentId}`;
    const displayName = session?.user?.email?.split("@")[0] ?? "User";

    const accessToken = new AccessToken(liveKit.apiKey, liveKit.apiSecret, {
      identity: userId,
      name: displayName
    });

    accessToken.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true
    });

    const token = await accessToken.toJwt();

    return NextResponse.json(
      {
        token,
        url: liveKit.url
      },
      { status: 200 }
    );
  } catch (cause) {
    const status = (cause as { status?: number }).status ?? 500;
    const message = cause instanceof Error ? cause.message : "Unable to generate call token";
    return NextResponse.json({ error: message }, { status });
  }
}
