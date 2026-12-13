import type { Db } from "../db/database.js";
import type { Role, User, UserWithPassword } from "../domain.js";

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

const toUser = (row: UserRow): UserWithPassword => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  createdAt: row.created_at,
  passwordHash: row.password_hash,
});

/** Data access for users. Knows SQL, knows nothing about HTTP or business rules. */
export class UserRepository {
  constructor(private readonly db: Db) {}

  create(data: { name: string; email: string; passwordHash: string; role: Role; createdAt: string }): User {
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (@name, @email, @passwordHash, @role, @createdAt)`,
      )
      .run(data);
    const { passwordHash: _omit, ...user } = this.findById(Number(result.lastInsertRowid))!;
    return user;
  }

  findById(id: number): UserWithPassword | undefined {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
    return row && toUser(row);
  }

  findByEmail(email: string): UserWithPassword | undefined {
    const row = this.db.prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
    return row && toUser(row);
  }

  setRole(id: number, role: Role): void {
    this.db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id);
  }
}
