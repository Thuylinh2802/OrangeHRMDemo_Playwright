# Test cases: Apply Leave + Manager Approval (OrangeHRM)

- **Nguồn:** Luồng nghỉ phép trên OrangeHRM OS 5.9 demo: NV (ESS) xin nghỉ → QL (ESS, supervisor Direct) duyệt — Admin chỉ tạo dữ liệu, không duyệt. Hiện automation mới có 1 TC happy-path end-to-end (tạo dữ liệu → NV apply → QL approve → verify), cần trọn bộ case như dự án thực tế.
- **Ngày:** 2026-12-02
- **Phạm vi:** Leave > Apply (ESS), Leave > My Leave, Leave > Leave List (duyệt), PIM setup (tạo employee / Report-to / entitlement), phân quyền ESS.
- **Giả định:**
  1. **Bộ dữ liệu chuẩn (data builder):** mỗi lần chạy tạo 2 employee ESS — NV (người xin) và QL (người duyệt), lastName kèm timestamp để độc lập; QL được gán làm supervisor **Direct** của NV qua Report-to; NV được cấp entitlement **"US - Personal" 10.00 ngày** cho Leave Period hiện tại. Các case dưới đây viết precondition theo bộ chuẩn này (trạng thái sẵn có, do script setup tạo — không case nào phụ thuộc kết quả case khác).
  2. **Cấu hình demo:** date format `yyyy-dd-mm`, tuần làm việc T2–T6, Leave Period hiện tại đang mở, tài khoản quản trị dùng chung `Admin/admin123`.
  3. Các Expected Result có chú **(cần xác nhận live)** là hành vi chưa verify trực tiếp trên demo — chạy manual 1 lần để chốt expected chính xác trước khi đưa vào automation.
  4. Demo không gửi email thông báo — không thiết kế case cho email notification.
- **Tổng số:** 33 test case

## 1. UI

### 1.1. Hiển thị form Apply Leave và các điều khiển

#### TC-LEAVE-001: Form Apply Leave hiển thị đầy đủ các trường theo đúng thiết kế

- **Module:** Leave > Apply
- **Test Type:** UI/UX
- **Priority:** Medium
- **Preconditions:** Tài khoản NV (bộ chuẩn) hoạt động, đã đăng xuất
- **Test Data:** Tài khoản NV của bộ chuẩn
- **Test Steps:**
  1. Đăng nhập bằng tài khoản NV
  2. Vào menu **Leave > Apply**
  3. Quan sát form Apply
- **Expected Result:** Form hiển thị đủ: trường **Leave Type** (dropdown mặc định "-- Select --"), **From Date** và **To Date** (placeholder `yyyy-dd-mm`), **Partial Days**, **Duration**, ô **Comment** (textarea), nút **Apply**; nhãn các trường đúng chính tả, căn lề chuẩn
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-002: Chọn Leave Type xong hiển thị balance của loại phép đó

- **Module:** Leave > Apply
- **Test Type:** UI/UX
- **Priority:** High
- **Preconditions:** NV của bộ chuẩn đã đăng nhập, có entitlement "US - Personal" 10.00
- **Test Data:** Leave Type "US - Personal"
- **Test Steps:**
  1. Vào **Leave > Apply**
  2. Mở dropdown **Leave Type**, chọn **US - Personal**
