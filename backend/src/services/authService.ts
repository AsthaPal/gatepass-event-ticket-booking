import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { Clock } from "../clock.js";
import type { User } from "../domain.js";
import { ConflictError, UnauthorizedError } from "../errors.js";
import type { UserRepository } from "../repositories/userRepository.js";

export interface AuthConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
}

export interface AuthResult {
  token: string;
  user: User;
}

const BCRYPT_ROUNDS = 10;
const BAD_LOGIN = "Email or password is incorrect";

/** Registration, login and token checks. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
    private readonly config: AuthConfig,
  ) {}

  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError("That email is already registered. Try signing in instead.");
    }
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "user",
      createdAt: this.clock.now().toISOString(),
    });
    return { token: this.sign(user), user };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const found = this.users.findByEmail(input.email);
    // Same message for unknown email and wrong password, so emails cannot be probed.
    if (!found || !(await bcrypt.compare(input.password, found.passwordHash))) {
      throw new UnauthorizedError(BAD_LOGIN);
    }
    const { passwordHash: _omit, ...user } = found;
    return { token: this.sign(user), user };
  }

  /**
   * Resolves a bearer token to the current user. The user is re-read from the
   * database so a deleted account or a changed role takes effect immediately.
   */
  authenticate(token: string): User {
    let userId: number;
    try {
      const payload = jwt.verify(token, this.config.jwtSecret) as jwt.JwtPayload;
      userId = Number(payload.sub);
    } catch {
      throw new UnauthorizedError("Your session has expired. Please sign in again.");
    }
    const found = this.users.findById(userId);
    if (!found) throw new UnauthorizedError("Your session has expired. Please sign in again.");
    const { passwordHash: _omit, ...user } = found;
    return user;
  }

  private sign(user: User): string {
    const options = { subject: String(user.id), expiresIn: this.config.jwtExpiresIn } as SignOptions;
    return jwt.sign({ role: user.role, name: user.name }, this.config.jwtSecret, options);
  }
}
