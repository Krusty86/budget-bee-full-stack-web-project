package com.hmi.exp_inc_tracker.service_impl;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hmi.exp_inc_tracker.entity.FinancialAccount;
import com.hmi.exp_inc_tracker.entity.User;
import com.hmi.exp_inc_tracker.enums.SubscriptionStatus;
import com.hmi.exp_inc_tracker.exception.BadRequestException;
import com.hmi.exp_inc_tracker.repository.FinancialAccountRepository;
import com.hmi.exp_inc_tracker.repository.SubscriptionRepository;
import com.hmi.exp_inc_tracker.repository.TransactionRepository;
import com.hmi.exp_inc_tracker.service.FinancialAccountService;

import lombok.RequiredArgsConstructor;
import java.time.LocalDate;

import com.hmi.exp_inc_tracker.entity.Transaction;
import com.hmi.exp_inc_tracker.enums.TransactionType;
import com.hmi.exp_inc_tracker.enums.TransactionCategory;

@Service
@RequiredArgsConstructor
public class FinancialAccountServiceImpl implements FinancialAccountService {
	private final FinancialAccountRepository repo;
	private final TransactionRepository transactionRepo;
	private final SubscriptionRepository subRepo;

	@Override
	@Transactional
	public FinancialAccount addAccount(FinancialAccount account) {
		if (account == null) {
			throw new BadRequestException("Account details are required");
		}
		validateUser(account.getUser());
		validateAccountData(account);

		String normalizedName = account.getAccname().trim();
		if (repo.existsByUserIdAndAccnameIgnoreCase(account.getUser().getId(), normalizedName)) {
			throw new BadRequestException("An account with the name '" + normalizedName + "' already exists");
		}

		account.setId(null);
		account.setAccname(normalizedName);
		account.setCurrency(normalizeCurrency(account.getCurrency()));
		if (account.getBalance() == null) {
			account.setBalance(BigDecimal.ZERO);
		}

		return repo.save(account);
	}

	@Override
	@Transactional
	public FinancialAccount modifyAccount(Long id, FinancialAccount acc) {
		if (acc == null) {
			throw new BadRequestException("Account details are required");
		}
		validateUser(acc.getUser());
		validateAccountData(acc);

		FinancialAccount existing = repo.findById(id).orElseThrow(() -> new BadRequestException("Account not found"));

		if (!existing.getUser().getId().equals(acc.getUser().getId())) {
			throw new BadRequestException("You cannot modify another user's account");
		}

		String normalizedName = acc.getAccname().trim();
		if (repo.existsByUserIdAndAccnameIgnoreCaseAndIdNot(acc.getUser().getId(), normalizedName, id)) {
			throw new BadRequestException("An account with the name '" + normalizedName + "' already exists");
		}

		String normalizedCurrency = normalizeCurrency(acc.getCurrency());

		// Prevent currency or account type changes when transactions or subscriptions
		// exist
		boolean hasLinkedRecords = transactionRepo.hasAnyForAccount(id)
				|| subRepo.existsByAccountIdAndUserId(id, acc.getUser().getId());
		if (hasLinkedRecords && (!normalizedCurrency.equalsIgnoreCase(existing.getCurrency())
				|| existing.getAccount_type() != acc.getAccount_type())) {
			throw new BadRequestException(
					"Cannot change currency or account type while transactions or subscriptions are linked");
		}

		if (acc.getBalance() != null) {
			recordBalanceAdjustment(existing, acc.getBalance(), acc.getUser());

			existing.setBalance(acc.getBalance());
		}
		existing.setAccname(normalizedName);
		existing.setAccount_type(acc.getAccount_type());
		existing.setCurrency(normalizedCurrency);

		return repo.save(existing);
	}

	@Override
	@Transactional
	public void removeAccount(Long id, User user) {
		validateUser(user);

		FinancialAccount account = repo.findById(id).orElseThrow(() -> new BadRequestException("Account not found"));

		if (!account.getUser().getId().equals(user.getId())) {
			throw new BadRequestException("You cannot remove another user's account");
		}

		if (subRepo.existsByAccountIdAndUserIdAndStatus(id, user.getId(), SubscriptionStatus.ACTIVE)) {
			throw new BadRequestException(
					"Change or Cancel active recurring subscriptions before removing this account.");
		}

		repo.delete(account);
	}

	@Override
	public List<FinancialAccount> getAll(User user) {
		validateUser(user);
		return repo.findAllByUser(user);
	}

	private void validateAccountData(FinancialAccount account) {
		if (account.getAccname() == null || account.getAccname().isBlank()) {
			throw new BadRequestException("Account name is required");
		}
		if (account.getAccount_type() == null) {
			throw new BadRequestException("Account type is required");
		}
		if (account.getBalance() != null && account.getBalance().compareTo(BigDecimal.ZERO) < 0) {
			throw new BadRequestException("Opening balance cannot be negative");
		}
		normalizeCurrency(account.getCurrency());
	}

	private String normalizeCurrency(String currency) {
		if (currency == null || currency.trim().length() != 3) {
			throw new BadRequestException("Currency must be a 3-letter currency code");
		}
		return currency.trim().toUpperCase(Locale.ROOT);
	}

	private void validateUser(User user) {
		if (user == null || user.getId() == null) {
			throw new BadRequestException("Authenticated user is required");
		}
	}

	private void recordBalanceAdjustment(FinancialAccount account, BigDecimal newBalance, User user) {

		BigDecimal currentBalance = account.getBalance() == null ? BigDecimal.ZERO : account.getBalance();

		int comparison = newBalance.compareTo(currentBalance);

		// No adjustment needed if the balance hasn't changed.
		if (comparison == 0) {
			return;
		}

		BigDecimal difference = newBalance.subtract(currentBalance).abs();

		Transaction transaction = new Transaction();

		transaction.setUser(user);
		transaction.setAmount(difference);
		transaction.setTransactionDate(LocalDate.now());
		transaction.setCategory(TransactionCategory.OTHER);

		if (comparison > 0) {
			// Balance increased: record income.
			transaction.setTransaction_type(TransactionType.INCOME);
			transaction.setTo_account(account);
			transaction.setFrom_account(null);

			transaction.setNote("Account balance adjustment - Increase");

		} else {
			// Balance decreased: record expense.
			transaction.setTransaction_type(TransactionType.EXPENSE);
			transaction.setFrom_account(account);
			transaction.setTo_account(null);

			transaction.setNote("Account balance adjustment - Decrease");
		}

		transactionRepo.save(transaction);
	}
}