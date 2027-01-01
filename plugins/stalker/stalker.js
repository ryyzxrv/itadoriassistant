import axios from "axios";
import { kyzzGet } from "../../src/lib/core/kyzz-api.js";

const API_BASE = "https://apiii-xrina.my.id/stalker";
const MAX_REPLY_LENGTH = 3500;

const STALKERS = [
  { command: "npmstalk", route: "npm-stalk", kind: "npm", parameter: "name", usage: "<nama-paket>", example: "axios" },
  { command: "stalkff", endpoint: "stalker/freefire", kind: "ff", parameter: "id", kyzz: true, usage: "<uid>", example: "10000001" },
  { command: "stalkgenshin", endpoint: "stalker/gensin", kind: "genshin", parameter: "uid", kyzz: true, usage: "<uid>", example: "700000001" },
  { command: "stalkgh", endpoint: "stalker/github", kind: "github", parameter: "username", kyzz: true, usage: "<username>", example: "octocat" },
  { command: "stalkig", endpoint: "stalker/ig", kind: "instagram", parameter: "username", kyzz: true, usage: "<username>", example: "instagram" },
  { command: "stalkml", endpoint: "stalker/ml", kind: "ml", kyzz: true, usage: "<id> <zone_id>", example: "12345678 2001" },
  { command: "stalkroblox", endpoint: "stalker/roblox", kind: "roblox", parameter: "username", kyzz: true, usage: "<username>", example: "Roblox" },
  { command: "stalksnackvideo", route: "stalk-snackvideo", kind: "snackvideo", parameter: "username", usage: "<username>", example: "snackvideo" },
  { command: "stalktelegram", endpoint: "stalker/telegram-user", kind: "telegram", parameter: "username", kyzz: true, usage: "<username>", example: "telegram" },
  { command: "stalkthreads", route: "stalk-threads", kind: "threads", parameter: "username", usage: "<username>", example: "instagram" },
  { command: "stalktiktok", endpoint: "stalker/tiktok", kind: "tiktok", parameter: "username", kyzz: true, usage: "<username>", example: "tiktok" },
  { command: "stalkx", endpoint: "stalker/twitter", kind: "x", parameter: "username", kyzz: true, usage: "<username>", example: "NASA" },
  { command: "stalkyt", endpoint: "stalker/youtube", kind: "youtube", parameter: "username", kyzz: true, usage: "<username>", example: "YouTube" },
];

const stalkerByCommand = new Map(STALKERS.map((item) => [item.command, item]));

