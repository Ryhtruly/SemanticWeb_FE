// client/src/nlp/rules.ts

// Định nghĩa các Intent (Ý định) của người dùng
export type IntentType = 
  | 'GREETING' | 'UNKNOWN'
  | 'LIST_STATIONS' | 'STATION_BY_CODE' | 'SEARCH_STATION' | 'STATION_WHICH_LINE'
  | 'LIST_LINES' | 'LINE_DETAIL' | 'LINE_STATIONS' | 'LINE_TERMINI' | 'LINE_STATION_COUNT'
  | 'LIST_TRIPS' | 'TRIP_BY_LINE' | 'TRIP_SEARCH' | 'TRIP_BY_TIME' | 'TRIP_START_END'
  | 'LIST_TICKETS' | 'TICKET_BY_CODE' | 'TICKET_BY_PASSENGER' | 'TICKET_BY_FARE' | 'TICKET_BY_DATE' | 'TICKET_REVENUE' | 'TICKET_E_TICKET'
  | 'LIST_FARE_RULES' | 'FARE_RULE_ACTIVE' | 'FARE_RULE_BY_CODE'
  | 'LIST_PASSENGERS' | 'PASSENGER_BY_CODE' | 'PASSENGER_TICKETS' | 'PASSENGER_TOP_SPENDERS';

export interface NlpMatch {
  intent: IntentType;
  params: Record<string, any>;
}

interface Rule {
  regex: RegExp;
  intent: IntentType;
  extract?: (match: RegExpMatchArray, raw?: string) => Record<string, any>;
}

