import { useEffect, useState } from "react";
import { ExternalLink, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";

type Gamer = {
  id: string; name: string; handle: string; country: string | null;
  main_game: string; team: string | null; bio: string | null;
  twitch_url: string | null; youtube_url: string | null; followers: number | null;
};

const fmt = (n: number | null) => {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return `${n}`;
};

const Gamers = () => {
  const [gamers, setGamers] = useState<Gamer[]>([]);

  useEffect(() => {
    document.title = "Legends — VIRTUA VOID";
    supabase.from("famous_gamers").select("*").order("followers", { ascending: false })
      .then(({ data }) => setGamers(data ?? []));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="container py-12">
        <div className="flex items-center gap-3 mb-2">
          <Trophy className="h-7 w-7 text-accent" />
          <h1 className="font-display font-bold text-3xl md:text-5xl">Legends of the Void</h1>
        </div>
        <p className="text-muted-foreground mb-10">The pros, streamers, and icons defining global gaming culture.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {gamers.map((p) => (
            <article key={p.id} className="glass glow-ring rounded-2xl p-6 animate-fade-in">
              <div className="flex items-start gap-4 mb-4">
                <div className="h-16 w-16 rounded-2xl bg-gradient-brand grid place-items-center font-display font-bold text-2xl text-primary-foreground shadow-glow shrink-0">
                  {p.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display font-semibold text-lg leading-tight">{p.name}</h2>
                  <p className="text-xs text-muted-foreground font-mono">@{p.handle}{p.country && ` · ${p.country}`}</p>
                  <p className="text-xs text-accent font-mono font-bold mt-1">{p.main_game}{p.team && ` · ${p.team}`}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">{p.bio}</p>
              <div className="flex items-center justify-between pt-4 border-t border-border/50">
                <span className="text-sm font-mono"><strong>{fmt(p.followers)}</strong> <span className="text-muted-foreground">followers</span></span>
                <div className="flex gap-2">
                  {p.twitch_url && <a href={p.twitch_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">Twitch <ExternalLink className="h-3 w-3" /></a>}
                  {p.youtube_url && <a href={p.youtube_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">YouTube <ExternalLink className="h-3 w-3" /></a>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Gamers;
