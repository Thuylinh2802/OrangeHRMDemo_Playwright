# OrangeHRMDemo_Playwright

Automation test website **OrangeHRM Demo** bằng **Playwright + TypeScript**.

- Website test: https://opensource-demo.orangehrmlive.com
- Tài khoản demo: `Admin` / `admin123`

## Cài đặt (chạy lần đầu)

```bash
npm install
npx playwright install chromium
```

## Chạy test

| Lệnh | Ý nghĩa |
| --- | --- |
| `npm run test` | Chạy tất cả test (headless) |
| `npm run test:headed` | Chạy có mở trình duyệt lên xem |
| `npm run test:debug` | Debug từng bước (Watch mode) |
| `npm run test:ui` | Chạy bằng Playwright UI mode |
| `npm run test:trace` | Chạy và thu trace để xem lại |
| `npm run report` | Mở HTML report lần chạy gần nhất |

## Cấu trúc project

```
OrangeHRMDemo_Playwright/
├── tests/                  # Các file test case (.spec.ts)
│   └── login.spec.ts       #   Test chức năng đăng nhập / đăng xuất
├── pages/                  # Page Object Model - 1 class cho 1 page
│   ├── LoginPage.ts        #   Trang đăng nhập
│   └── DashboardPage.ts    #   Trang dashboard sau khi đăng nhập
├── playwright.config.ts    # Cấu hình Playwright (baseURL, browser, report...)
├── tsconfig.json           # Cấu hình TypeScript
└── package.json            # Dependencies + các lệnh chạy
```

## Ghi chú khi viết thêm test mới

1. Tạo class Page Object mới trong `pages/` (gồm locator + các action trên page đó).
2. Tạo file test mới trong `tests/` đặt tên `*.spec.ts`.
3. Gõ code nhanh bằng recorder: `npx playwright codegen https://opensource-demo.orangehrmlive.com`.
