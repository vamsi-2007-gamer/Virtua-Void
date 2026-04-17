-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- ============================================================
-- USER ROLES (separate table to prevent privilege escalation)
-- ============================================================
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Roles viewable by self or admin"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================
-- GAMES
-- ============================================================
CREATE TABLE public.games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  publisher TEXT NOT NULL,
  developer TEXT,
  genre TEXT NOT NULL,
  description TEXT NOT NULL,
  cover_url TEXT,
  trailer_youtube_id TEXT,
  screenshots TEXT[] DEFAULT '{}',
  rating NUMERIC(3,1) DEFAULT 0 CHECK (rating >= 0 AND rating <= 10),
  release_year INTEGER,
  player_count BIGINT DEFAULT 0,
  trending_score INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  steam_url TEXT,
  epic_url TEXT,
  playstation_url TEXT,
  xbox_url TEXT,
  nintendo_url TEXT,
  official_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Games viewable by everyone"
  ON public.games FOR SELECT USING (true);
CREATE POLICY "Admins insert games"
  ON public.games FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update games"
  ON public.games FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete games"
  ON public.games FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_games_trending ON public.games(trending_score DESC);
CREATE INDEX idx_games_player_count ON public.games(player_count DESC);
CREATE INDEX idx_games_genre ON public.games(genre);

-- ============================================================
-- FAMOUS GAMERS
-- ============================================================
CREATE TABLE public.famous_gamers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  handle TEXT NOT NULL UNIQUE,
  country TEXT,
  avatar_url TEXT,
  main_game TEXT NOT NULL,
  team TEXT,
  bio TEXT,
  twitch_url TEXT,
  youtube_url TEXT,
  followers BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.famous_gamers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Famous gamers viewable by everyone"
  ON public.famous_gamers FOR SELECT USING (true);
CREATE POLICY "Admins manage famous gamers"
  ON public.famous_gamers FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================
-- SAVED GAMES (wishlist / library)
-- ============================================================
CREATE TABLE public.saved_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, game_id)
);
ALTER TABLE public.saved_games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own saved games"
  ON public.saved_games FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users save games"
  ON public.saved_games FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users unsave games"
  ON public.saved_games FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TRIGGERS: updated_at, auto-profile, first-user-admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_games_updated_at BEFORE UPDATE ON public.games
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile + assign role (first user = admin)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
BEGIN
  INSERT INTO public.profiles (user_id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1), 'Player'),
    NEW.raw_user_meta_data->>'avatar_url'
  );

  SELECT COUNT(*) INTO user_count FROM public.user_roles;
  IF user_count = 0 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- SEED: 16 popular games with REAL official store links + YouTube trailer IDs
