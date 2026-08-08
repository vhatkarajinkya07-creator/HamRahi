const mongoose = require('mongoose');

const splitSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true
  }
}, { _id: false });

const groupExpenseSchema = new mongoose.Schema({
  groupTrip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GroupTrip',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    enum: ['Accommodation', 'Food', 'Transport', 'Activities', 'Shopping', 'Miscellaneous'],
    default: 'Miscellaneous'
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  splitType: {
    type: String,
    enum: ['Equal', 'Custom'],
    default: 'Equal'
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  customSplits: [splitSchema],
  settledStatus: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

const GroupExpense = mongoose.model('GroupExpense', groupExpenseSchema);
module.exports = GroupExpense;
