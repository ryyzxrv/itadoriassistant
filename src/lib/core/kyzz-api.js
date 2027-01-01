import { createHash } from "node:crypto";
import axios from "axios";
import { getDatabase } from "../data/database.js";
import { getJakartaDateKey } from "../data/daily-limit.js";
import apiSettings from "../../settings/apikey.js";

const API_BASE = "https://api.kyzzz.xyz/api";
const USAGE_SETTING = "kyzzApiRequestUsage";
const INITIAL_USAGE_DATE = "2026-12-04";
const INITIAL_USAGE_COUNT = 4;
export const KYZZ_DAILY_LIMIT = 100;
export const KYZZ_PER_MINUTE_LIMIT = 20;

export class KyzzApiError extends Error {
  constructor(message, code = "KYZZ_API_ERROR", retryAfterMs = 0) {
    super(message);
    this.name = "KyzzApiError";
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

function getKey() {
  const key = apiSettings.APIkey?.kyzz?.trim();
  if (!key) {
    throw new KyzzApiError(
      "API key Kyzz belum diatur. Isi APIkey.kyzz di src/settings/apikey.js.",
      "KYZZ_KEY_MISSING",
    );
  }
  return key;
}

function getKeyId(key) {
  return createHash("sha256").update(key).digest("hex").slice(0, 16);
}

function getUsageState(keyId, now = Date.now()) {
  const db = getDatabase();
  const date = getJakartaDateKey(new Date(now));
  const saved = db.setting(USAGE_SETTING);
  const state = saved && saved.date === date && saved.keyId === keyId
    ? saved
    : {
      date,
      keyId,
      dailyCount: date === INITIAL_USAGE_DATE ? INITIAL_USAGE_COUNT : 0,
      timestamps: [],
    };
  state.timestamps = Array.isArray(state.timestamps)
    ? state.timestamps.filter((timestamp) => Number.isFinite(timestamp) && now - timestamp < 60000)
    : [];
  return { db, state, date, now };
}

export function getKyzzUsage() {
  const key = apiSettings.APIkey?.kyzz?.trim();
  const keyId = key ? getKeyId(key) : "unconfigured";
  const { state, date, now } = getUsageState(keyId);
  const reset = new Date(`${date}T00:00:00Z`);
  reset.setUTCDate(reset.getUTCDate() + 1);
  const nextReset = `${reset.toISOString().slice(0, 10)} 00:00 WIB`;
  return {
    date,
    dailyCount: state.dailyCount,
    dailyLimit: KYZZ_DAILY_LIMIT,
    minuteCount: state.timestamps.length,
    minuteLimit: KYZZ_PER_MINUTE_LIMIT,
    minuteResetMs: state.timestamps.length
      ? Math.max(0, state.timestamps[0] + 60000 - now)
      : 0,
    nextReset,
    keyConfigured: keyId !== "unconfigured",
  };
}

function reserveRequest(key) {
  const now = Date.now();
  const { db, state, date } = getUsageState(getKeyId(key), now);

  if (state.dailyCount >= KYZZ_DAILY_LIMIT) {
    throw new KyzzApiError(
      `Batas API harian bot tercapai (${KYZZ_DAILY_LIMIT}/${KYZZ_DAILY_LIMIT}). Coba lagi setelah reset WIB.`,
      "KYZZ_DAILY_LIMIT",
    );
  }
  if (state.timestamps.length >= KYZZ_PER_MINUTE_LIMIT) {
    const retryAfterMs = Math.max(1000, state.timestamps[0] + 60000 - now);
    throw new KyzzApiError(
      `Batas API per menit tercapai (${KYZZ_PER_MINUTE_LIMIT}/menit). Tunggu ${Math.ceil(retryAfterMs / 1000)} detik.`,
      "KYZZ_RATE_LIMIT",
      retryAfterMs,
    );
  }

  state.date = date;
  state.dailyCount += 1;
  state.timestamps.push(now);
  db.setting(USAGE_SETTING, state);
}

export async function kyzzGet(endpoint, params = {}) {
  const key = getKey();
  const path = String(endpoint || "").replace(/^\/+/, "");
  if (!path || path.includes("..")) {
    throw new KyzzApiError("Endpoint API tidak valid.", "KYZZ_INVALID_ENDPOINT");
  }

  reserveRequest(key);
  let response;
  try {
    response = await axios.get(`${API_BASE}/${path}`, {
      params: { ...params, apikey: key },
      timeout: 20000,
      maxContentLength: 15 * 1024 * 1024,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    const status = error?.response?.status;
    const code = error?.code || "KYZZ_NETWORK_ERROR";
    if (status === 429) {
      throw new KyzzApiError("API Kyzz sedang membatasi permintaan. Tunggu sebelum mencoba lagi.", "KYZZ_UPSTREAM_RATE_LIMIT");
    }
    if (status) {
      throw new KyzzApiError(`API Kyzz gagal merespons (HTTP ${status}).`, `KYZZ_HTTP_${status}`);
    }
    if (code === "ECONNABORTED" || code === "ETIMEDOUT") {
      throw new KyzzApiError("Permintaan ke API Kyzz melewati batas waktu.", "KYZZ_TIMEOUT");
    }
    throw new KyzzApiError("Tidak dapat menghubungi API Kyzz saat ini.", code);
  }

  const data = response.data;
  if (data?.status === false || data?.ok === false || data?.success === false) {
    const message = typeof data.message === "string" && data.message.trim()
      ? data.message.trim().split(key).join("[API_KEY]")
      : "API tidak menemukan data atau menolak permintaan.";
    throw new KyzzApiError(message, "KYZZ_REJECTED");
  }
  return data;
}

export async function kyzzPost(endpoint, body = {}) {
  const key = getKey();
  const path = String(endpoint || "").replace(/^\/+/, "");
  if (!path || path.includes("..")) {
    throw new KyzzApiError("Endpoint API tidak valid.", "KYZZ_INVALID_ENDPOINT");
  }

  reserveRequest(key);
  let response;
  try {
    response = await axios.post(`${API_BASE}/${path}`, body, {
      params: { apikey: key },
      timeout: 20000,
      maxContentLength: 15 * 1024 * 1024,
      maxBodyLength: 15 * 1024 * 1024,
      headers: { Accept: "application/json", "Content-Type": "application/json" },
    });
  } catch (error) {
    const status = error?.response?.status;
    const code = error?.code || "KYZZ_NETWORK_ERROR";
    if (status === 429) {
      throw new KyzzApiError("API Kyzz sedang membatasi permintaan. Tunggu sebelum mencoba lagi.", "KYZZ_UPSTREAM_RATE_LIMIT");
    }
    if (status) {
      throw new KyzzApiError(`API Kyzz gagal merespons (HTTP ${status}).`, `KYZZ_HTTP_${status}`);
    }
    if (code === "ECONNABORTED" || code === "ETIMEDOUT") {
      throw new KyzzApiError("Permintaan ke API Kyzz melewati batas waktu.", "KYZZ_TIMEOUT");
    }
    throw new KyzzApiError("Tidak dapat menghubungi API Kyzz saat ini.", code);
  }

  const data = response.data;
  if (data?.status === false || data?.ok === false || data?.success === false) {
    const message = typeof data.message === "string" && data.message.trim()
      ? data.message.trim().split(key).join("[API_KEY]")
      : "API tidak menemukan data atau menolak permintaan.";
    throw new KyzzApiError(message, "KYZZ_REJECTED");
  }
  return data;
}
