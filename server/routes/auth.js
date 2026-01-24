const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth');

// 注册路由
router.post('/signup', authController.signup);

// 登录路由
router.post('/login', authController.login);

// 用户同步
router.post('/sync-user', authController.syncUser);

// 获取用户详情
router.get('/user/:id', authController.getUserDetails);

module.exports = router;