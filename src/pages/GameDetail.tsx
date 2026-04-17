import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Star, Users, Calendar, Code2, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SaveButton } from "@/components/SaveButton";
import { Button } from "@/components/ui/button";
import { coverFor } from "@/lib/covers";

type Game = {
  id: string; slug: string; title: string; publisher: string; developer: string | null;
  genre: string; description: string; cover_url: string | null; trailer_youtube_id: string | null;
  screenshots: string[] | null; rating: number | null; release_year: number | null;
  player_count: number | null; steam_url: string | null; epic_url: string | null;
  playstation_url: string | null; xbox_url: string | null; nintendo_url: string | null; official_url: string | null;
};

const stores: Array<{ key: keyof Game; label: string; color: string }> = [
  { key: "steam_url", label: "Steam", color: "bg-[#1b2838] text-white hover:opacity-90" },
  { key: "epic_url", label: "Epic Games", color: "bg-foreground text-background hover:opacity-90" },
  { key: "playstation_url", label: "PlayStation", color: "bg-[#0070d1] text-white hover:opacity-90" },
  { key: "xbox_url", label: "Xbox", color: "bg-[#107c10] text-white hover:opacity-90" },
  { key: "nintendo_url", label: "Nintendo", color: "bg-[#e60012] text-white hover:opacity-90" },
];

const GameDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    supabase.from("games").select("*").eq("slug", slug).maybeSingle()
      .then(({ data }) => {
        setGame(data as Game | null);
        setLoading(false);
        if (data) document.title = `${data.title} — VIRTUA VOID`;
      });
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen bg-background"><SiteHeader /><div className="container py-20 text-center text-muted-foreground">Loading...</div></div>
  );
  if (!game) return (
    <div className="min-h-screen bg-background"><SiteHeader /><div className="container py-20 text-center"><p className="text-muted-foreground mb-4">Game not found.</p><Link to="/" className="text-primary hover:underline">Back to home</Link></div></div>
  );

  const cover = coverFor(game.genre, game.cover_url);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0 -z-10 h-[60vh]">
          <img src={cover} alt="" width={1920} height={1080} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/70 to-background" />
        </div>

        <div className="container pt-8 pb-16">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-8">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>

          <div className="grid lg:grid-cols-[420px_1fr] gap-8 items-start">
            <div className="glass rounded-2xl overflow-hidden shadow-elevated">
              <img src={cover} alt={`${game.title} cover`} width={1280} height={720} className="w-full aspect-video object-cover" />
            </div>

            <div className="animate-fade-in">
              <span className="inline-block px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md glass-strong mb-4">{game.genre}</span>
              <h1 className="font-display font-bold text-4xl md:text-6xl tracking-tight mb-3">{game.title}</h1>
              <p className="text-muted-foreground mb-6">By {game.publisher}{game.developer && ` · ${game.developer}`}</p>

              <div className="flex flex-wrap gap-6 mb-6 text-sm">
                <span className="flex items-center gap-2"><Star className="h-4 w-4 fill-accent text-accent" /><strong className="font-mono">{(game.rating ?? 0).toFixed(1)}</strong>/10</span>
                <span className="flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4" />{game.player_count?.toLocaleString() ?? "—"} players</span>
                <span className="flex items-center gap-2 text-muted-foreground"><Calendar className="h-4 w-4" />{game.release_year ?? "—"}</span>
                {game.developer && <span className="flex items-center gap-2 text-muted-foreground"><Code2 className="h-4 w-4" />{game.developer}</span>}
              </div>

              <p className="text-base md:text-lg leading-relaxed mb-8 max-w-2xl">{game.description}</p>

              <div className="flex flex-wrap gap-3 mb-4">
                {stores.map((s) => {
                  const url = game[s.key] as string | null;
                  if (!url) return null;
                  return (
                    <a key={s.label} href={url} target="_blank" rel="noopener noreferrer">
                      <Button className={`${s.color} font-semibold shadow-elevated`}>
                        {s.label} <ExternalLink className="ml-2 h-4 w-4" />
                      </Button>
                    </a>
                  );
                })}
                {game.official_url && (
                  <a href={game.official_url} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" className="glass border-border/60">
                      Official site <ExternalLink className="ml-2 h-4 w-4" />
                    </Button>
                  </a>
                )}
                <SaveButton gameId={game.id} />
              </div>
              <p className="text-xs text-muted-foreground">Download links route directly to the official publisher's store page.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Trailer */}
      {game.trailer_youtube_id && (
        <section className="container py-12">
          <h2 className="font-display font-bold text-2xl md:text-3xl mb-6">Official trailer</h2>
          <div className="glass rounded-2xl overflow-hidden aspect-video shadow-elevated">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${game.trailer_youtube_id}`}
              title={`${game.title} trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        </section>
      )}

      {/* Screenshots */}
      {game.screenshots && game.screenshots.length > 0 && (
        <section className="container py-12">
          <h2 className="font-display font-bold text-2xl md:text-3xl mb-6">Screenshots</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {game.screenshots.map((url, i) => (
              <div key={i} className="glass rounded-xl overflow-hidden aspect-video">
                <img src={url} alt={`${game.title} screenshot ${i + 1}`} loading="lazy" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="border-t border-border/50 py-10 mt-16">
        <div className="container text-center text-sm text-muted-foreground">© {new Date().getFullYear()} VIRTUA VOID</div>
      </footer>
    </div>
  );
};

export default GameDetail;
