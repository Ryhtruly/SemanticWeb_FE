// client/src/nlp/matcher.ts
import { RULES, type NlpMatch } from "./rules";
import { norm, todayISO, parseVietnameseDateWord } from "../utils/text";

const R_DATE = /(\d{4}-\d{2}-\d{2})/;

export function matchIntent(raw: string): NlpMatch {
  const clean = norm(raw);
  console.log("Processing NLP:", clean);

  for (const rule of RULES) {
    const m = clean.match(rule.regex);
    if (m) {
      // 1. Extract cơ bản
      const params = rule.extract ? rule.extract(m, clean) : {};

      // 2. Tự động tìm ngày tháng (Fix lỗi Trip search sai ngày)
      const intentsNeedingDate = [
        'TICKET_BY_DATE', 'FARE_RULE_ACTIVE', 
        'TRIP_BY_TIME', 'TRIP_SEARCH'
      ];

      if (intentsNeedingDate.includes(rule.intent)) {
        const dateWord = parseVietnameseDateWord(clean);
        const dateIsoMatch = clean.match(R_DATE);
        // Ưu tiên: Ngày ISO > Ngày chữ > Hôm nay
        const date = dateIsoMatch ? dateIsoMatch[0] : (dateWord || todayISO());
        params.date = date;

        // Logic giờ (Trip Time)
        if (rule.intent === 'TRIP_BY_TIME') {
          const timeMatch = clean.match(/(\d{1,2}:\d{2})\s*(?:–|-|to)\s*(\d{1,2}:\d{2})/);
          if (timeMatch) {
             const pad = (t: string) => t.length === 4 ? `0${t}` : t;
             params.fromISO = `${date}T${pad(timeMatch[1])}:00`;
             params.toISO = `${date}T${pad(timeMatch[2])}:00`;
          }
        }
      }

      return { intent: rule.intent, params };
    }
  }

  return { intent: 'UNKNOWN', params: {} };
}