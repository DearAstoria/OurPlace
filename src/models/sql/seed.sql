-- Database seed file for OurSpace Social Media Site
-- This file creates tables and inserts all initial data

BEGIN;

-- Drop tables in reverse dependency order for clean resets
DROP TABLE IF EXISTS workflow_history CASCADE;
DROP TABLE IF EXISTS workflow_requests CASCADE;
DROP TABLE IF EXISTS wall_posts CASCADE;
DROP TABLE IF EXISTS top_friends CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS music_tracks CASCADE;
DROP TABLE IF EXISTS profile_themes CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users Table (Authentication & RBAC Roles)
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'standard'
        CHECK (role IN ('standard', 'moderator', 'admin')),
    is_banned BOOLEAN NOT NULL DEFAULT FALSE,
    is_verified_artist BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Admin-Managed Core Content: Profile Themes
CREATE TABLE profile_themes (
    theme_id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    description TEXT,
    css_class VARCHAR(80) UNIQUE NOT NULL,
    bg_color VARCHAR(20) DEFAULT '#ffffff',
    text_color VARCHAR(20) DEFAULT '#000000',
    accent_color VARCHAR(20) DEFAULT '#003399',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Admin-Managed Core Content: Featured Music Tracks
CREATE TABLE music_tracks (
    track_id SERIAL PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    artist VARCHAR(120) NOT NULL,
    genre VARCHAR(60),
    audio_url VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    added_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. User Profiles (1-to-1 with Users, linked to Themes & Tracks)
CREATE TABLE profiles (
    profile_id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    display_name VARCHAR(80) NOT NULL,
    headline VARCHAR(160) DEFAULT 'Welcome to my Myplace!',
    bio TEXT DEFAULT 'Thanks for visiting my profile!',
    mood VARCHAR(50) DEFAULT 'Nostalgic',
    photo_url VARCHAR(255) DEFAULT '/images/default-photo.png',
    theme_id INTEGER REFERENCES profile_themes(theme_id) ON DELETE SET NULL,
    track_id INTEGER REFERENCES music_tracks(track_id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Top Friends (Many-to-Many Self-Referencing on Users)
CREATE TABLE top_friends (
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    friend_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 8),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, friend_id),
    CONSTRAINT no_self_friend CHECK (user_id <> friend_id),
    CONSTRAINT unique_friend_slot UNIQUE (user_id, position)
);

-- 6. User-Generated Content: Wall Posts / Comments
CREATE TABLE wall_posts (
    post_id SERIAL PRIMARY KEY,
    profile_owner_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Multi-Stage Workflow Requests (Artist Verification & Support Tickets)
CREATE TABLE workflow_requests (
    request_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    request_type VARCHAR(30) NOT NULL
        CHECK (request_type IN ('artist_verification', 'support_ticket')),
    subject VARCHAR(150) NOT NULL,
    details TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('submitted', 'under_review', 'resolved', 'rejected')),
    assigned_staff_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Workflow Audit Trail / History (Tracks stage transitions & staff notes)
CREATE TABLE workflow_history (
    history_id SERIAL PRIMARY KEY,
    request_id INTEGER NOT NULL REFERENCES workflow_requests(request_id) ON DELETE CASCADE,
    changed_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    old_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    staff_note TEXT,
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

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

COMMIT;