- **Expected Result:** Ngay dưới/ cạnh trường Leave Type hiển thị thông tin balance của loại phép, ví dụ dạng "US - Personal (10.00)" kèm số ngày còn lại; chưa chọn loại nào thì không hiển thị balance (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-003: Date picker chọn ngày và gán đúng giá trị vào From/To Date

- **Module:** Leave > Apply
- **Test Type:** UI/UX
- **Priority:** Medium
- **Preconditions:** NV của bộ chuẩn đã đăng nhập
- **Test Data:** Ngày thứ 5 kế tiếp, vd 2026-12-03
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type "US - Personal"
  2. Click ô **From Date** → popup calendar mở
  3. Chọn ngày 2026-12-03 trên calendar
  4. Click ô **To Date** → chọn ngày 2026-12-04
- **Expected Result:** Popup calendar mở/đóng đúng; From Date nhận giá trị "2026-12-03", To Date nhận "2026-12-04" đúng định dạng cấu hình `yyyy-dd-mm`; giá trị gõ tay bị mask format đúng (đã verify live cơ chế mask)
- **Actual Result:**
- **Status:** Not Run

### 1.2. Thông báo và phản hồi trên màn hình

#### TC-LEAVE-004: Toast thành công hiển thị sau khi Apply và tự ẩn

- **Module:** Leave > Apply
- **Test Type:** UI/UX
- **Priority:** Medium
- **Preconditions:** NV của bộ chuẩn đã đăng nhập, có entitlement ≥ 1 ngày
- **Test Data:** Leave Type "US - Personal", From = To = 2026-12-03 (thứ 5)
- **Test Steps:**
  1. Vào **Leave > Apply**, điền form hợp lệ như Test Data
  2. Click **Apply**
- **Expected Result:** Toast màu xanh hiển thị nội dung "Successfully Saved" ở góc trên phải, tự ẩn sau vài giây (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-005: Thông báo lỗi inline đỏ hiển thị dưới từng trường bỏ trống

- **Module:** Leave > Apply
- **Test Type:** UI/UX
- **Priority:** Medium
- **Preconditions:** NV của bộ chuẩn đã đăng nhập
- **Test Data:** Form để trống toàn bộ
- **Test Steps:**
  1. Vào **Leave > Apply**
  2. Bỏ trống Leave Type và From Date
  3. Click **Apply**
- **Expected Result:** Chữ đỏ "Required" hiển thị ngay dưới trường Leave Type và From Date; viền trường chuyển đỏ; KHÔNG có toast thành công, KHÔNG tạo đơn (đã verify live)
- **Actual Result:**
- **Status:** Not Run

## 2. Chức năng

### 2.1. Chuẩn bị dữ liệu (PIM + Leave setup)

#### TC-LEAVE-006: Admin tạo employee kèm Login Details thành công và dùng tài khoản đó đăng nhập được

- **Module:** PIM > Add Employee
- **Test Type:** Positive
- **Priority:** Critical
- **Preconditions:** Admin của demo đăng nhập
- **Test Data:** First/Middle/Last name kèm timestamp (vd "An NhanVien NVPom123456"), Employee Id "7123456", Username "pomnv123456", Password "P@ssw0rd123"
- **Test Steps:**
  1. Vào **PIM > Add Employee**
  2. Điền First/Middle/Last Name, Employee Id
  3. Bật switch **Create Login Details**
  4. Điền Username, Password, Confirm Password
  5. Click **Save**
  6. Đăng xuất, đăng nhập lại bằng Username/Password vừa tạo
- **Expected Result:** Sau Save redirect sang trang Personal Details của employee mới (URL dạng `/pim/viewPersonalDetails/empNumber/{id}`); bước 6 đăng nhập thành công vào dashboard (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-007: Gán QL làm supervisor Direct của NV qua Report-to

- **Module:** PIM > Personal Details > Report-to
- **Test Type:** Positive
- **Priority:** High
- **Preconditions:** Admin đăng nhập; tồn tại 2 employee NV và QL của bộ chuẩn, chưa có quan hệ supervisor
- **Test Data:** Tên đầy đủ QL (First + Middle + Last), Reporting Method "Direct"
- **Test Steps:**
  1. Vào Personal Details của NV > tab **Report-to**
  2. Click **Add** ở section Assigned Supervisors
  3. Gõ tên QL vào ô "Type for hints..." → click gợi ý tên đầy đủ QL trong dropdown
  4. Chọn Reporting Method **Direct**
  5. Click **Save**
- **Expected Result:** Toast "Successfully Saved"; bảng Assigned Supervisors hiển thị dòng tên QL (First + Last, không có Middle) với method Direct (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-008: Cấp entitlement 10 ngày "US - Personal" cho NV qua dialog confirm

- **Module:** Leave > Entitlements > Add Entitlement
- **Test Type:** Positive
- **Priority:** High
- **Preconditions:** Admin đăng nhập; NV của bộ chuẩn tồn tại
- **Test Data:** NV (tên đầy đủ), Leave Type "US - Personal", Entitlement "10.00"
- **Test Steps:**
  1. Vào **Leave > Entitlements > Add Entitlements**
  2. Gõ tên NV vào "Type for hints..." → chọn gợi ý
  3. Chọn Leave Type **US - Personal**
  4. Điền Entitlement **10.00**
  5. Click **Save**
  6. Xác nhận trong dialog **"Updating Entitlement"** → click **Confirm**
- **Expected Result:** Dialog hiển thị nội dung cập nhật (0.00 → 10.00); sau Confirm toast thành công; mở lại Entitlements thấy dòng của NV với 10.00 ngày (đã verify live)
- **Actual Result:**
- **Status:** Not Run

### 2.2. NV apply leave — luồng chính

#### TC-LEAVE-009: NV apply 1 ngày nghỉ hợp lệ → đơn vào trạng thái Pending Approval

- **Module:** Leave > Apply
- **Test Type:** Positive
- **Priority:** Critical
- **Preconditions:** Bộ chuẩn đã sẵn có (NV + QL supervisor Direct + entitlement 10.00); NV đăng nhập
- **Test Data:** Leave Type "US - Personal", From = To = 2026-12-03 (thứ 5), comment "Xin nghi phep 1 ngay"
- **Test Steps:**
  1. Vào **Leave > Apply**
  2. Chọn Leave Type "US - Personal"
  3. Điền From Date = To Date = 2026-12-03
  4. Điền comment, click **Apply** (toast "Successfully Saved")
  5. Vào **Leave > My Leave**, xem dòng mới nhất
- **Expected Result:** My Leave hiển thị dòng đơn: type "US - Personal", ngày 2026-12-03, trạng thái **"Pending Approval"**, comment đúng như đã điền (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-010: NV apply range 2 ngày làm việc liên tiếp (thứ 5 → thứ 6) → Pending Approval

- **Module:** Leave > Apply
- **Test Type:** Positive
- **Priority:** Critical
- **Preconditions:** Bộ chuẩn sẵn có; NV đăng nhập
- **Test Data:** From = 2026-12-03 (thứ 5), To = 2026-12-04 (thứ 6), comment "Xin nghi phep - POM automation test"
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type "US - Personal"
  2. Điền From 2026-12-03, To 2026-12-04 (gõ từng ký tự theo mask)
  3. Điền comment, click **Apply**
  4. Vào **My Leave** xem dòng mới
- **Expected Result:** Toast "Successfully Saved"; My Leave hiển thị đơn 2026-12-03 → 2026-12-04 trạng thái "Pending Approval" (đã verify live — đây là lõi TC01 automation hiện tại)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-011: Đơn của NV hiển thị đúng trong Leave List của QL với đầy đủ thông tin

- **Module:** Leave > Leave List
- **Test Type:** Data Integrity
- **Priority:** Critical
- **Preconditions:** Bộ chuẩn sẵn có; tồn tại đơn Pending Approval của NV (trạng thái sẵn có); QL đăng nhập
- **Test Data:** Tên NV để search
- **Test Steps:**
  1. QL vào **Leave > Leave List**
  2. Search theo tên NV (nếu list dài), click **Search**
  3. Quan sát row của NV
- **Expected Result:** Row hiển thị đúng: tên NV, Leave Type "US - Personal", 2026-12-03 → 2026-12-04, Status "Pending Approval", số giờ/ngày yêu cầu, và có các nút hành động duyệt trên row (đã verify live có nút Approve)
- **Actual Result:**
- **Status:** Not Run

### 2.3. Validation form Apply

#### TC-LEAVE-012: Bỏ trống Leave Type → từ chối submit với lỗi Required

- **Module:** Leave > Apply
- **Test Type:** Validation
- **Priority:** High
- **Preconditions:** NV của bộ chuẩn đăng nhập
- **Test Data:** Leave Type bỏ trống, các trường khác hợp lệ
- **Test Steps:**
  1. Vào **Leave > Apply**
  2. Điền From/To Date 2026-12-03 → 2026-12-04, comment hợp lệ
  3. Bỏ nguyên dropdown Leave Type, click **Apply**
- **Expected Result:** Lỗi "Required" đỏ dưới trường Leave Type; KHÔNG tạo đơn, không có toast thành công (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-013: Bỏ trống From Date → từ chối submit với lỗi Required

- **Module:** Leave > Apply
- **Test Type:** Validation
- **Priority:** High
- **Preconditions:** NV của bộ chuẩn đăng nhập
- **Test Data:** From Date bỏ trống, Leave Type và To Date hợp lệ
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type "US - Personal"
  2. Để From Date trống, điền To Date 2026-12-04
  3. Click **Apply**
- **Expected Result:** Lỗi "Required" đỏ dưới From Date; KHÔNG tạo đơn (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-014: To Date sớm hơn From Date → hệ thống từ chối

- **Module:** Leave > Apply
- **Test Type:** Validation
- **Priority:** High
- **Preconditions:** NV của bộ chuẩn đăng nhập
- **Test Data:** From = 2026-12-04, To = 2026-12-03 (ngược dòng thời gian)
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type
  2. Điền From 2026-12-04, To 2026-12-03
  3. Click **Apply**
- **Expected Result:** Hệ thống không tạo đơn; hiển thị lỗi tại ô ngày (nội dung thông báo cụ thể **cần xác nhận live** — dự kiến dạng "To Date should be after From Date")
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-015: Gõ ngày sai định dạng cấu hình → mask/format chặn không submit

- **Module:** Leave > Apply
- **Test Type:** Validation
- **Priority:** Medium
- **Preconditions:** NV của bộ chuẩn đăng nhập
- **Test Data:** Chuỗi gõ sai thứ tự, vd "03-12-2026" (ngày-tháng-năm) thay vì `yyyy-dd-mm`
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type
  2. Click From Date, Ctrl+A, xóa, gõ "03-12-2026"
  3. Click **Apply**
- **Expected Result:** Mask của ô date ép giá trị về đúng format `yyyy-dd-mm`; giá trị sai format không được chấp nhận — ô báo lỗi hoặc giá trị bị mask chuẩn hóa, KHÔNG submit ngày sai (cơ chế mask đã verify live; thông báo lỗi cụ thể **cần xác nhận live**)
- **Actual Result:**
- **Status:** Not Run

### 2.4. Nghiệp vụ ngày làm việc

#### TC-LEAVE-016: Apply nghỉ đúng ngày cuối tuần → bị từ chối "No Working Days Selected"

- **Module:** Leave > Apply
- **Test Type:** Business Logic
- **Priority:** High
- **Preconditions:** NV của bộ chuẩn đăng nhập, tuần làm việc T2–T6
- **Test Data:** From = To = 2026-12-05 (thứ 7)
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type "US - Personal"
  2. Điền From = To = 2026-12-05
  3. Click **Apply**
- **Expected Result:** Toast đỏ "Failed to Submit: No Working Days Selected"; KHÔNG tạo đơn trong My Leave (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-017: Range nghỉ trải qua cuối tuần → số ngày chỉ tính ngày làm việc

- **Module:** Leave > Apply
- **Test Type:** Business Logic
- **Priority:** Medium
- **Preconditions:** NV của bộ chuẩn đăng nhập, tuần làm việc T2–T6
- **Test Data:** From = 2026-12-03 (thứ 5) → To = 2026-12-07 (thứ 2), trải qua T7 05 + CN 06
- **Test Steps:**
  1. Apply đơn range như Test Data
  2. Mở **My Leave** xem duration/ số ngày của đơn
- **Expected Result:** Đơn tạo thành công; số ngày tính toán **không bao gồm** thứ 7 và chủ nhật (3 ngày làm việc: 03, 04, 07) — cách hiển thị duration cụ thể **cần xác nhận live**
- **Actual Result:**
- **Status:** Not Run

### 2.5. Duyệt đơn — chuyển trạng thái

#### TC-LEAVE-018: QL Approve đơn Pending → trạng thái chuyển Scheduled và NV thấy được

- **Module:** Leave > Leave List
- **Test Type:** Business Logic
- **Priority:** Critical
- **Preconditions:** Bộ chuẩn sẵn có; đơn Pending Approval của NV đang tồn tại; QL đăng nhập
- **Test Data:** Tên NV để search
- **Test Steps:**
  1. QL vào **Leave > Leave List**, search tên NV
  2. Click nút **Approve** trên row của NV
  3. QL đăng xuất; NV đăng nhập, vào **My Leave**
- **Expected Result:** Toast "Successfully Updated" (đã verify live); status của row chuyển thành **"Scheduled"**; My Leave của NV cũng hiển thị **"Scheduled"** (đã verify live)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-019: QL Reject đơn Pending → trạng thái chuyển Rejected

- **Module:** Leave > Leave List
- **Test Type:** Business Logic
- **Priority:** High
- **Preconditions:** Bộ chuẩn sẵn có; đơn Pending Approval của NV tồn tại; QL đăng nhập
- **Test Data:** Tên NV để search
- **Test Steps:**
  1. QL vào **Leave > Leave List**, search tên NV
  2. Click nút **Reject** trên row của NV
  3. Xác nhận nếu có dialog (nội dung dialog **cần xác nhận live**)
- **Expected Result:** Status chuyển thành **"Rejected"**; My Leave của NV hiển thị "Rejected"; balance không bị trừ cho đơn bị từ chối (**cần xác nhận live**)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-020: NV apply đơn mới sau khi đơn cũ bị Rejected → tạo bình thường

- **Module:** Leave > Apply
- **Test Type:** Business Logic
- **Priority:** Medium
- **Preconditions:** Bộ chuẩn sẵn có; tồn tại đơn của NV ở trạng thái Rejected (trạng thái sẵn có, vd do setup từ chối); NV đăng nhập
- **Test Data:** Ngày làm việc mới chưa từng xin, vd 2026-12-10 (thứ 5)
- **Test Steps:**
  1. NV vào **Leave > Apply**
  2. Apply đơn cho ngày 2026-12-10
- **Expected Result:** Đơn mới được tạo, trạng thái "Pending Approval" — đơn Rejected trước đó không chặn việc apply mới; 2 đơn cùng tồn tại trong My Leave
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-021: Đơn đã Scheduled không còn nút Approve/Reject trong Leave List

- **Module:** Leave > Leave List
- **Test Type:** Business Logic
- **Priority:** Medium
- **Preconditions:** Bộ chuẩn sẵn có; tồn tại đơn của NV ở trạng thái Scheduled; QL đăng nhập
- **Test Data:** Tên NV để search
- **Test Steps:**
  1. QL vào **Leave > Leave List**, search tên NV
  2. Quan sát các nút hành động trên row đã Scheduled
- **Expected Result:** Nút Approve/Reject không còn tác dụng/ không hiển thị trên đơn đã duyệt — hành vi cụ thể (ẩn nút hay báo lỗi) **cần xác nhận live**
- **Actual Result:**
- **Status:** Not Run

### 2.6. Entitlement và balance (biên)

#### TC-LEAVE-022: Balance hiển thị giảm đúng số ngày sau khi apply

- **Module:** Leave > Apply
- **Test Type:** Data Integrity
- **Priority:** High
- **Preconditions:** Bộ chuẩn sẵn có (entitlement 10.00); NV đăng nhập; chưa apply đơn nào
- **Test Data:** Đơn 2 ngày 2026-12-03 → 2026-12-04
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type "US - Personal" → ghi nhận balance hiển thị (10.00)
  2. Apply đơn 2 ngày như Test Data
  3. Quay lại **Leave > Apply**, chọn lại Leave Type "US - Personal"
- **Expected Result:** Lần 2 balance hiển thị còn **8.00** (giảm đúng 2 ngày của đơn vừa apply); không mất mát hay sai lệch entitlement
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-023: Apply đúng bằng số dư balance còn lại → thành công, balance về 0

- **Module:** Leave > Apply
- **Test Type:** Boundary
- **Priority:** Medium
- **Preconditions:** NV của bộ chuẩn có entitlement riêng cho case này = **2.00 ngày** (data builder cấp riêng), chưa dùng ngày nào; NV đăng nhập
- **Test Data:** Đơn 2 ngày 2026-12-03 → 2026-12-04 (dư đúng 2.00)
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type, kiểm tra balance hiển thị 2.00
  2. Apply đơn 2 ngày như Test Data
  3. Quay lại Apply chọn Leave Type, đọc balance
- **Expected Result:** Đơn được chấp nhận (Submit thành công — balance bằng đúng số ngày xin); balance về **0.00**; đây là biên MAX hợp lệ của số dư
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-024: Apply vượt số dư balance → bị chặn/cảnh báo

- **Module:** Leave > Apply
- **Test Type:** Boundary
- **Priority:** High
- **Preconditions:** NV có entitlement 2.00 ngày đã dùng hết 0 dư (đã apply đơn 2 ngày trước đó — trạng thái sẵn có); NV đăng nhập
- **Test Data:** Đơn 1 ngày 2026-12-10 khi balance còn 0.00
- **Test Steps:**
  1. Vào **Leave > Apply**, chọn Leave Type, xác nhận balance 0.00
  2. Apply đơn 1 ngày
- **Expected Result:** Hệ thống chặn hoặc cảnh báo vượt entitlement (MAX+1); hành vi cụ thể (chặn hẳn hay cho phép với cảnh báo phải xác nhận) **cần xác nhận live** trước khi automation
- **Actual Result:**
- **Status:** Not Run

### 2.7. Session và đổi người dùng giữa chừng luồng

#### TC-LEAVE-025: Đăng xuất rồi đăng nhập tài khoản khác NGAY → vào được trang mục tiêu

- **Module:** Auth / Leave
- **Test Type:** Exception Handling
- **Priority:** High
- **Preconditions:** Admin đang đăng nhập (hoặc bất kỳ phiên nào); tài khoản NV của bộ chuẩn sẵn sàng
- **Test Data:** NV username/ password của bộ chuẩn
- **Test Steps:**
  1. Thao tác đăng xuất
  2. Ngay lập tức (không chờ thêm) đăng nhập bằng tài khoản NV
  3. Ngay sau khi click Login, mở trực tiếp **Leave > Apply** (goto URL `/web/index.php/leave/applyLeave`)
- **Expected Result:** Trang Apply hiển thị đủ form (thấy ô Leave Type); KHÔNG bị đá về `/auth/login` — chứng tỏ phiên đăng nhập hoàn tất (cookie session đã set) trước khi điều hướng kế tiếp. Case này chặn đúng bug race từng gặp: `goto` kế tiếp hủy request đăng nhập đang bay → server đá về login
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-026: Truy cập trang bảo vệ khi không có session → đá về trang login

- **Module:** Auth / Leave
- **Test Type:** Exception Handling
- **Priority:** Medium
- **Preconditions:** Trình duyệt KHÔNG có phiên đăng nhập (cookie đã xoá/ hết hạn)
- **Test Data:** URL trực tiếp `https://opensource-demo.orangehrmlive.com/web/index.php/leave/applyLeave`
- **Test Steps:**
  1. Xóa cookie session của OrangeHRM (hoặc dùng context trình duyệt mới không phiên)
  2. Gõ thẳng URL trang Apply vào thanh địa chỉ
- **Expected Result:** Server redirect về `/web/index.php/auth/login`; KHÔNG render nội dung trang Apply; sau khi đăng nhập hợp lệ mới vào được (đã quan sát live hành vi redirect này qua bằng chứng bug race)
- **Actual Result:**
- **Status:** Not Run

## 3. An toàn thông tin

### 3.1. Phân quyền theo vai (ESS không được duyệt đơn ngoài phạm vi)

#### TC-LEAVE-027: NV không có nút Approve/Reject trên đơn của chính mình

- **Module:** Leave > My Leave
- **Test Type:** Permission/Security
- **Priority:** High
- **Preconditions:** NV của bộ chuẩn đăng nhập; tồn tại đơn Pending Approval của chính NV
- **Test Data:** Đơn của NV
- **Test Steps:**
  1. NV vào **Leave > My Leave**
  2. Quan sát row đơn của mình
- **Expected Result:** NV chỉ xem được chi tiết đơn; KHÔNG có nút Approve/Reject trên đơn của chính mình (người xin không thể tự duyệt)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-028: ESS không phải supervisor của NV không thấy đơn của NV trong Leave List

- **Module:** Leave > Leave List
- **Test Type:** Permission/Security
- **Priority:** High
- **Preconditions:** Tồn tại đơn Pending Approval của NV; một tài khoản ESS khác (employee tùy chỉnh, không có quan hệ supervisor với NV) đăng nhập
- **Test Data:** Tài khoản ESS thứ 3 (người ngoài)
- **Test Steps:**
  1. ESS thứ 3 vào **Leave > Leave List**
  2. Quan sát danh sách
- **Expected Result:** Danh sách KHÔNG chứa đơn của NV; Leave List của ESS chỉ hiển thị đơn của subordinate của chính họ (rỗng nếu không có ai)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-029: QL chỉ thấy đơn của subordinate trong Leave List, không thấy đơn ngoài phạm vi

- **Module:** Leave > Leave List
- **Test Type:** Permission/Security
- **Priority:** Medium
- **Preconditions:** QL của bộ chuẩn đăng nhập; tồn tại đơn của NV (subordinate) và đơn của 1 employee khác không liên quan
- **Test Data:** Tên NV và tên employee ngoài phạm vi
- **Test Steps:**
  1. QL vào **Leave > Leave List**
  2. Kiểm tra thấy đơn của NV (đã verify live)
  3. Search tên employee ngoài phạm vi quan hệ
- **Expected Result:** Thấy đơn của NV; KHÔNG thấy đơn của employee mà QL không phải supervisor
- **Actual Result:**
- **Status:** Not Run

### 3.2. Bảo vệ route quản trị

#### TC-LEAVE-030: ESS truy cập trực tiếp URL chức năng Admin bị từ chối

- **Module:** Admin module
- **Test Type:** Permission/Security
- **Priority:** Medium
- **Preconditions:** NV (ESS, không có quyền Admin) đang đăng nhập hợp lệ
- **Test Data:** URL `https://opensource-demo.orangehrmlive.com/web/index.php/admin/viewSystemUsers`
- **Test Steps:**
  1. NV đăng nhập
  2. Gõ thẳng URL quản trị `/admin/viewSystemUsers` vào thanh địa chỉ
- **Expected Result:** Hệ thống từ chối truy cập: hiển thị trang lỗi "Access Denied" hoặc tự redirect về dashboard với thông báo không đủ quyền — biểu hiện cụ thể trên demo OS 5.9 **cần xác nhận live**
- **Actual Result:**
- **Status:** Not Run

## 4. Test ảnh hưởng

### 4.1. Đồng bộ dữ liệu qua module liên quan

#### TC-LEAVE-031: NV/QL vừa tạo xuất hiện ngay trong PIM Employee List

- **Module:** PIM > Employee List
- **Test Type:** Integration
- **Priority:** Medium
- **Preconditions:** Bộ chuẩn vừa được tạo xong trong cùng bản demo; Admin đăng nhập
- **Test Data:** Tên/ Employee Id của NV và QL
- **Test Steps:**
  1. Admin vào **PIM > Employee List**
  2. Search theo Employee Name của NV
  3. Search theo Employee Id của QL
- **Expected Result:** Mỗi lần search đều thấy đúng employee với đầy đủ First/Middle/Last Name và Employee Id khớp dữ liệu tạo (đã verify live qua thao tác search/dọn dữ liệu)
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-032: Xóa employee có đơn leave → dữ liệu liên quan được dọn khỏi Leave List

- **Module:** PIM > Employee List (delete) × Leave List
- **Test Type:** Integration
- **Priority:** Medium
- **Preconditions:** NV có ít nhất 1 đơn leave (bất kỳ trạng thái); Admin đăng nhập; QL đăng nhập được để kiểm chứng
- **Test Data:** NV của bộ chuẩn
- **Test Steps:**
  1. Admin vào **PIM > Employee List**, search NV
  2. Click icon **thùng rác** trên row NV → dialog "Are you Sure?" → click **"Yes, Delete"**
  3. QL đăng nhập, vào **Leave > Leave List**, search tên NV
- **Expected Result:** Toast "Successfully Deleted" sau bước 2; NV biến mất khỏi Employee List; ở bước 3 đơn của NV không còn hiển thị trong Leave List (dữ liệu leave theo employee được dọn sạch) — hành vi dọn sạch **cần xác nhận live**
- **Actual Result:**
- **Status:** Not Run

#### TC-LEAVE-033: Đơn đã Scheduled phản ánh đúng trong Leave Reports

- **Module:** Leave > Reports
- **Test Type:** Integration
- **Priority:** Low
- **Preconditions:** Tồn tại đơn Scheduled 2 ngày (2026-12-03 → 04) của NV; Admin đăng nhập
- **Test Data:** NV, Leave Period hiện tại, Leave Type "US - Personal"
- **Test Steps:**
  1. Admin vào **Leave > Reports**
  2. Mở **Leave Entitlement Report** (hoặc **My Leave Report**) với tiêu chí NV + Leave Period hiện tại
  3. Đọc số liệu
- **Expected Result:** Report hiển thị NV với 2.00 ngày đã schedule tương ứng đơn đã duyệt, entitlement 10.00; số liệu khớp giữa Apply/ Leave List/ Report — layout report cụ thể **cần xác nhận live** (khuyến nghị manual, không cần automation)
- **Actual Result:**
- **Status:** Not Run

## Tổng kết độ phủ

| Loại phủ | Test case |
|---|---|
| UI/UX | TC-LEAVE-001, TC-LEAVE-002, TC-LEAVE-003, TC-LEAVE-004, TC-LEAVE-005 |
| Positive | TC-LEAVE-006, TC-LEAVE-007, TC-LEAVE-008, TC-LEAVE-009, TC-LEAVE-010, TC-LEAVE-025 |
| Validation | TC-LEAVE-012, TC-LEAVE-013, TC-LEAVE-014, TC-LEAVE-015 |
| Business Logic | TC-LEAVE-016, TC-LEAVE-017, TC-LEAVE-018, TC-LEAVE-019, TC-LEAVE-020, TC-LEAVE-021 |
| Boundary | TC-LEAVE-023, TC-LEAVE-024 |
| Data Integrity | TC-LEAVE-011, TC-LEAVE-022 |
| Exception Handling | TC-LEAVE-025, TC-LEAVE-026 |
| Permission/Security | TC-LEAVE-027, TC-LEAVE-028, TC-LEAVE-029, TC-LEAVE-030 |
| Integration | TC-LEAVE-031, TC-LEAVE-032, TC-LEAVE-033 |
