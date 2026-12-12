import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { DashboardPage } from '../../pages/DashboardPage';
import { AddEmployeePage } from '../../pages/AddEmployeePage';
import { EmployeeListPage } from '../../pages/EmployeeListPage';
import { PersonalDetailsPage } from '../../pages/PersonalDetailsPage';
import { ADMIN, MESSAGES, buildEmployee } from '../../utils/test-data';

/**
 * MODULE: PIM — Quản lý nhân viên (phần chuẩn bị dữ liệu cho luồng Leave)
 * Mã case: TC-PIM-xxx (map sang TC-LEAVE-006/007/031 trong tài liệu test case Leave)
 *
 * Chỉ thao tác trên UI:
 *  - beforeEach: tự `new` các Page Object + Admin đăng nhập bằng form login
 *  - Case nào cần nhân viên có sẵn thì tự tạo trước qua form Add Employee
 */
test.describe('PIM — Employee', { tag: '@pim' }, () => {
  let loginPage: LoginPage;
  let dashboardPage: DashboardPage;
  let addEmployeePage: AddEmployeePage;
  let employeeListPage: EmployeeListPage;
  let personalDetailsPage: PersonalDetailsPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    addEmployeePage = new AddEmployeePage(page);
    employeeListPage = new EmployeeListPage(page);
    personalDetailsPage = new PersonalDetailsPage(page);

    await loginPage.login(ADMIN.username, ADMIN.password);
  });

  test('TC-PIM-001 (TC-LEAVE-006) — Tạo employee kèm Login Details qua UI → đăng nhập được bằng tài khoản mới', { tag: '@smoke' }, async ({ page }) => {
    const emp = buildEmployee('NV');

    await test.step('Admin tạo employee + tài khoản trên form Add Employee', async () => {
      await addEmployeePage.createEmployeeWithLogin(emp);
      await expect(page).toHaveURL(new RegExp(`/pim/viewPersonalDetails/empNumber/${emp.empNumber}`));
    });

    await test.step('Đăng xuất, đăng nhập bằng tài khoản vừa tạo', async () => {
      await addEmployeePage.logoutViaUI();
      await loginPage.login(emp.username, emp.password);
      // OrangeHRM có lúc chuyển về trang đang mở trước khi logout thay vì Dashboard
      // => chỉ kiểm tra: đã đăng nhập (không còn ở /auth/) và đúng tên người dùng
      await expect(page).not.toHaveURL(/\/auth\//);
      await expect(dashboardPage.userDropdownName).toContainText(emp.lastName);
    });
  });

  test('TC-PIM-002 — Bỏ trống First Name và Last Name → lỗi Required, không lưu', async ({ page }) => {
    await addEmployeePage.open();
    await addEmployeePage.save();
    await expect(addEmployeePage.allFieldErrors.filter({ hasText: MESSAGES.required })).toHaveCount(2);
    await expect(page).toHaveURL(/\/pim\/addEmployee/); // vẫn ở trang thêm mới = chưa lưu
  });

  test('TC-PIM-003 — Employee Id đã tồn tại → báo "Employee Id already exists"', async () => {
    // Chuẩn bị: tạo trước 1 nhân viên để lấy mã của người đó
    const existing = buildEmployee('NV');
    await addEmployeePage.createEmployeeWithLogin(existing);

    // Thêm nhân viên mới nhưng gõ trùng mã
    await addEmployeePage.open();
    await addEmployeePage.fillBasicInfo('Dup', '', 'Check', existing.employeeId);
    await expect(addEmployeePage.fieldError('Employee Id')).toHaveText(MESSAGES.employeeIdExists);
  });

  test('TC-PIM-004 — Confirm Password không khớp → báo "Passwords do not match"', async () => {
    const emp = buildEmployee('NV');
    await addEmployeePage.open();
    await addEmployeePage.fillBasicInfo(emp.firstName, emp.middleName, emp.lastName, emp.employeeId);
    await addEmployeePage.fillLoginDetails(emp.username, emp.password, emp.password + 'x'); // cố tình gõ sai
    await addEmployeePage.save();
    await expect(addEmployeePage.fieldError('Confirm Password')).toHaveText(MESSAGES.passwordsNotMatch);
  });

  test('TC-PIM-005 (TC-LEAVE-031) — Employee vừa tạo tìm thấy trong Employee List theo Id và theo Tên', async () => {
    const emp = buildEmployee('NV');
    await addEmployeePage.createEmployeeWithLogin(emp);

    await test.step('Search theo Employee Id', async () => {
      await employeeListPage.searchById(emp.employeeId);
      await expect(employeeListPage.recordsFound).toHaveText('(1) Record Found');
      const row = employeeListPage.rowOf(emp.employeeId);
      await expect(row).toContainText(`${emp.firstName} ${emp.middleName}`);
      await expect(row).toContainText(emp.lastName);
    });

    await test.step('Search theo Employee Name (chọn gợi ý)', async () => {
      await employeeListPage.searchByName(emp.searchName);
      await expect(employeeListPage.rowOf(emp.employeeId)).toHaveCount(1);
    });
  });

  test('TC-PIM-006 — Xóa employee trên Employee List → "Successfully Deleted", search lại không còn', async () => {
    const emp = buildEmployee('NV');
    await addEmployeePage.createEmployeeWithLogin(emp);

    await employeeListPage.searchById(emp.employeeId);
    await employeeListPage.deleteRowOf(emp.employeeId);
    await employeeListPage.expectToast(MESSAGES.successDeleted, 'Success');

    await employeeListPage.searchById(emp.employeeId);
    await expect(employeeListPage.recordsFound).toHaveText(MESSAGES.noRecordsFound);
  });

  test('TC-PIM-007 (TC-LEAVE-007) — Gán QL làm supervisor Direct của NV qua tab Report-to', async () => {
    const nv = buildEmployee('NV');
    const ql = buildEmployee('QL');
    await addEmployeePage.createEmployeeWithLogin(nv);
    await addEmployeePage.createEmployeeWithLogin(ql);

    await personalDetailsPage.openReportTo(nv.empNumber!);
    await personalDetailsPage.addSupervisor(ql, 'Direct'); // bên trong đã kiểm tra toast "Successfully Saved"
    await expect(personalDetailsPage.assignedSupervisorRow(ql)).toContainText('Direct');
  });
});
