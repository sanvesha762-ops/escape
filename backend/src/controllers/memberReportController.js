const MemberReport = require('../models/MemberReport');
const { recordActivity } = require('../services/activityService');
const { AppError, asyncHandler } = require('../utils/errors');

const createReport = asyncHandler(async (req, res) => {
  const report = await MemberReport.create({
    userId: req.user._id,
    page: req.body.page,
    subject: req.body.subject,
    description: req.body.description,
  });
  await recordActivity({
    actor: req.user,
    action: 'MEMBER_PROBLEM_REPORTED',
    targetType: 'MemberReport',
    targetId: report._id,
    summary: `${req.user.name} reported a problem from ${report.page}.`,
  });
  res.status(201).json({ message: 'Your report was sent to the admin.', report });
});

const listReports = asyncHandler(async (_req, res) => {
  const reports = await MemberReport.find()
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ reports });
});

const updateReport = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['reviewed', 'resolved'].includes(status)) {
    throw new AppError('Status must be reviewed or resolved.', 400, 'INVALID_STATUS');
  }
  const report = await MemberReport.findById(req.params.reportId);
  if (!report) throw new AppError('Problem report not found.', 404, 'REPORT_NOT_FOUND');
  report.status = status;
  report.reviewedBy = req.user._id;
  report.reviewedAt = new Date();
  await report.save();
  await recordActivity({
    actor: req.user,
    action: `MEMBER_REPORT_${status.toUpperCase()}`,
    targetType: 'MemberReport',
    targetId: report._id,
    summary: `Admin ${req.user.name} marked a member problem report as ${status}.`,
  });
  res.json({ report });
});

module.exports = { createReport, listReports, updateReport };
