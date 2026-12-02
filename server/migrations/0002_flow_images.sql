-- Flow's own image generation uses the same Nano Banana family and costs 0 credits.
-- It becomes the cheapest frame_image provider; Gemini API stays as fallback.

insert into provider_catalog
  (id, capability, driver, auth_mode, cost_micro_usd, cost_unit, quality_rank,
   max_res, max_duration_s, min_tier, self_hostable, license, tos_notes)
values
  ('flow-images', 'frame_image', 'mcp', 'session_cookie', 0, 'per_image', 4,
   2048, null, 'free', false, 'proprietária', 'Nano Banana via Flow, 0 credits')
on conflict (id) do nothing;

insert into provider_health (provider_id) values ('flow-images')
on conflict (provider_id) do nothing;

delete from routing_policy where capability = 'frame_image';

insert into routing_policy (capability, tier, rank, provider_id, max_cost_micro_usd)
values
  ('frame_image', 'free', 1, 'flow-images', 0),
  ('frame_image', 'starter', 1, 'flow-images', 0),
  ('frame_image', 'pro', 1, 'flow-images', 0),
  ('frame_image', 'studio', 1, 'flow-images', 0),
  ('frame_image', 'scale', 1, 'flow-images', 0),
  ('frame_image', 'free', 2, 'gemini-image-lite', 100000),
  ('frame_image', 'starter', 2, 'gemini-image-lite', 100000),
  ('frame_image', 'pro', 2, 'gemini-image-lite', 100000),
  ('frame_image', 'studio', 2, 'gemini-image-lite', 100000),
  ('frame_image', 'scale', 2, 'gemini-image-lite', 100000),
  ('frame_image', 'free', 3, 'gemini-image-2.1', 200000),
  ('frame_image', 'starter', 3, 'gemini-image-2.1', 200000),
  ('frame_image', 'pro', 3, 'gemini-image-2.1', 200000),
  ('frame_image', 'studio', 3, 'gemini-image-2.1', 200000),
  ('frame_image', 'scale', 3, 'gemini-image-2.1', 200000)
on conflict (capability, tier, rank) do nothing;
