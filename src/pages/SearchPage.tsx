import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { GameCard } from "@/components/GameCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Game = {
  id: string; slug: string; title: string; publisher: string; genre: string;
  rating: number | null; player_count: number | null; trending_score: number | null; cover_url: string | null;
};

const GENRES = ["All", "FPS", "Battle Royale", "MOBA", "RPG", "Action RPG", "Action", "Sandbox"];

const SearchPage = () => {
  const [params, setParams] = useSearchParams();
  const [games, setGames] = useState<Game[]>([]);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [genre, setGenre] = useState(params.get("genre") ?? "All");
  const [loading, setLoading] = useState(true);

  useEffect(() => { document.title = "Browse games — VIRTUA VOID"; }, []);

  useEffect(() => {
    setLoading(true);
    let query = supabase.from("games").select("*").order("trending_score", { ascending: false });
    const term = params.get("q");
    const g = params.get("genre");
    if (term) query = query.or(`title.ilike.%${term}%,publisher.ilike.%${term}%,developer.ilike.%${term}%`);
    if (g && g !== "All") query = query.eq("genre", g);
    query.then(({ data }) => { setGames(data ?? []); setLoading(false); });
  }, [params]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set("q", q.trim());
    if (genre && genre !== "All") next.set("genre", genre);
    setParams(next);
  };

  const heading = useMemo(() => {
    const term = params.get("q");
    return term ? `Results for "${term}"` : "Browse games";
  }, [params]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="container py-10">
        <h1 className="font-display font-bold text-3xl md:text-4xl mb-6">{heading}</h1>

        <form onSubmit={onSubmit} className="glass rounded-2xl p-4 mb-8 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, publisher..." className="pl-9 glass border-border/60" />
          </div>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => (
              <button key={g} type="button" onClick={() => setGenre(g)}
                className={`px-3 py-1.5 text-xs rounded-full font-mono font-bold uppercase tracking-wider transition ${
                  genre === g ? "bg-gradient-brand text-primary-foreground shadow-glow" : "glass border border-border/60 text-muted-foreground hover:text-foreground"
                }`}>{g}</button>
            ))}
          </div>
          <Button type="submit" className="bg-gradient-brand text-primary-foreground shadow-glow">Apply</Button>
        </form>

        {loading ? (
          <p className="text-center text-muted-foreground py-20">Loading...</p>
        ) : games.length === 0 ? (
          <p className="text-center text-muted-foreground py-20">No games match your filters.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {games.map((g) => <GameCard key={g.id} game={g} />)}
          </div>
        )}
      </section>
    </div>
  );
};

export default SearchPage;
