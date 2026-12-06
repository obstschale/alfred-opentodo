#!/usr/bin/env node
// Alfred Run Script: saves the selected workspace id.
// Receives the workspace id as {query} from the workspaces Script Filter.

const { execFileSync } = require("child_process");
const { writeWorkspaceId, findOt } = require("./ot-lib");

const workspaceId = (process.argv[2] || "").trim();
const dataDir = process.env.alfred_workflow_data || "";
const workflowName = process.env.alfred_workflow_name || "OpenTodo";
const otPath = process.env.ot_path || "";

if (!workspaceId) {
  notify(workflowName, "Workspace nicht gesetzt", "Keine Workspace-ID übergeben");
  process.exit(1);
}

writeWorkspaceId(dataDir, workspaceId);

// Try to get the workspace name for the notification.
const ot = findOt(otPath);
let name = workspaceId;
if (ot) {
  try {
    const result = execFileSync(ot, ["workspaces", "--json"], {
      encoding: "utf8",
      timeout: 10000,
      stdio: ["pipe", "pipe", "pipe"],
    });
    const parsed = JSON.parse(result);
    if (Array.isArray(parsed)) {
      const ws = parsed.find((w) => w && w.id === workspaceId);
      if (ws && typeof ws.name === "string") name = ws.name;
    }
  } catch {
    // Best-effort.
  }
}

notify(workflowName, "Workspace gewechselt", name);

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
