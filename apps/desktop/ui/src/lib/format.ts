import { t } from "@/lib/i18n";

const TR_MONTHS = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
];

/**
 * Çekirdekten gelen ondalık para metnini `1.234,56 ₺` biçiminde gösterir.
 * Hiçbir aritmetik veya yuvarlama yapmaz; sadece metni biçimlendirir.
 */
export function formatMoney(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "0,00 ₺";

  const isNegative = trimmed.startsWith("-");
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;
  const [intPartRaw, fracPartRaw = ""] = unsigned.split(".");

  const intDigits = intPartRaw.replace(/[^0-9]/g, "") || "0";
  const fracDigits = fracPartRaw.replace(/[^0-9]/g, "").padEnd(2, "0").slice(0, 2);

  const groupedInt = intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = isNegative ? "-" : "";
  return `${sign}${groupedInt},${fracDigits} ₺`;
}

/**
 * ISO tarih-saat metnini `17 Ara 14:30` biçiminde gösterir.
 */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = date.getDate();
  const month = TR_MONTHS[date.getMonth()];
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${hours}:${minutes}`;
}

/**
 * Hedef zamana kalan süreyi insan okunabilir biçimde gösterir ("3 saat kaldı").
 */
export function formatRemainingTime(targetIso: string, now: Date = new Date()): string {
  const target = new Date(targetIso);
  if (Number.isNaN(target.getTime())) return targetIso;

  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) {
    return t("common.expired");
  }

  const totalMinutes = Math.ceil(diffMs / 60_000);
  if (totalMinutes < 60) {
    return t("common.minutesLeft", { count: totalMinutes });
  }

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    return t("common.hoursLeft", { count: totalHours });
  }

  const totalDays = Math.floor(totalHours / 24);
  return t("common.daysLeft", { count: totalDays });
}
