// データ更新後の手動再検証エンドポイント（docs/mvp/spec.md §6）
// 使い方: curl -X POST -H "Authorization: Bearer <REVALIDATE_SECRET>" "https://<host>/api/revalidate"

import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { isAuthorizedRevalidateRequest } from "@/lib/revalidate-auth";
import { SUPABASE_CACHE_TAG } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  if (!isAuthorizedRevalidateRequest(request.headers, env.REVALIDATE_SECRET)) {
    return NextResponse.json({ message: "invalid secret" }, { status: 401 });
  }

  revalidateTag(SUPABASE_CACHE_TAG, "max");
  return NextResponse.json({ revalidated: true, now: new Date().toISOString() });
}
