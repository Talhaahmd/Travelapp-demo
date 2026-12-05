const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const money = (n: number) => `PKR ${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

export const compactMoney = (n: number) => (n >= 1e6 ? `PKR ${(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `PKR ${Math.round(n / 1000)}K` : money(n));

export const formatDate = (iso: string, year = false) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ` ${d.getFullYear()}` : ''}`;
};

export const dateRange = (a: string, b: string) => (a.slice(0, 10) === b.slice(0, 10) ? formatDate(a) : `${formatDate(a)} – ${formatDate(b)}`);

export const monthYear = (iso: string) => {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const timeAgo = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  if (m < 43200) return `${Math.floor(m / 1440)}d ago`;
  return formatDate(iso, true);
};

export const duration = (days: number, nights: number) => (days === 1 ? '1 day' : `${days} days / ${nights} night${nights === 1 ? '' : 's'}`);

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const isPhone = (s: string) => /^\+?[\d\s-]{10,16}$/.test(s.trim());

export const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
