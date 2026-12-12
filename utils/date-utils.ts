/**
 * Tiện ích ngày tháng cho OrangeHRM demo.
 *
 * 2 định dạng khác nhau (ĐÃ VERIFY LIVE):
 *  - Giao diện (form Apply, My Leave...) dùng cấu hình localization "Y-d-m" => yyyy-dd-mm
 *    (API /admin/localization trả về {"dateFormat":"Y-d-m"}).
 *  - REST API (/api/v2/...) luôn dùng chuẩn ISO yyyy-mm-dd.
 *
 * Tuần làm việc của demo (API /leave/workweek): T2 - T6 làm việc, T7 + CN nghỉ.
 */

/** Ngày -> chuỗi hiển thị trên site: yyyy-dd-mm. Ví dụ 10/12/2026 => "2026-10-12". */
export function formatSiteDate(date: Date): string {
  const yyyy = date.getFullYear();
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${dd}-${mm}`;
}

/** Ngày -> chuỗi API: yyyy-mm-dd. Ví dụ 10/12/2026 => "2026-12-10". */
export function formatApiDate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function isWeekend(date: Date): boolean {
  return date.getDay() === 0 || date.getDay() === 6;
}

/**
 * Tìm `count` ngày làm việc LIÊN TIẾP (không xen cuối tuần, không trùng ngày lễ)
 * bắt đầu sau `after` (mặc định: hôm nay => bắt đầu tìm từ ngày mai).
 * @param holidays danh sách ngày lễ dạng API yyyy-mm-dd (lấy từ OrangeHrmApi.getHolidays)
 */
export function nextWorkingDays(count: number, holidays: string[] = [], after: Date = new Date()): Date[] {
  let cursor = addDays(after, 1);
  for (;;) {
    const days: Date[] = [];
    let d = new Date(cursor);
    while (days.length < count && !isWeekend(d) && !holidays.includes(formatApiDate(d))) {
      days.push(new Date(d));
      d = addDays(d, 1);
    }
    if (days.length === count) return days;
    cursor = addDays(cursor, 1);
  }
}

/** Thứ 7 gần nhất sau `after` — dùng cho case nghỉ đúng ngày cuối tuần. */
export function nextSaturday(after: Date = new Date()): Date {
  let d = addDays(after, 1);
  while (d.getDay() !== 6) d = addDays(d, 1);
  return d;
}

/**
 * Khoảng thứ 5 -> thứ 2 tuần kế tiếp (trải qua T7, CN) mà 3 ngày làm việc
 * (T5, T6, T2) đều không phải ngày lễ. Dùng cho case "range qua cuối tuần".
 */
export function nextThursdayToMonday(holidays: string[] = [], after: Date = new Date()): { from: Date; to: Date } {
  let d = addDays(after, 1);
  for (;;) {
    if (d.getDay() === 4) {
      const fri = addDays(d, 1);
      const mon = addDays(d, 4);
      if (![d, fri, mon].some((x) => holidays.includes(formatApiDate(x)))) {
        return { from: d, to: mon };
      }
    }
    d = addDays(d, 1);
  }
}
