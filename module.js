const { Pool } = require('pg');

class PersistentPriorityQueue {
  constructor(dbConfig = {}, tableName = 'priority_queue') {
    this.tableName = tableName;
    
    // Allow using existing pool instance or creating new connection config
    if (dbConfig instanceof Pool) {
      this.pool = dbConfig;
    } else {
      this.pool = new Pool({
        host: dbConfig.host || process.env.DB_HOST || 'localhost',
        user: dbConfig.user || process.env.DB_USER || 'postgres',
        password: dbConfig.password || process.env.DB_PASS || 'postgres',
        database: dbConfig.database || process.env.DB_NAME || 'postgres',
        port: dbConfig.port || process.env.DB_PORT || 5432,
      });
    }
  }

  // Ensures table and compound indexes exist
  async initialize() {
    const sql = `
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id VARCHAR(255) PRIMARY KEY,
        priority NUMERIC NOT NULL,
        payload JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_${this.tableName}_order 
      ON ${this.tableName} (priority ASC, created_at ASC);
    `;
    await this.pool.query(sql);
  }

  // Inserts a new task or updates if ID already exists
  async insert(id, priority, payload = {}) {
    const query = `
      INSERT INTO ${this.tableName} (id, priority, payload)
      VALUES ($1, $2, $3)
      ON CONFLICT (id) 
      DO UPDATE SET priority = EXCLUDED.priority, payload = EXCLUDED.payload;
    `;
    const result = await this.pool.query(query, [id, priority, JSON.stringify(payload)]);
    return result.rowCount > 0;
  }

  // Extracts item with minimum priority value (lowest number = highest priority)
  async extract_min() {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      
      const selectQuery = `
        SELECT id, priority, payload, created_at
        FROM ${this.tableName}
        ORDER BY priority ASC, created_at ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED;
      `;
      const res = await client.query(selectQuery);
      
      if (res.rows.length === 0) {
        await client.query('COMMIT');
        return null;
      }

      const item = res.rows[0];
      await client.query(`DELETE FROM ${this.tableName} WHERE id = $1;`, [item.id]);
      await client.query('COMMIT');
      
      return item;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // Extracts item with maximum priority value
  async extract_max() {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      
      const selectQuery = `
        SELECT id, priority, payload, created_at
        FROM ${this.tableName}
        ORDER BY priority DESC, created_at ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED;
      `;
      const res = await client.query(selectQuery);
      
      if (res.rows.length === 0) {
        await client.query('COMMIT');
        return null;
      }

      const item = res.rows[0];
      await client.query(`DELETE FROM ${this.tableName} WHERE id = $1;`, [item.id]);
      await client.query('COMMIT');
      
      return item;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // Returns the min priority item without deleting it
  async peek() {
    const query = `
      SELECT id, priority, payload, created_at
      FROM ${this.tableName}
      ORDER BY priority ASC, created_at ASC
      LIMIT 1;
    `;
    const res = await this.pool.query(query);
    return res.rows.length > 0 ? res.rows[0] : null;
  }

  // Updates priority value of an existing item
  async update(id, newPriority) {
    const query = `
      UPDATE ${this.tableName}
      SET priority = $1
      WHERE id = $2;
    `;
    const res = await this.pool.query(query, [newPriority, id]);
    return res.rowCount > 0;
  }

  // Removes an item by ID
  async delete(id) {
    const query = `
      DELETE FROM ${this.tableName}
      WHERE id = $1;
    `;
    const res = await this.pool.query(query, [id]);
    return res.rowCount > 0;
  }

  // Checks if queue has any active items
  async is_empty() {
    const query = `SELECT EXISTS (SELECT 1 FROM ${this.tableName}) as data_exists;`;
    const res = await this.pool.query(query);
    return !res.rows[0].data_exists;
  }

  // Closes connection pool gracefully
  async close() {
    await this.pool.end();
  }
}

module.exports = PersistentPriorityQueue;