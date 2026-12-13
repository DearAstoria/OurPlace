import db from '../config/db.js';

 const getOperationalMetrics = async () => {
  const metricsQuery = `
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,
      (SELECT COUNT(*)::int FROM wall_posts) AS total_posts,
      (SELECT COUNT(*)::int FROM workflow_requests WHERE status IN ('submitted', 'under_review')) AS pending_requests,
      (SELECT COUNT(*)::int FROM profile_themes WHERE is_active = TRUE) AS active_themes,
      (SELECT COUNT(*)::int FROM music_tracks WHERE is_active = TRUE) AS active_tracks
  `;
  const { rows } = await db.query(metricsQuery);
  return rows[0];
};

 const getAllUsersForAdmin = async () => {
  const query = `
    SELECT usr.user_id, usr.username, usr.email, usr.role,
           usr.is_banned, usr.is_verified_artist, usr.created_at,
           prof.display_name
    FROM users usr
    JOIN profiles prof ON usr.user_id = prof.user_id
    ORDER BY usr.user_id ASC
  `;
  const { rows } = await db.query(query);
  return rows;
};

 const updateUserRole = async (targetUserId, newRole) => {
  const query = `
    UPDATE users
    SET role = $1
    WHERE user_id = $2
    RETURNING user_id, username, role
  `;
  const { rows } = await db.query(query, [newRole, targetUserId]);
  return rows[0] || null;
};

 const toggleUserBanStatus = async (targetUserId, isBanned) => {
  const query = `
    UPDATE users
    SET is_banned = $1
    WHERE user_id = $2
    RETURNING user_id, username, is_banned
  `;
  const { rows } = await db.query(query, [isBanned, targetUserId]);
  return rows[0] || null;
};

 const getRecentWallPostsForModeration = async () => {
  const query = `
    SELECT post.post_id, post.content, post.is_flagged, post.created_at,
           author.username AS author_username,
           owner.username AS profile_owner_username
    FROM wall_posts post
    JOIN users author ON post.author_id = author.user_id
    JOIN users owner ON post.profile_owner_id = owner.user_id
    ORDER BY post.is_flagged DESC, post.created_at DESC
    LIMIT 30
  `;
  const { rows } = await db.query(query);
  return rows;
};

 const toggleWallPostFlag = async (postId, isFlagged) => {
  const query = `
    UPDATE wall_posts
    SET is_flagged = $1
    WHERE post_id = $2
    RETURNING post_id, is_flagged
  `;
  const { rows } = await db.query(query, [isFlagged, postId]);
  return rows[0] || null;
};

 const getAllThemes = async () => {
  const { rows } = await db.query('SELECT * FROM profile_themes ORDER BY theme_id ASC');
  return rows;
};

 const createTheme = async ({ name, description, cssClass, bgColor, textColor, accentColor, createdBy }) => {
  const query = `
    INSERT INTO profile_themes (name, description, css_class, bg_color, text_color, accent_color, created_by)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;
  const { rows } = await db.query(query, [
    name,
    description,
    cssClass,
    bgColor || '#ffffff',
    textColor || '#000000',
    accentColor || '#003399',
    createdBy
  ]);
  return rows[0];
};

 const toggleThemeActive = async (themeId, isActive) => {
  const query = `
    UPDATE profile_themes
    SET is_active = $1
    WHERE theme_id = $2
    RETURNING *
  `;
  const { rows } = await db.query(query, [isActive, themeId]);
  return rows[0] || null;
};

 const deleteTheme = async (themeId) => {
  await db.query('DELETE FROM profile_themes WHERE theme_id = $1', [themeId]);
};

 const getAllTracks = async () => {
  const { rows } = await db.query('SELECT * FROM music_tracks ORDER BY track_id ASC');
  return rows;
};

 const createTrack = async ({ title, artist, genre, audioUrl, addedBy }) => {
  const query = `
    INSERT INTO music_tracks (title, artist, genre, audio_url, added_by)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;
  const { rows } = await db.query(query, [title, artist, genre, audioUrl, addedBy]);
  return rows[0];
};

 const deleteTrack = async (trackId) => {
  await db.query('DELETE FROM music_tracks WHERE track_id = $1', [trackId]);
};

export {
  getOperationalMetrics,
  getAllUsersForAdmin,
  updateUserRole,
  toggleUserBanStatus,
  getRecentWallPostsForModeration,
  toggleWallPostFlag,
  getAllThemes,
  createTheme,
  toggleThemeActive,
  deleteTheme,
  getAllTracks,
  createTrack,
  deleteTrack
};