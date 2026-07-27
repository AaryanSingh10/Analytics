import { NavLink } from "react-router-dom";
import { cn } from "@/utils/cn";

const links = [
  { to: "/", label: "Home" },
  { to: "/playground", label: "Playground" },
  { to: "/docs", label: "Documentation" },
  { to: "/about", label: "About" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <NavLink to="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg gradient-btn text-sm">
            ✈
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-paper">
            MailPilot <span className="gradient-text">AI</span>
          </span>
        </NavLink>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-white/8 text-paper" : "text-ash hover:text-paper"
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <NavLink
          to="/playground"
          className="gradient-btn rounded-full px-4 py-2 text-sm font-medium text-white hover:brightness-110"
        >
          Try it free
        </NavLink>
      </div>
    </header>
  );
}
