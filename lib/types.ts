export type Settings = {
  brandName: string;
  schoolName: string;
  price: number;
  cutoff: string; // "HH:MM" Cairo time, the day before delivery
  closedWeekdays: number[]; // 0=Sun ... 6=Sat
  instapayHandle: string;
  instapayLink: string;
  businessWhatsapp: string;
  classes: string[];
};

export type Item = {
  id: number;
  category_id: number;
  name: string;
  description: string;
  image_id: number | null;
  image_url: string;
  available: boolean;
  sort: number;
};

export type Category = {
  id: number;
  name: string;
  emoji: string;
  min_select: number;
  max_select: number;
  sort: number;
  active: boolean;
  items: Item[];
};

export type BoxItem = { categoryId: number; category: string; emoji: string; itemId: number; name: string };

export type Box = {
  childName: string;
  childClass: string;
  allergies: string;
  items: BoxItem[];
};

export type OrderStatus = "pending" | "paid" | "preparing" | "delivered" | "cancelled";

export type Order = {
  id: number;
  phone: string;
  delivery_date: string;
  status: OrderStatus;
  unit_price: number;
  total: number;
  payment_image_id: number | null;
  admin_note: string;
  created_at: string;
  boxes: Box[];
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "مستني تأكيد الدفع",
  paid: "مدفوع",
  preparing: "بيتحضر",
  delivered: "وصل الريسيبشن",
  cancelled: "اتلغى",
};

export const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800 ring-amber-300",
  paid: "bg-sky-100 text-sky-800 ring-sky-300",
  preparing: "bg-orange-100 text-orange-800 ring-orange-300",
  delivered: "bg-emerald-100 text-emerald-800 ring-emerald-300",
  cancelled: "bg-rose-100 text-rose-800 ring-rose-300",
};

export const STATUS_DOT: Record<OrderStatus, string> = {
  pending: "🟡",
  paid: "🔵",
  preparing: "🟠",
  delivered: "🟢",
  cancelled: "🔴",
};

/** Uploaded photo wins; otherwise the built-in illustration. */
export function itemImage(it: { image_id: number | null; image_url?: string }) {
  return it.image_id ? `/api/img/${it.image_id}` : it.image_url || "";
}
