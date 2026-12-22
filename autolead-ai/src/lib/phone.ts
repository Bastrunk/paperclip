export function getBusinessPhone() {
  const input = process.env.BUSINESS_PHONE || "+12108422071";
  const phone = input.replace(/[^\d+]/g, "");
  if (!/^\+?\d{10,15}$/.test(phone)) return null;

  const digits = phone.replace(/\D/g, "");
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  const defaultLabel = national.length === 10
    ? `(${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6)}`
    : input;
  return { phone, label: process.env.BUSINESS_PHONE_DISPLAY || defaultLabel };
}
