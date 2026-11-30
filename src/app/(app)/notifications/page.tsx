import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { noticeText } from "@/lib/i18n/notice";
import { formatDate } from "@/lib/dates";
import { Help } from "@/components/Help";

async function open(form: FormData) {
  "use server";
  const user = await requireUser();
  const n = await db.notification.findFirst({ where: { id: String(form.get("id")), userId: user.id } });
  if (!n) redirect("/notifications");
  if (!n.readAt) await db.notification.update({ where: { id: n.id }, data: { readAt: new Date() } });
  revalidatePath("/", "layout");
  redirect(n.link ?? "/notifications");
}

async function readAll() {
  "use server";
  const user = await requireUser();
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/", "layout");
}

/** The user's notifications, newest first; opening one marks it read. */
export default async function NotificationsPage() {
  const user = await requireUser();
  const t = await getT();
  const list = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 200 });
  const unread = list.filter((n) => !n.readAt).length;
  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center me-auto text-2xl font-semibold">{t("Notifications")}<Help t={t} k="notifications" /></h1>
        {unread > 0 && (
          <form action={readAll}>
            <button className="btn-secondary" type="submit">{t("Mark all as read")}</button>
          </form>
        )}
      </div>
      <ul className="card divide-y divide-slate-100 p-0">
        {list.map((n) => (
          <li key={n.id}>
            <form action={open}>
              <input type="hidden" name="id" value={n.id} />
              <button type="submit" className={`flex w-full items-start gap-3 px-4 py-3 text-start hover:bg-slate-50 ${n.readAt ? "text-slate-500" : ""}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-brand-500"}`} aria-hidden />
                <span className={`flex-1 text-sm ${n.readAt ? "" : "font-medium text-ink"}`}>{noticeText(t, n.message)}</span>
                <span className="shrink-0 text-xs text-slate-400">{formatDate(n.createdAt, t.locale)}</span>
              </button>
            </form>
          </li>
        ))}
        {list.length === 0 && <li className="px-4 py-6 text-sm text-slate-500">{t("No notifications.")}</li>}
      </ul>
    </div>
  );
}
