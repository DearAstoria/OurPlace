import db from '../config/db.js';

export const createUser = async ({ username, email, passwordHash, role = 'standard' }) => {
  const query = `
    INSERT INTO users (username, email, password_hash, role)
    VALUES ($1, $2, $3, $4)
    RETURNING user_id, username, email, role, is_banned, is_verified_artist, created_at
  `;
  const { rows } = await db.query(query, [username, email, passwordHash, role]);
  return rows[0];
};

export const findUserByEmail = async (email) => {
  const query = `
    SELECT user_id, username, email, password_hash, role, is_banned, is_verified_artist, created_at
    FROM users
    WHERE email = $1
  `;
  const { rows } = await db.query(query, [email]);
  return rows[0] || null;
};

export const findUserByUsername = async (username) => {
  const query = `
    SELECT user_id, username, email, password_hash, role, is_banned, is_verified_artist, created_at
    FROM users
    WHERE username = $1
  `;
  const { rows } = await db.query(query, [username]);
  return rows[0] || null;
};

export const findUserById = async (userId) => {
  const query = `
    SELECT user_id, username, email, role, is_banned, is_verified_artist, created_at
    FROM users
    WHERE user_id = $1
  `;
  const { rows } = await db.query(query, [userId]);
  return rows[0] || null;
};

export const getAllActiveUsers = async () => {
const query = `
    SELECT usr.user_id, usr.username, usr.role, usr.is_verified_artist,
           prof.display_name, prof.headline, prof.avatar_url
    FROM users usr
    JOIN profiles prof ON usr.user_id = prof.user_id
    WHERE usr.is_banned = FALSE
    ORDER BY usr.created_at DESC
  `;
  const { rows } = await db.query(query);
  return rows;
};