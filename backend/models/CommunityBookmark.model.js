const mongoose = require('mongoose');

const communityBookmarkSchema = new mongoose.Schema({
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CommunityPost',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

// Prevent duplicate bookmarks
communityBookmarkSchema.index({ post: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('CommunityBookmark', communityBookmarkSchema);
