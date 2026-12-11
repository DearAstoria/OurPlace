import express from 'express';
import { validationResult } from 'express-validator';
import {
  createWallPost,
  getWallPostById,
  updateWallPost,
  deleteWallPost
} from '../models/profile_chat/chat.js';
import { findUserByUsername } from '../models/user/user.js';
import { requireAuth } from '../middleware/auth.js';
import { validateWallPost } from '../middleware/validation.js';

const router = express.Router();

const addProfilePost = async (req, res) => {
  const { username } = req.params;
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    errors.array().forEach((errorItem) => {
      req.flash('error', errorItem.msg);
    });
    return res.redirect(`/profiles/${username}`);
  }

  try {
    const profileOwner = await findUserByUsername(username);
    if (!profileOwner) {
      req.flash('error', 'Profile owner not found.');
      return res.redirect('/');
    }

    await createWallPost({
      profileOwnerId: profileOwner.user_id,
      authorId: req.session.user.userId,
      content: req.body.content
    });

    req.flash('success', 'Comment posted.');
    res.redirect(`/profiles/${username}`);
  } catch (error) {
    console.log('Error posting comment: ', error);
    req.flash('error', 'Error posting comment.');
    res.redirect(`/profiles/${username}`);
  }
};

const editProfilePost = async (req, res) => {
  const postId = Number(req.params.postId);
  const currentUserId = req.session.user.userId;

  try {
    const existingPost = await getWallPostById(postId);
    if (!existingPost) {
      req.flash('error', 'Comment not found.');
      return res.redirect('/');
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      errors.array().forEach((errorItem) => {
        req.flash('error', errorItem.msg);
      });
      return res.redirect(`/profiles/${existingPost.profile_owner_username}`);
    }

    if (existingPost.author_id !== currentUserId) {
      req.flash('warning', 'You can only edit your own comments.');
      return res.redirect(`/profiles/${existingPost.profile_owner_username}`);
    }

    await updateWallPost(postId, currentUserId, req.body.content);
    req.flash('success', 'Comment updated.');
    res.redirect(`/profiles/${existingPost.profile_owner_username}`);
  } catch (error) {
    console.log('Error updating comment: ', error);
    req.flash('error', 'Error updating comment.');
    res.redirect('/');
  }
};

const removeWallPost = async (req, res) => {
  const postId = Number(req.params.postId);
  const currentUser = req.session.user;

  try {
    const existingPost = await getWallPostById(postId);
    if (!existingPost) {
      req.flash('error', 'Comment not found.');
      return res.redirect('/');
    }

    const isAuthor = existingPost.author_id === currentUser.userId;
    const isProfileOwner = existingPost.profile_owner_id === currentUser.userId;
    const isStaff = currentUser.role === 'admin' || currentUser.role === 'moderator';

    if (!isAuthor && !isProfileOwner && !isStaff) {
      req.flash('warning', 'You do not have permission to delete this comment.');
      return res.redirect(`/profiles/${existingPost.profile_owner_username}`);
    }

    await deleteWallPost(postId);
    req.flash('success', 'Comment deleted.');
    res.redirect(`/profiles/${existingPost.profile_owner_username}`);
  } catch (error) {
    console.log('Error deleting comment: ', error);
    req.flash('error', 'Error deleting comment.');
    res.redirect('/');
  }
};

router.post('/:username', requireAuth, validateWallPost, addProfilePost);
router.post('/:postId/edit', requireAuth, validateWallPost, editProfilePost);
router.post('/:postId/delete', requireAuth, removeWallPost);

export default router;