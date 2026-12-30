import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { filterComments } from "@/lib/review/filter";
import { listComments } from "@/lib/review/store";
import { EXPORT_COLUMNS, toRow } from "@/lib/review/export";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const comments = filterComments(await listComments(), searchParams);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "5th Element — Internal Review Portal";
  const sheet = workbook.addWorksheet("Feedback");

  sheet.columns = EXPORT_COLUMNS.map((header) => ({
    header,
    width: header === "Comment" || header.startsWith("Suggested") ? 40 : 18,
  }));
  sheet.getRow(1).font = { bold: true };
  sheet.autoFilter = { from: "A1", to: `${String.fromCharCode(64 + EXPORT_COLUMNS.length)}1` };

  for (const c of comments) {
    sheet.addRow(toRow(c));
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="review-feedback-${Date.now()}.xlsx"`,
    },
  });
}
