-- Optional maintenance script (run manually in Neon SQL Editor when ready).
-- Safe to run now that production reads/writes daily_views & daily_clicks.

-- 1. Drop legacy per-view page_views table (all historical counts are already in daily_views)
-- Uncomment the next line when you are ready to reclaim page_views storage:
-- DROP TABLE IF EXISTS page_views;

-- 2. Optional 1-year retention cleanup for daily analytics counters
DELETE FROM daily_views WHERE day < CURRENT_DATE - INTERVAL '365 days';
DELETE FROM daily_clicks WHERE day < CURRENT_DATE - INTERVAL '365 days';
