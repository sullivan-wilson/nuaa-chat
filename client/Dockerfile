# client/Dockerfile

# 1. 也是 Node 环境
FROM node:18

WORKDIR /app

COPY package*.json ./

# 2. 安装依赖 (前端依赖可能多，会慢一点)
RUN npm install

COPY . .

EXPOSE 3000

# 3. 启动 React 开发服务器
CMD ["npm", "start"]