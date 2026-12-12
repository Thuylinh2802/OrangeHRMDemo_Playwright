import { Locator, Page, expect } from "@playwright/test";
import { BasePage } from "./BasePage";

export class LoginPage extends BasePage {
    readonly userNameInput: Locator
    readonly passwordInput: Locator
    readonly loginButton: Locator
    readonly forgotPasswordLink: Locator
     readonly errorAlert: Locator

    constructor(page: Page) {
        super(page)
        this.userNameInput = this.page.getByRole('textbox', {name: 'username'})
        this.passwordInput = this.page.getByRole('textbox', {name: 'password'})
        this.loginButton = this.page.getByRole('button', {name: 'Login'})
        this.forgotPasswordLink = this.page.getByText('Forgot your password?')
        this.errorAlert = this.page.locator('.oxd-alert-content-text')

    }

    async open(): Promise<void> {
        await this.page.goto("https://opensource-demo.orangehrmlive.com/web/index.php/auth/login")
        await expect(this.loginButton).toBeVisible()
    }

    /** Điền + bấm Login, KHÔNG chờ kết quả — dùng cho cả case đúng lẫn sai. */
    async submitCredentials(username: string, password: string): Promise<void> {
        await this.fill(this.userNameInput, username)
        await this.fill(this.passwordInput, password)
        await this.click(this.loginButton)
    }

    /** Đăng nhập thành công (mở trang login -> điền -> chờ rời khỏi /auth/). */
    async login(username: string, password: string) {
        await this.open()
        await this.submitCredentials(username, password)
        // Chờ request đăng nhập hoàn tất (cookie phiên đã set) rồi mới cho bước sau goto,
        // tránh bug race: goto kế tiếp hủy request đăng nhập => bị đá về login
        await this.page.waitForURL(url => !url.pathname.includes('/auth/'), { timeout: 30_000 })
    }

    async verifyLoginFail() {
        await expect(this.page).toHaveURL(/\/auth\/login/)
    }

    async verifyLoginSuccess() {
        await expect(this.page).toHaveURL(/\/dashboard\//)
    }

    /** Lỗi "Required" ngay dưới ô Username / Password. */
    usernameError(): Locator {
        return this.fieldError('Username')
    }

    passwordError(): Locator {
        return this.fieldError('Password')
    }

}