package com.hmi.exp_inc_tracker.controller;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.hmi.exp_inc_tracker.dto.statistics.LedgerRowResponse;
import com.hmi.exp_inc_tracker.dto.statistics.StatisticsOverviewResponse;
import com.hmi.exp_inc_tracker.entity.User;
import com.hmi.exp_inc_tracker.enums.TransactionCategory;
import com.hmi.exp_inc_tracker.enums.TransactionType;
import com.hmi.exp_inc_tracker.service.StatisticsService;
import com.hmi.exp_inc_tracker.util.AuthenticatedUserService;
import com.hmi.exp_inc_tracker.util.StatisticsExportUtil;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/statistics")
@RequiredArgsConstructor
public class StatisticsController {
	private final StatisticsService statisticsService;
	private final AuthenticatedUserService authService;

	@GetMapping("/overview")
	public ResponseEntity<StatisticsOverviewResponse> overview(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency) {
		return ResponseEntity.ok(
				statisticsService.getOverview(startDate, endDate, accountId, currency, authService.getCurrentUser()));
	}

	private ResponseEntity<Map<String, Object>> analytics(String section, LocalDate start, LocalDate end,
			Long accountId, String currency, String interval) {
		return ResponseEntity.ok(statisticsService.getAnalytics(section, start, end, accountId, currency, interval,
				authService.getCurrentUser()));
	}

	@GetMapping("/balance/summary")
	public ResponseEntity<Map<String, Object>> balanceSummary(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency) {
		return analytics("balance/summary", startDate, endDate, accountId, currency, "DAILY");
	}

	@GetMapping("/balance/trend")
	public ResponseEntity<Map<String, Object>> balanceTrend(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency) {
		return analytics("balance/trend", startDate, endDate, accountId, currency, "DAILY");
	}

	@GetMapping("/cash-flow/summary")
	public ResponseEntity<Map<String, Object>> cashFlowSummary(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency) {
		return analytics("cash-flow/summary", startDate, endDate, accountId, currency, "MONTHLY");
	}

	@GetMapping("/cash-flow/trend")
	public ResponseEntity<Map<String, Object>> cashFlowTrend(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency,
			@RequestParam(defaultValue = "MONTHLY") String interval) {
		return analytics("cash-flow/trend", startDate, endDate, accountId, currency, interval);
	}

	@GetMapping("/cash-flow/comparison")
	public ResponseEntity<Map<String, Object>> cashFlowComparison(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency,
			@RequestParam(defaultValue = "MONTHLY") String interval) {
		return analytics("cash-flow/comparison", startDate, endDate, accountId, currency, interval);
	}

	@GetMapping("/spending/summary")
	public ResponseEntity<Map<String, Object>> spendingSummary(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency) {
		return analytics("spending/summary", startDate, endDate, accountId, currency, "DAILY");
	}

	@GetMapping("/spending/categories")
	public ResponseEntity<Map<String, Object>> spendingCategories(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency) {
		return analytics("spending/categories", startDate, endDate, accountId, currency, "MONTHLY");
	}

	@GetMapping("/spending/trend")
	public ResponseEntity<Map<String, Object>> spendingTrend(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency,
			@RequestParam(defaultValue = "MONTHLY") String interval) {
		return analytics("spending/trend", startDate, endDate, accountId, currency, interval);
	}

	@GetMapping("/assets")
	public ResponseEntity<Map<String, Object>> assets(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(defaultValue = "MMK") String currency) {
		return analytics("assets", startDate, endDate, accountId, currency, "MONTHLY");
	}

	@GetMapping("/ledger")
	public ResponseEntity<Page<LedgerRowResponse>> ledger(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(required = false) TransactionType type,
			@RequestParam(required = false) TransactionCategory category,
			@RequestParam(required = false) String keyword, @RequestParam(defaultValue = "MMK") String currency,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		return ResponseEntity.ok(statisticsService.getLedger(startDate, endDate, accountId, type, category, keyword,
				currency, PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)), Sort.unsorted()),
				authService.getCurrentUser()));
	}

	@GetMapping(value = { "/export/ledger", "/export/report" })
	public ResponseEntity<byte[]> exportLedger(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(required = false) Long accountId, @RequestParam(required = false) TransactionType type,
			@RequestParam(required = false) TransactionCategory category,
			@RequestParam(required = false) String keyword, @RequestParam(defaultValue = "MMK") String currency,
			@RequestParam(defaultValue = "CSV") String format) {
		List<LedgerRowResponse> rows = statisticsService.getLedger(startDate, endDate, accountId, type, category,
				keyword, currency, PageRequest.of(0, 10000), authService.getCurrentUser()).getContent();
		String selected = format == null ? "CSV" : format.toUpperCase();
		byte[] body;
		String filename;
		MediaType mediaType;
		if (selected.equals("EXCEL") || selected.equals("XLSX")) {
			body = StatisticsExportUtil.xlsx(rows);
			filename = "budget-bee-ledger.xlsx";
			mediaType = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
		} else if (selected.equals("PDF")) {
			body = StatisticsExportUtil.pdf(rows);
			filename = "budget-bee-ledger.pdf";
			mediaType = MediaType.APPLICATION_PDF;
		} else {
			body = StatisticsExportUtil.csv(rows);
			filename = "budget-bee-ledger.csv";
			mediaType = MediaType.parseMediaType("text/csv");
		}
		return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + filename)
				.contentType(mediaType).body(body);
	}
}
