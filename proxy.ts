import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { supabaseKey, supabaseUrl } from "@/lib/auth-config";

const publicPaths = new Set(["/", "/auth/callback", "/api/workspace"]);
const privateCache = "private, no-store, max-age=0";

export async function proxy(request:NextRequest) {
  const path = request.nextUrl.pathname;
  if (publicPaths.has(path)) return NextResponse.next();

  let response = NextResponse.next({request});
  let signedIn = false;
  if (supabaseUrl && supabaseKey) {
    const supabase = createServerClient(supabaseUrl,supabaseKey,{
      cookies:{
        getAll:()=>request.cookies.getAll(),
        setAll(cookies,headers) {
          for (const {name,value} of cookies) request.cookies.set(name,value);
          const refreshed = NextResponse.next({request});
          for (const cookie of response.cookies.getAll()) refreshed.cookies.set(cookie);
          for (const {name,value,options} of cookies) refreshed.cookies.set(name,value,options);
          for (const [name,value] of Object.entries(headers)) refreshed.headers.set(name,value);
          response = refreshed;
        }
      }
    });
    try {
      const {data,error} = await supabase.auth.getClaims();
      signedIn = !error && Boolean(data?.claims.sub);
    } catch {
      signedIn = false;
    }
  }

  const destination = path === "/login" ? (signedIn ? "/workspace" : null) : (signedIn ? null : "/login");
  if (destination) {
    const url = request.nextUrl.clone();
    url.pathname = destination;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("Cache-Control",privateCache);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|pricecue-mark\\.webp$|pricecue-logo\\.webp$|favicon\\.ico$).*)"]
};
