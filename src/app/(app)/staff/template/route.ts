import writeXlsxFile from "write-excel-file/node";
import { type NextRequest } from "next/server";
import { canManage, getCurrentUser } from "@/lib/auth";
import { isLang, LANG_COOKIE, makeT } from "@/lib/i18n";
import { importColumns } from "../import-columns";

/** Blank rows ready for typing, with the text columns kept as typed. */
const ROWS = 500;

/** The staff import template: the heading row in the user's language, the required columns in yellow. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.org || !canManage(user)) return new Response("Unauthorized", { status: 401 });
  const langCookie = req.cookies.get(LANG_COOKIE)?.value;
  const lang = isLang(langCookie) ? langCookie : "en";
  const t = makeT(lang);
  const cols = importColumns(t);
  const head = cols.map((c) => ({
    value: c.label,
    fontWeight: "bold" as const,
    backgroundColor: c.required ? "#FFE699" : "#E7E6E6",
    borderColor: "#A6A6A6",
    borderStyle: "thin" as const,
  }));
  const blank = cols.map((c) => (c.text ? { type: String, value: "", format: "@" } : null));
  const file = await writeXlsxFile([head, ...Array.from({ length: ROWS }, () => blank)], {
    sheet: t("Staff"),
    rightToLeft: lang === "ar",
    stickyRowsCount: 1,
    columns: cols.map((c) => ({ width: c.width })),
  }).toBuffer();
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="staff-template.xlsx"`,
    },
  });
}
