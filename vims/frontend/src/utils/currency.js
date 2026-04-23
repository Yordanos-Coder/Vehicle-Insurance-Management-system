export function formatCurrency(value = 0, locale = 'en-ET', currency = 'ETB') {
  try {
    const num = Number(value) || 0;
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(num);
  } catch (e) {
    return String(value);
  }
}

export default formatCurrency;
