const express = require('express');
const router = express.Router();

const searchUsers = require('../controllers/user.controllers/searchUsers');
const checkUsername = require('../controllers/user.controllers/checkUsername');
const getPublicProfile = require('../controllers/user.controllers/getPublicProfile');

router.get('/search', searchUsers);
router.get('/check-username', checkUsername);
router.get('/:username', getPublicProfile);

module.exports = router;
