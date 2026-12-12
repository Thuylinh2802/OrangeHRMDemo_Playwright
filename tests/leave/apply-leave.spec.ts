import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { AddEmployeePage } from '../../pages/AddEmployeePage';
import { AddLeaveEntitlementPage } from '../../pages/AddLeaveEntitlementPage';
import { ApplyLeavePage } from '../../pages/ApplyLeavePage';
import { MyLeavePage } from '../../pages/MyLeavePage';
import { ADMIN, ENTITLEMENT_DAYS, Employee, LEAVE_COMMENT, LEAVE_STATUS, LEAVE_TYPE, MESSAGES, buildEmployee } from '../../utils/test-data';
import { formatSiteDate, nextSaturday, nextThursdayToMonday, nextWorkingDays } from '../../utils/date-utils';

/**
 * MODULE: Leave > Apply (NV gửi đơn) — UI, chức năng, validation, nghiệp vụ, biên.
 * Mã case: TC-LEAVE-xxx theo testcases/leave-testcases-2026-12-02.md
 *
 * Chuẩn bị (beforeEach, 100% qua UI) — mỗi test có 1 NV mới, không dính dữ liệu của test khác:
 *   1. Admin đăng nhập
 *   2. Admin tạo NV (kèm tài khoản đăng nhập)
 *   3. Admin cấp phép "US - Personal" cho NV
 *   4. Admin đăng xuất, NV đăng nhập
 */
