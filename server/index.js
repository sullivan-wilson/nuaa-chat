// server/index.js
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const authRoutes = require('./routes/auth');
const tagRoutes = require('./routes/tagRoutes');
const aiRoutes = require('./routes/aiRoutes');

// 可在 Heroku 配 ALLOWED_ORIGINS，多域名用逗号分隔
const ALLOWED_ORIGINS = [
  'http://localhost:3000',                         // 本地开发地址 (必须加！)
  'https://nuaa-chat.netlify.app',                 // 你的 Netlify 域名 (建议加上)
  'https://eclectic-kangaroo-c50825.netlify.app',  // 你原来的旧域名
  // 如果 .env 里配置了 ALLOWED_ORIGINS，也把它加进来
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : [])
];
const app = express();
const PORT = process.env.PORT || 5000;

// CORS（只放行你的前端域名）
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);                 // 兼容 Postman/curl
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-Requested-With','Origin','Accept']
}));
app.options('*', cors());

// JSON 解析
app.use(express.json());

// 仅一次：连接 -> 同步
(async () => {
  try {
    await sequelize.authenticate();
    console.log('MySQL数据库连接成功');
    await sequelize.sync({ alter: true }); // 首次跑通后可改为 sync()
    console.log('数据库表同步成功');
  } catch (err) {
    console.warn('⚠️ 数据库连接/同步失败:', err.message);
    console.log('💡 项目将在无数据库模式下运行，某些功能可能不可用');
  }
})();

// 简单访问日志（可留可删）
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// 根路由：列举端点
app.get('/', (_req, res) => {
  res.json({
    status: 'success',
    message: '后端API服务运行中',
    endpoints: {
      auth: {
        signup: 'POST /api/auth/signup',
        login: 'POST /api/auth/login',
        syncUser: 'POST /api/auth/sync-user',
        getUser: 'GET /api/auth/user/:id'
      },
      tags: {
        getTags: 'GET /api/tags',
        addTag: 'POST /api/tags',
        removeTag: 'DELETE /api/tags/:id'
      },
      ai: {
        recommendTags: 'POST /api/ai/tags/recommend',
        categorizeTags: 'POST /api/ai/tags/categorize',
        medicalTags: 'POST /api/ai/tags/medical',
        status: 'GET /api/ai/status'
      },
      health: 'GET /health'
    }
  });
});

// 健康检查：真实检测 DB
app.get('/health', async (_req, res) => {
  try {
    await sequelize.query('SELECT 1+1 AS r');
    res.json({ status: 'ok', db: 'up', time: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ status: 'error', db: 'down', message: e.message });
  }
});

// 业务路由
app.use('/api/auth', authRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/ai', aiRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: '端点不存在',
    requestedUrl: req.originalUrl
  });
});

// 统一错误
app.use((err, _req, res, _next) => {
  console.error('服务器错误:', err.stack);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: statusCode === 500 ? '服务器内部错误' : err.message
  });
});

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
  console.log('🤖 AI功能已就绪');
});
