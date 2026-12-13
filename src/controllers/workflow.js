import express from 'express';
import { validationResult } from 'express-validator';
import {
  createWorkflowRequest,
  getWorkflowRequestsByUser,
  getWorkflowHistoryByRequestIds,
  advanceWorkflowStage
} from '../models/workflow/workflow.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  validateWorkflowSubmission,
  validateWorkflowStageUpdate
} from '../middleware/validation.js';

const router = express.Router();

const showUserWorkflowPage = async (req, res, next) => {
  try {
    const currentUserId = req.session.user.userId;
    const requests = await getWorkflowRequestsByUser(currentUserId);
    const requestIds = requests.map((requestItem) => requestItem.request_id);
    const historyEntries = await getWorkflowHistoryByRequestIds(requestIds);

    const historyByRequest = {};
    historyEntries.forEach((entry) => {
      if (!historyByRequest[entry.request_id]) {
        historyByRequest[entry.request_id] = [];
      }
      historyByRequest[entry.request_id].push(entry);
    });

    res.render('workflows/index', {
      title: 'Artist Verification & Support Center',
      requests,
      historyByRequest
    });
  } catch (error) {
    next(error);
  }
};

const submitWorkflowRequest = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    errors.array().forEach((errorItem) => {
      req.flash('error', errorItem.msg);
    });
    return res.redirect('/workflow');
  }

  const currentUserId = req.session.user.userId;
  const { requestType, subject, details } = req.body;

  try {
    await createWorkflowRequest({
      userId: currentUserId,
      requestType,
      subject,
      details
    });

    req.flash('success', 'Request submitted! You can track its stage history below.');
    res.redirect('/workflow');
  } catch (error) {
    console.log('Error submitting workflow request: ', error);
    req.flash('error', 'Unable to submit request. Please try again.');
    res.redirect('/workflow');
  }
};

const processWorkflowStageUpdate = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    errors.array().forEach((errorItem) => {
      req.flash('error', errorItem.msg);
    });
    return res.redirect('/admin');
  }
  console.log('After validation results in processWorkflowStageUpdate');
  const requestId = Number(req.params.requestId);
  const staffUserId = req.session.user.userId;
  const { newStatus, staffNote } = req.body;

  try {
    const updatedRequest = await advanceWorkflowStage({
      requestId,
      staffUserId,
      newStatus,
      staffNote
    });

    console.log('After calling advanceWorkflowStage in processWorkflowStageUpdate');

    if (!updatedRequest) {
      req.flash('warning', 'Workflow request not found.');
      return res.redirect('/admin');
    }
    console.log('before redirecting to admin on workflows')
    req.flash('success', `Request #${requestId} updated to "${newStatus}".`);
    res.redirect('/admin');
  } catch (error) {
    console.log('Error updating workflow stage: ', error);
    req.flash('error', 'Error updating request status.');
    res.redirect('/admin');
  }
};

router.get('/', requireAuth, showUserWorkflowPage);
router.post('/', requireAuth, validateWorkflowSubmission, submitWorkflowRequest);
router.post(
  '/:requestId/status',
  requireRole(new Set(['moderator', 'admin'])),
  validateWorkflowStageUpdate,
  processWorkflowStageUpdate
);

export default router;