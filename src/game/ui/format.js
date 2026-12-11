export const money = (n) => `${n < 0 ? "-" : ""}NPR ${Math.abs(Math.round(n)).toLocaleString("en-GB")}`;

export const shortMoney = (n) => {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(abs >= 1e7 ? 0 : 1)}M`;
  if (abs >= 1e4) return `${sign}${Math.round(abs / 1e3)}k`;
  return `${sign}${Math.round(abs).toLocaleString("en-GB")}`;
};

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const stars = (skill) => {
  const full = Math.max(1, Math.min(5, Math.round((skill - 0.8) / 0.25)));
  return "★".repeat(full) + "☆".repeat(5 - full);
};
