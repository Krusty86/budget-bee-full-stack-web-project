package com.hmi.exp_inc_tracker.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.hmi.exp_inc_tracker.entity.Transaction;
import com.hmi.exp_inc_tracker.enums.TransactionType;

public interface StatisticsRepository extends JpaRepository<Transaction, Long> {
	@Query("""
			select coalesce(sum(t.amount), 0) from Transaction t
			where t.user.id = :userId and t.transaction_type = :type
			and t.transactionDate between :start and :end
			and ((t.from_account is not null and lower(t.from_account.currency) = lower(:currency))
			  or (t.to_account is not null and lower(t.to_account.currency) = lower(:currency)))
			and (:accountId is null or t.from_account.id = :accountId or t.to_account.id = :accountId)
			""")
	BigDecimal sumByType(@Param("userId") Long userId, @Param("type") TransactionType type,
			@Param("start") LocalDate start, @Param("end") LocalDate end, @Param("currency") String currency,
			@Param("accountId") Long accountId);

	@Query("""
			select count(t) from Transaction t where t.user.id = :userId
			and t.transactionDate between :start and :end
			and (:accountId is null or t.from_account.id = :accountId or t.to_account.id = :accountId)
			""")
	long countInRange(@Param("userId") Long userId, @Param("start") LocalDate start, @Param("end") LocalDate end,
			@Param("accountId") Long accountId);

	@Query("""
			select t.category, coalesce(sum(t.amount), 0) from Transaction t
			where t.user.id = :userId and t.transaction_type in :types
			and t.transactionDate between :start and :end
			and t.from_account is not null and lower(t.from_account.currency) = lower(:currency)
			and (:accountId is null or t.from_account.id = :accountId)
			group by t.category order by sum(t.amount) desc
			""")
	List<Object[]> spendingByCategory(@Param("userId") Long userId, @Param("types") List<TransactionType> types,
			@Param("start") LocalDate start, @Param("end") LocalDate end, @Param("currency") String currency,
			@Param("accountId") Long accountId);

	@Query("""
			select t from Transaction t
			left join fetch t.from_account
			left join fetch t.to_account
			where t.user.id = :userId and t.transactionDate between :start and :end
			and (:accountId is null or t.from_account.id = :accountId or t.to_account.id = :accountId)
			and (:type is null or t.transaction_type = :type)
			and (:category is null or t.category = :category)
			and (:keyword is null or lower(coalesce(t.note, '')) like lower(concat('%', :keyword, '%')))
			and (:currency is null or lower(coalesce(t.from_account.currency, t.to_account.currency)) = lower(:currency))
			order by t.transactionDate desc, t.id desc
			""")
	Page<Transaction> searchLedger(@Param("userId") Long userId, @Param("start") LocalDate start,
			@Param("end") LocalDate end, @Param("accountId") Long accountId, @Param("type") TransactionType type,
			@Param("category") com.hmi.exp_inc_tracker.enums.TransactionCategory category,
			@Param("keyword") String keyword, @Param("currency") String currency, Pageable pageable);
}