-- ============================================================
INSERT INTO public.games (title, slug, publisher, developer, genre, description, trailer_youtube_id, rating, release_year, player_count, trending_score, is_featured, steam_url, epic_url, playstation_url, xbox_url, nintendo_url, official_url) VALUES
('Counter-Strike 2', 'counter-strike-2', 'Valve', 'Valve', 'FPS', 'The next era of the legendary tactical shooter. Built on Source 2, featuring rebuilt maps, dynamic smokes, and tick-rate-independent gameplay.', 'P5iyRPOpcKQ', 9.2, 2023, 1200000, 98, true, 'https://store.steampowered.com/app/730/CounterStrike_2/', NULL, NULL, NULL, NULL, 'https://www.counter-strike.net'),
('Fortnite', 'fortnite', 'Epic Games', 'Epic Games', 'Battle Royale', 'The free-to-play battle royale phenomenon with constantly evolving worlds, building mechanics, and crossover events.', '2gUtfBmw86Y', 8.9, 2017, 5000000, 99, true, NULL, 'https://store.epicgames.com/en-US/p/fortnite', 'https://store.playstation.com/en-us/concept/10004359', 'https://www.xbox.com/games/store/fortnite/BT5P2X999VH2', 'https://www.nintendo.com/us/store/products/fortnite-switch/', 'https://www.fortnite.com'),
('Minecraft', 'minecraft', 'Mojang Studios', 'Mojang Studios', 'Sandbox', 'Build, explore, and survive in infinite procedurally-generated worlds. The best-selling video game of all time.', 'MmB9b5njVbA', 9.5, 2011, 3000000, 97, true, 'https://store.steampowered.com/app/1085660/Minecraft_Dungeons/', NULL, 'https://store.playstation.com/en-us/concept/10003044', 'https://www.xbox.com/games/store/minecraft/9NXP44L49SHJ', 'https://www.nintendo.com/us/store/products/minecraft-switch/', 'https://www.minecraft.net'),
('Grand Theft Auto V', 'gta-v', 'Rockstar Games', 'Rockstar North', 'Action', 'Three criminals. One epic story. Plus the ever-evolving GTA Online universe with millions of active players.', 'QkkoHAzjnUs', 9.4, 2013, 800000, 95, true, 'https://store.steampowered.com/app/271590/Grand_Theft_Auto_V/', 'https://store.epicgames.com/en-US/p/grand-theft-auto-v', 'https://store.playstation.com/en-us/concept/10001658', 'https://www.xbox.com/games/store/grand-theft-auto-v/bs94wlr9pl5l', NULL, 'https://www.rockstargames.com/gta-v'),
('Valorant', 'valorant', 'Riot Games', 'Riot Games', 'FPS', '5v5 character-based tactical shooter. Precise gunplay meets unique agent abilities in the ultimate competitive arena.', 'e_E9W2vsRbQ', 8.7, 2020, 2500000, 96, true, NULL, NULL, 'https://store.playstation.com/en-us/concept/10010516', 'https://www.xbox.com/en-US/games/store/valorant/9MZ08LJX7DJP', NULL, 'https://playvalorant.com'),
('Elden Ring', 'elden-ring', 'Bandai Namco', 'FromSoftware', 'Action RPG', 'Rise, Tarnished. A vast open-world journey crafted by Hidetaka Miyazaki and George R. R. Martin.', 'E3Huy2cdih0', 9.6, 2022, 600000, 92, true, 'https://store.steampowered.com/app/1245620/ELDEN_RING/', NULL, 'https://store.playstation.com/en-us/concept/10005876', 'https://www.xbox.com/games/store/elden-ring/9p3j32ctxlrz', NULL, 'https://en.bandainamcoent.eu/elden-ring'),
('League of Legends', 'league-of-legends', 'Riot Games', 'Riot Games', 'MOBA', 'The most-played PC game in the world. Choose from 160+ champions and battle in fast-paced 5v5 matches.', 'BGtROJeMPeE', 8.5, 2009, 4000000, 94, false, NULL, NULL, NULL, NULL, NULL, 'https://www.leagueoflegends.com'),
('Dota 2', 'dota-2', 'Valve', 'Valve', 'MOBA', 'Every day, millions of players battle in the most-watched, most-played esport. The deepest MOBA ever made.', '-cSFPIwMEq4', 8.8, 2013, 700000, 90, false, 'https://store.steampowered.com/app/570/Dota_2/', NULL, NULL, NULL, NULL, 'https://www.dota2.com'),
('Apex Legends', 'apex-legends', 'Electronic Arts', 'Respawn Entertainment', 'Battle Royale', 'Free-to-play hero shooter battle royale. Squad up with legendary characters and master tactical movement.', 'ftWfTUv7-tk', 8.6, 2019, 1000000, 91, false, 'https://store.steampowered.com/app/1172470/Apex_Legends/', 'https://store.epicgames.com/en-US/p/apex-legends', 'https://store.playstation.com/en-us/concept/10000444', 'https://www.xbox.com/games/store/apex-legends/BVN6FT3GZ6K3', 'https://www.nintendo.com/us/store/products/apex-legends-switch/', 'https://www.ea.com/games/apex-legends'),
('Call of Duty: Warzone', 'cod-warzone', 'Activision', 'Infinity Ward', 'Battle Royale', 'Drop into the warzone. Free-to-play massive-scale combat with gulag duels and tactical loadouts.', 'kY2NHSKBi10', 8.2, 2020, 1500000, 88, false, NULL, NULL, 'https://store.playstation.com/en-us/concept/10005285', 'https://www.xbox.com/games/store/call-of-duty-warzone/9P2N57MC619K', NULL, 'https://www.callofduty.com/warzone'),
('The Witcher 3: Wild Hunt', 'witcher-3', 'CD Projekt', 'CD Projekt Red', 'RPG', 'A story-driven open world RPG set in a visually stunning fantasy universe. Hunt monsters as Geralt of Rivia.', 'c0i88t0Kacs', 9.7, 2015, 250000, 85, false, 'https://store.steampowered.com/app/292030/The_Witcher_3_Wild_Hunt/', 'https://store.epicgames.com/en-US/p/the-witcher-3-wild-hunt', 'https://store.playstation.com/en-us/concept/10000122', 'https://www.xbox.com/games/store/the-witcher-3-wild-hunt/c0n0xnc4tfsx', 'https://www.nintendo.com/us/store/products/the-witcher-3-wild-hunt-complete-edition-switch/', 'https://www.thewitcher.com'),
('Cyberpunk 2077', 'cyberpunk-2077', 'CD Projekt', 'CD Projekt Red', 'RPG', 'An open-world action-adventure RPG set in Night City. Live the legend of V in a megalopolis obsessed with power, glamour, and body modification.', '8X2kIfS6fb8', 8.9, 2020, 400000, 87, true, 'https://store.steampowered.com/app/1091500/Cyberpunk_2077/', 'https://store.epicgames.com/en-US/p/cyberpunk-2077', 'https://store.playstation.com/en-us/concept/10001881', 'https://www.xbox.com/games/store/cyberpunk-2077/bx3l8qkkfz1l', NULL, 'https://www.cyberpunk.net'),
('Baldur''s Gate 3', 'baldurs-gate-3', 'Larian Studios', 'Larian Studios', 'RPG', 'Gather your party and return to the Forgotten Realms in a tale of fellowship, betrayal, sacrifice, survival, and the lure of absolute power.', '1T22wNvoNiU', 9.8, 2023, 500000, 93, true, 'https://store.steampowered.com/app/1086940/Baldurs_Gate_3/', NULL, 'https://store.playstation.com/en-us/concept/10000963', 'https://www.xbox.com/games/store/baldurs-gate-3/9NB7TFR1RGN0', NULL, 'https://baldursgate3.game'),
('PUBG: Battlegrounds', 'pubg', 'Krafton', 'PUBG Studios', 'Battle Royale', 'The original 100-player battle royale. Land, loot, and outlast 99 other players to be the last one standing.', 'ZGv-iqlLHFc', 8.0, 2017, 600000, 82, false, 'https://store.steampowered.com/app/578080/PUBG_BATTLEGROUNDS/', NULL, 'https://store.playstation.com/en-us/concept/10002643', 'https://www.xbox.com/games/store/pubg-battlegrounds/c0mn0n81zfn0', NULL, 'https://www.pubg.com'),
('Roblox', 'roblox', 'Roblox Corporation', 'Roblox Corporation', 'Sandbox', 'A platform of millions of immersive 3D experiences created by a global community of developers.', 'TPiaPSWVok4', 8.3, 2006, 7000000, 89, false, NULL, NULL, NULL, 'https://www.xbox.com/games/store/roblox/BQ1TN1T79V9K', NULL, 'https://www.roblox.com'),
('Hogwarts Legacy', 'hogwarts-legacy', 'Warner Bros. Games', 'Avalanche Software', 'Action RPG', 'An immersive, open-world action RPG set in the world introduced in the Harry Potter books. Live the unwritten.', 'BtyBjOW8sJU', 8.8, 2023, 350000, 84, false, 'https://store.steampowered.com/app/990080/Hogwarts_Legacy/', 'https://store.epicgames.com/en-US/p/hogwarts-legacy', 'https://store.playstation.com/en-us/concept/10005530', 'https://www.xbox.com/games/store/hogwarts-legacy/9P9MFCFNPC9C', 'https://www.nintendo.com/us/store/products/hogwarts-legacy-switch/', 'https://www.hogwartslegacy.com');

