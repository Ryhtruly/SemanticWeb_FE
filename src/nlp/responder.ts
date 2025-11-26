// ✅ Đã sửa đường dẫn từ "./something" thành "./rules"
// ✅ Đã thêm 'type' để sửa lỗi verbatimModuleSyntax
import type { IntentType } from "./rules";

function fmtMoney(n: any) {
  return Number(n || 0).toLocaleString('vi-VN') + 'đ';
}

export function generateNaturalResponse(intent: IntentType, data: any, params: any): string {
  if (!data || (Array.isArray(data) && data.length === 0)) {
    return "Tiếc quá, tôi không tìm thấy dữ liệu nào phù hợp với yêu cầu của bạn.";
  }

  const count = Array.isArray(data) ? data.length : 1;
  const single = Array.isArray(data) ? data[0] : data;

  switch (intent) {
    case 'LIST_STATIONS':
      return `Hệ thống Metro hiện có tổng cộng ${count} trạm đang hoạt động.`;
    case 'STATION_BY_CODE':
      return `Dữ liệu tìm thấy: Trạm có mã ${params.code} là trạm "${single.label || single.name}".`;
    case 'SEARCH_STATION':
      return `Tôi tìm thấy ${count} trạm có tên chứa từ khóa "${params.query}".`;
    case 'STATION_WHICH_LINE':
      return `Theo dữ liệu của tôi, trạm này thuộc các tuyến: ${single.lines?.join(", ")}.`;

    case 'LIST_LINES':
      return `Hiện tại có ${count} tuyến Metro được quy hoạch trong hệ thống.`;
    case 'LINE_DETAIL':
      return `Thông tin tuyến ${params.code}: ${single.label || single.name}.`;
    case 'LINE_TERMINI':
      return `Tuyến ${params.code} khởi hành từ trạm ${single.start?.label} và kết thúc tại trạm ${single.end?.label}.`;
    case 'LINE_STATION_COUNT':
      return `Tuyến ${params.code} bao gồm tổng cộng ${single.stationCount} trạm dừng.`;
    case 'LINE_STATIONS':
      return `Dưới đây là danh sách toàn bộ ${count} trạm thuộc tuyến ${params.code}.`;

    case 'LIST_TRIPS':
      return `Hệ thống đang quản lý ${count} chuyến tàu theo lịch trình.`;
    case 'TRIP_BY_LINE':
      return `Tìm thấy ${count} chuyến tàu hoạt động trên tuyến ${params.code}.`;
    case 'TRIP_SEARCH':
      return `Tìm thấy ${count} chuyến đi từ ${params.fromStation} đến ${params.toStation} trong ngày ${params.date}.`;
    case 'TRIP_BY_TIME':
      return `Trong khoảng thời gian này có ${count} chuyến tàu hoạt động.`;

    case 'TICKET_REVENUE':
      return `Báo cáo doanh thu: Từ ngày ${params.from} đến ${params.to}, tổng thu là ${fmtMoney(single.total)} (với ${single.count} vé bán ra).`;
    case 'TICKET_BY_DATE':
      return `Báo cáo ngày ${params.date}: Tổng doanh thu là ${fmtMoney(single.total)} (${single.count} vé).`;
    case 'TICKET_BY_PASSENGER':
      return `Khách hàng ${params.code} đã thực hiện ${count} giao dịch mua vé.`;
    case 'TICKET_E_TICKET':
      return `Tìm thấy ${count} vé được thanh toán qua hình thức E-Ticket.`;
    case 'LIST_TICKETS':
      return `Hệ thống ghi nhận tổng cộng ${count} vé đã bán.`;

    case 'PASSENGER_TOP_SPENDERS':
      return `Top 5 khách hàng "VIP" chi tiêu nhiều nhất hệ thống:`;
    case 'PASSENGER_BY_CODE':
      return `Hồ sơ hành khách ${params.code}: Tên "${single.label || single.name}" - SĐT: ${single.contact || 'Chưa cập nhật'}.`;
    case 'LIST_PASSENGERS':
      return `Danh sách gồm ${count} hành khách đã đăng ký.`;

    case 'FARE_RULE_ACTIVE':
      return `Các loại vé đang áp dụng cho ngày ${params.date}:`;
    case 'FARE_RULE_BY_CODE':
      return `Quy định giá vé mã ${params.code}: ${single.label} - Giá: ${fmtMoney(single.price)}.`;

    case 'UNKNOWN':
    default:
      return `Tôi đã tìm được ${count} kết quả phù hợp. Mời bạn xem chi tiết ở bảng bên dưới.`;
  }
}