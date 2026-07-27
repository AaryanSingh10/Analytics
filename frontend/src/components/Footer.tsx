import { NavLink } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-line py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-ash md:flex-row">
        <span>© {new Date().getFullYear()} MailPilot AI — built as an open-source portfolio project.</span>
        <div className="flex gap-5">
          <NavLink to="/playground" className="hover:text-paper">
            Playground
          </NavLink>
          <NavLink to="/docs" className="hover:text-paper">
            Docs
          </NavLink>
          <NavLink to="/about" className="hover:text-paper">
            About
          </NavLink>
        </div>
      </div>
    </footer>
  );
}
