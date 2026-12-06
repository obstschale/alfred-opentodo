#!/usr/bin/env node
// Alfred Script Filter: shows the "add todo" row and today's / overdue todos.
// Called by the Script Filter object with {query} as the first argument.

const { execFileSync } = require("child_process");
const path = require("node:path");
const {
  findOt,
  readWorkspaceId,
  getServerUrl,
  taskWebUrl,
  localToday,
} = require("./ot-lib");

const query = (process.argv[2] || "").trim();
const otPath = process.env.ot_path || "";
const lang = (process.env.ot_lang || "de,en").trim() || "de,en";
const webBaseUrl = process.env.ot_web_url || "";
const dataDir = process.env.alfred_workflow_data || "";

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

const workspaceId = readWorkspaceId(dataDir);
const items = [];

// 1. The "add todo" row – always first.
items.push({
  uid: "new-todo",
  title: query ? `Todo hinzufügen: ${query}` : "Todo eintippen…",
  subtitle: query
    ? `↵ → ot add --natural${workspaceId ? ` --workspace …` : ""} --lang ${lang}`
    : "ot add --natural · #projekt · @label · p1–p4 · morgen · every …",
  arg: `add::${query}`,
  valid: query.length > 0,
  icon: { path: "icon.png" },
  match: query,
  text: {
    copy: query,
    largetype: query,
  },
});

// 2. Due / overdue todos via `ot today --json`.
try {
  const args = ["today", "--json"];
  if (workspaceId) args.push("--workspace", workspaceId);

  const result = execFileSync(ot, args, {
    encoding: "utf8",
    timeout: 10000,
    stdio: ["pipe", "pipe", "pipe"],
  });

  const parsed = JSON.parse(result);
  if (Array.isArray(parsed) && parsed.length > 0) {
    const today = localToday();
    const serverUrl = getServerUrl(ot, webBaseUrl);

    // Sort: overdue first, then by date ascending.
    const sorted = [...parsed].sort((a, b) => {
      const aDue = a.due?.date || "9999-12-31";
      const bDue = b.due?.date || "9999-12-31";
      const aOverdue = aDue < today;
      const bOverdue = bDue < today;
      if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
      return aDue.localeCompare(bDue);
    });

    for (const todo of sorted) {
      if (!todo || typeof todo.id !== "string" || typeof todo.title !== "string") continue;

      const dueDate = todo.due?.date;
      const overdue = Boolean(dueDate && dueDate < today);
      const short = dueDate
        ? `${dueDate.split("-")[2]}.${dueDate.split("-")[1]}.`
        : "ohne Datum";
      const label = overdue ? `überfällig · ${short}` : `heute · ${short}`;

      const webUrl = serverUrl ? taskWebUrl(serverUrl, todo.id) : "";

      items.push({
        uid: todo.id,
        title: todo.title,
        subtitle: `↵ erledigt · ⌘↵ im Browser öffnen · ${label}`,
        arg: `done::${todo.id}`,
        valid: true,
        icon: { path: overdue ? "icon-overdue.png" : "icon.png" },
        mods: {
          cmd: {
            valid: Boolean(webUrl),
            arg: webUrl ? `open::${webUrl}` : "open::",
            subtitle: webUrl
              ? `Im Browser öffnen`
              : "Keine Web-URL – Preference oder `ot auth status` prüfen",
          },
        },
        text: {
          copy: todo.title,
          largetype: todo.title,
        },
      });
    }
  }
} catch {
  // Offline or ot failure – the add row still works.
}

console.log(JSON.stringify({ items }));
