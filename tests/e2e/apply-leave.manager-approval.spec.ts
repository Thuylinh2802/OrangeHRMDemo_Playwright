import { test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { AddEmployeePage } from '../../pages/AddEmployeePage';
import { PersonalDetailsPage } from '../../pages/PersonalDetailsPage';
import { AddLeaveEntitlementPage } from '../../pages/AddLeaveEntitlementPage';
import { ApplyLeavePage } from '../../pages/ApplyLeavePage';
import { MyLeavePage } from '../../pages/MyLeavePage';
import { LeaveListPage } from '../../pages/LeaveListPage';
import {
  ADMIN,
  LEAVE_TYPE,
  ENTITLEMENT_DAYS,
  LEAVE_COMMENT,
  LEAVE_STATUS,
  MESSAGES,
  buildEmployee,
} from '../../utils/test-data';
import { formatSiteDate, nextWorkingDays } from '../../utils/date-utils';

/**
 * LUỒNG KINH DOANH MẪU — E2E 100% qua UI (test gốc TC01 của project cũ, đã refactor):
 *
 *   Admin (tạo dữ liệu)          NV (ESS)                QL (ESS - quản lý)
 *   ─────────────────           ─────────────           ──────────────────
 *   1. Tạo tài khoản NV    ───► (đăng nhập được)
 *   2. Tạo tài khoản QL
 *   3. Gán QL làm supervisor
 *      của NV (Report-to,
 *      method Direct)
 *   4. Cấp entitlement
 *      "US - Personal" 10 ngày
 *                                5. Apply Leave ──►
 *                                6. My Leave:
 *                                "Pending Approval"
 *                                                        7. Leave List: thấy đơn
 *                                                        của NV → Approve
 *                                8. My Leave:
 *                                "Scheduled" ✅
 *
 * THAY ĐỔI so với bản gốc:
 *  - Dữ liệu sinh bằng buildEmployee() => chạy lại / chạy song song không đụng dữ liệu
 *  - Ngày nghỉ chọn theo ngày làm việc thực tế (bỏ qua T7, CN)
 *  - Thêm kiểm tra toast sau Apply / Approve; bỏ console.log debug
 */
test.describe('E2E — Apply Leave: NV submit, Quản lý duyệt', { tag: ['@e2e', '@smoke'] }, () => {
  test('TC-E2E-001 — Toàn bộ luồng: tạo dữ liệu → NV apply → QL approve → verify', async ({ page }) => {
    // Luồng dài: 4 lần đăng nhập + tạo dữ liệu + duyệt trên demo load chậm
    test.setTimeout(240_000);

    const loginPage = new LoginPage(page);
    const addEmployeePage = new AddEmployeePage(page);
    const personalDetailsPage = new PersonalDetailsPage(page);
    const entitlementPage = new AddLeaveEntitlementPage(page);
    const applyLeavePage = new ApplyLeavePage(page);
    const myLeavePage = new MyLeavePage(page);
    const leaveListPage = new LeaveListPage(page);

    const NV = buildEmployee('NV');
    const QL = buildEmployee('QL');
    const [fromDay, toDay] = nextWorkingDays(2);
    const from = formatSiteDate(fromDay);
    const to = formatSiteDate(toDay);

    await test.step('Admin đăng nhập', async () => {
      await loginPage.login(ADMIN.username, ADMIN.password);
      await loginPage.verifyLoginSuccess();
    });

    await test.step('Admin tạo 2 tài khoản: NV (ESS) và QL (ESS)', async () => {
      await addEmployeePage.createEmployeeWithLogin(NV);
      await addEmployeePage.createEmployeeWithLogin(QL);
    });

    await test.step('Admin gán QL làm quản lý trực tiếp của NV (Report-to)', async () => {
      await personalDetailsPage.openReportTo(NV.empNumber!);
      await personalDetailsPage.addSupervisor(QL);
    });

    await test.step(`Admin cấp ${ENTITLEMENT_DAYS} ngày nghỉ "${LEAVE_TYPE}" cho NV`, async () => {
      await entitlementPage.addEntitlement(NV, LEAVE_TYPE, ENTITLEMENT_DAYS);
    });

    await test.step('NV đăng nhập và gửi đơn xin nghỉ phép', async () => {
      await applyLeavePage.logoutViaUI();
      await loginPage.login(NV.username, NV.password);
      await applyLeavePage.applyLeave(LEAVE_TYPE, from, to, LEAVE_COMMENT);
      await applyLeavePage.expectToast(MESSAGES.successSaved);
    });

    await test.step('NV xác nhận đơn đang chờ duyệt (Pending Approval)', async () => {
      await myLeavePage.open();
      await myLeavePage.expectStatusOf(NV.lastName, LEAVE_STATUS.pending);
    });

    await test.step('QL đăng nhập và DUYỆT đơn của NV (không dùng Admin)', async () => {
      await myLeavePage.logoutViaUI();
      await loginPage.login(QL.username, QL.password);
      await leaveListPage.approveRequestOf(NV.lastName);
      await leaveListPage.expectToast(MESSAGES.successUpdated);
    });

    await test.step('NV xác nhận đơn đã được duyệt (Scheduled)', async () => {
      await leaveListPage.logoutViaUI();
      await loginPage.login(NV.username, NV.password);
      await myLeavePage.open();
      await myLeavePage.expectStatusOf(NV.lastName, LEAVE_STATUS.scheduled);
    });
  });
});
