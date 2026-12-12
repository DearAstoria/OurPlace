import express from 'express';
import { validationResult } from 'express-validator';
import db from '../models/config/db.js';
import {
  getProfileByUsername,
  getProfileByUserId,
  updateProfile,
  getTopFriends,
  setTopFriend,
  removeTopFriend
} from '../models/profile/profile.js';
import { getWallPostsByProfileOwner } from '../models/profile_chat/chat.js';
import { getAllActiveUsers, findUserByUsername } from '../models/user/user.js';
import { requireAuth } from '../middleware/auth.js';
import { validateProfileUpdate } from '../middleware/validation.js';

const router = express.Router();

const showProfilePage = async (req, res, next) => {
  try {
    const { username } = req.params;
    const profile = await getProfileByUsername(username);

    if (!profile || profile.is_banned) {
      const notFoundError = new Error('Profile not found.');
      notFoundError.status = 404;
      return next(notFoundError);
    }

    const topFriends = await getTopFriends(profile.user_id);
    const wallPosts = await getWallPostsByProfileOwner(profile.user_id);
    console.log('Profile: ', profile);

    res.render('profile/profile', {
      title: `${profile.display_name} (${profile.username})`,
      profile,
      topFriends,
      wallPosts
    });
  } catch (error) {
    next(error);
  }
};

const showEditProfileForm = async (req, res, next) => {
  try {
    const currentUserId = req.session.user.userId;
    const profile = await getProfileByUserId(currentUserId);
    const topFriends = await getTopFriends(currentUserId);
    const activeUsers = await getAllActiveUsers();
    const themes = await getUserTheme(currentUserId);
    const themesResult = await db.query(
      'SELECT theme_id, name, description FROM profile_themes WHERE is_active = TRUE ORDER BY theme_id ASC'
    );
    const tracksResult = await db.query(
      'SELECT track_id, title, artist FROM music_tracks WHERE is_active = TRUE ORDER BY track_id ASC'
    );

    res.render('profile/edit', {
      title: 'Edit My Profile',
      profile,
      themes: themesResult.rows,
      tracks: tracksResult.rows,
      topFriends,
      activeUsers
    });
  } catch (error) {
    next(error);
  }
};

const processProfileUpdate = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    errors.array().forEach((errorItem) => {
      req.flash('error', errorItem.msg);
    });
    return res.redirect('/profile/edit');
  }

  const currentUserId = req.session.user.userId;
  const { displayName, headline, bio, mood, photoUrl, themeId, trackId } = req.body;

  try {
    await updateProfile(currentUserId, {
      displayName,
      headline,
      bio,
      mood,
      photoUrl,
      themeId: themeId ? Number(themeId) : null,
      trackId: trackId ? Number(trackId) : null
    });

    req.flash('success', 'Profile updated successfully.');
    res.redirect(`/profile/${req.session.user.username}`);
  } catch (error) {
    console.log('Error updating profile: ', error);
    req.flash('error', 'Error updating profile.');
    res.redirect('/profile/edit');
  }
};

const updateTopFriendSlot = async (req, res) => {
  const currentUserId = req.session.user.userId;
  const { friendUsername, position } = req.body;
  const slotNumber = Number(position);

  if (!Number.isInteger(slotNumber) || slotNumber < 1 || slotNumber > 8) {
    req.flash('warning', 'Top Friend position must be between 1 and 8.');
    return res.redirect('/profile/edit');
  }

  try {
    const targetFriend = await findUserByUsername(friendUsername);
    if (!targetFriend || targetFriend.user_id === currentUserId) {
      req.flash('warning', 'Invalid friend selection.');
      return res.redirect('/profile/edit');
    }

    await setTopFriend(currentUserId, targetFriend.user_id, slotNumber);
    req.flash('success', `Updated Top Friend #${slotNumber}.`);
    res.redirect('/profile/edit');
  } catch (error) {
    console.log('Error updating Top Friend: ', error);
    req.flash('error', 'Error updating Top Friend slot.');
    res.redirect('/profile/edit');
  }
};

const deleteTopFriendSlot = async (req, res) => {
  const currentUserId = req.session.user.userId;
  const friendId = Number(req.params.friendId);

  try {
    await removeTopFriend(currentUserId, friendId);
    req.flash('success', 'Removed friend from Top 8.');
    res.redirect('/profile/edit');
  } catch (error) {
    console.log('Error removing Top Friend: ', error);
    req.flash('error', 'Error removing Top Friend.');
    res.redirect('/profile/edit');
  }
};

router.get('/edit', requireAuth, showEditProfileForm);
router.post('/edit', requireAuth, validateProfileUpdate, processProfileUpdate);
router.post('/top-friends', requireAuth, updateTopFriendSlot);
router.post('/top-friends/:friendId/delete', requireAuth, deleteTopFriendSlot);
router.get('/:username', showProfilePage);

export default router;