FROM node:24-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY backup.js check.js config.js app.js explore.js catalog.js loans.js review.js sessions.js ./
COPY views views
COPY public public
CMD ["node","app.js"]
