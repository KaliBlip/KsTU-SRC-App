-- Grant service_role full privileges on campus_clips for Cloudflare Worker & Edge Functions
GRANT ALL ON public.campus_clips TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
