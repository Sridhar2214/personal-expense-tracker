package com.expense.controller;

import com.expense.entity.Transaction;
import com.expense.repository.TransactionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {
    private final TransactionRepository repo;

    public TransactionController(TransactionRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Transaction> getAll(@RequestParam(required = false) String type) {
        if (type != null && !type.isBlank()) {
            return repo.findByTypeOrderByDateDescIdDesc(type.toUpperCase());
        }
        return repo.findAllByOrderByDateDescIdDesc();
    }

    @PostMapping
    public Transaction create(@RequestBody Transaction tx) {
        if (tx.getStatus() == null || tx.getStatus().isBlank()) tx.setStatus("Completed");
        if (tx.getAccount() == null || tx.getAccount().isBlank()) tx.setAccount("Platinum Plus Visa");
        return repo.save(tx);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Transaction> update(@PathVariable Long id, @RequestBody Transaction updated) {
        return repo.findById(id).map(tx -> {
            tx.setTitle(updated.getTitle());
            tx.setAmount(updated.getAmount());
            tx.setType(updated.getType());
            tx.setCategory(updated.getCategory());
            tx.setAccount(updated.getAccount());
            tx.setStatus(updated.getStatus());
            tx.setDate(updated.getDate());
            tx.setNote(updated.getNote());
            return ResponseEntity.ok(repo.save(tx));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!repo.existsById(id)) return ResponseEntity.notFound().build();
        repo.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
