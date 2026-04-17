import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Shield, Plus, Trash2, Pencil, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

type Game = {
  id: string; slug: string; title: string; publisher: string; developer: string | null;
  genre: string; description: string; trailer_youtube_id: string | null;
  rating: number | null; release_year: number | null; player_count: number | null;
  trending_score: number | null; is_featured: boolean | null;
  steam_url: string | null; epic_url: string | null; playstation_url: string | null;
  xbox_url: string | null; nintendo_url: string | null; official_url: string | null;
  cover_url: string | null;
};
type Gamer = {
  id: string; name: string; handle: string; country: string | null; main_game: string;
  team: string | null; bio: string | null; twitch_url: string | null; youtube_url: string | null; followers: number | null;
};

const blankGame: Partial<Game> = {
  title: "", slug: "", publisher: "", developer: "", genre: "Action", description: "",
  trailer_youtube_id: "", rating: 0, release_year: new Date().getFullYear(),
  player_count: 0, trending_score: 0, is_featured: false,
  steam_url: "", epic_url: "", playstation_url: "", xbox_url: "", nintendo_url: "", official_url: "", cover_url: "",
};

const Admin = () => {
  const { user, loading, isAdmin } = useAuth();
  const [games, setGames] = useState<Game[]>([]);
  const [gamers, setGamers] = useState<Gamer[]>([]);
  const [editGame, setEditGame] = useState<Partial<Game> | null>(null);
  const [editGamer, setEditGamer] = useState<Partial<Gamer> | null>(null);

  useEffect(() => { document.title = "Admin — VIRTUA VOID"; }, []);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const load = async () => {
    const [g, p] = await Promise.all([
      supabase.from("games").select("*").order("title"),
      supabase.from("famous_gamers").select("*").order("name"),
    ]);
    setGames(g.data ?? []);
    setGamers(p.data ?? []);
  };

  if (loading) return <div className="min-h-screen bg-background"><SiteHeader /><div className="container py-20 text-center text-muted-foreground">Loading...</div></div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <div className="min-h-screen bg-background"><SiteHeader /><div className="container py-20 text-center"><Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" /><h2 className="font-display text-2xl font-bold">Admins only</h2><p className="text-muted-foreground mt-2">You don't have access to this area.</p></div></div>;

  const saveGame = async () => {
    if (!editGame) return;
    const { id, ...payload } = editGame;
    if (!payload.title || !payload.slug || !payload.publisher || !payload.genre || !payload.description) {
      return toast.error("Title, slug, publisher, genre, description are required");
    }
    const { error } = id
      ? await supabase.from("games").update(payload).eq("id", id)
      : await supabase.from("games").insert(payload as Game);
    if (error) toast.error(error.message);
    else { toast.success("Saved"); setEditGame(null); load(); }
  };

  const deleteGame = async (id: string) => {
    if (!confirm("Delete this game?")) return;
    const { error } = await supabase.from("games").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); load(); }
  };

  const saveGamer = async () => {
    if (!editGamer) return;
    const { id, ...payload } = editGamer;
    if (!payload.name || !payload.handle || !payload.main_game) return toast.error("Name, handle, main_game required");
    const { error } = id
      ? await supabase.from("famous_gamers").update(payload).eq("id", id)
      : await supabase.from("famous_gamers").insert(payload as Gamer);
    if (error) toast.error(error.message);
    else { toast.success("Saved"); setEditGamer(null); load(); }
  };

  const deleteGamer = async (id: string) => {
    if (!confirm("Delete this gamer?")) return;
    const { error } = await supabase.from("famous_gamers").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); load(); }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="container py-10">
        <div className="flex items-center gap-3 mb-2"><Shield className="h-7 w-7 text-accent" /><h1 className="font-display font-bold text-3xl md:text-4xl">Admin dashboard</h1></div>
        <p className="text-muted-foreground mb-8">Manage games, trailers, ratings, and famous gamers.</p>

        <Tabs defaultValue="games">
          <TabsList className="glass mb-6">
            <TabsTrigger value="games">Games ({games.length})</TabsTrigger>
            <TabsTrigger value="gamers">Famous gamers ({gamers.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="games">
            <Button onClick={() => setEditGame(blankGame)} className="mb-4 bg-gradient-brand text-primary-foreground shadow-glow"><Plus className="mr-2 h-4 w-4" />Add game</Button>
            <div className="glass rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-border/50"><tr className="text-left">
                  <th className="p-3">Title</th><th className="p-3">Genre</th><th className="p-3">Rating</th><th className="p-3">Players</th><th className="p-3">Trend</th><th className="p-3 text-right">Actions</th>
                </tr></thead>
                <tbody>
                  {games.map((g) => (
                    <tr key={g.id} className="border-b border-border/30 last:border-0">
                      <td className="p-3 font-medium">{g.title}</td>
                      <td className="p-3 text-muted-foreground">{g.genre}</td>
                      <td className="p-3 font-mono">{g.rating?.toFixed(1)}</td>
                      <td className="p-3 font-mono text-muted-foreground">{g.player_count?.toLocaleString()}</td>
                      <td className="p-3 font-mono">{g.trending_score}</td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" onClick={() => setEditGame(g)}><Pencil className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteGame(g.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="gamers">
            <Button onClick={() => setEditGamer({ name: "", handle: "", main_game: "", followers: 0 })} className="mb-4 bg-gradient-brand text-primary-foreground shadow-glow"><Plus className="mr-2 h-4 w-4" />Add gamer</Button>
            <div className="glass rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-border/50"><tr className="text-left">
                  <th className="p-3">Name</th><th className="p-3">Handle</th><th className="p-3">Main game</th><th className="p-3">Followers</th><th className="p-3 text-right">Actions</th>
                </tr></thead>
                <tbody>
                  {gamers.map((p) => (
                    <tr key={p.id} className="border-b border-border/30 last:border-0">
                      <td className="p-3 font-medium">{p.name}</td>
                      <td className="p-3 font-mono text-muted-foreground">@{p.handle}</td>
                      <td className="p-3">{p.main_game}</td>
                      <td className="p-3 font-mono text-muted-foreground">{p.followers?.toLocaleString()}</td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="ghost" onClick={() => setEditGamer(p)}><Pencil className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteGamer(p.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </section>

      {/* Edit game drawer */}
      {editGame && (
        <div className="fixed inset-0 z-50 bg-background/70 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto">
          <div className="glass-strong rounded-2xl p-6 w-full max-w-3xl my-8 shadow-elevated">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-xl">{editGame.id ? "Edit game" : "Add game"}</h3>
              <Button size="icon" variant="ghost" onClick={() => setEditGame(null)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto pr-1">
              {[
                ["title", "Title"], ["slug", "Slug (url)"], ["publisher", "Publisher"], ["developer", "Developer"],
                ["genre", "Genre"], ["trailer_youtube_id", "YouTube video ID"], ["cover_url", "Cover URL (https://...)"],
                ["steam_url", "Steam URL"], ["epic_url", "Epic URL"], ["playstation_url", "PlayStation URL"],
                ["xbox_url", "Xbox URL"], ["nintendo_url", "Nintendo URL"], ["official_url", "Official site URL"],
              ].map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs">{label}</Label>
                  <Input className="glass" value={(editGame as Record<string, unknown>)[key] as string ?? ""}
                    onChange={(e) => setEditGame({ ...editGame, [key]: e.target.value })} />
                </div>
              ))}
              {[
                ["rating", "Rating (0-10)"], ["release_year", "Release year"],
                ["player_count", "Player count"], ["trending_score", "Trending score (0-100)"],
              ].map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs">{label}</Label>
                  <Input type="number" step="0.1" className="glass" value={(editGame as Record<string, unknown>)[key] as number ?? 0}
                    onChange={(e) => setEditGame({ ...editGame, [key]: parseFloat(e.target.value) || 0 })} />
                </div>
              ))}
              <div className="md:col-span-2 space-y-1">
                <Label className="text-xs">Description</Label>
                <Textarea className="glass" rows={4} value={editGame.description ?? ""}
                  onChange={(e) => setEditGame({ ...editGame, description: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <Button variant="outline" onClick={() => setEditGame(null)}>Cancel</Button>
              <Button onClick={saveGame} className="bg-gradient-brand text-primary-foreground shadow-glow">Save</Button>
            </div>
          </div>
        </div>
      )}

      {editGamer && (
        <div className="fixed inset-0 z-50 bg-background/70 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto">
          <div className="glass-strong rounded-2xl p-6 w-full max-w-2xl my-8 shadow-elevated">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-xl">{editGamer.id ? "Edit gamer" : "Add gamer"}</h3>
              <Button size="icon" variant="ghost" onClick={() => setEditGamer(null)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                ["name", "Name"], ["handle", "Handle"], ["country", "Country"], ["main_game", "Main game"],
                ["team", "Team"], ["twitch_url", "Twitch URL"], ["youtube_url", "YouTube URL"],
              ].map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs">{label}</Label>
                  <Input className="glass" value={(editGamer as Record<string, unknown>)[key] as string ?? ""}
                    onChange={(e) => setEditGamer({ ...editGamer, [key]: e.target.value })} />
                </div>
              ))}
              <div className="space-y-1">
                <Label className="text-xs">Followers</Label>
                <Input type="number" className="glass" value={editGamer.followers ?? 0}
                  onChange={(e) => setEditGamer({ ...editGamer, followers: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="md:col-span-2 space-y-1">
                <Label className="text-xs">Bio</Label>
                <Textarea className="glass" rows={3} value={editGamer.bio ?? ""}
                  onChange={(e) => setEditGamer({ ...editGamer, bio: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <Button variant="outline" onClick={() => setEditGamer(null)}>Cancel</Button>
              <Button onClick={saveGamer} className="bg-gradient-brand text-primary-foreground shadow-glow">Save</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
