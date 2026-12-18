/**
 * 从邮件正文提取验证码。与后端 a8189f9 的行为对齐：
 * 先剔除 HTML 标签、邮箱地址与 URL，避免把地址/链接里的数字误判成验证码。
 */
export function extractCode(text?: string | null): string {
  if (!text) return "";

  const source = String(text)
    .replace(/<[^>]*>/g, " ")
    .replace(/[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\bwww\.\S+/gi, " ");

  const keywords =
    "(?:验证码|校验码|激活码|one[-\\s]?time\\s+code|verification\\s+code|security\\s+code|two[-\\s]?factor|2fa|otp|login\\s+code|code)";
  const notFollowAlnum = "(?![0-9A-Za-z])";

  // 1) 关键词附近的 4-8 位纯数字
  let match = source.match(
    new RegExp(
      keywords +
        "[^0-9A-Za-z]{0,20}(?:is(?:\\s*[:：])?|[:：]|为|是)?[^0-9A-Za-z]{0,10}(\\d{4,8})" +
        notFollowAlnum,
      "i"
    )
  );
  if (match?.[1]) return match[1];

  // 2) 关键词附近的空格/横杠分隔数字（兼容 8 8 2 9 1 3、458-291、12 34 56）
  match = source.match(
    new RegExp(
      keywords +
        "[^0-9A-Za-z]{0,20}(?:is(?:\\s*[:：])?|[:：]|为|是)?[^0-9A-Za-z]{0,10}(\\d+(?:[ \\t-]\\d+)+)",
      "i"
    )
  );
  if (match?.[1]) {
    const digits = match[1].replace(/\D/g, "");
    if (digits.length >= 4 && digits.length <= 8) return digits;
  }

  // 3) 关键词附近的 4-8 位字母数字混合
  match = source.match(
    new RegExp(keywords + "[^0-9A-Za-z]{0,40}((?=[0-9A-Za-z]*\\d)[0-9A-Za-z]{4,8})" + notFollowAlnum, "i")
  );
  if (match?.[1]) return match[1];

  // 4) 兜底：独立成词的 6 位数字（避开邮箱、URL、版本号、时间戳）
  match = source.match(/(?<![\w@.:/-])(\d{6})(?![\w@.:/-])/);
  if (match?.[1]) return match[1];

  // 5) 空格/横杠分隔的 6-8 位数字
  match = source.match(/(?<![\w@.:/-])(\d(?:[ \t-]\d){5,7})(?![\w@.:/-])/);
  if (match?.[1]) {
    const digits = match[1].replace(/\D/g, "");
    if (digits.length >= 4 && digits.length <= 8) return digits;
  }

  return "";
}
