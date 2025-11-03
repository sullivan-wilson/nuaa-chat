# Medical Pager Chat App

![Chat Application](https://i.ibb.co/hsvcw4V/image.png)

### [🌟 Become a top 1% Next.js 13 developer in only one course](https://jsmastery.pro/next13)
### [🚀 Land your dream programming job in 6 months](https://jsmastery.pro/masterclass)

## Introduction
This is a code repository for the corresponding video tutorial. 

In this video, we will create a full Realtime Chat Application. We're going to use React on the front end, NodeJS on the back end and the entire chat is powered with https://gstrm.io/js-mastery.

By the end of this video, you will be able to build any real-time chat application you can think of.

## 🚀 启动项目

### 1. 后端启动
```bash
cd server
npm install
npm start
```

### 2. 前端启动
```bash
cd client
npm install
npm start
```

### 3. 环境配置
需要配置以下环境变量：

**后端 (server/.env)**
```env
# 数据库配置
DB_HOST=localhost
DB_NAME=chat4_db
DB_USER=root
DB_PASSWORD=your_password

# Stream Chat 配置
STREAM_API_KEY=your_stream_api_key
STREAM_API_SECRET=your_stream_api_secret

# JWT 配置
JWT_SECRET=your_jwt_secret

# DeepSeek AI 配置 (可选，用于智能标签功能)
DEEPSEEK_API_KEY=your_deepseek_api_key
```

**前端 (client/.env)**
```env
# Stream Chat 配置
REACT_APP_STREAM_API_KEY=your_stream_api_key

# API 服务地址
REACT_APP_API_URL=http://localhost:5000
```

## Stay up to date with new projects
New major projects coming soon, subscribe to the mailing list to stay up to date https://resource.jsmasterypro.com/newsletter
