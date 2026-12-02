package com.hmi.exp_inc_tracker.util;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import com.hmi.exp_inc_tracker.dto.statistics.LedgerRowResponse;

public final class StatisticsExportUtil {
	private StatisticsExportUtil() {
	}

	public static byte[] csv(List<LedgerRowResponse> rows) {
		StringBuilder b = new StringBuilder(
				"Date,Reference,Description,Type,Category,Account,Currency,Income,Expense,Amount\n");
		for (var r : rows)
			b.append(cell(r.date() == null ? "" : r.date().toString())).append(',').append(cell(r.reference()))
					.append(',').append(cell(r.description())).append(',').append(cell(r.type())).append(',')
					.append(cell(r.category())).append(',').append(cell(r.accountName())).append(',')
					.append(cell(r.currency())).append(',').append(r.income()).append(',').append(r.expense())
					.append(',').append(r.amount()).append('\n');
		return b.toString().getBytes(StandardCharsets.UTF_8);
	}

	private static String cell(String s) {
		return s == null ? "" : "\"" + s.replace("\"", "\"\"") + "\"";
	}

	public static byte[] xlsx(List<LedgerRowResponse> rows) {
		try {
			ByteArrayOutputStream out = new ByteArrayOutputStream();
			try (ZipOutputStream z = new ZipOutputStream(out, StandardCharsets.UTF_8)) {
				put(z, "[Content_Types].xml",
						"<?xml version=\"1.0\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/><Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/></Types>");
				put(z, "_rels/.rels",
						"<?xml version=\"1.0\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/></Relationships>");
				put(z, "xl/workbook.xml",
						"<?xml version=\"1.0\"?><workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\"><sheets><sheet name=\"Ledger\" sheetId=\"1\" r:id=\"rId1\"/></sheets></workbook>");
				put(z, "xl/_rels/workbook.xml.rels",
						"<?xml version=\"1.0\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/></Relationships>");
				StringBuilder sh = new StringBuilder(
						"<?xml version=\"1.0\"?><worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><sheetData>");
				String[][] data = new String[rows.size() + 1][10];
				data[0] = new String[] { "Date", "Reference", "Description", "Type", "Category", "Account", "Currency",
						"Income", "Expense", "Amount" };
				for (int i = 0; i < rows.size(); i++) {
					var r = rows.get(i);
					data[i + 1] = new String[] { str(r.date()), r.reference(), r.description(), r.type(), r.category(),
							r.accountName(), r.currency(), str(r.income()), str(r.expense()), str(r.amount()) };
				}
				for (int r = 0; r < data.length; r++) {
					sh.append("<row r=\"").append(r + 1).append("\">");
					for (int c = 0; c < 10; c++) {
						String col = column(c);
						sh.append("<c r=\"").append(col).append(r + 1).append("\" t=\"inlineStr\"><is><t>")
								.append(esc(data[r][c])).append("</t></is></c>");
					}
					sh.append("</row>");
				}
				sh.append("</sheetData></worksheet>");
				put(z, "xl/worksheets/sheet1.xml", sh.toString());
			}
			return out.toByteArray();
		} catch (IOException e) {
			throw new IllegalStateException("Excel export failed", e);
		}
	}

	private static String column(int n) {
		return String.valueOf((char) ('A' + n));
	}

	private static String str(Object o) {
		return o == null ? "" : o.toString();
	}

	private static String esc(String s) {
		return s == null ? ""
				: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
	}

	private static void put(ZipOutputStream z, String n, String s) throws IOException {
		z.putNextEntry(new ZipEntry(n));
		z.write(s.getBytes(StandardCharsets.UTF_8));
		z.closeEntry();
	}

	public static byte[] pdf(List<LedgerRowResponse> rows) {
		int pageSize = 52, pageCount = Math.max(1, (rows.size() + pageSize - 1) / pageSize);
		java.util.List<String> objects = new java.util.ArrayList<>();
		objects.add("<< /Type /Catalog /Pages 2 0 R >>");
		StringBuilder kids = new StringBuilder();
		for (int i = 0; i < pageCount; i++)
			kids.append(4 + i * 2).append(" 0 R ");
		objects.add("<< /Type /Pages /Kids [" + kids + "] /Count " + pageCount + " >>");
		objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
		for (int page = 0; page < pageCount; page++) {
			int pageObject = 4 + page * 2, contentObject = pageObject + 1;
			objects.add(
					"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents "
							+ contentObject + " 0 R >>");
			StringBuilder stream = new StringBuilder(
					"BT /F1 9 Tf 36 810 Td (Budget Bee - Transaction Ledger) Tj 0 -18 Td ");
			int from = page * pageSize, to = Math.min(rows.size(), from + pageSize);
			for (int i = from; i < to; i++) {
				LedgerRowResponse r = rows.get(i);
				String line = str(r.date()) + " | " + str(r.type()) + " | " + str(r.description()) + " | "
						+ str(r.amount());
				line = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)").replaceAll("[^\\x20-\\x7E]",
						"?");
				stream.append("(").append(line).append(") Tj 0 -14 Td ");
			}
			stream.append("ET");
			String content = stream.toString();
			objects.add("<< /Length " + content.getBytes(StandardCharsets.US_ASCII).length + " >>\nstream\n" + content
					+ "\nendstream");
		}
		StringBuilder pdf = new StringBuilder("%PDF-1.4\n");
		java.util.List<Integer> offsets = new java.util.ArrayList<>();
		for (int i = 0; i < objects.size(); i++) {
			offsets.add(pdf.toString().getBytes(StandardCharsets.US_ASCII).length);
			pdf.append(i + 1).append(" 0 obj\n").append(objects.get(i)).append("\nendobj\n");
		}
		int xref = pdf.toString().getBytes(StandardCharsets.US_ASCII).length;
		pdf.append("xref\n0 ").append(objects.size() + 1).append("\n0000000000 65535 f \n");
		for (int offset : offsets)
			pdf.append(String.format("%010d 00000 n \n", offset));
		pdf.append("trailer << /Size ").append(objects.size() + 1).append(" /Root 1 0 R >>\nstartxref\n").append(xref)
				.append("\n%%EOF");
		return pdf.toString().getBytes(StandardCharsets.US_ASCII);
	}

}
