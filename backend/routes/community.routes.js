const express = require('express');
const router = express.Router();
const communityController = require('../controllers/community.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const optionalAuthMiddleware = require('../middlewares/optionalAuth.middleware');
const upload = require('../middlewares/upload.middleware');

// Public or optional auth routes
router.get('/posts/latest', communityController.getLatestPosts);
router.get('/posts', optionalAuthMiddleware, communityController.getPosts);
router.get('/posts/:id', optionalAuthMiddleware, communityController.getPost);
router.get('/comments/:postId', communityController.getComments);
router.get('/profile/:userId', communityController.getUserProfile);

// Protected routes
router.use(authMiddleware);

router.post('/posts', (req, res, next) => {
  upload.array('images', 10)(req, res, (err) => {
    if (err) {
      console.error('Community image upload error:', err);
      const isEpipe = err.code === 'EPIPE' || err.errno === -32;
      return res.status(400).json({ 
        success: false, 
        message: isEpipe 
          ? 'Image upload stream interrupted. Please try again or upload a smaller image file.' 
          : (err.message || 'Image upload failed. Please ensure files are valid images under 10MB.') 
      });
    }
    next();
  });
}, communityController.createPost);
router.delete('/posts/:id', communityController.deletePost);
router.post('/likes', communityController.toggleLike);
router.post('/bookmarks', communityController.toggleBookmark);
router.get('/saved', communityController.getSavedPosts);

router.post('/comments', communityController.addComment);
router.delete('/comments/:id', communityController.deleteComment);

module.exports = router;
