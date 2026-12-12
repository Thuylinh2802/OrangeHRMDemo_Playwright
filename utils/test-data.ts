/** Tài khoản Admin của demo — dùng để tạo dữ liệu + dọn dẹp. */
export const ADMIN = { username: 'Admin', password: 'admin123' };

/**
 * Mật khẩu tạo cho NV/QL — thỏa chính sách mật khẩu của OrangeHRM
 * (tối thiểu 1 chữ hoa, 1 chữ thường, 1 số, 1 ký tự đặc biệt).
 */
export const EMPLOYEE_PASSWORD = '123456aA@';

/**
 * Loại nghỉ phép dùng trong script. Demo có sẵn "US - Personal".
 * Nếu ai đó xóa loại này trên demo (dữ liệu dùng chung hay bị reset),
 * mở Leave > Configure > Leave Types và đổi hằng số này sang loại khác.
 */
export const LEAVE_TYPE = 'US - Personal';

/** Số ngày nghỉ được cấp cho NV. */
export const ENTITLEMENT_DAYS = '10';

/** Ghi chú của đơn xin nghỉ phép. */
export const LEAVE_COMMENT = 'Xin nghi phep - POM automation test';

/** Các thông báo của hệ thống — ĐÃ VERIFY LIVE, gom 1 chỗ để dễ sửa khi demo đổi text. */
export const MESSAGES = {
  required: 'Required',
  invalidCredentials: 'Invalid credentials',
  successSaved: 'Successfully Saved',
  successUpdated: 'Successfully Updated',
  successDeleted: 'Successfully Deleted',
  noRecordsFound: 'No Records Found',
  employeeIdExists: 'Employee Id already exists',
  passwordsNotMatch: 'Passwords do not match',
  toDateBeforeFromDate: 'To date should be after from date',
  invalidDateFormat: 'Should be a valid date in yyyy-dd-mm format',
  noWorkingDays: 'Failed to Submit: No Working Days Selected',
  balanceNotSufficient: 'Balance not sufficient',
  balanceExceeded: 'Leave Balance Exceeded',
  credentialRequired: 'Credential Required',
} as const;

/** Trạng thái đơn nghỉ phép hiển thị trên bảng (kèm số ngày trong ngoặc, vd "Scheduled (2.00)"). */
export const LEAVE_STATUS = {
  pending: 'Pending Approval',
  scheduled: 'Scheduled',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
} as const;

export interface Employee {
  firstName: string;
  /** Điền Middle Name để tên hiển thị không bị 2 dấu cách liền nhau. */
  middleName: string;
  /** Họ — có timestamp giúp tên độc nhất khi search trên demo dùng chung. */
  lastName: string;
  /** Mã nhân viên (Employee Id) — độc nhất theo timestamp. */
  employeeId: string;
  username: string;
  password: string;
  /** Chuỗi gõ vào ô autocomplete (First + Middle + Last). */
  searchName: string;
  /** Mã nội bộ OrangeHRM — lấy từ URL sau khi tạo xong. */
  empNumber?: number;
}

/** Tên hiển thị trên bảng Leave List / My Leave: First + Middle + Last. */
export function fullName(emp: Employee): string {
  return `${emp.firstName} ${emp.middleName} ${emp.lastName}`;
}

let counter = 0;

/**
 * Hậu tố độc nhất: 6 số cuối timestamp + 2 số ngẫu nhiên + bộ đếm.
 * Đủ để nhiều worker / nhiều người cùng chạy trên demo không trùng nhau.
 */
export function uniqueSuffix(): string {
  counter = (counter + 1) % 10;
  const rnd = Math.floor(Math.random() * 100).toString().padStart(2, '0');
  return `${Date.now().toString().slice(-6)}${rnd}${counter}`;
}

/**
 * Nhãn đặt tên cho dữ liệu test (KHÔNG phải quyền hệ thống — cả 2 đều là tài khoản ESS):
 *  - NV: nhân viên thường (người xin nghỉ; cũng dùng cho test PIM, phân quyền, "người ngoài")
 *  - QL: nhân viên được gán làm supervisor của NV => người duyệt đơn
 * Admin là tài khoản có sẵn của demo (ADMIN), không cần sinh.
 */
export type EmployeeRole = 'NV' | 'QL';

const ROLE_INFO: Record<EmployeeRole, { firstName: string; middleName: string; idPrefix: string }> = {
  NV: { firstName: 'An', middleName: 'NhanVien', idPrefix: '7' },
  QL: { firstName: 'Ba', middleName: 'QuanLy', idPrefix: '6' },
};

/** Sinh 1 employee mới (chưa tạo trên hệ thống) với dữ liệu độc nhất. */
export function buildEmployee(role: EmployeeRole = 'NV'): Employee {
  const sfx = uniqueSuffix();
  const info = ROLE_INFO[role];
  const lastName = `${role}Pom${sfx}`;
  return {
    firstName: info.firstName,
    middleName: info.middleName,
    lastName,
    // Employee Id giới hạn 10 ký tự
    employeeId: `${info.idPrefix}${sfx}`.slice(0, 10),
    username: `pom${role.toLowerCase()}${sfx}`,
    password: EMPLOYEE_PASSWORD,
    searchName: `${info.firstName} ${info.middleName} ${lastName}`,
  };
}






