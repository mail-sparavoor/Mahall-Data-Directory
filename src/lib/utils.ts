import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function calculateAge(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  const dob = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export function sanitizePhoneForWhatsApp(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return null;
  // Default to India (+91) if 10-digit local number
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function normalizePhoneKey(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

const KERALA_LOCATIONS = [
  "kerala",
  "kochi",
  "ernakulam",
  "kozhikode",
  "calicut",
  "malappuram",
  "thrissur",
  "trivandrum",
  "thiruvananthapuram",
  "kannur",
  "kollam",
  "palakkad",
  "alappuzha",
  "kottayam",
  "idukki",
  "wayanad",
  "kasaragod",
  "pathanamthitta",
  "tirur",
  "perinthalmanna",
  "manjeri",
  "ponnani",
  "thalassery",
  "vadakara",
  "guruvayur",
  "chalakudy",
  "angamaly",
  "aluva",
  "mavelikara",
  "kayamkulam",
  "nilambur",
  "kottakkal",
  "kondotty",
  "tirurangadi",
  "palai",
  "changanassery",
  "mahall",
  "local",
];

export function detectOutsideKerala(location: string | null | undefined): boolean {
  if (!location || !location.trim()) return false;
  const lower = location.toLowerCase();
  return !KERALA_LOCATIONS.some((kw) => lower.includes(kw));
}
