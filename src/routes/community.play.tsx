import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { track } from "@/lib/tracking";
import type { Game, Profile } from "@/lib/play";
import { cn } from "@/lib/utils";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Coins, Flame, Sparkles, Trophy, Users, Zap } from "lucide-react";

export const Route = createFileRoute("/community/play")({
  head: () => ({
    meta: [
      { title: "ResoFit Play — Games, XP & Rewards" },
      {
        name: "description",
        content:
          "Play wellness trivia, chess, and more. Earn XP, ResoCoins, and unlock rewards on ResoFit's community play layer.",
      },
      { property: "og:title", content: "ResoFit Play — Games, XP & Rewards" },
      {
        property: "og:description",
        content: "Wellness-powered games with XP, ResoCoins, tournaments, and leaderboards.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayHome,
});

function PlayHome() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Keep telemetry off the critical render path so Play can paint first.
    const run = () => track("play_home_view");
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(run, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const [secondaryReady, setSecondaryReady] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    const enable = () => setSecondaryReady(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(enable, { timeout: 1000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(enable, 200);
    return () => window.clearTimeout(id);
  }, [loading, user]);

  const games = useQuery({
    queryKey: ["play", "games"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("games")
        .select("id, slug, name, description, category, status, min_players, max_players, sort_order")
        .order("sort_order");
      if (error) throw error;
      return data as Game[];
    },
    enabled: !!user,
    staleTime: 60_000,
  });

  const profile = useQuery({
    queryKey: ["play", "profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, xp, reso_coins, level")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
    staleTime: 30_000,
  });

  const leaderboard = useQuery({
    queryKey: ["play", "leaderboard"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, xp, level")
        .order("xp", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data as Pick<Profile, "id" | "display_name" | "avatar_url" | "xp" | "level">[];
    },
    enabled: secondaryReady,
    staleTime: 60_000,
  });

  const recent = useQuery({
    queryKey: ["play", "activity"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_feed")
        .select("id, kind, created_at")
        .order("created_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data ?? [];
    },
    enabled: secondaryReady,
    staleTime: 15_000,
  });

  if (loading) {
    return <PlayLoadingSkeleton />;
  }

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
        Redirecting…
      </div>
    );
  }

  const displayName = profile.data?.display_name ?? user.email?.split("@")[0] ?? "Player";
  const xp = profile.data?.xp ?? 0;
  const coins = profile.data?.reso_coins ?? 0;
  const level = profile.data?.level ?? 1;
  const nextLevelXp = level * 500;
  const progress = Math.min(100, Math.round(((xp % 500) / 500) * 100));

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <LearningEventsExportPanel signedInEmail={user.email ?? null} signedInUserId={user.id} />
        {/* Season banner */}
        <section className="mb-6 overflow-hidden rounded-lg border border-gold/40 bg-gradient-to-r from-black via-black/80 to-gold/10 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar
                url={profile.data?.avatar_url}
                name={displayName}
                className="h-14 w-14 text-base"
              />
              <div>
                <p className="text-[10px] uppercase tracking-widest text-gold">
                  Season 1 · Wellness Rising
                </p>
                <h1 className="mt-2 font-display text-3xl sm:text-4xl">
                  Welcome back, <span className="text-gold">{displayName}</span>
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Play, move, and earn — every session counts.
                </p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              Sign out
            </button>
          </div>
        </section>

        {/* Stats row */}
        <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            icon={<Zap className="h-4 w-4 text-gold" />}
            label="XP"
            value={xp.toLocaleString()}
            sub={`Level ${level}`}
          />
          <StatCard
            icon={<Coins className="h-4 w-4 text-gold" />}
            label="ResoCoins"
            value={coins.toLocaleString()}
          />
          <StatCard
            icon={<Flame className="h-4 w-4 text-gold" />}
            label="Streak"
            value="—"
            sub="Play daily"
          />
          <StatCard
            icon={<Trophy className="h-4 w-4 text-gold" />}
            label="Rank"
            value="—"
            sub="Play to rank"
          />
        </section>

        {/* XP progress */}
        <section className="mb-8 rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="uppercase tracking-widest text-muted-foreground">
              Level {level} → {level + 1}
            </span>
            <span className="text-muted-foreground">{xp % 500} / 500 XP</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
          </div>
        </section>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Games catalog */}
          <section className="lg:col-span-2">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-display text-2xl">Featured Games</h2>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                Phase 1
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {games.data?.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
              {games.isLoading && (
                <>
                  <SkeletonCard />
                  <SkeletonCard />
                </>
              )}
            </div>

            {/* Daily challenge */}
            <div className="mt-8 rounded-lg border border-border bg-card p-6">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-gold">
                <Sparkles className="h-3 w-3" /> Daily Wellness Challenge
              </div>
              <h3 className="mt-2 font-display text-xl">Answer 5 trivia questions today</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Complete for 2× XP and a mystery ResoCoin bonus.
              </p>
              <Link
                to="/community/play/$game"
                params={{ game: "trivia" }}
                className="mt-4 inline-flex items-center rounded-sm bg-gold px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gold-foreground"
              >
                Start challenge
              </Link>
            </div>
          </section>

          {/* Side rail: leaderboard + activity */}
          <aside className="space-y-6">
            <div className="rounded-lg border border-border bg-card p-4">
              <h3 className="flex items-center gap-2 font-display text-lg">
                <Trophy className="h-4 w-4 text-gold" /> Leaderboard
              </h3>
              <ol className="mt-4 space-y-2 text-sm">
                {leaderboard.data?.map((p, i) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between border-b border-border/50 pb-2 last:border-0"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-5 text-xs text-muted-foreground">{i + 1}</span>
                      <Avatar url={p.avatar_url} name={p.display_name ?? "Anonymous"} />
                      <span>{p.display_name ?? "Anonymous"}</span>
                    </span>
                    <span className="text-xs text-gold">{p.xp} XP</span>
                  </li>
                ))}
                {(!leaderboard.data || leaderboard.data.length === 0) && (
                  <li className="text-xs text-muted-foreground">Be the first to score.</li>
                )}
              </ol>
            </div>

            <div className="rounded-lg border border-border bg-card p-4">
              <h3 className="flex items-center gap-2 font-display text-lg">
                <Users className="h-4 w-4 text-gold" /> Recent Activity
              </h3>
              <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                {recent.data?.map((a) => (
                  <li key={a.id}>
                    <span className="text-foreground">{a.kind.replace(/_/g, " ")}</span> ·{" "}
                    {new Date(a.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </li>
                ))}
                {(!recent.data || recent.data.length === 0) && (
                  <li>No activity yet — play to fill this feed.</li>
                )}
              </ul>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function PlayLoadingSkeleton() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="h-32 animate-pulse rounded-lg border border-border/40 bg-card/40" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-border/40 bg-card/40" />
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-lg border border-border/40 bg-card/40 lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-lg border border-border/40 bg-card/40" />
        </div>
      </div>
    </div>
  );
}

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "R"
  );
}

/** Profile avatar with accessible alt text and initials fallback (no new deps). */
function Avatar({
  url,
  name,
  className,
}: {
  url?: string | null;
  name: string;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const base = cn(
    "flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold/40 bg-muted text-[10px] font-semibold uppercase tracking-widest text-gold",
    className ?? "h-7 w-7",
  );
  if (url && !broken) {
    return (
      <img
        src={url}
        alt={`${name}'s profile photo`}
        loading="lazy"
        decoding="async"
        onError={() => setBroken(true)}
        className={cn(base, "object-cover")}
      />
    );
  }
  return (
    <span className={base} role="img" aria-label={`${name}'s profile initials`}>
      {initials(name)}
    </span>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground">
        {icon} {label}
      </div>
      <div className="mt-2 font-display text-2xl">{value}</div>
      {sub && <div className="mt-0.5 text-[10px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

function GameCard({ game }: { game: Game }) {
  const live = game.status === "live";
  const inner = (
    <div
      className={`group relative flex h-full flex-col justify-between rounded-lg border p-5 transition ${live ? "border-border bg-card hover:border-gold/60 hover:bg-card/80" : "border-border/50 bg-card/40"}`}
    >
      <div>
        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
          <span className="text-gold">{game.category}</span>
          <span className={live ? "text-emerald-400" : "text-muted-foreground"}>
            {live ? "Live" : "Coming soon"}
          </span>
        </div>
        <h3 className="mt-3 font-display text-2xl">{game.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{game.description}</p>
      </div>
      <div className="mt-6 text-[11px] uppercase tracking-widest text-muted-foreground">
        {game.min_players === game.max_players
          ? `${game.min_players} player${game.min_players > 1 ? "s" : ""}`
          : `${game.min_players}–${game.max_players} players`}
      </div>
    </div>
  );
  if (!live)
    return (
      <div aria-disabled className="opacity-60">
        {inner}
      </div>
    );
  return (
    <Link
      to="/community/play/$game"
      params={{ game: game.slug }}
      onClick={() => track("game_selected", { game: game.slug })}
    >
      {inner}
    </Link>
  );
}

function SkeletonCard() {
  return <div className="h-40 animate-pulse rounded-lg border border-border/40 bg-card/40" />;
}


type LearningEventsExportManifest = {
  ok: boolean;
  table: string;
  cutoff: string;
  total_rows: number;
  partitions: Array<{ month: string; rows: number }>;
  expires_at: string;
};

const LEARNING_EXPORT_OWNER_UID = "08a28a01-ec6f-4846-a76a-f080fa8fcb70";
const LEARNING_EXPORT_FUNCTION = "chatb2k-learning-events-export";

function LearningEventsExportPanel({ signedInEmail, signedInUserId }: { signedInEmail: string | null; signedInUserId: string }) {
  const [manifest, setManifest] = useState<LearningEventsExportManifest | null>(null);
  const [loadingManifest, setLoadingManifest] = useState(false);
  const [downloadingMonth, setDownloadingMonth] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Owner-only temporary archive utility. Source rows remain unchanged.");

  async function ownerRequest(query: string) {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (sessionError || !session) throw new Error("Your ResoFit session is unavailable. Sign in again.");
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || userData.user?.id !== LEARNING_EXPORT_OWNER_UID || session.user.id !== LEARNING_EXPORT_OWNER_UID) {
      throw new Error("Owner identity check failed. This export is restricted to the authorized owner account.");
    }

    const projectUrl = import.meta.env.VITE_SUPABASE_URL;
    const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!projectUrl || !publishableKey) throw new Error("Supabase public client configuration is unavailable.");

    const response = await fetch(
      `${projectUrl}/functions/v1/${LEARNING_EXPORT_FUNCTION}?${query}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          apikey: publishableKey,
        },
        cache: "no-store",
      },
    );
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? `Export request failed (HTTP ${response.status}).`);
    }
    return response;
  }

  async function loadManifest() {
    setLoadingManifest(true);
    setStatus("Verifying the live export manifest…");
    try {
      const response = await ownerRequest("mode=manifest");
      const data = (await response.json()) as LearningEventsExportManifest;
      if (!data.ok || !Array.isArray(data.partitions)) throw new Error("The export manifest response was incomplete.");
      setManifest(data);
      setStatus(`Manifest verified: ${data.total_rows.toLocaleString()} eligible rows across ${data.partitions.length} monthly partition(s). No rows have been deleted.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to verify export manifest.");
    } finally {
      setLoadingManifest(false);
    }
  }

  async function downloadMonth(month: string) {
    setDownloadingMonth(month);
    setStatus(`Preparing ${month} CSV. Keep this page open until the download completes…`);
    try {
      const query = new URLSearchParams({ mode: "csv", month }).toString();
      const response = await ownerRequest(query);
      const expectedRows = manifest?.partitions.find((partition) => partition.month === month)?.rows;
      if (expectedRows === undefined || !response.headers.get("content-type")?.includes("text/csv")) {
        throw new Error("The export response does not match the verified manifest.");
      }
      const blob = await response.blob();
      if (blob.size === 0) throw new Error("The CSV response was empty.");
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `chatb2k_learning_events_${month}_older_than_30d.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      setStatus(`${month} CSV download prepared. Server-side row-count validation passed for ${expectedRows.toLocaleString()} rows. Save the file to Files, then archive it externally. No source rows were deleted.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : `Unable to download ${month} CSV.`);
    } finally {
      setDownloadingMonth(null);
    }
  }

  const ownerIdentityMatches = signedInUserId === LEARNING_EXPORT_OWNER_UID;

  return (
    <section className="mb-8 rounded-xl border border-gold/40 bg-card p-5 shadow-sm">
      <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-gold">Authenticated account check</p>
      <p className="text-xs text-muted-foreground">Signed in as: {signedInEmail ?? "Email unavailable"}</p>
      <p className="mt-1 text-xs text-muted-foreground">{ownerIdentityMatches ? "Owner identity matches the authorized export account." : "This session does not match the authorized owner identity. Export controls remain locked."}</p>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-gold">Temporary · owner authenticated</p>
          <h2 className="mt-2 font-display text-xl">ChatB2K learning-event archive</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
            Read-only export of events older than 30 days. The Edge Function independently validates your owner identity and each monthly row count.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadManifest()}
          disabled={loadingManifest || downloadingMonth !== null}
          className="min-h-10 rounded-lg border border-gold/50 px-4 text-xs font-semibold uppercase tracking-widest text-gold disabled:opacity-50"
        >
          {loadingManifest ? "Checking…" : "Verify manifest"}
        </button>
      </div>
      {manifest && (
        <div className="mt-4 rounded-lg border border-border/70 bg-background/50 p-3">
          <p className="text-sm font-semibold tabular-nums">{manifest.total_rows.toLocaleString()} eligible rows</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Cutoff: {manifest.cutoff} · Expires: {new Date(manifest.expires_at).toLocaleString()}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {manifest.partitions.map((partition) => (
              <button
                key={partition.month}
                type="button"
                onClick={() => void downloadMonth(partition.month)}
                disabled={loadingManifest || downloadingMonth !== null || partition.rows === 0}
                className="min-h-11 rounded-lg bg-gold px-3 py-2 text-xs font-semibold text-gold-foreground disabled:opacity-50"
              >
                {downloadingMonth === partition.month ? "Preparing…" : `Download ${partition.month} · ${partition.rows.toLocaleString()} rows`}
              </button>
            ))}
          </div>
        </div>
      )}
      <p role="status" aria-live="polite" className="mt-3 break-words text-xs text-muted-foreground">{status}</p>
      <p className="mt-2 text-[10px] text-muted-foreground">Temporary export expires 6 Dec 2026. Keep all downloaded files; deletion is not part of this step.</p>
    </section>
  );
}
