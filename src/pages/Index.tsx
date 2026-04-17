import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Flame, Trophy, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { GameCard } from "@/components/GameCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import heroBg from "@/assets/hero-bg.jpg";

type Game = {
  id: string; slug: string; title: string; publisher: string; genre: string;
  rating: number | null; player_count: number | null; trending_score: number | null; cover_url: string | null;
};
type Gamer = {
  id: string; name: string; handle: string; country: string | null;
  main_game: string; team: string | null; bio: string | null; avatar_url: string | null; followers: number | null;
};

const Index = () => {
  const navigate = useNavigate();
  const [trending, setTrending] = useState<Game[]>([]);
  const [top, setTop] = useState<Game[]>([]);
  const [gamers, setGamers] = useState<Gamer[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    document.title = "VIRTUA VOID — Top Games, Trailers & Live Trending";
    supabase.from("games").select("*").order("trending_score", { ascending: false }).limit(6)
      .then(({ data }) => setTrending(data ?? []));
    supabase.from("games").select("*").order("player_count", { ascending: false }).limit(8)
      .then(({ data }) => setTop(data ?? []));
    supabase.from("famous_gamers").select("*").order("followers", { ascending: false }).limit(6)
      .then(({ data }) => setGamers(data ?? []));
  }, []);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img src={heroBg} alt="" width={1920} height={1080} className="h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
        </div>
        <div className="absolute inset-0 -z-10 grid-bg opacity-40" />

        <div className="container relative py-24 md:py-36">
          <div className="max-w-3xl mx-auto text-center animate-fade-in">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider glass border border-border/60 mb-6">
              <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
              Live trending now
            </span>
            <h1 className="font-display font-bold text-5xl md:text-7xl lg:text-8xl leading-[1.05] tracking-tight mb-6">
              Enter the <span className="text-gradient-brand">VIRTUA VOID</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Discover the world's most-played games, watch trailers, save your library, and follow the legends who play them. Every download links to the official publisher.
            </p>

            <form onSubmit={onSearch} className="relative max-w-xl mx-auto mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search Counter-Strike, Elden Ring, Minecraft..."
                className="pl-12 pr-32 h-14 text-base glass-strong border-border/60 rounded-xl"
              />
              <Button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 h-10 bg-gradient-brand text-primary-foreground shadow-glow hover:opacity-90">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap justify-center gap-3 mt-8">
              <Link to="/search" className="text-sm text-muted-foreground hover:text-foreground transition">Browse all games</Link>
              <span className="text-muted-foreground">·</span>
              <Link to="/gamers" className="text-sm text-muted-foreground hover:text-foreground transition">Famous players</Link>
            </div>
          </div>
        </div>
      </section>

      {/* TRENDING */}
      <section className="container py-16 md:py-24 relative aurora-bg">
        <div className="relative flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display font-bold text-3xl md:text-4xl flex items-center gap-3">
              <Flame className="h-7 w-7 text-accent" />
              Trending right now
            </h2>
            <p className="text-muted-foreground mt-1">Live picks based on global player activity.</p>
          </div>
          <Link to="/search" className="hidden md:inline-flex items-center text-sm text-primary hover:underline">
            View all <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trending.map((g) => <GameCard key={g.id} game={g} />)}
        </div>
      </section>

      {/* TOP PLAYED */}
      <section className="container py-16 md:py-24">
        <div className="flex items-end justify-between mb-8">
          <h2 className="font-display font-bold text-3xl md:text-4xl">Most played worldwide</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {top.map((g) => <GameCard key={g.id} game={g} />)}
        </div>
      </section>

      {/* FAMOUS GAMERS */}
      <section className="container py-16 md:py-24 relative aurora-bg">
        <div className="relative mb-8">
          <h2 className="font-display font-bold text-3xl md:text-4xl flex items-center gap-3">
            <Trophy className="h-7 w-7 text-accent" />
            Legends of the void
          </h2>
          <p className="text-muted-foreground mt-1">Pros, streamers, and icons shaping global gaming.</p>
        </div>
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {gamers.map((p) => (
            <article key={p.id} className="glass glow-ring rounded-2xl p-6 animate-fade-in">
              <div className="flex items-start gap-4">
                <div className="h-14 w-14 rounded-xl bg-gradient-brand grid place-items-center font-display font-bold text-xl text-primary-foreground shadow-glow shrink-0">
                  {p.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-semibold text-lg leading-tight">{p.name}</h3>
                  <p className="text-xs text-muted-foreground font-mono">@{p.handle} · {p.country}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-4 line-clamp-3">{p.bio}</p>
              <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between text-xs">
                <span className="text-accent font-mono font-bold">{p.main_game}</span>
                {p.team && <span className="text-muted-foreground">Team {p.team}</span>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/50 py-10 mt-10">
        <div className="container text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} VIRTUA VOID. All download links route to official publisher stores.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
