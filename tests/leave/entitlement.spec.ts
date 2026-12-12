import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { AddEmployeePage } from '../../pages/AddEmployeePage';
import { AddLeaveEntitlementPage } from '../../pages/AddLeaveEntitlementPage';
import { ApplyLeavePage } from '../../pages/ApplyLeavePage';
import { ADMIN, LEAVE_TYPE, buildEmployee } from '../../utils/test-data';

/**
 * MODULE: Leave > Entitlements (Admin cấp phép qua UI).
 *
 * ĐIỀU KIỆN MÔI TRƯỜNG: trang Add Entitlement cần demo có cấu hình Leave Period.
 * ĐÃ GẶP LIVE (04/12/2026): demo bị reset mất Leave Period (dropdown "No Records Found")
 * => case này (và mọi case Leave) sẽ fail ở bước cấp phép. Khi đó vào
 * Leave > Configure > Leave Period cấu hình lại rồi chạy lại.
 */
test.describe('Leave — Entitlement (Admin)', { tag: '@leave' }, () => {
  test('TC-LEAVE-008 — Cấp 10 ngày "US - Personal" cho NV qua dialog "Updating Entitlement"', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const addEmployeePage = new AddEmployeePage(page);
    const entitlementPage = new AddLeaveEntitlementPage(page);
    const applyLeavePage = new ApplyLeavePage(page);
    const nv = buildEmployee('NV');

    await test.step('Admin tạo NV', async () => {
      await loginPage.login(ADMIN.username, ADMIN.password);
      await addEmployeePage.createEmployeeWithLogin(nv);
    });

    await test.step('Admin cấp entitlement trên UI + Confirm', async () => {
      await entitlementPage.addEntitlement(nv, LEAVE_TYPE, 10);
      // Sau Confirm, hệ thống chuyển sang trang danh sách entitlement của NV
      await expect(page).toHaveURL(/\/leave\/viewLeaveEntitlements/, { timeout: 20_000 });
      await expect(page.locator('.oxd-table-card').filter({ hasText: LEAVE_TYPE })).toContainText(/10(\.00)?$/); // bảng hiển thị "10"
      await entitlementPage.logoutViaUI();
    });

    await test.step('NV đăng nhập, thấy balance 10.00 khi chọn loại phép', async () => {
      await loginPage.login(nv.username, nv.password);
      await applyLeavePage.expectBalance(LEAVE_TYPE, 10);
    });
  });
});
