import { existsSync } from 'node:fs';

const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

// Keep local Windows runs lightweight. Other machines use Playwright's Chromium.
export const launchOptions = {
  executablePath:
    process.env.BROWSER_EXECUTABLE ||
    (!process.env.CI && process.platform === 'win32' && existsSync(edge) ? edge : undefined),
};
