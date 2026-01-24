# server/Dockerfile

# 1. 使用 Node.js 18 作为基础环境
FROM node:18

# 2. 在容器里创建一个工作目录
WORKDIR /app

# 3. 先拷贝 package.json，为了利用缓存加速
COPY package*.json ./

# 4. 安装依赖
RUN npm install

# 5. 把所有代码拷贝进去
COPY . .

# 6. 告诉 Docker 这个服务用的是 5000 端口
EXPOSE 5000

# 7. 启动命令 (和你本地 npm run dev 一样)
CMD ["npm", "run", "dev"]