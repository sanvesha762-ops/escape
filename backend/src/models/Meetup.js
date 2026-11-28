const mongoose = require('mongoose');

const rsvpSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    response: {
      type: String,
      enum: ['going', 'maybe', 'not_going'],
      required: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const meetupSchema = new mongoose.Schema(
  {
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: true,
    },
    proposedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Meetup title is required'],
      trim: true,
      minlength: [3, 'Meetup title must be at least 3 characters'],
      maxlength: [160, 'Meetup title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Meetup description cannot exceed 1000 characters'],
      default: '',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Meetup date/time is required'],
    },
    mode: {
      type: String,
      enum: ['online', 'offline'],
      required: [true, 'Meetup mode (online or offline) is required'],
    },
    meetingLink: {
      type: String,
      trim: true,
      maxlength: [500, 'Meeting link cannot exceed 500 characters'],
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [300, 'Location cannot exceed 300 characters'],
      default: '',
    },
    banner: {
      type: String,
      trim: true,
      maxlength: [200, 'Offline banner cannot exceed 200 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'declined'],
      default: 'pending',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rsvps: {
      type: [rsvpSchema],
      default: [],
    },
  },
  { timestamps: true }
);

meetupSchema.pre('validate', function validateModeDetails(next) {
  if (this.mode === 'online' && !this.meetingLink) {
    this.invalidate('meetingLink', 'Online meetups require a meeting link');
  }
  if (this.mode === 'offline' && !this.location && !this.banner) {
    this.invalidate('location', 'Offline meetups require a location or banner');
  }
  next();
});

meetupSchema.index({ clubId: 1, status: 1, scheduledAt: 1 });
meetupSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Meetup', meetupSchema);
