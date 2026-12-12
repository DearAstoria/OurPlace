import db from '../config/db.js';

export const createDefaultProfile = async (userId, displayName) => {
  const query = `
    INSERT INTO profiles (user_id, display_name, theme_id)
    VALUES ($1, $2, 1)
    RETURNING *
  `;
  const { rows } = await db.query(query, [userId, displayName]);
  return rows[0];
};

export const getProfileByUsername = async (username) => {
  const query = `
    SELECT prof.*,
           usr.username, usr.role, usr.is_banned, usr.is_verified_artist, usr.created_at AS member_since,
           thm.name AS theme_name, thm.css_class, thm.bg_color, thm.text_color, thm.accent_color,
           trk.title AS track_title, trk.artist AS track_artist, trk.audio_url
    FROM profiles prof
    JOIN users usr ON prof.user_id = usr.user_id
    LEFT JOIN profile_themes thm ON prof.theme_id = thm.theme_id
    LEFT JOIN music_tracks trk ON prof.track_id = trk.track_id
    WHERE usr.username = $1
  `;
  const { rows } = await db.query(query, [username]);
  return rows[0] || null;
};

const getAvailableThemes = async () => {
  const { rows } = await db.query('SELECT theme_id, name, description FROM profile_themes WHERE is_active = TRUE ORDER BY theme_id ASC');
  return rows || null;
};

const getAvailableTracks = async () => {
  const { rows } = await db.query(
      'SELECT track_id, title, artist FROM music_tracks WHERE is_active = TRUE ORDER BY track_id ASC'
    );
  return rows || null;
}

export const getProfileByUserId = async (userId) => {
const query = `
    SELECT prof.*,
           usr.username, usr.role, usr.is_banned, usr.is_verified_artist,
           thm.name AS theme_name, thm.css_class, thm.bg_color, thm.text_color, thm.accent_color,
           trk.title AS track_title, trk.artist AS track_artist, trk.audio_url
    FROM profiles prof
    JOIN users usr ON prof.user_id = usr.user_id
    LEFT JOIN profile_themes thm ON prof.theme_id = thm.theme_id
    LEFT JOIN music_tracks trk ON prof.track_id = trk.track_id
    WHERE prof.user_id = $1
  `;
  const { rows } = await db.query(query, [userId]);
  return rows[0] || null;
};

export const updateProfile = async (userId, { displayName, headline, bio, mood, photoUrl, themeId, trackId }) => {
  const query = `
    UPDATE profiles
    SET display_name = $1,
        headline = $2,
        bio = $3,
        mood = $4,
        photo_url = COALESCE(NULLIF($5, ''), photo_url),
        theme_id = $6,
        track_id = $7,
        updated_at = CURRENT_TIMESTAMP
    WHERE user_id = $8
    RETURNING *
  `;
  const values = [
    displayName,
    headline,
    bio,
    mood,
    photoUrl,
    themeId || null,
    trackId || null,
    userId
  ];
  const { rows } = await db.query(query, values);
  return rows[0] || null;
};

export const getTopFriends = async (userId) => {
  const query = `
    SELECT top_friend.position, usr.user_id, usr.username,
           prof.display_name, prof.photo_url
    FROM top_friends top_friend
    JOIN users usr ON top_friend.friend_id = usr.user_id
    JOIN profiles prof ON usr.user_id = prof.user_id
    WHERE top_friend.user_id = $1 AND usr.is_banned = FALSE
    ORDER BY top_friend.position ASC
  `;
  const { rows } = await db.query(query, [userId]);
  return rows;
};

export const setTopFriend = async (userId, friendId, position) => {
  const query = `
    INSERT INTO top_friends (user_id, friend_id, position)
    VALUES ($1, $2, $3)
    ON CONFLICT (user_id, position)
    DO UPDATE SET friend_id = EXCLUDED.friend_id, created_at = CURRENT_TIMESTAMP
    RETURNING *
  `;
  const { rows } = await db.query(query, [userId, friendId, position]);
  return rows[0];
};

export const removeTopFriend = async (userId, friendId) => {
  const query = `
    DELETE FROM top_friends
    WHERE user_id = $1 AND friend_id = $2
  `;
  await db.query(query, [userId, friendId]);
};

export { getAvailableThemes, getAvailableTracks };