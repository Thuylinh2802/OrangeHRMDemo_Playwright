import { Locator, Page, expect } from "@playwright/test";

export class BasePage {
    readonly page: Page
    readonly pimMenu: Locator
    readonly leaveMenu: Locator
    readonly dialog: Locator;
    readonly userDropdown: Locator
    readonly userDropdownName: Locator
    readonly mainMenuItems: Locator
    readonly toast: Locator
    readonly mainTitle: Locator

    constructor(page: Page) {
        this.page = page
        this.pimMenu = this.page.getByRole('link', {name: 'PIM'})
        this.leaveMenu = this.page.getByRole('link', {name: 'Leave'})
        this.dialog = page.getByRole('dialog');
        this.userDropdown = page.locator('.oxd-userdropdown-tab')
        this.userDropdownName = page.locator('.oxd-userdropdown-name')
        this.mainMenuItems = page.locator('.oxd-main-menu-item')
        this.toast = page.locator('.oxd-toast')
        this.mainTitle = page.locator('.orangehrm-main-title')

    }

    async click(locator: Locator): Promise<void> {
        await locator.click()
    }   

    async fill (locator: Locator, text: string): Promise<void> {
        await locator.fill(text)
    }

    async getUrl() {
        return this.page.url()
    }

    async navigate(path: string): Promise<void> {
        // domcontentloaded: demo hay treo sự kiện "load" (long-polling),
        // các bước chờ phía sau (waitForURL/locator) sẽ lo phần còn lại
        await this.page.goto(path, { waitUntil: 'domcontentloaded' });
    }

    /** Đăng xuất như người dùng thật: avatar góc phải > Logout. */
    async logoutViaUI(): Promise<void> {
        await this.userDropdown.click();
        await this.page.getByRole('menuitem', { name: 'Logout' }).click();
        await this.page.waitForURL(/\/auth\/login/, { timeout: 30_000 });
    }

    /**
     * Chọn option trong dropdown custom của OrangeHRM (không phải <select> thật).
     * Phải click thật vào option để Vue model nhận giá trị.
     * @param selectWrapper locator vùng dropdown (.oxd-select-wrapper)
     */
    async selectOxdOption(selectWrapper: Locator, optionText: string): Promise<void> {
        await selectWrapper.click();
        // exact: bắt buộc — hasText match SUBSTRING nên "Direct" khớp cả
        // "Indirect" (In-direct) -> strict mode violation resolved to 2 elements
        const option = this.page
        .getByRole('option', { name: optionText, exact: true })
        await expect(option).toBeVisible({ timeout: 10_000 })
        await option.click()
    }

    async selectAutocompleteOption(input: Locator, searchText: string): Promise<void> {
        await input.fill(searchText);

        const dropdown = this.page.getByRole('listbox');

        const option = dropdown.getByText(searchText, {
            exact: true
        });

        await expect(option).toBeVisible();
        await option.click();
    }

    async handleDialog(dialogTitle: string, buttonName: string): Promise<void> {

        await expect(this.dialog).toBeVisible();

        await expect(
            this.dialog.getByText(dialogTitle, { exact: true })
        ).toBeVisible();

        const button = this.dialog.getByRole('button', {
            name: buttonName,
            exact: true
        });

        await expect(button).toBeVisible();
        await button.click();
    }

    /**
     * Điền ô ngày kiểu gõ thật (click -> Ctrl+A -> Delete -> gõ từng ký tự).
     * ĐÃ VERIFY: dùng fill() thuần sẽ bị mask của oxd-date-input nối dính giá trị
     * cũ ("2026-03-12" + "2026-04-12" = "2026-03-122026-04-12" -> lỗi format),
     * còn gõ từng ký tự thì Vue mask xử lý đúng.
     * Gõ xong đóng popup lịch để không che các trường phía dưới.
     *
     * ĐÃ GẶP LIVE (05/12/2026): ô From Date của Leave List có sẵn giá trị mặc định
     * ("2026-01-01") thì Ctrl+A -> Delete KHÔNG xóa hết => gõ thành "2026-01-0105-12".
     * => Xóa bằng End + Backspace đến khi ô rỗng, gõ xong kiểm tra lại giá trị.
     */
    async typeDate(input: Locator, siteDate: string): Promise<void> {
        await input.click();
        await input.press('End');
        const oldLength = (await input.inputValue()).length;
        for (let i = 0; i < oldLength; i++) {
            await input.press('Backspace');
        }
        await expect(input).toHaveValue('');
        await input.pressSequentially(siteDate, { delay: 40 });
        await expect(input).toHaveValue(siteDate);
        await input.press('Tab');   // bấm lại vào ô ngày để đóng lịch
        await expect(this.page.locator('.oxd-calendar-wrapper')).toBeHidden();   // chắc chắn lịch đã đóng
    }

    /**
     * Khối của 1 trường trên form (gồm nhãn + ô nhập + lỗi), tìm theo đúng chữ của nhãn.
     * vd fieldGroup('Password') => khối có nhãn đúng bằng "Password"
     *    (exact: true nên KHÔNG nhầm sang khối "Confirm Password").
     */
    fieldGroup(label: string): Locator {
        return this.page.locator('.oxd-input-group')
            .filter({ has: this.page.getByText(label, { exact: true }) });
    }

    /** Thông báo lỗi inline (chữ đỏ) ngay dưới 1 trường. */
    fieldError(label: string): Locator {
        return this.fieldGroup(label).locator('.oxd-input-field-error-message');
    }

    /** Tất cả thông báo lỗi inline đang hiển thị trên trang. */
    get allFieldErrors(): Locator {
        return this.page.locator('.oxd-input-field-error-message');
    }

    /** Kiểm tra có toast hiện lên với nội dung `message` (vd "Successfully Saved"). */
    async expectToast(message: string): Promise<void> {
        const toast = this.toast.filter({ hasText: message });   // toast có chứa nội dung này
        await expect(toast.first()).toBeVisible({ timeout: 15_000 });
    }

}