import { Locator, Page, expect } from "@playwright/test";
import { BasePage } from "./BasePage";

/** PIM > Employee List (MỚI): tìm kiếm + xóa employee. */
export class EmployeeListPage extends BasePage {
    static readonly PATH = '/web/index.php/pim/viewEmployeeList'
    readonly employeeIdInput: Locator
    readonly employeeNameInput: Locator
    readonly searchButton: Locator
    readonly rows: Locator
    readonly recordsFound: Locator

    constructor(page: Page) {
        super(page)
        this.employeeIdInput = this.fieldGroup('Employee Id').locator('input')
        this.employeeNameInput = this.fieldGroup('Employee Name').locator('input')
        this.searchButton = this.page.getByRole('button', { name: 'Search' })
        this.rows = this.page.locator('.oxd-table-card')
        // Dòng "(1) Record Found" / "(368) Records Found" / "No Records Found"
        this.recordsFound = this.page.locator('.orangehrm-horizontal-padding .oxd-text').first()
    }

    async open(): Promise<void> {
        await this.navigate(EmployeeListPage.PATH)
        await expect(this.searchButton).toBeVisible()
        await expect(this.recordsFound).toContainText('Record', { timeout: 20_000 })
    }

    async searchById(employeeId: string): Promise<void> {
        await this.open()
        await this.fill(this.employeeIdInput, employeeId)
        await this.click(this.searchButton)
    }

    /** Search theo tên: gõ tên rồi chọn đúng gợi ý trong autocomplete. */
    async searchByName(searchName: string): Promise<void> {
        await this.open()
        await this.selectAutocompleteOption(this.employeeNameInput, searchName)
        await this.click(this.searchButton)
    }

    rowOf(text: string): Locator {
        return this.rows.filter({ hasText: text })
    }

    /** Bấm icon thùng rác trên dòng -> dialog "Are you Sure?" -> "Yes, Delete". */
    async deleteRowOf(text: string): Promise<void> {
        const row = this.rowOf(text)
        await expect(row).toHaveCount(1, { timeout: 20_000 })
        await row.locator('button:has(i.bi-trash)').click()
        // Nút có icon thùng rác phía trước => accessible name là " Yes, Delete" (không exact được)
        await expect(this.dialog.getByText('Are you Sure?')).toBeVisible()
        await this.dialog.getByRole('button', { name: /Yes, Delete/ }).click()
    }
}