test.describe('Leave — Apply Leave (NV)', { tag: '@leave' }, () => {
  let loginPage: LoginPage;
  let addEmployeePage: AddEmployeePage;
  let entitlementPage: AddLeaveEntitlementPage;
  let applyLeavePage: ApplyLeavePage;
  let myLeavePage: MyLeavePage;
  let nv: Employee;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    addEmployeePage = new AddEmployeePage(page);
    entitlementPage = new AddLeaveEntitlementPage(page);
    applyLeavePage = new ApplyLeavePage(page);
    myLeavePage = new MyLeavePage(page);

    nv = buildEmployee('NV');
    await loginPage.login(ADMIN.username, ADMIN.password);
    await addEmployeePage.createEmployeeWithLogin(nv);
    await entitlementPage.addEntitlement(nv, LEAVE_TYPE, ENTITLEMENT_DAYS); // 10 ngày
    await entitlementPage.logoutViaUI();
    await loginPage.login(nv.username, nv.password);
  });

  // ───────────── 1. UI ─────────────
  test('TC-LEAVE-001 — Form Apply Leave hiển thị đầy đủ các trường', async () => {
    await applyLeavePage.open();
    await expect(applyLeavePage.mainTitle).toHaveText('Apply Leave');
    await expect(applyLeavePage.leaveTypeSelect).toContainText('-- Select --');
    await expect(applyLeavePage.leaveBalance).toBeVisible();
    await expect(applyLeavePage.fromDateInput).toHaveAttribute('placeholder', 'yyyy-dd-mm');
    await expect(applyLeavePage.toDateInput).toHaveAttribute('placeholder', 'yyyy-dd-mm');
    await expect(applyLeavePage.commentTextarea).toBeVisible();
    await expect(applyLeavePage.applyButton).toBeEnabled();
  });

  test('TC-LEAVE-002 — Chọn Leave Type → hiển thị đúng balance (10.00 Day(s))', async () => {
    await applyLeavePage.open();
    // Chưa chọn loại phép: balance 0.00
    await expect(applyLeavePage.leaveBalance).toContainText('0.00 Day(s)');
    await applyLeavePage.selectLeaveType(LEAVE_TYPE);
    await expect(applyLeavePage.leaveBalance).toContainText('10.00 Day(s)');
  });

  test('TC-LEAVE-005 — Bỏ trống toàn bộ form → lỗi Required dưới Leave Type, From Date, To Date', async ({ page }) => {
    await applyLeavePage.open();
    await applyLeavePage.submit();
    await expect(applyLeavePage.fieldError('Leave Type')).toHaveText(MESSAGES.required);
    await expect(applyLeavePage.fieldError('From Date')).toHaveText(MESSAGES.required);
    await expect(applyLeavePage.fieldError('To Date')).toHaveText(MESSAGES.required);
    await expect(applyLeavePage.toast.filter({ hasText: MESSAGES.successSaved })).toHaveCount(0);
    await expect(page).toHaveURL(/\/leave\/applyLeave/);
  });

  // ───────────── 2. Chức năng — luồng chính ─────────────
  test('TC-LEAVE-009 + TC-LEAVE-004 — Apply 1 ngày hợp lệ → toast "Successfully Saved", đơn Pending Approval', { tag: '@smoke' }, async () => {
    const [day] = nextWorkingDays(1);
    const comment = 'Xin nghi phep 1 ngay';

    await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(day), formatSiteDate(day), comment);
    await applyLeavePage.expectToast(MESSAGES.successSaved);

    await myLeavePage.open();
    const row = myLeavePage.rowOf(nv.lastName);
    await expect(row).toHaveCount(1, { timeout: 20_000 });
    await expect(row).toContainText(formatSiteDate(day));
    await expect(row).toContainText(LEAVE_TYPE);
    await expect(row).toContainText(`${LEAVE_STATUS.pending} (1.00)`);
    await expect(row).toContainText(comment);
  });

  test('TC-LEAVE-010 — Apply 2 ngày làm việc liên tiếp → Pending Approval (2.00)', async () => {
    const [from, to] = nextWorkingDays(2);

    await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(from), formatSiteDate(to), LEAVE_COMMENT);
    await applyLeavePage.expectToast(MESSAGES.successSaved);

    await myLeavePage.open();
    const row = myLeavePage.rowOf(nv.lastName);
    await expect(row).toContainText(`${formatSiteDate(from)} to ${formatSiteDate(to)}`, { timeout: 20_000 });
    await expect(row).toContainText(`${LEAVE_STATUS.pending} (2.00)`);
  });

  // ───────────── 2.3 Validation ─────────────
  test('TC-LEAVE-012 — Bỏ trống Leave Type (ngày hợp lệ) → Required, không tạo đơn', async () => {
    const [from, to] = nextWorkingDays(2);
    await applyLeavePage.open();
    await applyLeavePage.fillDates(formatSiteDate(from), formatSiteDate(to));
    await applyLeavePage.fillComment(LEAVE_COMMENT);
    await applyLeavePage.submit();

    await expect(applyLeavePage.fieldError('Leave Type')).toHaveText(MESSAGES.required);
    await expect(applyLeavePage.fieldError('From Date')).toHaveCount(0);
    await expect(applyLeavePage.toast.filter({ hasText: MESSAGES.successSaved })).toHaveCount(0);
  });

  test('TC-LEAVE-013 — Bỏ trống From Date → Required, không tạo đơn', async () => {
    const [, to] = nextWorkingDays(2);
    await applyLeavePage.open();
    await applyLeavePage.selectLeaveType(LEAVE_TYPE);
    await applyLeavePage.fillDates('', formatSiteDate(to));
    await applyLeavePage.submit();

    await expect(applyLeavePage.fieldError('From Date')).toHaveText(MESSAGES.required);
    await expect(applyLeavePage.toast.filter({ hasText: MESSAGES.successSaved })).toHaveCount(0);
  });

  test('TC-LEAVE-014 — To Date sớm hơn From Date → "To date should be after from date"', async () => {
    const [first, second] = nextWorkingDays(2);
    await applyLeavePage.open();
    await applyLeavePage.selectLeaveType(LEAVE_TYPE);
    await applyLeavePage.fillDates(formatSiteDate(second), formatSiteDate(first));

    await expect(applyLeavePage.fieldError('To Date')).toHaveText(MESSAGES.toDateBeforeFromDate);
    await applyLeavePage.submit();
    await expect(applyLeavePage.toast.filter({ hasText: MESSAGES.successSaved })).toHaveCount(0);
  });

  test('TC-LEAVE-015 — Gõ ngày sai định dạng (dd-mm-yyyy) → "Should be a valid date in yyyy-dd-mm format"', async () => {
    const [day] = nextWorkingDays(1);
    const wrongFormat = `${String(day.getDate()).padStart(2, '0')}-${String(day.getMonth() + 1).padStart(2, '0')}-${day.getFullYear()}`;
    await applyLeavePage.open();
    await applyLeavePage.selectLeaveType(LEAVE_TYPE);
    await applyLeavePage.fillDates(wrongFormat);

    await expect(applyLeavePage.fieldError('From Date')).toHaveText(MESSAGES.invalidDateFormat);
    await applyLeavePage.submit();
    await expect(applyLeavePage.toast.filter({ hasText: MESSAGES.successSaved })).toHaveCount(0);
  });

  // ───────────── 2.4 Nghiệp vụ ngày làm việc ─────────────
  test('TC-LEAVE-016 — Xin nghỉ đúng ngày thứ 7 → "Failed to Submit: No Working Days Selected"', async () => {
    const saturday = formatSiteDate(nextSaturday());
    await applyLeavePage.applyLeave(LEAVE_TYPE, saturday, saturday, LEAVE_COMMENT);
    await applyLeavePage.expectToast(MESSAGES.noWorkingDays);

    await myLeavePage.open();
    await myLeavePage.expectNoRecords();
    await expect(myLeavePage.rowOf(nv.lastName)).toHaveCount(0);
  });

  test('TC-LEAVE-017 — Range T5 → T2 (qua cuối tuần) → chỉ tính 3 ngày làm việc', async () => {
    const { from, to } = nextThursdayToMonday();
    await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(from), formatSiteDate(to), LEAVE_COMMENT);
    await applyLeavePage.expectToast(MESSAGES.successSaved);

    await myLeavePage.open();
    await expect(myLeavePage.rowOf(nv.lastName)).toContainText(`${LEAVE_STATUS.pending} (3.00)`, { timeout: 20_000 });
  });

  // ───────────── 2.6 Entitlement & balance ─────────────
  test('TC-LEAVE-022 — Sau khi apply 2 ngày, balance giảm từ 10.00 còn 8.00', async () => {
    await applyLeavePage.expectBalance(LEAVE_TYPE, 10);
    const [from, to] = nextWorkingDays(2);
    await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(from), formatSiteDate(to), LEAVE_COMMENT);
    await applyLeavePage.expectToast(MESSAGES.successSaved);

    await applyLeavePage.expectBalance(LEAVE_TYPE, 8);
  });
});

