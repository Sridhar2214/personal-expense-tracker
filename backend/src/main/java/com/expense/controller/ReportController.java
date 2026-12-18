package com.expense.controller;

import com.expense.entity.Transaction;
import com.expense.repository.TransactionRepository;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final TransactionRepository txRepo;

    public ReportController(TransactionRepository txRepo) {
        this.txRepo = txRepo;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        List<Transaction> all = txRepo.findAll();
        double income = 0, expense = 0;
        Map<String, Double> categoryBreakdown = new LinkedHashMap<>();

        for (Transaction t : all) {
            if ("INCOME".equalsIgnoreCase(t.getType())) {
                income += t.getAmount();
            } else {
                expense += t.getAmount();
                categoryBreakdown.merge(t.getCategory(), t.getAmount(), Double::sum);
            }
        }
        double balance = income - expense;
        double savings = Math.max(0, balance * 0.4);
        int score = income > 0 ? Math.min(98, Math.max(40, (int) Math.round(((income - expense) / income) * 100) + 25)) : 80;

        Map<String, Object> res = new HashMap<>();
        res.put("totalIncome", income);
        res.put("totalExpense", expense);
        res.put("balance", balance);
        res.put("savings", savings);
        res.put("financeScore", score);
        res.put("expenseByCategory", categoryBreakdown);
        return res;
    }
}
