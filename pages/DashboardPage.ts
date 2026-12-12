import { expect } from "@playwright/test";
import { BasePage } from "./BasePage";

/** Trang Dashboard sau khi đăng nhập (MỚI). */
export class DashboardPage extends BasePage {
    static readonly PATH = '/web/index.php/dashboard/index'

    async open(): Promise<void> {
        await this.navigate(DashboardPage.PATH)
    }

    async expectLoaded(): Promise<void> {
        await expect(this.page).toHaveURL(/\/dashboard\/index/)
        // await expect(this.topbarTitle).toHaveText('Dashboard')
        // await expect(this.userDropdownName).toBeVisible()
    }

    /** Tên các mục menu trái đang hiển thị (phụ thuộc quyền của user). */
    async menuItems(): Promise<string[]> {
        await expect(this.mainMenuItems.first()).toBeVisible()
        return (await this.mainMenuItems.allInnerTexts()).map(t => t.trim())
    }
}
