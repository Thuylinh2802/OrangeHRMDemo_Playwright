import { Locator, Page, expect } from "@playwright/test";
import { BasePage } from "./BasePage";
import { addDays, formatSiteDate } from "../utils/date-utils";

export class LeaveListPage extends BasePage {
    static readonly PATH = '/web/index.php/leave/viewLeaveList';
    readonly searchButton = this.page.getByRole('button', { name: 'Search' });
    readonly statusFilter = this.fieldGroup('Show Leave with Status');
    readonly rows = this.page.locator('.oxd-table-card');

    async open(): Promise<void> {
        await this.navigate('/web/index.php/leave/viewLeaveList');
    }
    
    /**
     * Mở trang VÀ chờ trang khởi tạo xong bộ lọc + bảng.
     * ĐÃ GẶP LIVE (05/12/2026): khi demo có Leave Period, ô From/To Date được điền mặc định
     * ("2026-01-01") MUỘN — nếu gõ ngày ngay thì 2 chuỗi trộn thành "2026-01-0112".
     * Thứ tự API khi mở trang (đã đo): leave-requests -> workweek -> leave-periods -> điền ngày mặc định.
     * => Chờ cả response "leave-periods" (200 hoặc 500 khi demo mất cấu hình đều được).
     */
    async openAndWaitForList(): Promise<void> {
        const isApi = (part: string) => (r: { url(): string; request(): { method(): string } }) =>
            r.url().includes(`/api/v2/${part}`) && r.request().method() === 'GET';
        await Promise.all([
            this.page.waitForResponse(isApi('leave/employees/leave-requests'), { timeout: 30_000 }),
            this.page.waitForResponse(isApi('leave/leave-periods'), { timeout: 30_000 }),
            this.navigate(LeaveListPage.PATH),
        ]);
    }

    rowOf(employeeKey: string): Locator {
        return this.rows.filter({ hasText: employeeKey });
    }

    /**
     * Thêm trạng thái vào bộ lọc "Show Leave with Status" (dạng multi-select chip).
     * @param statuses vd ['Scheduled', 'Rejected']
     * @param range    khoảng ngày lọc (định dạng site yyyy-dd-mm)
     */
    async filterByStatus(statuses: string[], range?: { from: string; to: string }): Promise<void> {
        if (range) await this.fillDateRange(range.from, range.to);
        for (const s of statuses) {
            // Multi-select: ô chọn hiển thị "-- Select --", các giá trị đã chọn hiện dạng chip bên dưới
            await this.statusFilter.getByText('-- Select --').click();
            await this.page.getByRole('option', { name: s, exact: true }).click();
        }
        await this.search();
    }

    /** Bấm Search và chờ đúng response API danh sách đơn của lần bấm đó. */
    async search(): Promise<void> {
        await Promise.all([
            this.page.waitForResponse(r =>
                r.url().includes('/api/v2/leave/employees/leave-requests') && r.request().method() === 'GET'),
            this.searchButton.click(),
        ]);
    }

    /**
     * Điền khoảng ngày của bộ lọc (định dạng site yyyy-dd-mm).
     * ĐÃ GẶP LIVE: khi demo mất cấu hình Leave Period, From/To Date mặc định để TRỐNG
     * => lúc thì bảng ra dữ liệu, lúc "No Records Found", bấm Search bị chặn "Required".
     * => Luôn điền khoảng ngày rõ ràng trước khi Search cho kết quả ổn định.
     */
    async fillDateRange(fromSiteDate: string, toSiteDate: string): Promise<void> {
        // Phòng hờ trang vẫn ghi đè giá trị mặc định giữa chừng: gõ lại tới khi đúng (tối đa 20s)
        await expect(async () => {
            await this.typeDate(this.fieldGroup('From Date').locator('input'), fromSiteDate);
            await this.typeDate(this.fieldGroup('To Date').locator('input'), toSiteDate);
        }).toPass({ timeout: 20_000 });
    }

    /** Khoảng ngày mặc định: hôm nay -> +90 ngày (ngày nghỉ trong test luôn ở tương lai gần). */
    async fillDefaultDateRange(): Promise<void> {
        const today = new Date();
        await this.fillDateRange(formatSiteDate(today), formatSiteDate(addDays(today, 90)));
    }

    /** Mở Leave List (bộ lọc mặc định Pending Approval), bấm Search, chờ thấy đúng 1 dòng của NV. */
    async findPendingRowOf(employeeKey: string): Promise<Locator> {
        await this.openAndWaitForList();
        const row = this.rowOf(employeeKey);
        // Bộ lọc mặc định đã là Pending Approval; điền khoảng ngày + bấm Search để chắc chắn tải lại
        await expect(this.searchButton).toBeVisible({ timeout: 20_000 });
        await this.fillDefaultDateRange();
        // ĐÃ GẶP khi chạy song song tải nặng: đơn vừa tạo đôi khi chưa xuất hiện ở lần Search đầu
        // => Search lại (tối đa ~45s) thay vì fail ngay
        await expect(async () => {
            await this.search();
            await expect(row).toHaveCount(1, { timeout: 5_000 });
        }).toPass({ timeout: 45_000, intervals: [2_000, 3_000, 5_000] });
        await expect(row).toContainText('Pending Approval');
        return row;
    }

    /**
     * Quản lý DUYỆT đơn nghỉ của 1 nhân viên cụ thể.
     * @param employeeKey chuỗi lọc dòng đơn (lastName có timestamp của NV)
     */
    async approveRequestOf(employeeKey: string): Promise<void> {
        const row = await this.findPendingRowOf(employeeKey);
        await row.getByRole('button', { name: 'Approve' }).click();
    }

    /** Quản lý TỪ CHỐI đơn nghỉ của 1 nhân viên cụ thể. */
    async rejectRequestOf(employeeKey: string): Promise<void> {
        const row = await this.findPendingRowOf(employeeKey);
        await row.getByRole('button', { name: 'Reject' }).click();
    }

    async actionButtonsOf(employeeKey: string): Promise<string[]> {
        const row = this.rowOf(employeeKey);
        await expect(row).toHaveCount(1, { timeout: 20_000 });
        return (await row.getByRole('button').allInnerTexts()).map(t => t.trim()).filter(Boolean);
    }

}