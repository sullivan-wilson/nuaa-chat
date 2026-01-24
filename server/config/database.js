// server/config/database.js
const { Sequelize } = require('sequelize');
require('dotenv').config();

// 1) 先读统一的 URL（Heroku 会提供 JAWSDB_URL / JAWSDB_GREEN_URL）
const DB_URL =
  process.env.DATABASE_URL ||
  process.env.JAWSDB_URL ||
  process.env.JAWSDB_GREEN_URL;

if (!DB_URL) {
  // 2) 兜底：兼容你本地 .env 的老写法（仅本地开发会用到）
  const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST || '127.0.0.1',
      dialect: 'mysql',
      dialectModule: require('mysql2'),
      logging: false,
    }
  );
  module.exports = sequelize;
} else {
  // 3) 在 Heroku 使用 URL 直连 JawsDB
  const sequelize = new Sequelize(DB_URL, {
    dialect: 'mysql',
    dialectModule: require('mysql2'),
    logging: false,
    // JawsDB 通常不强制 SSL；如遇到 SSL 报错可改为 { rejectUnauthorized: false }
    // dialectOptions: { ssl: { rejectUnauthorized: false } },
  });
  module.exports = sequelize;
}
