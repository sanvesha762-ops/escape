const ActivityLog = require('../models/ActivityLog');

async function recordActivity({
  actor,
  action,
  targetType,
  targetId = null,
  clubId = null,
  summary,
  metadata = {},
}) {
  return ActivityLog.create({
    actorId: actor._id,
    actorRole: actor.role,
    action,
    targetType,
    targetId,
    clubId,
    summary,
    metadata,
  });
}

module.exports = { recordActivity };
