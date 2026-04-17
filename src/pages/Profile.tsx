import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SiteHeader } from "@/components/SiteHeader";
import { GameCard } from "@/components/GameCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { z } from "zod";

type Game = {
  id: string; slug: string; title: string; publisher: string; genre: string;
  rating: number | null; player_count: number | null; trending_score: number | null; cover_url: string | null;
};

const profileSchema = z.object({
  display_name: z.string().trim().min(1, "Name required").max(60),
  bio: z.string().trim().max(500).optional(),
});

const Profile = () => {
  const { user, loading } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [saved, setSaved] = useState<Game[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => { document.title = "My library — VIRTUA VOID"; }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("display_name, bio").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => { if (data) { setDisplayName(data.display_name ?? ""); setBio(data.bio ?? ""); } });
    supabase.from("saved_games").select("game_id, games(*)").eq("user_id", user.id)
      .then(({ data }) => setSaved((data ?? []).map((r: { games: Game }) => r.games).filter(Boolean)));
  }, [user]);

  if (loading) return <div className="min-h-screen bg-background"><SiteHeader /><div className="container py-20 text-center text-muted-foreground">Loading...</div></div>;
  if (!user) return <Navigate to="/auth" replace />;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = profileSchema.safeParse({ display_name: displayName, bio });
    if (!v.success) return toast.error(v.error.issues[0].message);
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ display_name: v.data.display_name, bio: v.data.bio }).eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Profile updated");
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="container py-10">
        <h1 className="font-display font-bold text-3xl md:text-4xl mb-2">My profile</h1>
        <p className="text-muted-foreground mb-8 truncate">{user.email || user.phone}</p>

        <form onSubmit={save} className="glass rounded-2xl p-6 max-w-2xl space-y-4 mb-12">
          <div className="space-y-2">
            <Label htmlFor="dn">Display name</Label>
            <Input id="dn" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} className="glass" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} className="glass" rows={3} />
          </div>
          <Button type="submit" disabled={saving} className="bg-gradient-brand text-primary-foreground shadow-glow">
            {saving ? "Saving..." : "Save profile"}
          </Button>
        </form>

        <h2 className="font-display font-bold text-2xl md:text-3xl mb-6">My library ({saved.length})</h2>
        {saved.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center text-muted-foreground">No saved games yet. Browse and save your favorites.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {saved.map((g) => <GameCard key={g.id} game={g} />)}
          </div>
        )}
      </section>
    </div>
  );
};

export default Profile;
