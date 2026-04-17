import { Link, useNavigate } from "react-router-dom";
import { Search, User as UserIcon, LogOut, Shield, Library } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const SiteHeader = () => {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="sticky top-0 z-50 glass-strong border-b border-border/50">
      <div className="container flex h-16 items-center gap-4">
        <Link to="/" className="flex items-center gap-2 font-display font-bold text-lg tracking-tight">
          <span className="inline-block h-7 w-7 rounded-md bg-gradient-brand shadow-glow" aria-hidden />
          <span>
            VIRTUA<span className="text-accent">VOID</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-4">
          <Link to="/" className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition">Home</Link>
          <Link to="/search" className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition">Browse</Link>
          <Link to="/gamers" className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition">Legends</Link>
        </nav>

        <form onSubmit={onSearch} className="relative ml-auto hidden sm:block w-72 max-w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search games..."
            className="pl-9 glass border-border/60 focus-visible:ring-primary"
          />
        </form>

        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full glass border border-border/60">
                <UserIcon className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="glass-strong">
              <DropdownMenuLabel className="truncate">{user.email || user.phone || "Player"}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/profile")}>
                <Library className="mr-2 h-4 w-4" /> My Library
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem onClick={() => navigate("/admin")}>
                  <Shield className="mr-2 h-4 w-4" /> Admin
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut}>
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button onClick={() => navigate("/auth")} className="bg-gradient-brand text-primary-foreground shadow-glow hover:opacity-90">
            Sign in
          </Button>
        )}
      </div>
    </header>
  );
};
