import express from 'express';
import { validationResult } from 'express-validator';
import {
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
} from '../models/employee/admin.js';
import {
  getAllWorkflowRequests,
  getWorkflowHistoryByRequestIds
} from '../models/workflow/workflow.js';
import { requireRole } from '../middleware/auth.js';
import {
  validateThemeCreation,
  validateTrackCreation
} from '../middleware/validation.js';

const router = express.Router();

const showAdminDashboard = async (req, res, next) => {
  try {
    const statusFilter = req.query.status || '';
    const metrics = await getOperationalMetrics();
    const allUsers = await getAllUsersForAdmin();
    const recentPosts = await getRecentWallPostsForModeration();
    const workflowRequests = await getAllWorkflowRequests(statusFilter);
    const themes = await getAllThemes();
    const tracks = await getAllTracks();

    const requestIds = workflowRequests.map((requestItem) => requestItem.request_id);
    const historyEntries = await getWorkflowHistoryByRequestIds(requestIds);

    const historyByRequest = {};
    historyEntries.forEach((entry) => {
      if (!historyByRequest[entry.request_id]) {
        historyByRequest[entry.request_id] = [];
      }
      historyByRequest[entry.request_id].push(entry);
    });

    res.render('admin/dashboard', {
      title: 'Staff & Admin Control Panel',
      metrics,
      allUsers,
      recentPosts,
      workflowRequests,
      historyByRequest,
      themes,
      tracks,
      statusFilter
    });
  } catch (error) {
    next(error);
  }
};

const changeUserRole = async (req, res) => {
  const targetUserId = Number(req.params.userId);
  const { role } = req.body;

  if (targetUserId === req.session.user.userId) {
    req.flash('warning', 'You cannot change your own admin role.');
    return res.redirect('/admin');
  }

  if (!['standard', 'moderator', 'admin'].includes(role)) {
    req.flash('error', 'Invalid role selected.');
    return res.redirect('/admin');
  }

  try {
    await updateUserRole(targetUserId, role);
    req.flash('success', 'User role updated.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error changing user role: ', error);
    req.flash('error', 'Error updating user role.');
    res.redirect('/admin');
  }
};

const toggleBanUser = async (req, res) => {
  const targetUserId = Number(req.params.userId);
  const shouldBan = req.body.isBanned === 'true';

  if (targetUserId === req.session.user.userId) {
    req.flash('warning', 'You cannot ban your own account.');
    return res.redirect('/admin');
  }

  try {
    await toggleUserBanStatus(targetUserId, shouldBan);
    req.flash('success', shouldBan ? 'Account suspended.' : 'Account reinstated.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error toggling user ban: ', error);
    req.flash('error', 'Error updating account status.');
    res.redirect('/admin');
  }
};

const togglePostFlagStatus = async (req, res) => {
  const postId = Number(req.params.postId);
  const shouldFlag = req.body.isFlagged === 'true';

  try {
    await toggleWallPostFlag(postId, shouldFlag);
    req.flash('success', shouldFlag ? 'Comment flagged for review.' : 'Flag cleared.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error flagging post: ', error);
    req.flash('error', 'Error updating post flag.');
    res.redirect('/admin');
  }
};

const addNewTheme = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    errors.array().forEach((errorItem) => {
      req.flash('error', errorItem.msg);
    });
    return res.redirect('/admin');
  }

  try {
    await createTheme({
      name: req.body.name,
      description: req.body.description,
      cssClass: req.body.cssClass,
      bgColor: req.body.bgColor,
      textColor: req.body.textColor,
      accentColor: req.body.accentColor,
      createdBy: req.session.user.userId
    });
    req.flash('success', 'New profile theme added.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error creating theme: ', error);
    req.flash('error', 'Error creating theme (ensure CSS class is unique).');
    res.redirect('/admin');
  }
};

const switchThemeStatus = async (req, res) => {
  const themeId = Number(req.params.themeId);
  const isActive = req.body.isActive === 'true';

  try {
    await toggleThemeActive(themeId, isActive);
    req.flash('success', 'Theme availability updated.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error toggling theme: ', error);
    req.flash('error', 'Error updating theme.');
    res.redirect('/admin');
  }
};

const removeTheme = async (req, res) => {
  const themeId = Number(req.params.themeId);

  try {
    await deleteTheme(themeId);
    req.flash('success', 'Theme deleted.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error deleting theme: ', error);
    req.flash('error', 'Error deleting theme.');
    res.redirect('/admin');
  }
};

const addNewTrack = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    errors.array().forEach((errorItem) => {
      req.flash('error', errorItem.msg);
    });
    return res.redirect('/admin');
  }

  try {
    await createTrack({
      title: req.body.title,
      artist: req.body.artist,
      genre: req.body.genre,
      audioUrl: req.body.audioUrl,
      addedBy: req.session.user.userId
    });
    req.flash('success', 'Featured music track added.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error adding track: ', error);
    req.flash('error', 'Error adding music track.');
    res.redirect('/admin');
  }
};

const removeTrack = async (req, res) => {
  const trackId = Number(req.params.trackId);

  try {
    await deleteTrack(trackId);
    req.flash('success', 'Music track removed.');
    res.redirect('/admin');
  } catch (error) {
    console.log('Error deleting track: ', error);
    req.flash('error', 'Error deleting track.');
    res.redirect('/admin');
  }
};

// Shared Staff & Admin Routes
router.get('/', requireRole(new Set(['moderator', 'admin'])), showAdminDashboard);
router.post('/posts/:postId/flag', requireRole(new Set(['moderator', 'admin'])), togglePostFlagStatus);

// Admin-Only Routes
router.post('/users/:userId/role', requireRole(new Set(['admin'])), changeUserRole);
router.post('/users/:userId/ban', requireRole(new Set(['admin'])), toggleBanUser);
router.post('/themes', requireRole(new Set(['admin'])), validateThemeCreation, addNewTheme);
router.post('/themes/:themeId/toggle', requireRole(new Set(['admin'])), switchThemeStatus);
router.post('/themes/:themeId/delete', requireRole(new Set(['admin'])), removeTheme);
router.post('/tracks', requireRole(new Set(['admin'])), validateTrackCreation, addNewTrack);
router.post('/tracks/:trackId/delete', requireRole(new Set(['admin'])), removeTrack);

export default router;