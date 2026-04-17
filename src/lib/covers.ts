import fps from "@/assets/cover-fps.jpg";
import br from "@/assets/cover-br.jpg";
import rpg from "@/assets/cover-rpg.jpg";
import sandbox from "@/assets/cover-sandbox.jpg";
import moba from "@/assets/cover-moba.jpg";
import action from "@/assets/cover-action.jpg";

const map: Record<string, string> = {
  FPS: fps,
  "Battle Royale": br,
  RPG: rpg,
  "Action RPG": rpg,
  Sandbox: sandbox,
  MOBA: moba,
  Action: action,
};

export const coverFor = (genre: string, override?: string | null): string => {
  // If admin uploaded an absolute URL (http/https or data:), prefer it
  if (override && /^(https?:|data:)/.test(override)) return override;
  return map[genre] ?? action;
};
