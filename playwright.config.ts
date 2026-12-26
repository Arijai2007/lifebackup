import {defineConfig,devices} from "@playwright/test";
export default defineConfig({
 testDir:"./tests",testMatch:"**/*.spec.ts",workers:2,
 use:{baseURL:"http://localhost:3145"},
 webServer:{command:"pnpm exec next dev --port 3145",url:"http://localhost:3145",timeout:90000,reuseExistingServer:!process.env.CI},
 projects:[{name:"desktop",use:{...devices["Desktop Chrome"]}},{name:"mobile",use:{...devices["iPhone 13"],defaultBrowserType:"chromium"}}]
});