const CommunityPost = require('../models/CommunityPost.model');
const CommunityComment = require('../models/CommunityComment.model');
const CommunityLike = require('../models/CommunityLike.model');
const CommunityBookmark = require('../models/CommunityBookmark.model');

exports.getPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const posts = await CommunityPost.find()
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate('author', 'username profilePicture name verified');

    // If user is authenticated, we want to know if they liked/bookmarked
    // We'll pass user ID via query or req.user if auth is applied
    let likedPostIds = [];
    let bookmarkedPostIds = [];
    
    if (req.user) {
      const likes = await CommunityLike.find({ user: req.user.id });
      likedPostIds = likes.map(l => l.post.toString());
      
      const bookmarks = await CommunityBookmark.find({ user: req.user.id });
      bookmarkedPostIds = bookmarks.map(b => b.post.toString());
    }

    const postsWithInteraction = posts.map(post => {
      const p = post.toObject();
      p.isLiked = likedPostIds.includes(p._id.toString());
      p.isBookmarked = bookmarkedPostIds.includes(p._id.toString());
      return p;
    });

    res.status(200).json({ success: true, count: posts.length, data: postsWithInteraction });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

exports.getLatestPosts = async (req, res) => {
  try {
    const posts = await CommunityPost.find()
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('author', 'username profilePicture name');

    res.status(200).json({ success: true, data: posts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.getPost = async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id)
      .populate('author', 'username profilePicture name verified bio');

    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    let isLiked = false;
    let isBookmarked = false;
    if (req.user) {
      const like = await CommunityLike.findOne({ post: req.params.id, user: req.user.id });
      isLiked = !!like;
      const bookmark = await CommunityBookmark.findOne({ post: req.params.id, user: req.user.id });
      isBookmarked = !!bookmark;
    }

    const p = post.toObject();
    p.isLiked = isLiked;
    p.isBookmarked = isBookmarked;

    res.status(200).json({ success: true, data: p });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.createPost = async (req, res) => {
  try {
    const { title, content, location, visitedPlaces } = req.body;
    let images = [];
    
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => ({
        url: file.path,
        publicId: file.filename || file.public_id || file.path || `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
      }));
    }

    let parsedLocation = {};
    if (location) {
      try {
        parsedLocation = typeof location === 'string' ? JSON.parse(location) : location;
      } catch (e) {
        parsedLocation = { name: String(location) };
      }
    }

    let parsedVisitedPlaces = [];
    if (visitedPlaces) {
      try {
        parsedVisitedPlaces = typeof visitedPlaces === 'string' ? JSON.parse(visitedPlaces) : visitedPlaces;
      } catch (e) {
        parsedVisitedPlaces = [];
      }
    }

    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User authentication required' });
    }

    const post = await CommunityPost.create({
      title,
      content,
      location: parsedLocation,
      visitedPlaces: parsedVisitedPlaces,
      images,
      author: userId
    });

    await post.populate('author', 'username profilePicture name verified');

    res.status(201).json({ success: true, data: post });
  } catch (error) {
    console.error('Error creating community post:', error);
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    }

    await CommunityPost.findByIdAndDelete(req.params.id);
    await CommunityComment.deleteMany({ post: req.params.id });
    await CommunityLike.deleteMany({ post: req.params.id });
    await CommunityBookmark.deleteMany({ post: req.params.id });

    res.status(200).json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting community post:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const { postId } = req.body;
    const userId = req.user.id;

    const existingLike = await CommunityLike.findOne({ post: postId, user: userId });
    if (existingLike) {
      await existingLike.deleteOne();
      await CommunityPost.findByIdAndUpdate(postId, { $inc: { likesCount: -1 } });
      res.status(200).json({ success: true, isLiked: false });
    } else {
      await CommunityLike.create({ post: postId, user: userId });
      await CommunityPost.findByIdAndUpdate(postId, { $inc: { likesCount: 1 } });
      res.status(200).json({ success: true, isLiked: true });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.toggleBookmark = async (req, res) => {
  try {
    const { postId } = req.body;
    const userId = req.user.id;

    const existingBookmark = await CommunityBookmark.findOne({ post: postId, user: userId });
    if (existingBookmark) {
      await existingBookmark.deleteOne();
      res.status(200).json({ success: true, isBookmarked: false });
    } else {
      await CommunityBookmark.create({ post: postId, user: userId });
      res.status(200).json({ success: true, isBookmarked: true });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { postId, content } = req.body;
    const comment = await CommunityComment.create({
      post: postId,
      user: req.user.id,
      content
    });

    await CommunityPost.findByIdAndUpdate(postId, { $inc: { commentsCount: 1 } });
    await comment.populate('user', 'username profilePicture name');

    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.getComments = async (req, res) => {
  try {
    const comments = await CommunityComment.find({ post: req.params.postId })
      .sort({ createdAt: -1 })
      .populate('user', 'username profilePicture name');
    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const comment = await CommunityComment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Not found' });
    if (comment.user.toString() !== req.user.id) return res.status(401).json({ success: false, message: 'Not authorized' });

    await comment.deleteOne();
    await CommunityPost.findByIdAndUpdate(comment.post, { $inc: { commentsCount: -1 } });
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.getSavedPosts = async (req, res) => {
  try {
    const bookmarks = await CommunityBookmark.find({ user: req.user.id }).populate({
      path: 'post',
      populate: { path: 'author', select: 'username profilePicture name' }
    });
    const posts = bookmarks.map(b => b.post);
    res.status(200).json({ success: true, data: posts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.getUserProfile = async (req, res) => {
  try {
    const User = require('../models/user.model');
    const user = await User.findById(req.params.userId).select('username profilePicture name bio createdAt followers');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const posts = await CommunityPost.find({ author: req.params.userId }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: { user, posts } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
