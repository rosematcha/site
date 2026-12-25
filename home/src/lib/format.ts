export function dayOf(iso: string): Date {
  const day =
    iso.length === 10
      ? iso
      : new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
  return new Date(`${day}T12:00:00`);
}

export function dayKey(iso: string): string {
  const day = dayOf(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(day.getFullYear())}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

export function shortDay(iso: string): string {
  return dayOf(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function longDay(iso: string): string {
  return dayOf(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function slug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
