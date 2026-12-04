import mongoose from 'mongoose';
import { TICKET_STATUS, TICKET_PRIORITY, TICKET_CATEGORIES } from '../config/constants.js';

const responseSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  senderRole: {
    type: String,
    enum: ['employee', 'hr', 'admin', 'super_admin'],
    required: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
  },
  attachments: [
    {
      name: String,
      url: String,
      fileType: String,
      size: Number,
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const attachmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true },
  fileType: String,
  size: Number,
});

const helpdeskTicketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      unique: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    category: {
      type: String,
      enum: Object.values(TICKET_CATEGORIES),
      default: TICKET_CATEGORIES.GENERAL,
      index: true,
    },
    priority: {
      type: String,
      enum: Object.values(TICKET_PRIORITY),
      default: TICKET_PRIORITY.MEDIUM,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(TICKET_STATUS),
      default: TICKET_STATUS.OPEN,
      index: true,
    },
    subject: {
      type: String,
      required: [true, 'Ticket subject is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Ticket description is required'],
      trim: true,
    },
    attachments: [attachmentSchema],
    responses: [responseSchema],
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolutionNotes: {
      type: String,
      default: '',
      trim: true,
    },
    closedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Compound indexes for optimal queries
helpdeskTicketSchema.index({ companyId: 1, status: 1, createdAt: -1 });
helpdeskTicketSchema.index({ employee: 1, status: 1, createdAt: -1 });
helpdeskTicketSchema.index({ companyId: 1, assignedTo: 1 });

// Pre-save hook to generate collision-free, human-readable ticket number (BUG-12 fix)
helpdeskTicketSchema.pre('save', async function (next) {
  if (this.isNew && !this.ticketNumber) {
    const datePrefix = new Date().toISOString().slice(2, 7).replace('-', '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const count = await mongoose.model('HelpdeskTicket').countDocuments();
    this.ticketNumber = `HD-${datePrefix}-${String(count + 1).padStart(4, '0')}-${rand}`;
  }
  next();
});

export default mongoose.model('HelpdeskTicket', helpdeskTicketSchema);
