#!/usr/bin/env node
// Alfred Script Filter: lists available workspaces for selection.
// Called by the `tdws` keyword.

const { execFileSync } = require("child_process");
const { findOt, readWorkspaceId } = require("./ot-lib");

const otPath = process.env.ot_path || "";
const dataDir = process.env.alfred_workflow_data || "";
const query = (process.argv[2] || "").trim().toLowerCase();

const ot = findOt(otPath);

if (!ot) {
  console.log(
    JSON.stringify({
      items: [
        {
          title: "ot nicht gefunden",
          subtitle: "Pfad in den Workflow-Einstellungen (⌘,) prüfen",
          valid: false,
          icon: { path: "icon.png" },
        },
      ],
    }),
  );
  process.exit(0);
}

const selectedId = readWorkspaceId(dataDir);

let workspaces = [];
try {
  const result = execFileSync(ot, ["workspaces", "--json"], {
    encoding: "utf8",
    timeout: 10000,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const parsed = JSON.parse(result);
  if (Array.isArray(parsed)) {
    for (const ws of parsed) {
      if (ws && typeof ws.id === "string" && typeof ws.name === "string") {
        workspaces.push({ id: ws.id, name: ws.name, default: ws.default === true });
      }
    }
  }
} catch {
  // Offline or ot failure.
}

if (workspaces.length === 0) {
  console.log(
    JSON.stringify({
      items: [
        {
          title: "Keine Workspaces gefunden",
          subtitle: "ot workspaces --json lieferte kein Ergebnis",
          valid: false,
          icon: { path: "icon.png" },
        },
      ],
    }),
  );
  process.exit(0);
}

const items = workspaces
  .filter((ws) => !query || ws.name.toLowerCase().includes(query))
  .map((ws) => ({
    uid: ws.id,
    title: ws.default ? `${ws.name} (Standard)` : ws.name,
    subtitle: ws.id === selectedId ? "✓ Aktuell ausgewählt · ↵ wechseln" : "↵ als Workspace auswählen",
    arg: ws.id,
    valid: true,
    icon: { path: ws.id === selectedId ? "icon-selected.png" : "icon.png" },
  }));

console.log(JSON.stringify({ items }));