/**
 * Case biên số dư: NV chỉ được cấp 2 ngày (thay vì 10).
 */
test.describe('Leave — Apply Leave: biên số dư', { tag: '@leave' }, () => {
  let loginPage: LoginPage;
  let addEmployeePage: AddEmployeePage;
  let entitlementPage: AddLeaveEntitlementPage;
  let applyLeavePage: ApplyLeavePage;
  let myLeavePage: MyLeavePage;
  let nv: Employee;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    addEmployeePage = new AddEmployeePage(page);
    entitlementPage = new AddLeaveEntitlementPage(page);
    applyLeavePage = new ApplyLeavePage(page);
    myLeavePage = new MyLeavePage(page);

    nv = buildEmployee('NV');
    await loginPage.login(ADMIN.username, ADMIN.password);
    await addEmployeePage.createEmployeeWithLogin(nv);
    await entitlementPage.addEntitlement(nv, LEAVE_TYPE, 2); // chỉ 2 ngày
    await entitlementPage.logoutViaUI();
    await loginPage.login(nv.username, nv.password);
  });

  test('TC-LEAVE-023 — Apply đúng bằng số dư (2/2 ngày) → thành công, balance về 0.00', async () => {
    await applyLeavePage.expectBalance(LEAVE_TYPE, 2);
    const [from, to] = nextWorkingDays(2);
    await applyLeavePage.applyLeave(LEAVE_TYPE, formatSiteDate(from), formatSiteDate(to), LEAVE_COMMENT);
    await applyLeavePage.expectToast(MESSAGES.successSaved);

    await applyLeavePage.expectBalance(LEAVE_TYPE, 0);
  });

  test('TC-LEAVE-024 — Apply vượt số dư (3 ngày > 2.00) → "Balance not sufficient" + toast "Leave Balance Exceeded"', async () => {
    const days = nextWorkingDays(3);
    await applyLeavePage.open();
    await applyLeavePage.selectLeaveType(LEAVE_TYPE);
    await applyLeavePage.fillDates(formatSiteDate(days[0]), formatSiteDate(days[2]));
    await expect(applyLeavePage.leaveBalance).toContainText(MESSAGES.balanceNotSufficient);

    await applyLeavePage.fillComment(LEAVE_COMMENT);
    await applyLeavePage.submit();
    await applyLeavePage.expectToast(MESSAGES.balanceExceeded);

    await myLeavePage.open();
    await myLeavePage.expectNoRecords();
    await expect(myLeavePage.rowOf(nv.lastName)).toHaveCount(0);
  });
});
