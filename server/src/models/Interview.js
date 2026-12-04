import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  candidateName: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  time: { type: String, required: true },
  interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  round: { type: String, default: 'Technical Round 1' },
  status: {
    type: String,
    enum: ['scheduled', 'completed', 'rescheduled', 'cancelled'],
    default: 'scheduled'
  },
  meetingLink: String,
  notes: String
}, { timestamps: true, strictPopulate: false });

export default mongoose.model('Interview', interviewSchema);
