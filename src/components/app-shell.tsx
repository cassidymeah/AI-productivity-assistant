import { Link } from "@tanstack/react-router";
import { CalendarCheck, LayoutDashboard, Mail, Menu, Search, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/planner", label: "Task Planner", icon: CalendarCheck },
  { to: "/research", label: "Research Assistant", icon: Search },
  { to: "/email", label: "Email Generator", icon: Mail },
] as const;

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
        <Sparkles className="size-5" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block font-display text-[15px] font-semibold text-foreground">
          AI Workplace
        </span>
        <span className="block text-xs text-muted-foreground">Productivity Assistant</span>
      </span>
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          {...(onNavigate ? { onClick: onNavigate } : {})}
          activeOptions={{ exact: true }}
          className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          activeProps={{
            className:
              "bg-accent text-accent-foreground shadow-soft [&_svg]:text-primary",
          }}
        >
          <Icon className="size-[18px] shrink-0" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-8 p-5">
      <Brand />
      <div>
        <p className="mb-2 px-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">
          Workspace
        </p>
        <NavLinks {...(onNavigate ? { onNavigate } : {})} />
      </div>
      <div className="mt-auto rounded-3xl bg-gradient-blush p-4">
        <p className="font-display text-sm font-semibold text-foreground">Work smarter, gently.</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Three AI tools to plan your day, understand anything faster and write with confidence.
        </p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background bg-gradient-page bg-fixed">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 border-r border-sidebar-border bg-sidebar/80 backdrop-blur-xl lg:block">
        <SidebarBody />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Brand />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label="Open menu"
            className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground shadow-soft"
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-sidebar p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SidebarBody onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main className="lg:pl-68">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-10">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-semibold text-foreground sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
    </div>
  );
}

export function Panel({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={`rounded-3xl border border-border bg-card/90 p-5 shadow-soft backdrop-blur-sm sm:p-7 ${className}`}
    >
      {children}
    </section>
  );
}

export function GeneratingState({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-4 py-14 text-center">
      <span className="flex size-14 animate-pulse items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow">
        <Sparkles className="size-6" />
      </span>
      <p className="text-sm font-medium text-foreground">{label}</p>
      <p className="text-xs text-muted-foreground">This usually takes a few seconds.</p>
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-input bg-gradient-blush px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
        {icon}
      </span>
      <p className="font-display text-lg font-semibold text-foreground">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
