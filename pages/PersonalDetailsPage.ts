import { Locator, Page, expect } from "@playwright/test";
import { BasePage } from "./BasePage";
import { Employee } from "../utils/test-data";


export class PersonalDetailsPage extends BasePage {
    async openReportTo(empNumber: number): Promise<void> {
        await this.navigate(
        `/web/index.php/pim/viewReportToDetails/empNumber/${empNumber}`,
        );
    }

    /** Dòng supervisor trong bảng Assigned Supervisors (bảng hiển thị First + Last, không có Middle). */
    assignedSupervisorRow(supervisor: Employee): Locator {
        return this.page.locator('.oxd-table-row', { hasText: supervisor.lastName }).first()
    }

    async addSupervisor(supervisor: Employee, method: 'Direct' | 'Indirect' = 'Direct') {
        const addButton = this.page.getByRole('button', { name: 'Add' }).first();
        await this.click(addButton)

        const nameInput = this.page.getByPlaceholder('Type for hints...')
        await this.selectAutocompleteOption(nameInput, supervisor.searchName)

        const methodSelect = this.page.locator('.oxd-select-wrapper');
        await this.selectOxdOption(methodSelect, method)

        const saveButton = this.page.getByRole('button', { name: 'Save' });
        await this.click(saveButton)
        // Toast chỉ hiện vài giây => kiểm tra ngay sau khi Save
        await this.expectToast('Successfully Saved', 'Success')

        // Chốt: bảng Assigned Supervisors phải hiển thị tên quản lý vừa gán.
        await expect(this.assignedSupervisorRow(supervisor)).toBeVisible();
    }
}