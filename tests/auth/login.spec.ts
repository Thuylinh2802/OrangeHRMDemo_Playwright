import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { DashboardPage } from '../../pages/DashboardPage';
import { ApplyLeavePage } from '../../pages/ApplyLeavePage';
import { ADMIN, MESSAGES } from '../../utils/test-data';

/**
 * MODULE: Authentication — Đăng nhập / Đăng xuất
 * Mã case: TC-LOGIN-xxx (chi tiết: testcases/automation-testcases.md)
 * Các thông báo lỗi đã verify live trên demo OS 5.9.
 *
 * File này KHÔNG dùng custom fixtures: tự `new` Page Object trong beforeEach
 * (import test từ '@playwright/test', tham số test chỉ dùng { page } có sẵn).
 */
test.describe('Auth — Đăng nhập', { tag: '@auth' }, () => {
  let loginPage: LoginPage;
  let dashboardPage: DashboardPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    await loginPage.open(); // mở /web/index.php/auth/login (baseURL trong playwright.config.ts)
  });

  test('TC-LOGIN-001 — Đăng nhập thành công bằng Admin → vào Dashboard', { tag: '@smoke' }, async () => {
    await loginPage.submitCredentials(ADMIN.username, ADMIN.password);
    await dashboardPage.expectLoaded();
    // Admin thấy đủ menu quản trị
    expect(await dashboardPage.menuItems()).toEqual(expect.arrayContaining(['Admin', 'PIM', 'Leave']));
  });

  /** Data-driven: các bộ thông tin đăng nhập SAI đều phải báo "Invalid credentials". */
  const invalidCases = [
    { id: 'TC-LOGIN-002', title: 'Sai mật khẩu', username: ADMIN.username, password: 'wrong123' },
    { id: 'TC-LOGIN-003', title: 'Username không tồn tại', username: 'khongtontai_xyz', password: ADMIN.password },
    { id: 'TC-LOGIN-004', title: 'Mật khẩu đúng nhưng sai hoa/thường (phân biệt case)', username: ADMIN.username, password: 'ADMIN123' },
    { id: 'TC-LOGIN-005', title: 'Mật khẩu có khoảng trắng thừa ở cuối', username: ADMIN.username, password: `${ADMIN.password} ` },
  ];
  for (const c of invalidCases) {
    test(`${c.id} — ${c.title} → báo "Invalid credentials"`, async () => {
      await loginPage.submitCredentials(c.username, c.password);
      await expect(loginPage.errorAlert).toHaveText(MESSAGES.invalidCredentials);
      await loginPage.verifyLoginFail();
    });
  }

  test('TC-LOGIN-006 — Bỏ trống cả Username và Password → 2 lỗi Required', async () => {
    await loginPage.submitCredentials('', '');
    await expect(loginPage.usernameError()).toHaveText(MESSAGES.required);
    await expect(loginPage.passwordError()).toHaveText(MESSAGES.required);
    await loginPage.verifyLoginFail();
  });

  test('TC-LOGIN-007 — Bỏ trống Username → lỗi Required dưới Username', async () => {
    await loginPage.submitCredentials('', ADMIN.password);
    await expect(loginPage.usernameError()).toHaveText(MESSAGES.required);
    await expect(loginPage.passwordError()).toHaveCount(0);
    await loginPage.verifyLoginFail();
  });

  test('TC-LOGIN-008 — Bỏ trống Password → lỗi Required dưới Password', async () => {
    await loginPage.submitCredentials(ADMIN.username, '');
    await expect(loginPage.passwordError()).toHaveText(MESSAGES.required);
    await expect(loginPage.usernameError()).toHaveCount(0);
    await loginPage.verifyLoginFail();
  });

  test('TC-LOGIN-009 — Ô Password che ký tự (type=password)', async () => {
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
  });

  test('TC-LOGIN-010 — Link "Forgot your password?" mở trang Reset Password', async ({ page }) => {
    await loginPage.forgotPasswordLink.click();
    await expect(page).toHaveURL(/\/auth\/requestPasswordResetCode/);
    await expect(page.getByRole('heading', { name: 'Reset Password' })).toBeVisible();
  });
});

test.describe('Auth — Đăng xuất & bảo vệ phiên', { tag: '@auth' }, () => {
  let loginPage: LoginPage;
  let dashboardPage: DashboardPage;
  let applyLeavePage: ApplyLeavePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    applyLeavePage = new ApplyLeavePage(page);
  });

  test('TC-LOGIN-011 — Đăng xuất qua menu user → về trang login, không vào lại được Dashboard', { tag: '@smoke' }, async ({ page }) => {
    await loginPage.login(ADMIN.username, ADMIN.password);
    await dashboardPage.expectLoaded();

    await dashboardPage.logoutViaUI();
    await expect(loginPage.loginButton).toBeVisible();

    // Phiên đã hủy: mở lại URL dashboard phải bị đá về login
    await dashboardPage.open();
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('TC-LOGIN-012 (TC-LEAVE-026) — Chưa đăng nhập mà mở thẳng URL Apply Leave → redirect về login', async ({ page }) => {
    await applyLeavePage.navigate('/web/index.php/leave/applyLeave');
    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(applyLeavePage.applyButton).toHaveCount(0);
  });
});