const pluginConfig = {
  name: STALKERS.map((item) => item.command),
  alias: [],
  category: "stalker",
  description: "Informasi publik paket dan profil akun",
  usage: "npmstalk <paket> | stalkff <uid> | stalkgenshin <uid> | stalkgh <username> | stalkig <username> | stalkml <id> <zone_id> | stalkroblox <username> | stalksnackvideo <username> | stalktelegram <username> | stalkthreads <username> | stalktiktok <username> | stalkx <username> | stalkyt <username>",
  example: ".stalkgh octocat",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

const KEY_LABELS = {
  achievements: "Pencapaian",
  avatar: "Avatar",
  bio: "Bio",
  biography: "Bio",
  capacity: "Kapasitas",
  character: "Karakter",
  city: "Kota",
  comments: "Komentar",
  country: "Negara",
  creditScore: "Skor kredit",
  created: "Dibuat",
  created_at: "Dibuat",
  createTime: "Waktu dibuat",
  description: "Deskripsi",
  displayName: "Nama tampilan",
  duration: "Durasi",
  followers: "Pengikut",
  following: "Mengikuti",
  friends: "Teman",
  full_name: "Nama lengkap",
  guildLevel: "Level guild",
  guildName: "Nama guild",
  id: "ID",
  isBanned: "Diblokir",
  isPrivate: "Akun privat",
  isVerified: "Terverifikasi",
  level: "Level",
  likes: "Suka",
  liked: "Disukai",
  memberNum: "Jumlah anggota",
  name: "Nama",
  nickname: "Nama panggilan",
  org: "Organisasi",
  plays: "Tayangan",
  post_count: "Jumlah postingan",
  posts_count: "Jumlah postingan",
  rank: "Rank",
  rankingPoints: "Poin rank",
  region: "Region",
  server: "Server",
  shares: "Dibagikan",
  signature: "Bio",
  status: "Status",
  title: "Judul",
  username: "Username",
  verified: "Terverifikasi",
  videosCount: "Jumlah video",
  worldLevel: "Level dunia",
};

class StalkerError extends Error {
  constructor(message, code = "API_ERROR") {
    super(message);
    this.name = "StalkerError";
    this.code = code;
  }
}

function text(value, maxLength = 180) {
  if (value === undefined || value === null || value === "") return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (typeof value === "number") return value.toLocaleString("id-ID");
  if (Array.isArray(value)) return value.map((item) => text(item, 70)).join(", ");
  if (typeof value === "object") return compact(value, 3);
  const result = String(value).replace(/\s+/g, " ").trim();
  return result.length > maxLength ? `${result.slice(0, maxLength - 1)}…` : result;
}

function labelFor(key) {
  return KEY_LABELS[key] || String(key).replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ");
}

function compact(value, maxFields = 5, depth = 0) {
  if (value === null || value === undefined) return "-";
  if (typeof value !== "object") return text(value, 90);
  if (depth > 2) return Array.isArray(value) ? `(${value.length} data)` : "(detail)";

  const entries = Array.isArray(value)
    ? value.slice(0, 3).map((item, index) => [String(index + 1), item])
    : Object.entries(value).filter(([key]) => !/^(raw|.*url|.*icon)$/i.test(key)).slice(0, maxFields);
  const result = entries
    .map(([key, item]) => `${labelFor(key)}: ${compact(item, 3, depth + 1)}`)
    .join(" · ");
  return result.length > 260 ? `${result.slice(0, 259)}…` : result || "-";
}

function pair(label, value) {
  return `• ${label}: ${text(value)}`;
}

function listLines(label, values, formatter, maxItems = 3) {
  if (!Array.isArray(values) || !values.length) return [`• ${label}: Tidak ada data`];
  const lines = [`• ${label} (${values.length})`];
  values.slice(0, maxItems).forEach((value, index) => {
    lines.push(`  ${index + 1}. ${formatter(value)}`);
  });
  if (values.length > maxItems) lines.push(`  …dan ${values.length - maxItems} lainnya`);
  return lines;
}

function collectObjects(value, output = [], depth = 0) {
  if (!value || typeof value !== "object" || depth > 5) return output;
  if (Array.isArray(value)) {
    value.slice(0, 5).forEach((item) => collectObjects(item, output, depth + 1));
    return output;
  }
  output.push(value);
  for (const [key, nested] of Object.entries(value)) {
    if (/^(raw|token|apikey|password|secret|authorization|headers)$/i.test(key)) continue;
    if (nested && typeof nested === "object") collectObjects(nested, output, depth + 1);
  }
  return output;
}

function firstTikTokValue(objects, keys) {
  const wanted = new Set(keys.map((key) => key.toLowerCase()));
  for (const object of objects) {
    for (const [key, value] of Object.entries(object)) {
      if (wanted.has(key.toLowerCase()) && value !== undefined && value !== null && value !== "") {
        return value;
      }
    }
  }
  return undefined;
}

function countValue(value) {
  if (!value || typeof value !== "object") return value;
  return value.count ?? value.total ?? value.value ?? value.edge_count ?? value;
}

function getTikTokLatestVideo(objects) {
  for (const object of objects) {
    for (const key of ["latestVideo", "latest_video", "latest_video_info", "latestAweme"]) {
      const video = object[key];
      if (video && typeof video === "object" && !Array.isArray(video)) return video;
    }
    for (const key of ["videos", "items", "aweme_list", "itemList", "item_list", "videoList"]) {
      const list = object[key];
      if (Array.isArray(list) && list.length && list[0] && typeof list[0] === "object") {
        return list[0];
      }
    }
  }
  return {};
}

function formatNpm(data) {
  return [
    pair("Paket", data.name),
    pair("Versi terbaru", data.version_latest),
    pair("Versi saat terbit", data.version_publish),
    pair("Jumlah pembaruan", data.version_update),
    pair("Dependensi terbaru / awal", `${text(data.latest_dependencies)} / ${text(data.publish_dependencies)}`),
    pair("Terbit / pembaruan terakhir", `${text(data.publish_time)} / ${text(data.latest_publish_time)}`),
    pair("Deskripsi", data.description),
    pair("Penulis", data.author?.name || data.author),
    pair("Lisensi", data.license),
    pair("Repositori", data.repository?.url || data.homepage),
    pair("Kata kunci", Array.isArray(data.keywords) ? data.keywords.slice(0, 8).join(", ") : data.keywords),
  ];
}

function formatFreeFire(data) {
  const guild = data.guild || {};
  const ban = data.ban || {};
  const pet = data.pet || {};
  const character = data.character || {};
  const banStatus = typeof ban.isBanned === "boolean"
    ? ban.isBanned ? "Diblokir" : "Tidak diblokir"
    : ban.status || "-";
  return [
    pair("UID / nickname", `${text(data.uid)} / ${text(data.nickname)}`),
    pair("Region / level", `${text(data.region)} / ${text(data.level)}`),
    pair("Rank / poin", `${text(data.rank)} / ${text(data.rankingPoints)}`),
    pair("Rank CS / suka", `${text(data.csRank)} / ${text(data.liked)}`),
    pair("Guild", guild.guildName),
    pair("Level / anggota guild", `${text(guild.guildLevel)} / ${text(guild.memberNum)}`),
    pair("Kredit", data.credit?.creditScore),
    pair("Status ban", banStatus),
    pair("Karakter", character.name),
    pair("Pet", `${text(pet.speciesName)} · level ${text(pet.level)}${pet.skinName ? ` · ${text(pet.skinName)}` : ""}`),
    pair("Bio", data.social?.signature),
  ];
}

function formatGenshin(data) {
  const player = data.playerInfo || {};
  const characters = Array.isArray(data.characters) ? data.characters : [];
  const rows = [
    pair("UID", data.uid),
    pair("Nama / level", `${text(player.nickname)} / ${text(player.level)}`),
    pair("Level dunia / pencapaian", `${text(player.worldLevel)} / ${text(player.achievements)}`),
    pair("Signature", player.signature),
  ];
  rows.push(...listLines("Karakter showcase", characters, (character) => compact(character, 6), 3));
  return rows;
}

function formatGithub(data) {
  const user = data.user || data;
  const stats = data.stats || {};
  const repos = Array.isArray(data.repositories) ? data.repositories : [];
  const events = Array.isArray(data.recent_events) ? data.recent_events : [];
  return [
    pair("Akun", `${text(user.name)} (@${text(user.login)})`),
    pair("Bio / lokasi", `${text(user.bio)} / ${text(user.location)}`),
    pair("Pengikut / mengikuti", `${text(user.followers)} / ${text(user.following)}`),
    pair("Repo publik / gist", `${text(user.public_repos)} / ${text(user.public_gists)}`),
    pair("Total bintang / fork", `${text(stats.total_stars)} / ${text(stats.total_forks)}`),
    pair("Bahasa", Array.isArray(stats.languages) ? stats.languages.slice(0, 8).join(", ") : stats.languages),
    ...listLines("Repository", repos, (repo) =>
      `${text(repo.name, 60)} · ★ ${text(repo.stargazers_count)} · fork ${text(repo.forks_count)} · ${text(repo.language)}`, 4),
    ...listLines("Aktivitas terbaru", events, (event) =>
      `${text(event.type)} · ${text(event.repo?.name || event.repo || event.created_at)}`, 3),
  ];
}

function formatInstagram(data) {
  const objects = collectObjects(data);
  const media = objects.find((object) => object.media && typeof object.media === "object")?.media || {};
  const username = firstTikTokValue(objects, ["username", "userName", "user_name"]);
  const name = firstTikTokValue(objects, ["full_name", "fullName", "displayName", "display_name", "name"]);
  const followers = countValue(firstTikTokValue(objects, [
    "followers", "followerCount", "follower_count", "edge_followed_by", "followed_by",
  ]));
  const following = countValue(firstTikTokValue(objects, [
    "following", "followingCount", "following_count", "edge_follow", "follows",
  ]));
  const posts = countValue(firstTikTokValue(objects, [
    "posts_count", "postsCount", "posts", "media_count", "mediaCount", "edge_owner_to_timeline_media",
  ]));
  const isPrivate = firstTikTokValue(objects, ["is_private", "isPrivate", "private"]);
  const isVerified = firstTikTokValue(objects, ["is_verified", "isVerified", "verified"]);
  const biography = firstTikTokValue(objects, ["biography", "bio", "signature", "description"]);
  const externalUrl = firstTikTokValue(objects, ["external_url", "externalUrl", "website", "website_url"]);
  const profileUrl = firstTikTokValue(objects, ["profile_url", "profileUrl", "url"])
    || (username ? `https://www.instagram.com/${String(username).replace(/^@/, "")}/` : undefined);
  const rows = [
    pair("Username / nama", `@${text(username)} / ${text(name)}`),
    pair("Privat / verifikasi", `${text(isPrivate)} / ${text(isVerified)}`),
    pair("Pengikut / mengikuti", `${text(followers)} / ${text(following)}`),
    pair("Postingan", posts),
    pair("Bio", biography),
    pair("Link", externalUrl || profileUrl),
  ];
  const labels = {
    stories: "Story",
    reels: "Reels",
    posts: "Postingan terbaru",
    highlights: "Highlight",
    tagged: "Konten bertag",
  };
  for (const [key, label] of Object.entries(labels)) {
    if (!Array.isArray(media[key])) continue;
    rows.push(...listLines(label, media[key], (item) => {
      const description = item.caption || item.shortcode || item.id || item.title || "Konten";
      const tagged = Array.isArray(item.tagged) && item.tagged.length
        ? ` · ${item.tagged.length} akun ditag`
        : "";
      return `${text(description, 110)}${tagged}`;
    }, 2));
  }
  if (!username && !name && followers === undefined && following === undefined && !biography) {
    rows.push(`• Data profil tersedia: ${compact(data, 12)}`);
  }
  return rows;
}

function formatMobileLegends(data) {
  const rows = Object.entries(data)
    .filter(([key, value]) => !/url|image|avatar|icon|raw/i.test(key) && value !== null)
    .slice(0, 14)
    .map(([key, value]) => pair(labelFor(key), typeof value === "object" ? compact(value, 6) : value));
  if (!rows.length) rows.push("• Data akun tidak lengkap dari API.");
  return rows;
}

function formatRoblox(data) {
  const user = data.user || data;
  const social = user.social || {};
  const presence = data.presence || {};
  const thumbnails = data.thumbnails || {};
  const assets = Array.isArray(data.avatar?.equippedAssets) ? data.avatar.equippedAssets : [];
  const presenceStatus = presence.userPresenceType === 0
    ? "Offline"
    : presence.userPresenceType === undefined || presence.userPresenceType === null
      ? "-"
      : presence.lastLocation || "Online";
  return [
    pair("Username / nama", `${text(user.name)} / ${text(user.displayName)}`),
    pair("ID / dibuat", `${text(user.id)} / ${text(user.created)}`),
    pair("Bio", user.description),
    pair("Verifikasi / banned", `${text(user.hasVerifiedBadge)} / ${text(user.isBanned)}`),
    pair("Pengikut / mengikuti / teman", `${text(social.followers)} / ${text(social.followings)} / ${text(social.friends)}`),
    pair("Status online", presenceStatus),
    pair("Profil", data.profileUrl),
    ...listLines("Item avatar", assets, (asset) => `${text(asset.name)} (${text(asset.assetType)})`, 4),
    ...listLines("Grup", data.groups, (group) => `${text(group.name)} · ${text(group.role)} · anggota ${text(group.memberCount)}`, 3),
    pair("Badge", `${Array.isArray(data.recentBadges) ? data.recentBadges.length : 0} terbaru · ${Array.isArray(data.robloxBadges) ? data.robloxBadges.length : 0} badge Roblox`),
    ...listLines("Game favorit", data.favoriteGames, (game) => compact(game, 4), 3),
    pair("Thumbnail", thumbnails.headshot || thumbnails.fullBody),
  ];
}

function formatSnackVideo(data) {
  return [
    pair("Nama / username", `${text(data.nickname)} / ${text(data.username)}`),
    pair("ID pengguna", data.user_id),
    pair("Bio", data.bio),
    pair("Pengikut / mengikuti", `${text(data.followers)} / ${text(data.following)}`),
    pair("Total suka / postingan", `${text(data.like_count)} / ${text(data.post_count)}`),
    pair("Terverifikasi", data.verified),
    pair("Profil", data.profile_url || data.account_url),
  ];
}

function formatTelegram(data) {
  const flags = data.flags || {};
  return [
    pair("Username", `@${text(data.username)}`),
    pair("Nama", data.display_name || data.full_title),
    pair("Bio", data.bio),
    pair("Label", data.label || (Array.isArray(data.labels) && data.labels.length ? data.labels.join(", ") : "-")),
    pair("Palsu / scam", `${text(flags.fake)} / ${text(flags.scam)}`),
    pair("Profil", data.source_url),
    pair("Deep link", data.deep_link),
  ];
}

function formatThreads(data) {
  return [
    pair("Username / nama", `@${text(data.username)} / ${text(data.full_name)}`),
    pair("ID", data.id),
    pair("Pengikut", data.followers),
    pair("Terverifikasi", data.is_verified),
    pair("Bio", data.biography),
    pair("Profil", data.profile_url),
  ];
}

function formatTikTok(data) {
  const objects = collectObjects(data);
  const video = getTikTokLatestVideo(objects);
  const username = firstTikTokValue(objects, ["username", "uniqueId", "unique_id", "userName", "user_name", "handle"]);
  const name = firstTikTokValue(objects, ["nickname", "displayName", "display_name", "full_name", "name"]);
  const followers = firstTikTokValue(objects, ["followers", "followerCount", "follower_count", "fans", "fansCount"]);
  const following = firstTikTokValue(objects, ["following", "followingCount", "following_count", "followings"]);
  const likes = firstTikTokValue(objects, ["likes", "heartCount", "heart_count", "totalLikes", "total_likes"]);
  const videoCount = firstTikTokValue(objects, ["videosCount", "videoCount", "video_count", "videos", "awemeCount", "aweme_count", "postsCount"]);
  const isPrivate = firstTikTokValue(objects, ["isPrivate", "private", "privateAccount", "private_account", "is_private"]);
  const verified = firstTikTokValue(objects, ["verified", "isVerified", "is_verified", "verifiedAccount"]);
  const bio = firstTikTokValue(objects, ["bio", "signature", "biography", "description"]);
  const latestDescription = firstTikTokValue([video], ["desc", "description", "title", "caption"]);
  const latestId = firstTikTokValue([video], ["id", "aweme_id", "videoId", "video_id"]);
  const plays = firstTikTokValue([video], ["plays", "playCount", "play_count", "viewCount", "view_count"]);
  const videoLikes = firstTikTokValue([video], ["likes", "diggCount", "digg_count", "likeCount", "like_count"]);
  const comments = firstTikTokValue([video], ["comments", "commentCount", "comment_count"]);
  const videoUrl = firstTikTokValue([video], ["url", "shareUrl", "share_url", "webVideoUrl", "web_video_url"]);
  const profileUrl = firstTikTokValue(objects, ["profile_url", "profileUrl", "shareUrl", "share_url", "url"])
    || (username ? `https://www.tiktok.com/@${String(username).replace(/^@/, "")}` : undefined);

  const rows = [
    pair("Username / nama", `@${text(username)} / ${text(name)}`),
    pair("Pengikut / mengikuti", `${text(followers)} / ${text(following)}`),
    pair("Suka / video", `${text(likes)} / ${text(videoCount)}`),
    pair("Privat / terverifikasi", `${text(isPrivate)} / ${text(verified)}`),
    pair("Bio", bio),
    pair("Video terbaru", latestDescription || latestId),
    pair("Statistik video", `tayangan ${text(plays)} · suka ${text(videoLikes)} · komentar ${text(comments)}`),
    pair("Link video / profil", `${text(videoUrl)} / ${text(profileUrl)}`),
  ];

  if (!username && !name && followers === undefined && following === undefined && !bio) {
    rows.push(`• Data profil tersedia: ${compact(data, 12)}`);
  }
  return rows;
}

function formatX(data) {
  return [
    pair("Username / nama", `@${text(data.username)} / ${text(data.name)}`),
    pair("Bio", data.description),
    pair("Pengikut / mengikuti", `${text(data.followers)} / ${text(data.following)}`),
    pair("Postingan / bergabung", `${text(data.posts)} / ${text(data.joined)}`),
    pair("Profil", data.profile_url),
    pair("Banner", data.banner_hd || data.banner),
  ];
}

function formatYoutube(data) {
  return [
    pair("Channel", data.title),
    pair("Username / ID", `${text(data.username)} / ${text(data.id)}`),
    pair("Subscriber", data.subscribers),
    pair("Video", data.videos),
    pair("Deskripsi", data.description),
    pair("Tautan channel", data.channel_url),
    pair("Banner", data.banner),
  ];
}

const FORMATTERS = {
  npm: formatNpm,
  ff: formatFreeFire,
  genshin: formatGenshin,
  github: formatGithub,
  instagram: formatInstagram,
  ml: formatMobileLegends,
  roblox: formatRoblox,
  snackvideo: formatSnackVideo,
  telegram: formatTelegram,
  threads: formatThreads,
  tiktok: formatTikTok,
  x: formatX,
  youtube: formatYoutube,
};

const TITLES = {
  npm: "PAKET NPM",
  ff: "PROFIL FREE FIRE",
  genshin: "PROFIL GENSHIN IMPACT",
  github: "PROFIL GITHUB",
  instagram: "PROFIL INSTAGRAM",
  ml: "PROFIL MOBILE LEGENDS",
  roblox: "PROFIL ROBLOX",
  snackvideo: "PROFIL SNACKVIDEO",
  telegram: "PROFIL TELEGRAM",
  threads: "PROFIL THREADS",
  tiktok: "PROFIL TIKTOK",
  x: "PROFIL X / TWITTER",
  youtube: "CHANNEL YOUTUBE",
};

function frame(title, rows) {
  const output = [`╭━━〔 ✨ ${title} 〕━━╮`];
  for (const row of rows) {
    for (const line of String(row).split("\n")) {
      output.push(`┃ ${line}`);
    }
  }
  output.push("╰━━━━━━━━━━━━━━━━━━╯");
  const result = output.join("\n");
  return result.length > MAX_REPLY_LENGTH
    ? `${result.slice(0, MAX_REPLY_LENGTH - 18)}\n┃ …detail dipotong\n╰━━━━━━━━━━━━━━━━━━╯`
    : result;
}

function getData(payload, kind) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new StalkerError("Respons API tidak valid.", "INVALID_RESPONSE");
  }
  if (payload.status === false || payload.success === false) {
    throw new StalkerError("Data tidak ditemukan atau profil tidak dapat diakses.", "NOT_FOUND");
  }
  const data = payload.data ?? payload.result ?? payload;
  if (!data || typeof data !== "object" || Array.isArray(data) || !Object.keys(data).length) {
    throw new StalkerError("Data tidak ditemukan atau profil tidak dapat diakses.", "NOT_FOUND");
  }
  if (data.status === false || data.success === false) {
    throw new StalkerError("Data tidak ditemukan atau profil tidak dapat diakses.", "NOT_FOUND");
  }
  if (
    kind === "telegram" &&
    /^Telegram:\s*Contact @/i.test(String(data.display_name || "")) &&
    /telegram\.org\/img\/t_logo/i.test(String(data.avatar_url || ""))
  ) {
    throw new StalkerError("Username Telegram tidak memiliki profil publik yang dapat ditampilkan.", "NOT_FOUND");
  }
  return data;
}

