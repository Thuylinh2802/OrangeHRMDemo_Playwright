import { Locator, Page } from "@playwright/test"
import { BasePage } from "./BasePage"
import { Employee } from "../utils/test-data"

export class AddLeaveEntitlementPage extends BasePage {
    readonly nameInput: Locator
    readonly leaveTypeSelect: Locator
    readonly entitlementInput: Locator
    readonly saveButton: Locator

    constructor(page: Page) {
        super(page)
        this.nameInput = this.page.getByPlaceholder('Type for hints...')
        this.leaveTypeSelect = this.page
        .locator('.oxd-input-group', { hasText: /^Leave Type/ })
        .locator('.oxd-select-wrapper');
        this.entitlementInput = this.page
        .locator('.oxd-input-group', { hasText: /^Entitlement/ })
        .locator('input');
        this.saveButton = this.page.getByRole('button', {name: 'Save'})
    }

    /**
   * Cấp ngày nghỉ cho 1 employee.
   * @param employeeName tên đầy đủ của NV (chuỗi search autocomplete)
   * @param leaveType    loại phép (mặc định LEAVE_TYPE = "US - Personal")
   * @param days         số ngày (mặc định "10")
   */
  async addEntitlement(emp: Employee, leaveType: string, days: string | number): Promise<void> {
    await this.page.goto("https://opensource-demo.orangehrmlive.com/web/index.php/leave/addLeaveEntitlement")
    await this.selectAutocompleteOption(this.nameInput, emp.searchName);
    await this.selectOxdOption(this.leaveTypeSelect, leaveType);
    await this.entitlementInput.fill(String(days));
    await this.saveButton.click();
    // Dialog xác nhận xuất hiện — bấm Confirm mới lưu thật
    await this.handleDialog("Updating Entitlement", 'Confirm')
    // ĐÃ GẶP (06/12/2026): bấm Confirm xong mà đăng xuất ngay thì lệnh lưu bị hủy giữa chừng
    // => NV không có phép ("No Leave Types with Leave Balance").
    // Lưu xong hệ thống mới chuyển sang trang danh sách entitlement => chờ trang đó.
    await this.page.waitForURL(/\/leave\/viewLeaveEntitlements/, { timeout: 30_000 })
  }
}   