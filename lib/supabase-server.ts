import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "./auth-config";

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(supabaseUrl!, supabaseKey!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: entries => entries.forEach(({name,value,options}) => store.set(name,value,options))
    }
  });
}
