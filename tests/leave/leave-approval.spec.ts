import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { AddEmployeePage } from '../../pages/AddEmployeePage';
import { PersonalDetailsPage } from '../../pages/PersonalDetailsPage';
import { AddLeaveEntitlementPage } from '../../pages/AddLeaveEntitlementPage';
import { ApplyLeavePage } from '../../pages/ApplyLeavePage';
import { MyLeavePage } from '../../pages/MyLeavePage';
import { LeaveListPage } from '../../pages/LeaveListPage';
import { ADMIN, ENTITLEMENT_DAYS, Employee, LEAVE_STATUS, LEAVE_TYPE, MESSAGES, buildEmployee } from '../../utils/test-data';
import { addDays, formatSiteDate, nextWorkingDays } from '../../utils/date-utils';

/**
 * MODULE: Leave > Leave List / My Leave — duyệt đơn, chuyển trạng thái, phân quyền.
 * Mã case: TC-LEAVE-xxx theo testcases/leave-testcases-2026-12-02.md (+ TC-LEAVE-034 mới).
 *
 * Chuẩn bị (beforeEach, 100% qua UI):
 *   1. Admin tạo NV + QL, gán QL làm quản lý trực tiếp của NV, cấp 10 ngày phép cho NV
 *   2. NV đăng nhập, gửi 1 đơn nghỉ 2 ngày (đang "Pending Approval")
 *   3. NV đăng xuất — mỗi test tự đăng nhập bằng người cần dùng
 */
