import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ApplyLeavePage extends BasePage {
    static readonly PATH = '/web/index.php/leave/applyLeave'
    readonly leaveTypeSelect: Locator
    readonly fromDateInput: Locator
    readonly toDateInput: Locator
    readonly commentTextarea: Locator
    readonly applyButton: Locator
    /** Vùng "Leave Balance" — vd "2.00 Day(s)" hoặc "Balance not sufficient". */
    readonly leaveBalance: Locator
    readonly form: Locator

    constructor(page: Page) {
        super(page)
        this.leaveTypeSelect = this.fieldGroup('Leave Type').locator('.oxd-select-wrapper');
        this.fromDateInput = this.fieldGroup('From Date').locator('input');
        this.toDateInput = this.fieldGroup('To Date').locator('input');
        this.commentTextarea = this.page.locator('textarea')
        this.applyButton = this.page.getByRole('button', { name: 'Apply' })
        this.leaveBalance = this.fieldGroup('Leave Balance')
        this.form = this.page.locator('form')
    }

    async open(): Promise<void> {
        await this.navigate(ApplyLeavePage.PATH)
        await expect(this.applyButton).toBeVisible({ timeout: 20_000 })
    }

    async selectLeaveType(leaveType: string): Promise<void> {
        await this.selectOxdOption(this.leaveTypeSelect, leaveType)
    }

    async fillDates(fromSiteDate: string, toSiteDate?: string): Promise<void> {
        if (fromSiteDate !== '') await this.typeDate(this.fromDateInput, fromSiteDate)
        if (toSiteDate !== undefined) await this.typeDate(this.toDateInput, toSiteDate)
    }

    async fillComment(comment: string): Promise<void> {
        await this.commentTextarea.fill(comment)
    }

    async submit(): Promise<void> {
        await this.click(this.applyButton)
    }

    /**
     * NV gửi đơn xin nghỉ phép.
     * @param leaveType    loại phép ("US - Personal")
     * @param fromSiteDate ngày bắt đầu — định dạng site yyyy-dd-mm
     * @param toSiteDate   ngày kết thúc — định dạng site yyyy-dd-mm
     * @param comment      ghi chú của đơn
     */
    async applyLeave(leaveType: string, fromSiteDate: string, toSiteDate: string, comment: string): Promise<void> {
        await this.open()
        await this.selectLeaveType(leaveType);
        // Chọn loại xong, balance hiển thị > 0 nhờ entitlement Admin vừa cấp
        await this.fillDates(fromSiteDate, toSiteDate);
        await this.fillComment(comment);
        await this.submit();
    }

    /**
     * Mở form, chọn loại phép và kiểm tra balance hiển thị đúng số ngày mong đợi.
     * Dùng toContainText (tự retry) vì ngay sau khi chọn loại, ô balance còn "0.00 Day(s)"
     * trong lúc chờ API trả về => đọc innerText 1 lần dễ bị sai.
     */
    async expectBalance(leaveType: string, expectedDays: number): Promise<void> {
        await this.open()
        await this.selectLeaveType(leaveType)
        await expect(this.leaveBalance).toContainText(`${expectedDays.toFixed(2)} Day(s)`)
    } 

}
