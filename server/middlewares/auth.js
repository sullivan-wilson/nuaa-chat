const jwt = require('jsonwebtoken');
const jwtSecret = process.env.JWT_SECRET;

// 认证中间件
module.exports = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: '未提供认证令牌' });
  }

  jwt.verify(token, jwtSecret, (err, user) => {
    if (err) {
      // 不同错误的响应
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: '令牌已过期', code: 'TOKEN_EXPIRED' });
      }
      if (err.name === 'JsonWebTokenError') {
        return res.status(403).json({ message: '无效的令牌', code: 'INVALID_TOKEN' });
      }
      return res.status(500).json({ message: '令牌验证失败', code: 'TOKEN_VERIFY_FAILED' });
    }
    
    req.user = user;
    next();
  });
};