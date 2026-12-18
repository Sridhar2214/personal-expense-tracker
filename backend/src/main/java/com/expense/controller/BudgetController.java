package com.expense.controller;

import com.expense.entity.Budget;
import com.expense.repository.BudgetRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {
    private final BudgetRepository repo;

    public BudgetController(BudgetRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Budget> getAll() {
        return repo.findAll();
    }

    @PostMapping
    public Budget save(@RequestBody Budget budget) {
        return repo.findByCategoryAndMonth(budget.getCategory(), budget.getMonth())
                .map(existing -> {
                    existing.setMonthlyLimit(budget.getMonthlyLimit());
                    return repo.save(existing);
                }).orElseGet(() -> repo.save(budget));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
