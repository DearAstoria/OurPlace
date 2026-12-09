import db from '../config/db.js';

export const createWallPost = async ({ profileOwnerId, authorId, content }) => {
  const query = `
    INSERT INTO wall_posts (profile_owner_id, author_id, content)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  const { rows } = await db.query(query, [profileOwnerId, authorId, content]);
  return rows[0];
};

export const getWallPostsByProfileOwner = async (profileOwnerId) => {
  const query = `
    SELECT post.post_id, post.profile_owner_id, post.author_id, post.content,
           post.is_flagged, post.created_at, post.updated_at,
           usr.username AS author_username,
           prof.display_name AS author_display_name,
           prof.avatar_url AS author_avatar
    FROM wall_posts post
    JOIN users usr ON post.author_id = usr.user_id
    JOIN profiles prof ON usr.user_id = prof.user_id
    WHERE post.profile_owner_id = $1 AND usr.is_banned = FALSE
    ORDER BY post.created_at DESC
  `;
  const { rows } = await db.query(query, [profileOwnerId]);
  return rows;
};

export const getWallPostById = async (postId) => {
  const query = `
    SELECT post.*, owner.username AS profile_owner_username
    FROM wall_posts post
    JOIN users owner ON post.profile_owner_id = owner.user_id
    WHERE post.post_id = $1
  `;
  const { rows } = await db.query(query, [postId]);
  return rows[0] || null;
};

export const updateWallPost = async (postId, authorId, content) => {
  const query = `
    UPDATE wall_posts
    SET content = $1, updated_at = CURRENT_TIMESTAMP
    WHERE post_id = $2 AND author_id = $3
    RETURNING *
  `;
  const { rows } = await db.query(query, [content, postId, authorId]);
  return rows[0] || null;
};

export const deleteWallPost = async (postId) => {
  const query = `
    DELETE FROM wall_posts
    WHERE post_id = $1
    RETURNING post_id
  `;
  const { rows } = await db.query(query, [postId]);
  return rows[0] || null;
};