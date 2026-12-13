import { NavLink, Outlet } from "react-router";
import { useAuth } from "../lib/auth";
import { Logo } from "./Logo";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium transition-colors ${
    isActive ? "bg-raised text-ink" : "text-ink-soft hover:text-ink"
  }`;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-lime focus:px-3 focus:py-2 focus:text-night"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-night/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 md:px-8">
          <NavLink to="/" aria-label="Gatepass home" className="min-h-11 content-center">
            <Logo />
          </NavLink>

          {user && (
            <>
              <nav
                aria-label="Main"
                className="order-last -mx-1 flex w-full gap-1 overflow-x-auto rounded-full border border-line p-1 sm:order-none sm:mx-0 sm:w-auto"
              >
                <NavLink to="/" end className={navClass}>
                  What's on
                </NavLink>
                <NavLink to="/bookings" className={navClass}>
                  My bookings
                </NavLink>
                {user.role === "admin" && (
                  <NavLink to="/admin" className={navClass}>
                    Manage events
                  </NavLink>
                )}
              </nav>

              <div className="ml-auto flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-9 w-9 place-items-center rounded-full bg-lime text-sm font-semibold text-night"
                >
                  {initials(user.name)}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="label-mono text-ink-faint">{user.role === "admin" ? "Admin" : "Member"}</p>
                </div>
                <button type="button" onClick={logout} className="btn btn-ghost min-h-10 px-3 text-sm">
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 md:px-8 md:py-12">
        <Outlet />
      </main>
      <footer className="border-t border-line">
  <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 md:flex-row md:items-end md:justify-between md:px-8">

    <div>
      <Logo />

      <p className="mt-3 text-sm text-ink-soft">
        Built by{" "}
        <span className="font-semibold text-ink">
          Astha Kumari
        </span>
      </p>

      <p className="mt-2 text-sm font-medium text-ink">
        Contact / Support
      </p>

      <div className="mt-2 flex flex-col gap-2 text-sm text-ink-soft">
        <a
          href="asthapal744@gmail.com"
          className="hover:text-ink"
        >
          Email:  asthapal744@gmail.com
        </a>

        <a
          href="tel:+916200598273"
          className="hover:text-ink"
        >
          Phone: +91 6200598273
        </a>
      </div>
    </div>

    <p className="label-mono text-ink-faint">
      Photographs: Unsplash · {new Date().getFullYear()}
    </p>

  </div>
</footer>

     
    </div>
  );
}
