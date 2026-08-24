# Persistent Priority Queue (PostgreSQL + Node.js)

A reliable, database-backed Persistent Priority Queue implementation built with Node.js and PostgreSQL.

## Implementation Overview

In standard memory-based priority queues, binary heaps or Fibonacci heaps offer $O(\log N)$ operations, but state is lost when the process terminates.

This implementation uses **PostgreSQL** for persistence and maintains performance through database indexing and transaction safety:

1. **B-Tree Indexing ($O(\log N)$)**: A compound index on `(priority ASC, created_at ASC)` allows PostgreSQL to quickly look up and fetch min/max priority items without performing full table scans.
2. **Concurrent Safety**: `extract_min` and `extract_max` operations execute inside an explicit SQL transaction using `FOR UPDATE SKIP LOCKED`. This allows multiple consumer workers to process jobs concurrently without locking issues or duplicate job consumption.
3. **Tie-Breaking**: When two items share the same priority value, the `created_at` timestamp guarantees First-In-First-Out (FIFO) processing order.

---

## Real-World Use Cases

1. **Asynchronous Job & Task Schedulers**: Prioritizing time-sensitive tasks (like sending OTPs or critical security alerts) over low-priority background jobs (like batch email notifications or daily database cleanups).
2. **Order Processing Systems**: E-commerce or food delivery platforms processing high-tier customer orders ahead of standard request queues.
3. **Rate Limiting & Traffic Management**: Distributing API request execution windows dynamically based on user subscription tiers (e.g., Enterprise vs. Free tier).
4. **Graph Algorithms**: Serving as persistent storage for routing and pathfinding algorithms like Dijkstra's Algorithm in distributed spatial mapping services.

---

## Setup & Running

### Prerequisites
- Node.js (>= 16.x)
- PostgreSQL database

### Run with Local PostgreSQL / Docker
```bash
# Start a local Postgres container
docker run --name priority-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres