import { NextRequest, NextResponse } from "next/server";
import { authEnabled } from "@/lib/auth-config";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const {searchParams} = request.nextUrl;
  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id") ?? undefined;
  let destination = "/login?error=callback";
  if (authEnabled && code) {
    const db = await supabaseServer();
    const {data,error} = await db.auth.exchangeCodeForSession(code,{flowId});
    if (!error && data.session) destination = "/workspace";
  }
  return new NextResponse(null,{status:303,headers:{Location:destination,"Cache-Control":"private, no-store"}});
}
