import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import db from '../config/db.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const seedDatabase = async () => {
  /**
  * Check if profiles table has any rows and wrap in try-catch to handle cases
  * where table doesn't exist yet.
  */
  let hasData = false;
  try {
      const result = await db.query(
          "SELECT EXISTS (SELECT 1 FROM profiles LIMIT 1) as has_data"
      );
      hasData = result.rows[0]?.has_data || false;
  } catch (error) {
      /**
       * If query fails (e.g., table doesn't exist), treat the same as no data.
       * This allows the seed process to proceed.
       */
      hasData = false;
  }
  
  if (hasData) {
      console.log('Database already seeded');
      return true;
  }
  
  // No profiles found so run the full-seed.
  try {
    console.log('Running seed.sql...');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');
    await db.query(seedSql);

    console.log('Seeding test users with hashed P@$$w0rd! ...');
    const passwordHash = await bcrypt.hash('P@$$w0rd!', 10);

    const usersResult = await db.query(
      `INSERT INTO users (username, email, password_hash, role, is_verified_artist)
       VALUES 
         ('jaden_admin', 'admin@ourspace.com', $1, 'admin', TRUE),
         ('sarah_mod', 'mod@ourspace.com', $1, 'moderator', FALSE),
         ('alex_user', 'alex@ourspace.com', $1, 'standard', FALSE)
       RETURNING user_id, username`,
      [passwordHash]
    );

    const [admin, mod, user] = usersResult.rows;

    // Create default profiles for each seeded user
    await db.query(
      `INSERT INTO profiles (user_id, display_name, headline, bio, mood, photo_url, theme_id, track_id)
       VALUES
         ($1, 'Jaden', 'Thanks for the add!', 'Welcome to the retro social network. Customize your profile and add your Top 8!', 'Excited', 'images\\original_20250911_092631.jpg', 1, 3),
         ($2, 'Sierra Moderator', 'Keeping the community chill', 'Community moderator & indie music fan.', 'Focused', 'images\\default.jpg', 2, 1),
         ($3, 'Alex', 'Living in 2006', 'Just here for the nostalgia and good tunes.', 'Nostalgic', 'images\\default.jpg', 3, 2)`,
      [admin.user_id, mod.user_id, user.user_id]
    );

    // Add Jaden as Alex's #1 Top Friend
    await db.query(
      `INSERT INTO top_friends (user_id, friend_id, position) VALUES ($1, $2, 1)`,
      [user.user_id, admin.user_id]
    );

    // Add sample wall posts
    await db.query(
      `INSERT INTO wall_posts (profile_owner_id, author_id, content)
       VALUES
         ($1, $2, 'Welcome to OurSpace! Thanks for joining the site.'),
         ($2, $1, 'Glad to be here Jaden! Loving the classic blue theme.')`,
      [user.user_id, admin.user_id]
    );

    console.log('Database seeded successfully!');
    return true;

  } catch (err) {
    console.error('Error seeding database:', err);
  }
};

/**
 * Tests the database connection by executing a simple query.
 */
const testConnection = async () => {
    const result = await db.query('SELECT NOW() as current_time');
    console.log('Database connection successful:', result.rows[0].current_time);
    return true;
};

export { seedDatabase, testConnection };