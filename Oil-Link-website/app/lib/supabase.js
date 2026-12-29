import { createClient } from "@supabase/supabase-js";

// The publishable key is designed to be public. Access is controlled by the database's row security.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lcxzfvpbdwvrgesviefx.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_DuWWM-s1RoxiNqcdi_3v4Q_iWspf6Ka"
);
