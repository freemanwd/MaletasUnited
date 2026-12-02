import { formatGameWhen } from "../format";
import type { Game, PlayState, Post } from "../types";
import { STORAGE_KEY } from "./repository";
import { createSeedState } from "./seed";

/**
 * Listing and schedule fields live in seed and change when a weekly game
 * rolls to a new date. Devices that already have maletas-play-v3 saved
 * must pick these up, or the hydrated page (and the weather request that
 * uses nextDate) stay stuck on the previous kick-off.
 *
 * Player activity on this device — roster, approvals, requests — is kept.
 */
function mergeGameFromSeed(stored: Game, fromSeed?: Game): Game {
  if (!fromSeed) return stored;
  const merged: Game = {
    ...stored,
    title: fromSeed.title,
    hostId: fromSeed.hostId,
    hostName: fromSeed.hostName,
    field: fromSeed.field,
    fieldPrivate: fromSeed.fieldPrivate,
    hideAddressUntilApproved: fromSeed.hideAddressUntilApproved,
    city: fromSeed.city,
    country: fromSeed.country,
    zip: fromSeed.zip,
    format: fromSeed.format,
    weekday: fromSeed.weekday,
    kickoff: fromSeed.kickoff,
    timezone: fromSeed.timezone,
    nextDate: fromSeed.nextDate,
    repeat: fromSeed.repeat,
    spots: fromSeed.spots,
    fee: fromSeed.fee,
    feeCadence: fromSeed.feeCadence,
    feeLabel: fromSeed.feeLabel,
    feeAmount: fromSeed.feeAmount,
    feePaidToHost: fromSeed.feePaidToHost,
    visibility: fromSeed.visibility,
    hostTerms: fromSeed.hostTerms,
    hostWaiver: fromSeed.hostWaiver,
    durationMinutes: fromSeed.durationMinutes ?? stored.durationMinutes,
    lat: fromSeed.lat ?? stored.lat,
    lon: fromSeed.lon ?? stored.lon,
    sheetId: fromSeed.sheetId ?? stored.sheetId,
    sheetGid: fromSeed.sheetGid ?? stored.sheetGid,
    sheetSignupLabel: fromSeed.sheetSignupLabel ?? stored.sheetSignupLabel,
  };
  merged.when = formatGameWhen({
    weekday: merged.weekday,
    kickoff: merged.kickoff,
    repeat: merged.repeat,
    nextDate: merged.nextDate,
  });
  return merged;
}

function mergePostFromSeed(stored: Post, fromSeed?: Post): Post {
  const base: Post = {
    ...stored,
    imageDataUrl: stored.imageDataUrl ?? "",
    comments: stored.comments ?? [],
    workout: stored.workout,
  };
  if (!fromSeed?.sample) return base;
  return {
    ...base,
    text: fromSeed.text,
    who: fromSeed.who,
    role: fromSeed.role,
    city: fromSeed.city,
  };
}

export function loadState(): PlayState {
  const seed = createSeedState();
  if (typeof window === "undefined") return seed;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<PlayState>;
    if (parsed.version !== 3) return seed;
    return {
      ...seed,
      ...parsed,
      version: 3,
      games: (parsed.games?.length ? parsed.games : seed.games).map((game) =>
        mergeGameFromSeed(
          game,
          seed.games.find((row) => row.id === game.id),
        ),
      ),
      posts: parsed.posts?.length
        ? parsed.posts.map((post) =>
            mergePostFromSeed(
              post,
              seed.posts.find((row) => row.id === post.id),
            ),
          )
        : seed.posts,
      vendors: parsed.vendors?.length ? parsed.vendors : seed.vendors,
      hosts: parsed.hosts?.length ? parsed.hosts : seed.hosts,
      products: parsed.products?.length ? parsed.products : seed.products,
      players: parsed.players?.length ? parsed.players : seed.players,
      listings: parsed.listings?.length ? parsed.listings : seed.listings,
      ads: parsed.ads?.length ? parsed.ads : seed.ads,
      friendships: parsed.friendships?.length ? parsed.friendships : seed.friendships,
      blocks: parsed.blocks ?? seed.blocks,
      reports: parsed.reports ?? seed.reports,
      vouchers: parsed.vouchers?.length ? parsed.vouchers : seed.vouchers,
    };
  } catch {
    return seed;
  }
}

export function saveState(state: PlayState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota or private mode — keep working in memory.
  }
}