test.describe('Leave — Duyệt đơn (QL) & trạng thái đơn', { tag: '@leave' }, () => {
  // Phần chuẩn bị qua UI khá dài (tạo 2 nhân viên, gán quản lý, cấp phép, gửi đơn) => cho mỗi test tối đa 5 phút
  test.describe.configure({ timeout: 300_000 });

  let loginPage: LoginPage;
  let addEmployeePage: AddEmployeePage;
  let personalDetailsPage: PersonalDetailsPage;
  let entitlementPage: AddLeaveEntitlementPage;
  let applyLeavePage: ApplyLeavePage;
  let myLeavePage: MyLeavePage;
  let leaveListPage: LeaveListPage;
  let nv: Employee;
  let ql: Employee;
  let from: Date;
  let to: Date;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    addEmployeePage = new AddEmployeePage(page);
    personalDetailsPage = new PersonalDetailsPage(page);
    entitlementPage = new AddLeaveEntitlementPage(page);
    applyLeavePage = new ApplyLeavePage(page);
    myLeavePage = new MyLeavePage(page);
    leaveListPage = new LeaveListPage(page);

    nv = buildEmployee('NV');
    ql = buildEmployee('QL');
    [from, to] = nextWorkingDays(2);

    // 1. Admin chuẩn bị dữ liệu
    await loginPage.login(ADMIN.username, ADMIN.password);
    await addEmployeePage.createEmployeeWithLogin(nv);
    await addEmployeePage.createEmployeeWithLogin(ql);
    await personalDetailsPage.openReportTo(nv.empNumber!);
    await personalDetailsPage.addSupervisor(ql, 'Direct');
    await entitlementPage.addEntitlement(nv, LEAVE_TYPE, ENTITLEMENT_DAYS);
    await entitlementPage.logoutViaUI();

    // 2. NV gửi đơn 2 ngày
    await loginPage.login(nv.username, nv.password);
    await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(from), formatSiteDate(to), 'Don cho duyet');
    await applyLeavePage.expectToast(MESSAGES.successSaved);

    // 3. NV đăng xuất
    await applyLeavePage.logoutViaUI();
  });

  test('TC-LEAVE-011 — QL thấy đơn của NV trong Leave List với đầy đủ thông tin + nút Approve/Reject', async () => {
    await loginPage.login(ql.username, ql.password);
    const row = await leaveListPage.findPendingRowOf(nv.lastName);

    await expect(row).toContainText(`${formatSiteDate(from)} to ${formatSiteDate(to)}`);
    await expect(row).toContainText(nv.searchName);
    await expect(row).toContainText(LEAVE_TYPE);
    await expect(row).toContainText(`${LEAVE_STATUS.pending} (2.00)`);
    await expect(row).toContainText('Don cho duyet');
    expect(await leaveListPage.actionButtonsOf(nv.lastName)).toEqual(['Approve', 'Reject']);
  });

  test('TC-LEAVE-018 — QL Approve → toast "Successfully Updated", NV thấy đơn "Scheduled"', { tag: '@smoke' }, async () => {
    await test.step('QL duyệt đơn trên Leave List', async () => {
      await loginPage.login(ql.username, ql.password);
      await leaveListPage.approveRequestOf(nv.lastName);
      await leaveListPage.expectToast(MESSAGES.successUpdated);
      await leaveListPage.logoutViaUI();
    });

    await test.step('NV xem My Leave: trạng thái Scheduled', async () => {
      await loginPage.login(nv.username, nv.password);
      await myLeavePage.open();
      await myLeavePage.expectStatusOf(nv.lastName, `${LEAVE_STATUS.scheduled} (2.00)`);
    });
  });

  test('TC-LEAVE-019 — QL Reject → NV thấy "Rejected", balance được hoàn lại 10.00', async () => {
    await test.step('QL từ chối đơn', async () => {
      await loginPage.login(ql.username, ql.password);
      await leaveListPage.rejectRequestOf(nv.lastName);
      await leaveListPage.expectToast(MESSAGES.successUpdated);
      await leaveListPage.logoutViaUI();
    });

    await test.step('NV: đơn Rejected, không còn nút hành động, balance không bị trừ', async () => {
      await loginPage.login(nv.username, nv.password);
      await myLeavePage.open();
      await myLeavePage.expectStatusOf(nv.lastName, `${LEAVE_STATUS.rejected} (2.00)`);
      expect(await myLeavePage.actionButtonsOf(nv.lastName)).toEqual([]);
      await applyLeavePage.expectBalance(LEAVE_TYPE, 10);
    });
  });

  test('TC-LEAVE-020 — Đơn cũ bị Rejected, NV apply đơn mới → tạo bình thường (Pending)', async () => {
    await test.step('Chuẩn bị: QL từ chối đơn cũ', async () => {
      await loginPage.login(ql.username, ql.password);
      await leaveListPage.rejectRequestOf(nv.lastName);
      await leaveListPage.expectToast(MESSAGES.successUpdated);
      await leaveListPage.logoutViaUI();
    });

    await test.step('NV gửi đơn mới (ngày sau đơn cũ) → cả 2 đơn cùng tồn tại', async () => {
      const [newDay] = nextWorkingDays(1, [], to);
      await loginPage.login(nv.username, nv.password);
      await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(newDay), formatSiteDate(newDay), 'Don moi sau khi bi tu choi');
      await applyLeavePage.expectToast(MESSAGES.successSaved);

      await myLeavePage.open();
      await myLeavePage.expectStatusOf(nv.lastName, LEAVE_STATUS.rejected, formatSiteDate(from));
      await myLeavePage.expectStatusOf(nv.lastName, LEAVE_STATUS.pending, formatSiteDate(newDay));
    });
  });

  test('TC-LEAVE-021 — Đơn đã Scheduled không còn nút Approve/Reject trong Leave List', async () => {
    await loginPage.login(ql.username, ql.password);
    // Chuẩn bị: QL duyệt đơn => đơn chuyển sang Scheduled
    await leaveListPage.approveRequestOf(nv.lastName);
    await leaveListPage.expectToast(MESSAGES.successUpdated);

    // Lọc danh sách theo trạng thái Scheduled
    await leaveListPage.openAndWaitForList();
    await leaveListPage.filterByStatus([LEAVE_STATUS.scheduled], {
      from: formatSiteDate(new Date()),
      to: formatSiteDate(addDays(to, 30)),
    });
    const row = leaveListPage.rowOf(nv.lastName);
    await expect(row).toContainText(LEAVE_STATUS.scheduled, { timeout: 20_000 });
    const buttons = await leaveListPage.actionButtonsOf(nv.lastName);
    expect(buttons).not.toContain('Approve');
    expect(buttons).not.toContain('Reject');
  });

  test('TC-LEAVE-034 (MỚI) — NV tự Cancel đơn đang Pending → "Cancelled", balance hoàn lại', async () => {
    await loginPage.login(nv.username, nv.password);
    await myLeavePage.open();
    await myLeavePage.cancelRequestOf(nv.lastName);
    await myLeavePage.expectToast(MESSAGES.successUpdated);
    await myLeavePage.open();
    await myLeavePage.expectStatusOf(nv.lastName, `${LEAVE_STATUS.cancelled} (2.00)`);
    await applyLeavePage.expectBalance(LEAVE_TYPE, 10);
  });

  // ───────────── 3. Phân quyền ─────────────
  test('TC-LEAVE-027 — NV chỉ có nút "Cancel" trên đơn của mình, không tự Approve/Reject được', { tag: '@security' }, async () => {
    await loginPage.login(nv.username, nv.password);
    await myLeavePage.open();
    expect(await myLeavePage.actionButtonsOf(nv.lastName)).toEqual(['Cancel']);
  });

  test('TC-LEAVE-028 — ESS không phải supervisor mở Leave List → "Credential Required"', { tag: '@security' }, async ({ page }) => {
    const outsider = buildEmployee('NV');

    await test.step('Chuẩn bị: Admin tạo thêm 1 nhân viên không quản lý ai', async () => {
      await loginPage.login(ADMIN.username, ADMIN.password);
      await addEmployeePage.createEmployeeWithLogin(outsider);
      await addEmployeePage.logoutViaUI();
    });

    await loginPage.login(outsider.username, outsider.password);
    await leaveListPage.open();
    await expect(page.getByText(MESSAGES.credentialRequired)).toBeVisible({ timeout: 20_000 });
    await expect(leaveListPage.rowOf(nv.lastName)).toHaveCount(0);
  });

  test('TC-LEAVE-029 — QL chỉ thấy đơn của cấp dưới, không thấy đơn của người ngoài phạm vi', { tag: '@security' }, async () => {
    // Người ngoài phạm vi cũng có đơn Pending, nhưng QL KHÔNG phải quản lý của họ
    const outsider = buildEmployee('NV');

    await test.step('Chuẩn bị: Admin tạo người ngoài + cấp phép', async () => {
      await loginPage.login(ADMIN.username, ADMIN.password);
      await addEmployeePage.createEmployeeWithLogin(outsider);
      await entitlementPage.addEntitlement(outsider, LEAVE_TYPE, ENTITLEMENT_DAYS);
      await entitlementPage.logoutViaUI();
    });

    await test.step('Chuẩn bị: người ngoài gửi đơn cùng ngày với NV', async () => {
      await loginPage.login(outsider.username, outsider.password);
      await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(from), formatSiteDate(to), 'Don cua nguoi ngoai');
      await applyLeavePage.expectToast(MESSAGES.successSaved);
      await applyLeavePage.logoutViaUI();
    });

    await loginPage.login(ql.username, ql.password);
    await leaveListPage.findPendingRowOf(nv.lastName); // thấy đơn của NV
    await expect(leaveListPage.rowOf(outsider.lastName)).toHaveCount(0);
  });
});
