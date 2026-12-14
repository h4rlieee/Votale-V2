# How a host builds and runs the site. See HOSTING.md.
FROM node:24-slim
ENV NODE_ENV=production ONLINE=1 HOST=0.0.0.0 PORT=8080 DATA_DIR=/data
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js config.js details.example.js ./
COPY lib ./lib
COPY public ./public
CMD ["node", "server.js"]
