const SEPARATED_PATTERN = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/;
const COMPACT_PATTERN = /^(\d{4})(\d{2})(\d{2})$/;

/**
 * 严格解析手工输入的日期，避免宽松解析把非法日期顺延成合法日期
 * （如 2026-02-29 被顺延成 2026-03-01）。
 *
 * @param {String} text 支持 2026-12-16、2026/12/16、20261216
 * @returns {{year:Number, month:Number, day:Number}|null|string} 空串表示未填写，null 表示非法
 */
export default function parseDateInput(text) {
  const value = (text || '').trim();
  if (!value) {
    return '';
  }
  const matched = SEPARATED_PATTERN.exec(value) || COMPACT_PATTERN.exec(value);
  if (!matched) {
    return null;
  }
  const year = Number(matched[1]);
  const month = Number(matched[2]);
  const day = Number(matched[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return {year, month, day};
}
