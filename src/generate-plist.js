#!/usr/bin/env node
// Generates the info.plist for the OpenTodo Alfred workflow.
// Run: node generate-plist.js > info.plist

const UIDS = {
  sfMain: "1A2B3C4D-5E6F-4A7B-8C9D-0E1F2A3B4C5D",
  rsDispatch: "2B3C4D5E-6F7A-4B8C-9D0E-1F2A3B4C5D6E",
  sfWorkspaces: "3C4D5E6F-7A8B-4C9D-0E1F-2A3B4C5D6E7F",
  rsSelectWs: "4D5E6F7A-8B9C-4D0E-1F2A-3B4C5D6E7F80",
};

// Node.js detection script (bash preamble) used by all objects.
const NODE_PREAMBLE = `if command -v node >/dev/null 2>&1; then
  NODE=node
elif [ -x /opt/homebrew/bin/node ]; then
  NODE=/opt/homebrew/bin/node
elif [ -x /usr/local/bin/node ]; then
  NODE=/usr/local/bin/node
else
  echo '{"items":[{"title":"Node.js nicht gefunden","subtitle":"Bitte Node.js installieren (brew install node)","valid":false}]}'
  exit 0
fi`;

function scriptFilterScript(jsFile) {
  return `${NODE_PREAMBLE}\n"$NODE" scripts/${jsFile} "{query}"`;
}

function runScript(jsFile) {
  return `${NODE_PREAMBLE}\n"$NODE" scripts/${jsFile} "{query}"`;
}

// ─── Plist XML builder ──────────────────────────────────────────────────────

function xmlHeader() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>`;
}

function kv(key, value) {
  return `  <key>${esc(key)}</key>\n  ${value}`;
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function str(value) {
  return `<string>${esc(value)}</string>`;
}

function bool(value) {
  return value ? "<true/>" : "<false/>";
}

function int(value) {
  return `<integer>${value}</integer>`;
}

// ─── Objects ────────────────────────────────────────────────────────────────

function scriptFilterObject(uid, { keyword, title, subtext, script, runningSubtext }) {
  return `<dict>
    <key>config</key>
    <dict>
${kv("keyword", str(keyword))}
${kv("title", str(title))}
${kv("subtext", str(subtext))}
${kv("script", str(script))}
${kv("type", int(0))}
${kv("withspace", bool(true))}
${kv("argumenttype", int(1))}
${kv("runningsubtext", str(runningSubtext))}
${kv("alfredfiltersresults", bool(false))}
${kv("alfredfiltersresultsmatchmode", int(0))}
${kv("queuedelayimmediatelyinitially", bool(true))}
${kv("queuedelaymode", int(0))}
${kv("queuemode", int(1))}
${kv("inputstring", str(""))}
    </dict>
${kv("type", str("alfred.workflow.input.scriptfilter"))}
${kv("uid", str(uid))}
${kv("version", int(1))}
  </dict>`;
}

function runScriptObject(uid, { script }) {
  return `<dict>
    <key>config</key>
    <dict>
${kv("script", str(script))}
${kv("type", int(0))}
    </dict>
${kv("type", str("alfred.workflow.action.script"))}
${kv("uid", str(uid))}
${kv("version", int(1))}
  </dict>`;
}

// ─── Connections ────────────────────────────────────────────────────────────

function connectionsDict() {
  return `<dict>
${kv(
  UIDS.sfMain,
  `<array>
      <dict>
${kv("destinationuid", str(UIDS.rsDispatch))}
${kv("order", int(0))}
      </dict>
    </array>`,
)}
${kv(
  UIDS.sfWorkspaces,
  `<array>
      <dict>
${kv("destinationuid", str(UIDS.rsSelectWs))}
${kv("order", int(0))}
      </dict>
    </array>`,
)}
  </dict>`;
}

// ─── UI data (positions) ───────────────────────────────────────────────────

function uiData() {
  return `<dict>
${kv(
  UIDS.sfMain,
  `<dict>
${kv("xpos", int(100))}
${kv("ypos", int(100))}
    </dict>`,
)}
${kv(
  UIDS.rsDispatch,
  `<dict>
${kv("xpos", int(400))}
${kv("ypos", int(100))}
    </dict>`,
)}
${kv(
  UIDS.sfWorkspaces,
  `<dict>
${kv("xpos", int(100))}
${kv("ypos", int(300))}
    </dict>`,
)}
${kv(
  UIDS.rsSelectWs,
  `<dict>
${kv("xpos", int(400))}
${kv("ypos", int(300))}
    </dict>`,
)}
  </dict>`;
}

// ─── Variables (user-configurable) ──────────────────────────────────────────

function variablesDict() {
  return `<dict>
${kv("ot_path", str(""))}
${kv("ot_lang", str("de,en"))}
${kv("ot_web_url", str(""))}
  </dict>`;
}

// ─── Variable exports (which ones are exportable) ──────────────────────────

function varsDontExportArray() {
  // Empty array: all variables are exportable (user-editable).
  return `<array/>`;
}

// ─── Assemble ───────────────────────────────────────────────────────────────

const objects = [
  scriptFilterObject(UIDS.sfMain, {
    keyword: "td",
    title: "OpenTodo",
    subtext: "Todo hinzufügen und fällige Aufgaben anzeigen",
    script: scriptFilterScript("filter.js"),
    runningSubtext: "Lade Todos…",
  }),
  runScriptObject(UIDS.rsDispatch, {
    script: runScript("dispatch.js"),
  }),
  scriptFilterObject(UIDS.sfWorkspaces, {
    keyword: "tdws",
    title: "OpenTodo Workspace",
    subtext: "Workspace auswählen",
    script: scriptFilterScript("workspaces.js"),
    runningSubtext: "Lade Workspaces…",
  }),
  runScriptObject(UIDS.rsSelectWs, {
    script: runScript("select-ws.js"),
  }),
];

const output = `${xmlHeader()}
${kv("bundleid", str("de.obstschale.alfred-opentodo"))}
${kv("category", str("Productivity"))}
${kv("connections", connectionsDict())}
${kv("createdby", str("obstschale"))}
${kv("description", str("Todos via ot CLI zu OpenTodo hinzufügen, fällige ansehen und erledigen."))}
${kv("disabled", bool(false))}
${kv("name", str("OpenTodo"))}
${kv("objects", `<array>\n    ${objects.join("\n    ")}\n  </array>`)}
${kv("uidata", uiData())}
${kv("variables", variablesDict())}
${kv("variablesdontexport", varsDontExportArray())}
${kv("version", str("0.1.0"))}
${kv("webaddress", str("https://github.com/obstschale/alfred-opentodo"))}
</dict>
</plist>`;

process.stdout.write(output + "\n");
