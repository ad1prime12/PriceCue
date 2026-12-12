import { NextRequest, NextResponse } from "next/server";
import { authEnabled } from "@/lib/auth-config";
import { supabaseServer } from "@/lib/supabase-server";
import { applyCommand, emptyWorkspace } from "@/lib/pricing";

const json = (body: unknown, status = 200) => NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});

async function load() {
  if (!authEnabled) return null;
  const db = await supabaseServer();
  const {data:{user},error: authError} = await db.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError" && authError.status !== 401) throw new Error("Account verification failed. Try refreshing this page.");
  if (!user) return null;
  const {data,error} = await db.from("pricing_workspaces").select("snapshot,version").eq("owner_id",user.id).maybeSingle();
  if (error) throw new Error("Could not load your workspace. Check that the Supabase migration is applied.");
  return { db, owner:user.id, user:user.email ?? user.phone ?? "Signed-in owner", workspace:data?.snapshot ?? emptyWorkspace(), version:data?.version ?? 0 };
}

export async function GET() {
  try {
    const state = await load();
    return state ? json({user:state.user,workspace:state.workspace,version:state.version}) : json({error:"Sign in to access your workspace."},401);
  } catch (error) { return json({error:(error as Error).message},500); }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin && new URL(origin).host !== request.headers.get("host")) return json({error:"Invalid request origin."},403);
  let state;
  try { state = await load(); } catch (error) { return json({error:(error as Error).message},500); }
  if (!state) return json({error:"Sign in again to save your workspace."},401);
  let workspace;
  try {
    const {command,version} = await request.json();
    if (version !== state.version) return json({error:"Your workspace changed in another tab. Refresh and retry."},409);
    workspace = applyCommand(state.workspace,command);
  } catch (error) { return json({error:(error as Error).message},400); }
  const version = state.version + 1;
  const {data,error} = state.version === 0
    ? await state.db.from("pricing_workspaces").insert({owner_id:state.owner,version,snapshot:workspace}).select("version").maybeSingle()
    : await state.db.from("pricing_workspaces").update({version,snapshot:workspace}).eq("owner_id",state.owner).eq("version",state.version).select("version").maybeSingle();
  if (error?.code === "23505" || (!error && !data)) return json({error:"Your workspace changed in another tab. Refresh and retry."},409);
  if (error) return json({error:"Could not save your workspace. Try again."},500);
  return json({user:state.user,workspace,version});
}
