package com.expense.repository;

import com.expense.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findAllByOrderByDateDescIdDesc();
    List<Transaction> findByTypeOrderByDateDescIdDesc(String type);
}
