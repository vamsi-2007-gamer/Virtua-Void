import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export const SaveButton = ({ gameId }: { gameId: string }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("saved_games")
      .select("id")
      .eq("user_id", user.id)
      .eq("game_id", gameId)
      .maybeSingle()
      .then(({ data }) => setSaved(!!data));
  }, [user, gameId]);

  const toggle = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    setLoading(true);
    if (saved) {
      const { error } = await supabase.from("saved_games").delete().eq("user_id", user.id).eq("game_id", gameId);
      if (!error) { setSaved(false); toast.success("Removed from library"); }
    } else {
      const { error } = await supabase.from("saved_games").insert({ user_id: user.id, game_id: gameId });
      if (!error) { setSaved(true); toast.success("Added to library"); }
    }
    setLoading(false);
  };

  return (
    <Button onClick={toggle} disabled={loading} variant="outline" className="glass border-border/60">
      {saved ? <BookmarkCheck className="mr-2 h-4 w-4 text-accent" /> : <Bookmark className="mr-2 h-4 w-4" />}
      {saved ? "Saved" : "Save"}
    </Button>
  );
};
