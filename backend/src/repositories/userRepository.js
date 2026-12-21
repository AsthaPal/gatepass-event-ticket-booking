const toUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  createdAt: row.created_at,
  passwordHash: row.password_hash,
});

/** Data access for users. Knows SQL, knows nothing about HTTP or business rules. */
export class UserRepository {
  constructor(db) {
    this.db = db;
  }

  create(data) {
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (@name, @email, @passwordHash, @role, @createdAt)`,
      )
      .run(data);
    const { passwordHash: _omit, ...user } = this.findById(Number(result.lastInsertRowid));
    return user;
  }

  findById(id) {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    return row && toUser(row);
  }

  findByEmail(email) {
    const row = this.db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    return row && toUser(row);
  }

  setRole(id, role) {
    this.db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id);
  }
}
