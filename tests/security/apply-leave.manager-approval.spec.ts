import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { DashboardPage } from '../../pages/DashboardPage';
import { AddEmployeePage } from '../../pages/AddEmployeePage';
import { ADMIN, MESSAGES, buildEmployee } from '../../utils/test-data';

/**
 * MODULE: Phân quyền ESS (nhân viên thường) — bảo vệ route quản trị.
 * Mã case: TC-LEAVE-030 + TC-SEC-xxx (mới).
 *
 * Chuẩn bị (beforeEach, qua UI): Admin tạo 1 nhân viên ESS -> đăng xuất -> ESS đăng nhập.
 */
test.describe('Security — Quyền của tài khoản ESS', { tag: ['@security'] }, () => {
  let loginPage: LoginPage;
  let dashboardPage: DashboardPage;
  let addEmployeePage: AddEmployeePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    addEmployeePage = new AddEmployeePage(page);

    const ess = buildEmployee('NV');
    await loginPage.login(ADMIN.username, ADMIN.password);
    await addEmployeePage.createEmployeeWithLogin(ess);
    await addEmployeePage.logoutViaUI();
    await loginPage.login(ess.username, ess.password);
  });

  test('TC-SEC-001 — Menu của ESS không có các mục quản trị (Admin, PIM)', async () => {
    await dashboardPage.open();
    const menu = await dashboardPage.menuItems();
    expect(menu).toEqual(expect.arrayContaining(['Leave', 'My Info', 'Dashboard']));
    expect(menu).not.toContain('Admin');
    expect(menu).not.toContain('PIM');
  });

  /** Data-driven: ESS gõ thẳng URL trang quản trị đều phải bị chặn. */
  const adminUrls = [
    { id: 'TC-LEAVE-030', name: 'Admin > User Management', path: '/web/index.php/admin/viewSystemUsers' },
    { id: 'TC-SEC-002', name: 'PIM > Add Employee', path: '/web/index.php/pim/addEmployee' },
    { id: 'TC-SEC-003', name: 'Leave > Add Entitlement', path: '/web/index.php/leave/addLeaveEntitlement' },
  ];
  for (const u of adminUrls) {
    test(`${u.id} — ESS gõ thẳng URL "${u.name}" → bị chặn "Credential Required"`, async ({ page }) => {
      await page.goto(u.path, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText(MESSAGES.credentialRequired)).toBeVisible({ timeout: 20_000 });
    });
  }
});