function getImageUrl(kind, data) {
  const nestedProfileImages = ["tiktok", "instagram"].includes(kind)
    ? collectObjects(data).flatMap((object) => [
      object.avatar,
      object.avatarLarger,
      object.avatarThumb,
      object.avatarMedium,
      object.avatar_url,
      object.avatarUrl,
      object.thumb,
      object.medium,
      object.large,
      object.profile_pic,
      object.profilePic,
      object.profile_pic_url,
      object.profile_pic_url_hd,
      object.profilePicUrl,
      object.profilePictureUrl,
      object.hd_profile_pic_url_info,
    ])
    : [];
  const candidates = {
    ff: [data.avatarUrl, data.raw?.player?.avatarUrl],
    genshin: [data.playerInfo?.avatar],
    github: [data.user?.avatar_url, data.avatar_url],
    instagram: nestedProfileImages,
    ml: [data.avatarUrl, data.avatar, data.profile?.avatar],
    roblox: [data.thumbnails?.headshot, data.thumbnails?.bust, data.thumbnails?.fullBody],
    snackvideo: [data.avatar, data.avatar_url, data.profile_pic],
    telegram: [data.avatar_url],
    threads: [data.profile_pic],
    tiktok: nestedProfileImages,
    x: [data.avatar_hd, data.avatar],
    youtube: [data.avatar],
  }[kind] || [];

  const imageCandidates = candidates.flatMap((candidate) => {
    if (typeof candidate === "string") return [candidate];
    if (!candidate || typeof candidate !== "object") return [];
    return [
      candidate.url,
      candidate.urlList?.[0],
      candidate.url_list?.[0],
      candidate.urls?.[0],
    ].filter((value) => typeof value === "string");
  });
  return imageCandidates.find((candidate) => {
    if (typeof candidate !== "string") return false;
    try {
      return ["http:", "https:"].includes(new URL(candidate).protocol);
    } catch {
      return false;
    }
  }) || null;
}

