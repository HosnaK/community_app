import { createClient } from "@/lib/supabase/server";

export async function getSessionUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  const email = data?.claims.email;

  return {
    supabase,
    userId: typeof userId === "string" ? userId : null,
    email: typeof email === "string" ? email : null,
  };
}
