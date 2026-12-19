import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserCircle,
  FileText,
  Building,
  BookOpen,
  User,
  ClipboardCheck,
  Monitor,
  BarChart3,
  Clock,
  Calendar,
  Wallet,
  Award,
  Settings,
  LogOut,
  ShieldCheck,
  Bell,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

type Role = string;

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "FINANCE_OFFICER", "INSTRUCTOR", "STUDENT"] },
  { to: "/users", label: "User Management", icon: Users, roles: ["SUPER_ADMIN", "ADMINISTRATOR"] },
  { to: "/students", label: "Students", icon: UserCircle, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "FINANCE_OFFICER", "INSTRUCTOR"] },
  { to: "/admissions", label: "Admissions", icon: FileText, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR"] },
  { to: "/departments", label: "Departments", icon: Building, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR"] },
  { to: "/programmes", label: "Programmes", icon: BookOpen, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR"] },
  { to: "/courses", label: "Courses", icon: BookOpen, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "INSTRUCTOR"] },
  { to: "/instructors", label: "Instructors", icon: User, roles: ["SUPER_ADMIN", "ADMINISTRATOR"] },
  { to: "/enrollments", label: "Enrolments", icon: ClipboardCheck, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "INSTRUCTOR"] },
  { to: "/learning", label: "Learning Management", icon: Monitor, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "INSTRUCTOR", "STUDENT"] },
  { to: "/assessments", label: "Assessments", icon: BarChart3, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "INSTRUCTOR"] },
  { to: "/attendance", label: "Attendance", icon: Clock, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "INSTRUCTOR"] },
  { to: "/timetable", label: "Timetable", icon: Calendar, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "INSTRUCTOR", "STUDENT"] },
  { to: "/finance", label: "Finance", icon: Wallet, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "FINANCE_OFFICER"] },
  { to: "/certificates", label: "Certificates", icon: Award, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "INSTRUCTOR", "STUDENT"] },
  { to: "/reports", label: "Reports", icon: FileText, roles: ["SUPER_ADMIN", "ADMINISTRATOR"] },
  { to: "/settings", label: "Settings", icon: Settings, roles: ["SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "FINANCE_OFFICER", "INSTRUCTOR", "STUDENT"] },
];

const ROLE_DISPLAY: Record<string, string> = {
  SUPER_ADMIN: "Super Administrator",
  ADMINISTRATOR: "Administrator",
  REGISTRAR: "Registrar",
  FINANCE_OFFICER: "Finance Officer",
  INSTRUCTOR: "Instructor",
  STUDENT: "Student",
};

export function AppShell() {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500">Loading session…</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-64 bg-navy text-white flex flex-col shrink-0 transition-transform duration-300 lg:relative lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } z-30`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-teal-400" />
            <div>
              <p className="font-semibold tracking-tight text-base">JubaSkills Hub</p>
              <p className="text-xs text-slate-300">Juba National Vocational</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white"
            aria-label="Close menu"
          >
            <span className="w-6 h-6 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </span>
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {allowedNav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/dashboard"}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                  isActive ? "bg-teal-600 text-white font-medium" : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          <div className="mb-3">
            <p className="text-xs text-slate-300 truncate">{user.fullName}</p>
            <p className="text-[11px] text-teal-300 mb-1">{ROLE_DISPLAY[user.role] ?? user.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between lg:px-8">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-navy rounded-lg hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              <span className="w-5 h-5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </span>
            </button>
            <h1 className="text-sm font-semibold text-navy hidden lg:block">
              Institutional Management & LMS
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              className="relative p-2 text-slate-500 hover:text-teal-600"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 ml-2">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-medium text-navy">{user.fullName}</p>
                <p className="text-[10px] text-slate-500">{ROLE_DISPLAY[user.role] ?? user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-500 hover:text-red-600"
                aria-label="Sign out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
