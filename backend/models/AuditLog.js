const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Admin reference is required'],
    },
    action: {
      type: String,
      required: [true, 'Action is required'],
      trim: true,
    },
    recordId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Record reference is required'],
    },
  },
  { timestamps: true } // createdAt
);

module.exports = mongoose.model('AuditLog', auditLogSchema);