-- Seed Admin-Managed Profile Themes
INSERT INTO profile_themes (name, description, css_class, bg_color, text_color, accent_color) VALUES
('Classic 2005 Blue', 'White and royal blue layout.', 'theme-classic', '#ffffff', '#000000', '#003399'),
('Emo Scene Dark', 'Black background with red accent and checkered pieces.', 'theme-emo', '#0d0d0d', '#f5f5f5', '#ff007f'),
('Neon Cyber Matrix', 'Retro terminal green on dark slate.', 'theme-cyber', '#0a192f', '#64ffda', '#112240'),
('Y2K Bubblegum Pop', 'Pastel pink and electric purple throwback.', 'theme-y2k', '#ffe6f2', '#330033', '#cc00cc');

-- Seed Admin-Managed Featured Music Tracks
INSERT INTO music_tracks (title, artist, genre, audio_url) VALUES
('Sugar, We''re Goin Down (8-Bit Tribute)', 'Retro Synth Collective', 'Pop Punk', '/audio/pop-punk-loop.mp3'),
('Midnight City Lights', 'Neon Arcade', 'Synthwave', '/audio/synthwave-loop.mp3'),
('Dial-Up Dreams', 'Tom''s Coding Band', 'Lo-Fi', '/audio/lofi-loop.mp3');

-- Seed Sample Wall Posts (user_id 1 = admin, 2 = mod, 3 = standard user)
-- Need to run runSeed.js first so password_hashes are generated for dummy users.