const vi = (n, digits = 0) => n.toLocaleString("vi-VN", { maximumFractionDigits: digits });

export const formatSeconds = (s) => `${vi(s, 1)} giây`;
export const formatCount = (n) => vi(n);
export const formatDate = (iso) => new Date(iso).toLocaleDateString("vi-VN");
