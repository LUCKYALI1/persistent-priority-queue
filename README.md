# Persistent Priority Queue

A Node.js implementation of a persistent priority queue backed by PostgreSQL.

## Overview & Implementation Note

Standard in-memory priority queues lose data when the process exits. To make the queue persistent while maintaining good performance:

1. **Storage & Sorting**: Data is stored in a PostgreSQL table with a compound index on `(priority ASC, created_at ASC)`. This allows fast retrieval of minimum or maximum priority items without scanning the full table.
2. **Concurrency Safety**: The `extract_min` and `extract_max` operations execute inside an explicit SQL transaction using `FOR UPDATE SKIP LOCKED`. This allows multiple workers to consume items simultaneously without race conditions or duplicate processing.
3. **Tie-Breaking**: If two tasks have the same priority level, the `created_at` timestamp resolves ties in First-In-First-Out (FIFO) order.

---

## Real-World Use Cases

- **Background Job Queues**: Executing time-sensitive tasks (like sending OTPs) before low-priority tasks (like daily reports).
- **Food Delivery / E-Commerce**: Prioritizing VIP order processing or urgent delivery assignments ahead of standard orders.
- **API Rate Limiting**: Allocating higher request capacity to premium subscription tiers over free tier users.

---

## Project Structure

```text
persistent-priority-queue/
├── package.json     # Project metadata and dependencies (pg)
├── init.sql         # Database schema and index initialization
├── module.js        # Main PersistentPriorityQueue class implementation
├── example.js       # Test script demonstrating queue operations
└── README.md        # Documentation