// Danh sách luật (Rules) - Đã được sắp xếp ưu tiên từ trên xuống dưới
export const RULES: Rule[] = [
  
  // ==================== 1. PASSENGER & TOP (Hành khách & VIP) ====================
  {
    // Câu: "Top đại gia", "Ai mua nhiều nhất"
    regex: /(top|nhieu nhat|cao nhat|dai gia|mua nhieu|vip).*(tieu|chi|mua|ve|spending)/i,
    intent: 'PASSENGER_TOP_SPENDERS',
    extract: () => ({ limit: 5 })
  },
  {
    // Câu: "Vé của hành khách P001"
    regex: /(ve|tickets?|lich su|history).*(cua|thuoc|hanh khach|passenger|khach).*(p\d{3})/i,
    intent: 'PASSENGER_TICKETS',
    extract: (m) => ({ code: m[3].toUpperCase() })
  },
  {
    // Câu: "Thông tin khách P001"
    regex: /(thong tin|tim|khach|passenger|ho so).*(p\d{3})/i,
    intent: 'PASSENGER_BY_CODE',
    extract: (m) => ({ code: m[2].toUpperCase() })
  },
  {
    // Câu: "Danh sách hành khách"
    regex: /(danh sach|list).*(hanh khach|khach|passenger)/i,
    intent: 'LIST_PASSENGERS'
  },

  // ==================== 2. FINANCE (Giá vé & Doanh thu) ====================
  {
    // Câu: "Doanh thu từ 2025-09-01 đến..." (Ưu tiên cao)
    // Regex bắt lỏng lẻo 2 ngày tháng bất kỳ trong câu
    regex: /(doanh thu|summary|sales|tien ve|tong thu).*(\d{4}-\d{2}-\d{2}).*(\d{4}-\d{2}-\d{2})/i,
    intent: 'TICKET_REVENUE',
    extract: (m) => ({ from: m[2], to: m[3] })
  },
  {
    // Câu: "Giá vé mã FR_MONTHLY"
    regex: /(gia|price|chi phi).*(fr[_a-z0-9]+)/i,
    intent: 'FARE_RULE_BY_CODE',
    extract: (m) => ({ code: m[2].toUpperCase() })
  },
  {
    // Câu: "Giá vé hôm nay", "Bảng giá hiện tại"
    // (Đặt trước Ticket Date để tránh nhầm)
    regex: /(gia ve|fare|bang gia|chi phi).*(dang|hien|ap dung|hom nay|active)/i, 
    intent: 'FARE_RULE_ACTIVE'
  },
  {
    // Câu: "Vé bán được hôm nay", "Doanh thu ngày..."
    regex: /(ve|doanh thu|sales)( |$).*(hom nay|today|ngay|date)/i,
    intent: 'TICKET_BY_DATE'
  },
  {
    // Câu: "Danh sách vé E-ticket"
    regex: /(e[- ]?ticket|ve dien tu)/i,
    intent: 'TICKET_E_TICKET'
  },
  {
    // Câu: "Vé loại FR_..."
    regex: /(loai|fare|type)\s*(fr[_a-z0-9]+)/i,
    intent: 'TICKET_BY_FARE',
    extract: (m) => ({ code: m[2].toUpperCase() })
  },
  {
    // Câu: "Vé người mua P001" (Dự phòng cho Passenger Ticket)
    regex: /(cua|buyer|nguoi mua).*(p\d{3})/i,
    intent: 'TICKET_BY_PASSENGER',
    extract: (m) => ({ code: m[2].toUpperCase() })
  },
  {
    // Câu: "Vé mã SJT..."
    regex: /(ma|code|check).*(sjt-\d+|day-\d+|month-\d+|3day-\d+)/i,
    intent: 'TICKET_BY_CODE',
    extract: (m) => ({ code: m[2].toUpperCase() })
  },
  {
    // Câu: "Danh sách vé"
    regex: /(danh sach|tat ca|list).*(ve|ticket)/i,
    intent: 'LIST_TICKETS'
  },

  // ==================== 3. LINE (Tuyến tàu) ====================
  {
    // Câu: "Đầu cuối tuyến 1"
    regex: /(dau\s*[-]?\s*cuoi|termini|start\s*[-]?\s*end|bat dau\s*[-]?\s*ket thuc).*(?:tuyen|line|l)\s*[_ ]?(\d+)/i,
    intent: 'LINE_TERMINI',
    extract: (m) => ({ code: `L${m[2]}` })
  },
  {
    // Câu: "Tuyến 1 có bao nhiêu trạm" (Hỏi ngược)
    regex: /(?:tuyen|line|l)\s*[_ ]?(\d+).*(?:co)?\s*(?:bao nhieu|so luong).*(?:tram|station)/i,
    intent: 'LINE_STATION_COUNT',
    extract: (m) => ({ code: `L${m[1]}` })
  },
  {
    // Câu: "Có bao nhiêu trạm thuộc tuyến 1" (Hỏi xuôi)
    regex: /(?:bao nhieu|so luong).*(?:tram|station).*(?:tuyen|line|l)\s*[_ ]?(\d+)/i,
    intent: 'LINE_STATION_COUNT',
    extract: (m) => ({ code: `L${m[1]}` })
  },
  {
    // Câu: "Trạm của tuyến 1", "Danh sách trạm line 1"
    regex: /(tram|station|danh sach).*(?:cua|thuoc|tren)?.*(?:tuyen|line|l)\s*[_ ]?(\d+)/i,
    intent: 'LINE_STATIONS',
    extract: (m) => ({ code: `L${m[2]}` })
  },
  {
    // Câu: "Thông tin tuyến 1"
    regex: /(thong tin|info|chi tiet).*(?:tuyen|line|l)\s*[_ ]?(\d+)/i,
    intent: 'LINE_DETAIL',
    extract: (m) => ({ code: `L${m[2]}` })
  },
  {
    // Câu: "Danh sách các tuyến"
    regex: /(danh sach|list|tat ca).*(tuyen|line)/i,
    intent: 'LIST_LINES'
  },

  // ==================== 4. TRIP (Chuyến đi) ====================
  {
    // Câu: "Tìm chuyến từ A đến B" (Quan trọng: Bắt trước các rule Trip khác)
    regex: /(?:trip|chuyen|hanh trinh|di)\s+(?:tu|from)\s+(.+?)\s+(?:den|to|->|toi)\s+(.+?)(?=\s+(?:ngay|date)|$)/i,
    intent: 'TRIP_SEARCH',
    extract: (m) => ({ fromStation: m[1].trim(), toStation: m[2].trim() })
  },
  {
    // Câu: "Trip trong khoảng 7h - 9h"
    regex: /(trip|chuyen|hanh trinh).*(trong khoang|from|khung gio)\s*(\d{1,2}:\d{2})/i,
    intent: 'TRIP_BY_TIME'
  },
  {
    // Câu: "Trip của tuyến 1"
    regex: /(trip|chuyen|hanh trinh).*(?:cua|thuoc|by|tren)?.*(?:tuyen|line|l)\s*[_ ]?(\d+)/i,
    intent: 'TRIP_BY_LINE',
    extract: (m) => ({ code: `L${m[2]}` })
  },
  {
    // Câu: "Đầu cuối của Trip-0700"
    regex: /(dau\s*[-]?\s*cuoi|termini|start\s*[-]?\s*end).*(?:trip|chuyen)\s*[-_]?\s*([a-z0-9-]+)/i,
    intent: 'TRIP_START_END',
    extract: (m) => ({ code: `TRIP-${m[2].replace(/^trip-/i, '').toUpperCase()}` })
  },
  {
    // Câu: "Danh sách chuyến"
    regex: /(danh sach|list).*(trip|chuyen)/i,
    intent: 'LIST_TRIPS'
  },

  // ==================== 5. STATION (Trạm) ====================
  {
    // Câu: "Trạm mã L1-01" (Ưu tiên bắt mã có gạch nối để không nhầm Line)
    regex: /(?:tram|station|tim|ma|code).*(L\d+[-]\d+)/i,
    intent: 'STATION_BY_CODE',
    extract: (m) => ({ code: m[1].toUpperCase() })
  },
  {
    // Dự phòng: "Mã L1-01"
    regex: /(?:ma|code)\s*([a-z0-9]+[-][a-z0-9]+)/i,
    intent: 'STATION_BY_CODE',
    extract: (m) => ({ code: m[1].toUpperCase() })
  },
  {
    // Câu: "Trạm Bến Thành thuộc tuyến nào"
    regex: /(?:tram|station)\s+(.+?)\s+(?:thuoc|nam o|nam tren).*(?:tuyen|line)/i,
    intent: 'STATION_WHICH_LINE',
    extract: (m) => ({ rawStation: m[1].trim() })
  },
  {
    // Câu: "Line của trạm Ba Son"
    regex: /(?:line|tuyen).*(?:cua|thuoc).*(?:tram|station)\s+(.+)/i,
    intent: 'STATION_WHICH_LINE',
    extract: (m) => ({ rawStation: m[1].trim().replace(/\?$/, '') })
  },
  {
    // Câu: "Tìm trạm Bến Thành"
    regex: /^(tim|tim kiem|search).*(tram|station)\s+(.+)/i,
    intent: 'SEARCH_STATION',
    extract: (m) => ({ query: m[3].trim() })
  },
  {
    // Câu: "Danh sách trạm"
    regex: /(danh sach|list).*(tram|station)/i,
    intent: 'LIST_STATIONS'
  }
];