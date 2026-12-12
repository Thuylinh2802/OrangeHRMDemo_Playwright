import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',

  /* Thời gian tối đa cho 1 test case */
  timeout: 180 * 1000,
  expect: {
    timeout: 10 * 1000,
  },

  /* Chạy tuần tự trong từng file, tránh tải dồn lên demo site */
  fullyParallel: false,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 2,

  /* Báo cáo: HTML (lưu trong playwright-report/) + danh sách trên terminal */
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    /* Website cần test - trong test chỉ cần goto('/web/index.php/auth/login') */
    baseURL: 'https://opensource-demo.orangehrmlive.com',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15 * 1000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Tạm tắt Firefox + WebKit, chỉ chạy trên Chrome. Muốn chạy lại thì bỏ comment 2 khối dưới.
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});
