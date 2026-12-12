import { Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Trang Leave > My Leave (ESS — NV xem các đơn của chính mình).
 * ĐÃ VERIFY LIVE: trạng thái đơn hiển thị trong bảng
 *  - mới gửi:  "Pending Approval (2.00)"  — nút hành động duy nhất: "Cancel"
 *  - đã duyệt: "Scheduled (2.00)"
 *  - bị từ chối: "Rejected (2.00)"         — không còn nút hành động
 *
 * THAY ĐỔI so với project gốc: thêm rowOf(), cancelRequestOf(), actionButtonsOf().
 */
export class MyLeavePage extends BasePage {
  static readonly PATH = '/web/index.php/leave/viewMyLeaveList';

  /**
   * Không có đơn nào. ĐÃ VERIFY LIVE: bảng rỗng thì demo hiện toast Info "No Records Found"
   * (không có dòng "(n) Records Found").
   */
  async expectNoRecords(): Promise<void> {
    await expect(this.page.getByText('No Records Found').first()).toBeVisible({ timeout: 20_000 });
  }

  async open(): Promise<void> {
    await this.navigate(MyLeavePage.PATH);
  }

  /** Dòng đơn trong bảng — lọc theo chuỗi độc nhất (lastName có hậu tố) và tùy chọn thêm text (vd ngày). */
  rowOf(employeeKey: string, extraText?: string): Locator {
    let row = this.page.locator('.oxd-table-card').filter({ hasText: employeeKey });
    if (extraText) row = row.filter({ hasText: extraText });
    return row;
  }

  /**
   * Kiểm tra đơn của nhân viên đang đăng nhập có đúng trạng thái mong đợi.
   * @param employeeKey chuỗi lọc dòng đơn (dùng lastName có timestamp cho độc nhất)
   * @param status     vd: "Pending Approval" / "Scheduled"
   */
  async expectStatusOf(employeeKey: string, status: string, extraText?: string): Promise<void> {
    const row = this.rowOf(employeeKey, extraText);
    await expect(row).toHaveCount(1, { timeout: 20_000 });
    await expect(row).toContainText(status);
  }

  /** Text các nút hành động trên dòng (bỏ nút icon không có chữ). */
  async actionButtonsOf(employeeKey: string, extraText?: string): Promise<string[]> {
    const row = this.rowOf(employeeKey, extraText);
    await expect(row).toHaveCount(1, { timeout: 20_000 });
    return (await row.getByRole('button').allInnerTexts()).map(t => t.trim()).filter(Boolean);
  }

  /** NV tự hủy đơn của mình (nút "Cancel" trên dòng). */
  async cancelRequestOf(employeeKey: string, extraText?: string): Promise<void> {
    const row = this.rowOf(employeeKey, extraText);
    await expect(row).toHaveCount(1, { timeout: 20_000 });
    await row.getByRole('button', { name: 'Cancel' }).click();
  }
}
