import { Link } from "react-router-dom";
import { Star, Users, Flame } from "lucide-react";
import { coverFor } from "@/lib/covers";

type Game = {
  id: string;
  slug: string;
  title: string;
  publisher: string;
  genre: string;
  rating: number | null;
  player_count: number | null;
  trending_score: number | null;
  cover_url: string | null;
};

const fmtPlayers = (n: number | null) => {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return `${n}`;
};

export const GameCard = ({ game }: { game: Game }) => {
  return (
    <Link
      to={`/game/${game.slug}`}
      className="group glass glow-ring rounded-2xl overflow-hidden flex flex-col animate-fade-in"
    >
      <div className="relative aspect-video overflow-hidden">
        <img
          src={coverFor(game.genre, game.cover_url)}
          alt={`${game.title} cover art`}
          loading="lazy"
          width={1280}
          height={720}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/10 to-transparent" />
        <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md glass-strong">
          {game.genre}
        </span>
        {(game.trending_score ?? 0) >= 90 && (
          <span className="absolute top-3 right-3 px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-gradient-accent text-accent-foreground flex items-center gap-1 shadow-amber">
            <Flame className="h-3 w-3" /> Hot
          </span>
        )}
      </div>
      <div className="p-5 flex flex-col gap-2 flex-1">
        <h3 className="font-display font-semibold text-lg leading-tight">{game.title}</h3>
        <p className="text-xs text-muted-foreground">{game.publisher}</p>
        <div className="mt-auto pt-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-accent font-mono font-bold">
            <Star className="h-4 w-4 fill-current" />
            {(game.rating ?? 0).toFixed(1)}
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Users className="h-4 w-4" />
            {fmtPlayers(game.player_count)}
          </span>
        </div>
      </div>
    </Link>
  );
};
