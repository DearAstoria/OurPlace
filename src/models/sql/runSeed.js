import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import pool from '../config/db.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function seedDatabase() {
  try {
    console.log('Running schema.sql...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    await pool.query(schemaSql);

    console.log('Running seed.sql...');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');
    await pool.query(seedSql);

    console.log('Seeding test users with hashed P@$$w0rd! ...');
    const passwordHash = await bcrypt.hash('P@$$w0rd!', 10);

    const usersResult = await pool.query(
      `INSERT INTO users (username, email, password_hash, role, is_verified_artist)
       VALUES 
         ('tom_admin', 'admin@myspaceclone.com', $1, 'admin', TRUE),
         ('sarah_mod', 'mod@myspaceclone.com', $1, 'moderator', FALSE),
         ('alex_user', 'alex@myspaceclone.com', $1, 'standard', FALSE)
       RETURNING user_id, username`,
      [passwordHash]
    );

    const [admin, mod, user] = usersResult.rows;

    // Create default profiles for each seeded user
    await pool.query(
      `INSERT INTO profiles (user_id, display_name, headline, bio, mood, theme_id, track_id)
       VALUES
         ($1, 'Tom (Founder)', 'Thanks for the add!', 'Welcome to the retro social network. Customize your profile and add your Top 8!', 'Excited', 1, 3),
         ($2, 'Sarah Moderator', 'Keeping the community chill', 'Community moderator & indie music fan.', 'Focused', 2, 1),
         ($3, 'Alex', 'Living in 2006', 'Just here for the nostalgia and good tunes.', 'Nostalgic', 3, 2)`,
      [admin.user_id, mod.user_id, user.user_id]
    );

    // Add Tom as Alex's #1 Top Friend (classic Myspace touch)
    await pool.query(
      `INSERT INTO top_friends (user_id, friend_id, position) VALUES ($1, $2, 1)`,
      [user.user_id, admin.user_id]
    );

    // Add sample wall posts
    await pool.query(
      `INSERT INTO wall_posts (profile_owner_id, author_id, content)
       VALUES
         ($1, $2, 'Welcome to Myspace! Thanks for joining the site.'),
         ($2, $1, 'Glad to be here Tom! Loving the classic blue theme.')`,
      [user.user_id, admin.user_id]
    );

    // Add sample multi-stage workflow request + initial history entry
    const reqResult = await pool.query(
      `INSERT INTO workflow_requests (user_id, request_type, subject, details, status)
       VALUES ($1, 'artist_verification', 'Verify my indie synth project: Neon Arcade', 'Link to our demo tracks and band page.', 'submitted')
       RETURNING request_id`,
      [user.user_id]
    );

    await pool.query(
      `INSERT INTO workflow_history (request_id, changed_by, old_status, new_status, staff_note)
       VALUES ($1, $2, NULL, 'submitted', 'Request submitted by user.')`,
      [reqResult.rows[0].request_id, user.user_id]
    );

    console.log('Database seeded successfully!');
  } catch (err) {
    console.error('Error seeding database:', err);
  } finally {
    await pool.end();
  }
}

seedDatabase();