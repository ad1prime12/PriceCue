export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const authEnabled = !!(supabaseUrl && supabaseKey);
export const methods = {
  email: authEnabled && process.env.NEXT_PUBLIC_ENABLE_EMAIL !== "false",
  google: authEnabled && process.env.NEXT_PUBLIC_ENABLE_GOOGLE === "true",
  apple: authEnabled && process.env.NEXT_PUBLIC_ENABLE_APPLE === "true",
  phone: authEnabled && process.env.NEXT_PUBLIC_ENABLE_PHONE === "true"
};
