-- ============================================================================
-- TypeRush Migration 0003: Seed Official Achievements
-- ============================================================================

insert into public.achievements (id, title, description, category, rarity, icon, xp_reward, criteria, sort_order)
values
  ('first_run', 'First Keystroke', 'Complete your first verified typing test.', 'mastery', 'common', 'Sparkles', 50, '{"type":"total_tests","value":1}', 1),
  ('speed_40', 'Warming Up', 'Reach 40 Net WPM in a completed test.', 'speed', 'common', 'Gauge', 75, '{"type":"net_wpm","value":40}', 2),
  ('speed_60', 'Flow State', 'Reach 60 Net WPM in a completed test.', 'speed', 'common', 'Zap', 125, '{"type":"net_wpm","value":60}', 3),
  ('speed_80', 'Velocity Surge', 'Reach 80 Net WPM in a completed test.', 'speed', 'rare', 'Flame', 225, '{"type":"net_wpm","value":80}', 4),
  ('speed_100', 'Triple Digits', 'Break the 100 Net WPM barrier.', 'speed', 'epic', 'Rocket', 400, '{"type":"net_wpm","value":100}', 5),
  ('speed_130', 'Lightning Hands', 'Achieve an astonishing 130 Net WPM.', 'speed', 'legendary', 'Crown', 750, '{"type":"net_wpm","value":130}', 6),
  ('acc_95', 'Sharp Focus', 'Finish a test with at least 95% accuracy.', 'accuracy', 'common', 'Target', 80, '{"type":"accuracy","value":95}', 7),
  ('acc_98', 'Precision Engine', 'Finish a test with at least 98% accuracy.', 'accuracy', 'rare', 'Crosshair', 175, '{"type":"accuracy","value":98}', 8),
  ('acc_100', 'Flawless Run', 'Complete a full test with 100% accuracy.', 'accuracy', 'epic', 'ShieldCheck', 350, '{"type":"accuracy","value":100}', 9),
  ('consistency_85', 'Metronome', 'Maintain 85%+ typing consistency across a test.', 'consistency', 'rare', 'Activity', 180, '{"type":"consistency","value":85}', 10),
  ('consistency_92', 'Clockwork Rhythm', 'Achieve 92%+ typing consistency.', 'consistency', 'epic', 'Waves', 320, '{"type":"consistency","value":92}', 11),
  ('tests_10', 'Dedicated Racer', 'Complete 10 typing tests.', 'endurance', 'common', 'Repeat', 120, '{"type":"total_tests","value":10}', 12),
  ('tests_50', 'Keyboard Veteran', 'Complete 50 typing tests.', 'endurance', 'rare', 'Award', 300, '{"type":"total_tests","value":50}', 13),
  ('words_1000', 'Thousand Club', 'Type 1,000 total words across your tests.', 'endurance', 'rare', 'BookOpen', 220, '{"type":"total_words","value":1000}', 14),
  ('streak_3', 'Sparking Momentum', 'Practice for 3 consecutive days.', 'streak', 'common', 'Calendar', 120, '{"type":"streak","value":3}', 15),
  ('streak_7', 'Unstoppable Week', 'Maintain a 7-day typing streak.', 'streak', 'rare', 'CalendarCheck', 280, '{"type":"streak","value":7}', 16),
  ('modes_5', 'All-Rounder', 'Complete tests in 5 different game modes.', 'mastery', 'rare', 'Gamepad2', 250, '{"type":"unique_modes","value":5}', 17),
  ('race_win_1', 'First Victory', 'Win your first multiplayer typing race.', 'multiplayer', 'epic', 'Trophy', 300, '{"type":"races_won","value":1}', 18)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  rarity = excluded.rarity,
  icon = excluded.icon,
  xp_reward = excluded.xp_reward,
  criteria = excluded.criteria,
  sort_order = excluded.sort_order;
