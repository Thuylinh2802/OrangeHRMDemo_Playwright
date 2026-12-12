import { Locator, Page, expect } from "@playwright/test";
import { BasePage } from "./BasePage";
import { Employee } from "../utils/test-data";

export class AddEmployeePage extends BasePage {
    readonly firstNameInput: Locator
    readonly middleNameInput: Locator
    readonly lastNameInput: Locator
    readonly employeeIdInput: Locator
    readonly createLoginDetailsSwitch: Locator
    readonly userNameInput: Locator
    readonly passwordInput: Locator
    readonly confirmPasswordInput: Locator
    readonly saveButton: Locator

    constructor(page: Page) {
        super(page)
        this.firstNameInput = this.page.getByRole('textbox', {name: 'First Name'})
        this.middleNameInput = this.page.getByRole('textbox', {name: 'Middle Name'})
        this.lastNameInput = this.page.getByRole('textbox', {name: 'Last Name'})
        this.employeeIdInput = this.page
        .locator('.oxd-input-group', { hasText: /^Employee Id/ })
        .locator('input');
        this.createLoginDetailsSwitch = this.page.locator('.oxd-switch-wrapper label')
        this.userNameInput = this.page
        .locator('.oxd-input-group', { hasText: /^Username/ })
        .locator('input')
        this.passwordInput = this.page
        .locator('.oxd-input-group', { hasText: /^Password/ })
        .locator('input')
        this.confirmPasswordInput = this.page
        .locator('.oxd-input-group', { hasText: /^Confirm\s*Password/ })
        .locator('input');
        this.saveButton = this.page.getByRole('button', {name: 'Save'})
            
    }

    async open(): Promise<void> {
        await this.page.goto("https://opensource-demo.orangehrmlive.com/web/index.php/pim/addEmployee")
        await expect(this.firstNameInput).toBeVisible()
    }

    /** Điền họ tên + mã nhân viên. */
    async fillBasicInfo(firstName: string, middleName: string, lastName: string, employeeId: string): Promise<void> {
        await this.fill(this.firstNameInput, firstName)
        await this.fill(this.middleNameInput, middleName)
        await this.fill(this.lastNameInput, lastName)
        await this.fill(this.employeeIdInput, employeeId)
    }

    /** Bật "Create Login Details" rồi điền tài khoản đăng nhập. */
    async fillLoginDetails(username: string, password: string, confirmPassword: string): Promise<void> {
        // Bật switch để lộ ra các trường Username/Password
        await this.click(this.createLoginDetailsSwitch)
        await this.fill(this.userNameInput, username)
        await this.fill(this.passwordInput, password)
        await this.fill(this.confirmPasswordInput, confirmPassword)
    }

    async save(): Promise<void> {
        await this.click(this.saveButton)
    }

    /**
     * Tạo employee mới kèm tài khoản đăng nhập (role ESS mặc định),
     * trả về empNumber — mã nội bộ dùng để mở Personal Details / Report-to.
     */
    async createEmployeeWithLogin(emp: Employee) : Promise<number> {
        await this.open()
        await this.fillBasicInfo(emp.firstName, emp.middleName, emp.lastName, emp.employeeId)
        await this.fillLoginDetails(emp.username, emp.password, emp.password)
        await this.save()
        // Sau khi lưu, OrangeHRM redirect sang Personal Details của employee mới
        await this.page.waitForURL(/viewPersonalDetails\/empNumber\/\d+/, { timeout: 30_000 });
        const match = this.page.url().match(/empNumber\/(\d+)/)!;
        emp.empNumber = Number(match[1]);   
        return emp.empNumber;
    }
}