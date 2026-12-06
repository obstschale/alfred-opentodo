#!/usr/bin/env node
// Alfred Run Script: dispatches add / done / open actions.
// Receives the arg from the Script Filter, e.g. "add::Morgen Milch kaufen".

const { execFileSync } = require("child_process");
const fs = require("node:fs");
const path = require("node:path");
const { findOt, readWorkspaceId } = require("./ot-lib");

const arg = process.argv[2] || "";
const sepIdx = arg.indexOf("::");
const action = sepIdx >= 0 ? arg.slice(0, sepIdx) : "";
const value = sepIdx >= 0 ? arg.slice(sepIdx + 2) : arg;

const otPath = process.env.ot_path || "";
const lang = (process.env.ot_lang || "de,en").trim() || "de,en";
const dataDir = process.env.alfred_workflow_data || "";
const workflowName = process.env.alfred_workflow_name || "OpenTodo";

const ot = findOt(otPath);

function notify(title, subtitle, message) {
  const parts = [`display notification ${JSON.stringify(message || "")}`];
  parts.push(`with title ${JSON.stringify(title)}`);
  if (subtitle) parts.push(`subtitle ${JSON.stringify(subtitle)}`);
  try {
    execFileSync("osascript", ["-e", parts.join(" ")], { stdio: "pipe", timeout: 3000 });
  } catch {
    // Notifications are best-effort.
  }
}

if (!ot) {
  notify(workflowName, "ot nicht gefunden", "Pfad in den Workflow-Einstellungen prüfen (⌘,)");
  process.exit(1);
}

switch (action) {
  case "add": {
    const text = value.trim();
    if (!text) {
      notify(workflowName, "Todo nicht hinzugefügt", "Bitte einen Text eintippen");
      process.exit(1);
    }

    const workspaceId = readWorkspaceId(dataDir);
    const args = ["add", "--natural", text, "--lang", lang];
    if (workspaceId) args.push("--workspace", workspaceId);

    try {
      const result = execFileSync(ot, args, {
        encoding: "utf8",
        timeout: 15000,
        stdio: ["pipe", "pipe", "pipe"],
      });
      const id = (result || "").trim().split("\n")[0]?.trim() || "";
      const msg = id && id.length < 60 ? `ID ${id}` : text;
      notify(workflowName, "Todo hinzugefügt", msg);
    } catch (err) {
      const stderr = err.stderr?.toString().trim().split("\n")[0] || "";
      const stdout = err.stdout?.toString().trim().split("\n")[0] || "";
      const detail = stderr || stdout || err.message || "Unbekannter Fehler";
      notify(workflowName, "Todo nicht hinzugefügt", detail);
      process.exit(1);
    }
    break;
  }

  case "done": {
    const id = value.trim();
    if (!id) {
      notify(workflowName, "Nicht erledigt", "Keine Todo-ID übergeben");
      process.exit(1);
    }

    const workspaceId = readWorkspaceId(dataDir);
    const args = ["done", id];
    if (workspaceId) args.push("--workspace", workspaceId);

    try {
      execFileSync(ot, args, { stdio: "pipe", timeout: 15000 });
      notify(workflowName, "Erledigt", "Todo als erledigt markiert");
    } catch (err) {
      const stderr = err.stderr?.toString().trim().split("\n")[0] || "";
      const stdout = err.stdout?.toString().trim().split("\n")[0] || "";
      const detail = stderr || stdout || err.message || "Unbekannter Fehler";
      notify(workflowName, "Nicht erledigt", detail);
      process.exit(1);
    }
    break;
  }

  case "open": {
    const url = value.trim();
    if (!url) {
      notify(workflowName, "Nicht geöffnet", "Keine URL übergeben");
      process.exit(1);
    }
    try {
      execFileSync("open", [url], { stdio: "pipe", timeout: 5000 });
    } catch {
      notify(workflowName, "Nicht geöffnet", `URL: ${url}`);
      process.exit(1);
    }
    break;
  }

  default:
    notify(workflowName, "Unbekannte Aktion", action || "(leer)");
    process.exit(1);
}
