# COINEST – Personal Expense Tracker (Full Stack)

Full-stack Personal Expense Tracker built with **Java Spring Boot**, **MySQL**, and **React (Vite)** featuring a modern **COINEST** mint/forest-green UI.

## Features
1. **Login & Registration** – Modern COINEST auth page (backed by MySQL).
2. **Dashboard** – Total balance, income, expenses, savings, Cashflow chart, Expense Breakdown chart, Finance Score & Recent Transactions.
3. **Income Management** – Add, edit, delete income records.
4. **Expense Management** – Add, edit, delete expense records.
5. **Budget Management** – Monthly category budgets with spending progress bars.
6. **Reports & Analytics** – Interactive Bar & Doughnut charts.
7. **Transaction History** – Search, filter by type/category, and transaction details modal.

## Step-by-Step Run Instructions

### 1. MySQL Database
Start MySQL and run:
```sql
CREATE DATABASE IF NOT EXISTS expense_tracker;
```
Update your MySQL username and password in `backend/src/main/resources/application.properties`.

### 2. Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
Runs at: `http://localhost:8080`

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open: `http://localhost:5173`