function parseMobileLegends(textValue) {
  const match = String(textValue || "").trim().match(/^(\d+)\s*(?:\/|\s+|\(\s*)(\d+)\s*\)?$/);
  return match ? { id: match[1], zone_id: match[2] } : null;
}

function normalizeInput(definition, rawText) {
  const input = String(rawText || "").trim();
  if (!input) return null;

  if (definition.kind === "ml") return parseMobileLegends(input);
  if (/\s/.test(input)) return null;

  const value = definition.kind === "npm" ? input : input.replace(/^@/, "");
  if (!value) return null;
  if ((definition.kind === "ff" || definition.kind === "genshin") && !/^\d+$/.test(value)) {
    return null;
  }
  if (definition.kind !== "npm" && !/^[A-Za-z0-9._-]+$/.test(value)) return null;
  return value;
}

function makeRequestUrl(definition, input) {
  const params = definition.kind === "ml"
    ? { id: input.id, zone_id: input.zone_id }
    : { [definition.parameter]: input };
  const query = Object.entries(params)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");
  return `${API_BASE}/${definition.route}?${query}`;
}

function errorMessage(error) {
  if (error instanceof StalkerError) return error.message;
  if (String(error.code || "").startsWith("KYZZ_")) return error.message;
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return "Permintaan terlalu lama. Coba lagi beberapa saat.";
  }
  const status = error.response?.status;
  if (status === 400) return "Format atau parameter akun tidak diterima oleh layanan.";
  if (status === 401 || status === 403) return "Profil tidak dapat diakses; akun mungkin privat atau layanan menolak permintaan.";
  if (status === 404) return "Data akun atau paket tidak ditemukan, atau tidak tersedia untuk publik.";
  if (status === 429) return "Layanan sedang membatasi permintaan. Silakan coba lagi nanti.";
  if (status >= 500) return "Layanan stalker sedang bermasalah. Coba lagi beberapa saat.";
  if (status) return `Layanan stalker gagal merespons (HTTP ${status}).`;
  return "Tidak dapat menghubungi layanan stalker saat ini.";
}

