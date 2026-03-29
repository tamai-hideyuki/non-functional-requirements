import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    fileParallelism: false,
    env: {
      BASE_URL: "http://localhost:3000",
      DATABASE_URL: "./data/test.db",
      LOG_LEVEL: "fatal",
      NODE_ENV: "test",
    },
  },
});
