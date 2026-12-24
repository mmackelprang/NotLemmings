import { createServer, type AddressInfo } from 'node:net';
import { defineConfig, devices } from '@playwright/test';

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => {
        resolve(port);
      });
    });
  });
}

// Workers load this file again and inherit the environment, so they see the same port.
const port = (process.env.GRUNION_TEST_PORT ??= String(await freePort()));
const url = `http://127.0.0.1:${port}/`;

// Where Safari's engine is not in the usual place, this says how to start it.
const { SAFARI: executablePath } = process.env;
const safari = executablePath ? { launchOptions: { executablePath } } : {};

export default defineConfig({
  testDir: 'tests/browser',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  use: { baseURL: url },
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    // Slower, and Safari's engine needs its own system libraries, so these run only when asked for.
    ...(process.env.EVERY_BROWSER
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'safari', use: { ...devices['Desktop Safari'], ...safari } },
          { name: 'iphone', use: { ...devices['iPhone 14'], ...safari } },
          { name: 'ipad', use: { ...devices['iPad (gen 7)'], ...safari } },
        ]
      : []),
  ],
});
