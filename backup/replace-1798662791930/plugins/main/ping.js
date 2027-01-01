import { performance } from "node:perf_hooks";
import os from "node:os";
import { statfs } from "node:fs/promises";
import config from "../../config.js";
import te from "../../src/lib/core/error.js";
import { sendCommandCard } from "../../src/lib/core/command-ui.js";

const pluginConfig = {
  name: "ping",
  alias: ["speed", "p", "latency", "sys", "status"],
  category: "main",
  description: "Cek performa dan status sistem bot secara real-time",
  usage: ".ping",
  example: ".ping",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const fmtSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** index).toFixed(2)} ${units[index]}`;
};

const fmtUp = (seconds) => {
  const value = Math.max(0, Number(seconds) || 0);
  const days = Math.floor(value / 86400);
  const hours = Math.floor((value % 86400) / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const secs = Math.floor(value % 60);
  if (days) return `${days}d ${hours}h ${minutes}m`;
  if (hours) return `${hours}h ${minutes}m ${secs}s`;
  return `${minutes}m ${secs}s`;
};

let previousCpu = null;
function getCpuPercent() {
  const cpus = os.cpus();
  const current = cpus.reduce((result, cpu) => {
    const total = Object.values(cpu.times).reduce((sum, value) => sum + value, 0);
    result.total += total;
    result.idle += cpu.times.idle;
    return result;
  }, { total: 0, idle: 0 });
  const fallback = Math.min(100, (os.loadavg()[0] / Math.max(cpus.length, 1)) * 100);
  if (!previousCpu) {
    previousCpu = current;
    return Number(fallback.toFixed(1));
  }
  const totalDelta = current.total - previousCpu.total;
  const idleDelta = current.idle - previousCpu.idle;
  previousCpu = current;
  if (totalDelta <= 0) return Number(fallback.toFixed(1));
  return Number(Math.max(0, Math.min(100, ((totalDelta - idleDelta) / totalDelta) * 100)).toFixed(1));
}

async function handler(m, { sock, db }) {
  try {
    const startedAt = performance.now();
    await m.react("🕕");
    const responseMs = Math.max(1, Math.round(performance.now() - startedAt));
    const cpus = os.cpus();
    const load = os.loadavg();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = Math.max(0, totalMem - freeMem);
    const memPct = totalMem ? ((usedMem / totalMem) * 100).toFixed(1) : "0.0";
    const cpuPct = getCpuPercent();
    let diskTotal = 0;
    let diskFree = 0;
    try {
      const disk = await statfs(process.cwd());
      diskTotal = Number(disk.blocks) * Number(disk.bsize);
      diskFree = Number(disk.bavail) * Number(disk.bsize);
      if (!Number.isFinite(diskTotal) || !Number.isFinite(diskFree) || diskTotal <= 0 || diskFree < 0) {
        diskTotal = 0;
        diskFree = 0;
      }
    } catch (error) {
      console.warn("[PING] Disk stats unavailable:", error.message);
    }

    const memNode = process.memoryUsage();
    const sections = [
      { title: "SYSTEM", lines: [
        `OS: ${os.type()} ${os.release()}`,
        `Platform: ${os.platform()} (${os.arch()})`,
        `Node.js: ${process.version} · V8 ${process.versions.v8}`,
        `Hostname: ${os.hostname()}`,
      ] },
      { title: "CPU", lines: [
        `Model: ${(cpus[0]?.model || "Unknown CPU").trim()}`,
        `Logical cores: ${cpus.length} · Speed: ${cpus[0]?.speed || 0} MHz`,
        `Usage: ${cpuPct.toFixed(1)}% · Load average: ${load.map((value) => value.toFixed(2)).join(" / ")}`,
      ] },
      { title: "MEMORY & STORAGE", lines: [
        `RAM: ${fmtSize(usedMem)} / ${fmtSize(totalMem)} (${memPct}%)`,
        `Free RAM: ${fmtSize(freeMem)}`,
        `Disk: ${diskTotal ? `${fmtSize(diskTotal - diskFree)} / ${fmtSize(diskTotal)}` : "Unavailable"}`,
        `Node RSS: ${fmtSize(memNode.rss)} · Heap: ${fmtSize(memNode.heapUsed)} / ${fmtSize(memNode.heapTotal)}`,
        `External memory: ${fmtSize(memNode.external)}`,
      ] },
      { title: "UPTIME", lines: [
        `Server: ${fmtUp(os.uptime())}`,
        `Bot: ${fmtUp(process.uptime())}`,
      ] },
    ];

    await sendCommandCard(sock, m, {
      db,
      title: `PONG! ${responseMs} ms`,
      subtitle: `${config.bot?.name || "Itadori Assistant"} · Live system diagnostics`,
      body: "Status bot online. Berikut ringkasan performa server saat ini.",
      sections,
      emoji: "🏓",
    });
    await m.react("✅");
  } catch (error) {
    console.error("[PING]", error);
    await m.react("❌").catch(() => {});
    return m.reply(te(m.prefix, m.command, m.pushName));
  }
}

export { pluginConfig as config, handler };
