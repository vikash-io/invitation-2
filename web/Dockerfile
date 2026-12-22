FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-fund --no-audit
COPY . .
RUN cp -R node_modules/@mediapipe/tasks-vision/wasm public/cameo/wasm
EXPOSE 3000
CMD ["npm", "run", "dev"]