-- ============================================================
-- SEED: famous gamers
-- ============================================================
INSERT INTO public.famous_gamers (name, handle, country, main_game, team, bio, twitch_url, youtube_url, followers) VALUES
('Tyler "Ninja" Blevins', 'ninja', 'USA', 'Fortnite', NULL, 'One of the most recognizable faces in gaming. Pioneered streaming Fortnite to global audiences.', 'https://www.twitch.tv/ninja', 'https://www.youtube.com/@Ninja', 19000000),
('Tyson "TenZ" Ngo', 'tenz', 'Canada', 'Valorant', 'Sentinels', 'World-class Valorant duelist. Won VCT Masters Reykjavík in 2021 with Sentinels.', 'https://www.twitch.tv/tenz', 'https://www.youtube.com/@TenZOfficial', 3500000),
('Faker (Lee Sang-hyeok)', 'faker', 'South Korea', 'League of Legends', 'T1', 'Considered the greatest LoL player of all time. 4-time World Champion with T1.', 'https://www.twitch.tv/faker', 'https://www.youtube.com/@T1LoL', 6000000),
('s1mple (Oleksandr Kostyliev)', 's1mple', 'Ukraine', 'Counter-Strike 2', 'Natus Vincere', 'Widely regarded as the greatest CS player ever. HLTV #1 player multiple years running.', 'https://www.twitch.tv/s1mple', 'https://www.youtube.com/@s1mpleO', 1800000),
('Shroud (Michael Grzesiek)', 'shroud', 'Canada', 'Valorant', NULL, 'Former pro CS player turned variety streamer. Known for inhuman aim across every shooter.', 'https://www.twitch.tv/shroud', 'https://www.youtube.com/@shroud', 14000000),
('xQc (Félix Lengyel)', 'xqc', 'Canada', 'Variety', NULL, 'Former Overwatch pro and one of the most-watched streamers in the world. Known for high-energy variety content.', 'https://www.twitch.tv/xqc', 'https://www.youtube.com/@xQcOW', 12000000),
('Pokimane (Imane Anys)', 'pokimane', 'Morocco/Canada', 'Variety', NULL, 'One of the most popular streamers in the world. Co-founder of OfflineTV.', 'https://www.twitch.tv/pokimane', 'https://www.youtube.com/@pokimane', 9500000),
('Dr DisRespect (Guy Beahm)', 'drdisrespect', 'USA', 'Call of Duty: Warzone', NULL, 'The Two-Time. Larger-than-life streaming persona known for Warzone gameplay and over-the-top showmanship.', NULL, 'https://www.youtube.com/@DrDisRespect', 5000000);
