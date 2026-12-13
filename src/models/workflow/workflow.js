import db from '../config/db.js';

 const createWorkflowRequest = async ({ userId, requestType, subject, details }) => {
  const insertRequestQuery = `
    INSERT INTO workflow_requests (user_id, request_type, subject, details, status)
    VALUES ($1, $2, $3, $4, 'submitted')
    RETURNING *
  `;
  const { rows } = await db.query(insertRequestQuery, [userId, requestType, subject, details]);
  const createdRequest = rows[0];

  const insertHistoryQuery = `
    INSERT INTO workflow_history (request_id, changed_by, old_status, new_status, staff_note)
    VALUES ($1, $2, NULL, 'submitted', 'Request submitted by user.')
  `;
  await db.query(insertHistoryQuery, [createdRequest.request_id, userId]);

  return createdRequest;
};

 const getWorkflowRequestsByUser = async (userId) => {
  const query = `
    SELECT req.*,
           staff.username AS assigned_staff_username
    FROM workflow_requests req
    LEFT JOIN users staff ON req.assigned_staff_id = staff.user_id
    WHERE req.user_id = $1
    ORDER BY req.updated_at DESC
  `;
  const { rows } = await db.query(query, [userId]);
  return rows;
};

 const getAllWorkflowRequests = async (statusFilter = '') => {
  const values = [];
  let whereClause = '';

  if (statusFilter && ['submitted', 'under_review', 'resolved', 'rejected'].includes(statusFilter)) {
    values.push(statusFilter);
    whereClause = 'WHERE req.status = $1';
  }

  const query = `
    SELECT req.*,
           submitter.username AS submitter_username,
           prof.display_name AS submitter_display_name,
           staff.username AS assigned_staff_username
    FROM workflow_requests req
    JOIN users submitter ON req.user_id = submitter.user_id
    JOIN profiles prof ON submitter.user_id = prof.user_id
    LEFT JOIN users staff ON req.assigned_staff_id = staff.user_id
    ${whereClause}
    ORDER BY req.created_at DESC
  `;
  const { rows } = await db.query(query, values);
  return rows;
};

 const getWorkflowHistoryByRequestIds = async (requestIds) => {
  if (!requestIds || requestIds.length === 0) {
    return [];
  }

  const query = `
    SELECT hist.*,
           actor.username AS changed_by_username
    FROM workflow_history hist
    LEFT JOIN users actor ON hist.changed_by = actor.user_id
    WHERE hist.request_id = ANY($1::int[])
    ORDER BY hist.changed_at ASC
  `;
  const { rows } = await db.query(query, [requestIds]);
  return rows;
};

 const advanceWorkflowStage = async ({ requestId, staffUserId, newStatus, staffNote }) => {
  const currentQuery = `
    SELECT request_id, user_id, request_type, status
    FROM workflow_requests
    WHERE request_id = $1
  `;
  const currentResult = await db.query(currentQuery, [requestId]);
  const existingRequest = currentResult.rows[0];

  if (!existingRequest) {
    return null;
  }

  const updateQuery = `
    UPDATE workflow_requests
    SET status = $1,
        assigned_staff_id = $2,
        updated_at = CURRENT_TIMESTAMP
    WHERE request_id = $3
    RETURNING *
  `;
  const updatedResult = await db.query(updateQuery, [newStatus, staffUserId, requestId]);

  const historyQuery = `
    INSERT INTO workflow_history (request_id, changed_by, old_status, new_status, staff_note)
    VALUES ($1, $2, $3, $4, $5)
  `;
  await db.query(historyQuery, [
    requestId,
    staffUserId,
    existingRequest.status,
    newStatus,
    staffNote || `Status changed to ${newStatus}.`
  ]);

  if (existingRequest.request_type === 'artist_verification' && newStatus === 'resolved') {
    await db.query(
      'UPDATE users SET is_verified_artist = TRUE WHERE user_id = $1',
      [existingRequest.user_id]
    );
  }

  return updatedResult.rows[0];
};

export {
  createWorkflowRequest,
  getWorkflowRequestsByUser,
  getAllWorkflowRequests,
  getWorkflowHistoryByRequestIds,
  advanceWorkflowStage
};