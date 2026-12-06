// Shared helpers for the OpenTodo Alfred workflow.
// Resolves the ot binary, reads workflow config, and provides server-URL lookup.

const { execFileSync } = require("child_process");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

/**
 * GUI apps don't inherit the terminal's PATH: try the configured absolute path
 * first, then `ot` on PATH, then the usual go install / Homebrew locations.
 */
function otCandidates(configured) {
  const home = os.homedir();
  const raw = [
    configured?.trim() || undefined,
    "ot",
    `${home}/go/bin/bin/ot`,
    `${home}/go/bin/ot`,
    "/opt/homebrew/bin/ot",
    "/usr/local/bin/ot",
  ].filter(Boolean);

  const seen = new Set();
  const unique = [];
  for (const c of raw) {
    if (!seen.has(c)) {
      seen.add(c);
      unique.push(c);
    }
  }

  // If the user configured an absolute path that exists, put it first.
  const configuredPath = configured?.trim();
  if (configuredPath && fs.existsSync(configuredPath)) {
    return [configuredPath, ...unique.filter((v) => v !== configuredPath)];
  }
  return unique;
}

/** Returns the path to a working `ot` binary, or null. */
function findOt(configured) {
  for (const c of otCandidates(configured)) {
    try {
      execFileSync(c, ["--version"], { stdio: "pipe", timeout: 3000 });
      return c;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

/** Reads the saved workspace id from the workflow data directory. */
function readWorkspaceId(dataDir) {
  if (!dataDir) return "";
  try {
    const file = path.join(dataDir, "workspace.json");
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return typeof parsed.id === "string" ? parsed.id : "";
  } catch {
    return "";
  }
}

/** Saves the selected workspace id to the workflow data directory. */
function writeWorkspaceId(dataDir, id) {
  if (!dataDir) return;
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataDir, "workspace.json"), JSON.stringify({ id }));
}

/**
 * Reads the URL of the default profile from the local ot config (instant/offline).
 */
function serverFromConfig() {
  const file = path.join(os.homedir(), "Library/Application Support/opentodo/config.json");
  try {
    if (!fs.existsSync(file)) return undefined;
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!parsed || typeof parsed !== "object") return undefined;
    const profiles = parsed.profiles;
    if (!profiles || typeof profiles !== "object") return undefined;
    const name = typeof parsed.default === "string" ? parsed.default : "default";
    const profile = profiles[name];
    if (!profile || typeof profile !== "object") return undefined;
    const url = profile.url;
    if (typeof url !== "string" || !/^https?:\/\//.test(url)) return undefined;
    return url.replace(/\/+$/, "");
  } catch {
    return undefined;
  }
}

/**
 * Base URL of the Open Todo web app.
 * Preference > local config > ot auth status --json (fallback, ~2 s).
 * Only `server` is read from the auth status response.
 */
function getServerUrl(ot, configuredWebUrl) {
  const configured = configuredWebUrl?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const fromConfig = serverFromConfig();
  if (fromConfig) return fromConfig;

  if (!ot) return undefined;

  try {
    const result = execFileSync(ot, ["auth", "status", "--json"], {
      encoding: "utf8",
      timeout: 5000,
      stdio: ["pipe", "pipe", "pipe"],
    });
    const parsed = JSON.parse(result);
    if (parsed && typeof parsed === "object" && typeof parsed.server === "string") {
      if (/^https?:\/\//.test(parsed.server)) return parsed.server.replace(/\/+$/, "");
    }
  } catch {
    // Fallback failed – that's fine.
  }

  return undefined;
}

/** The web app opens a task through ?task=<id>. */
function taskWebUrl(base, id) {
  return `${base.replace(/\/+$/, "")}/?task=${encodeURIComponent(id)}`;
}

/** Local calendar day as YYYY-MM-DD. */
function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

module.exports = {
  findOt,
  readWorkspaceId,
  writeWorkspaceId,
  getServerUrl,
  taskWebUrl,
  localToday,
};
