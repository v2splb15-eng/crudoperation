import { createClient } from "@supabase/supabase-js";


export const supabase= createClient(
    "https://dxfxnksrlmhzgjmhjgxh.supabase.co",
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4Znhua3NybG1oemdqbWhqZ3hoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI5MTYxNjgsImV4cCI6MjA2ODQ5MjE2OH0.BKWtbei_DYutp8RT0NxdbABThdLJbNLwYU1PbKD-lFs"
)