function usageText(definition, prefix, command) {
  return [
    `Format: ${prefix}${command} ${definition.usage}`,
    `Contoh: ${prefix}${command} ${definition.example}`,
    ...(definition.kind === "ml"
      ? [`Pemisah ID/zone_id dapat berupa spasi, garis miring, atau tanda kurung.`]
      : []),
  ].join("\n");
}

async function handler(m, { sock, conn, text: inputText, prefix = ".", command = "" }) {
  const invokedCommand = String(command || m.command || "").toLowerCase();
  const definition = stalkerByCommand.get(invokedCommand);
  if (!definition) return;

  const input = normalizeInput(definition, inputText);
  if (!input) {
    return m.reply(
      inputText
        ? `❌ Input tidak valid.\n${usageText(definition, prefix, invokedCommand)}`
        : `Masukkan data yang ingin dicari.\n${usageText(definition, prefix, invokedCommand)}`,
    );
  }

  const client = sock || conn;
  if (!client?.sendMessage) return m.reply("❌ Pengiriman pesan sedang tidak tersedia.");

  try {
    const payload = definition.kyzz
      ? await kyzzGet(
        definition.endpoint,
        definition.kind === "ml"
          ? { id: input.id, zone_id: input.zone_id }
          : { [definition.parameter]: input },
      )
      : (await axios.get(makeRequestUrl(definition, input), {
        timeout: 20000,
        maxContentLength: 8 * 1024 * 1024,
        headers: { Accept: "application/json" },
      })).data;
    const data = getData(payload, definition.kind);
    const rows = FORMATTERS[definition.kind](data);
    const caption = frame(TITLES[definition.kind], rows);
    const imageUrl = getImageUrl(definition.kind, data);

    if (imageUrl) {
      try {
        await client.sendMessage(m.chat, { image: { url: imageUrl }, caption }, { quoted: m });
        return;
      } catch (imageError) {
        console.warn(`[${invokedCommand}] Gagal mengirim gambar profil:`, imageError?.message || imageError);
      }
    }
    return client.sendMessage(m.chat, { text: caption }, { quoted: m });
  } catch (error) {
    console.error(`[${invokedCommand}] Gagal mengambil data:`, error);
    return m.reply(`❌ ${errorMessage(error)}`);
  }
}

export { pluginConfig as config, handler };
