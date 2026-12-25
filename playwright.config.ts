import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const localChromium = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
export default defineConfig({testDir:"./tests/e2e",timeout:60000,use:{baseURL:"http://localhost:3100",...(existsSync(localChromium)?{launchOptions:{executablePath:localChromium}}:{})},webServer:{command:"pnpm --filter @aptiverse/web exec next start -p 3100",url:"http://localhost:3100",reuseExistingServer:true,timeout:120000}});
