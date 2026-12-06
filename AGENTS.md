# AGENTS.md

Anleitung für alle, die an diesem Repo arbeiten (Menschen und Coding-Agenten).

## Was das Projekt ist

Ein [Alfred](https://www.alfredapp.com/workflows/)-Workflow, der Todos aus dem Launcher an
[Open Todo](https://open-todo.app/) übergibt, indem er den lokal installierten
[`ot`](https://open-todo.app/docs/cli/)-Client aufruft.

## Aufbau

| Datei | Zweck |
| --- | --- |
| `package.json` | Projekt-Metadaten, Build-Script |
| `build.sh` | Erstellt `dist/OpenTodo.alfredworkflow` |
| `src/info.plist` | Workflow-Definition (**generiert** von `generate-plist.js`) |
| `src/generate-plist.js` | Generiert die `info.plist` aus Code |
| `src/icon*.png` | OpenTodo-Icons (offizielles Brand-Asset) |
| `src/scripts/ot-lib.js` | Shared: ot-Pfad, Workspace-Storage, Server-URL |
| `src/scripts/filter.js` | Script Filter: Add-Zeile + fällige Todos |
| `src/scripts/dispatch.js` | Run Script: add/done/open dispatchen |
| `src/scripts/workspaces.js` | Script Filter: Workspace-Liste |
| `src/scripts/select-ws.js` | Run Script: Workspace-Auswahl speichern |
| `README.md` | Benutzer-Dokumentation |
| `CHANGELOG.md` | Änderungsprotokoll |

## Build

```sh
./build.sh        # Regeneriert info.plist und baut dist/OpenTodo.alfredworkflow
```

**Vor jedem Commit neu bauen**, wenn `src/` oder `generate-plist.js` geändert wurden.

## Unveränderliche Bundle-ID

**`bundleid` in `generate-plist.js` (`de.obstschale.alfred-opentodo`) darf sich nicht ändern.**
Alfred verknüpft damit Shortcuts, Learned Ranking und Einstellungen.

## Wichtige Designentscheidungen

- **Keine Shell für `ot`-Aufrufe.** `execFileSync(binary, args)` ohne Shell; der Todo-Text ist
  genau ein Argument. Anführungszeichen, `$()` und Backticks bleiben harmloser Text.
- **`ot`-Pfad:** GUI-Apps erben nicht das Terminal-`PATH`. Die Bash-Preamble in der `info.plist`
  probt `node` auf `PATH` und die üblichen Orte; `ot-lib.js` macht dasselbe für `ot`.
- **Workspace-Auswahl:** Liegt als JSON in der Workflow-Data-Dir (`workspace.json`). Nur `id` wird
  gespeichert; bei einem Wechsel wird `ot workspaces --json` für den Namen nachgeschlagen.
- **Server-URL:** Preference > lokale ot-Config > `ot auth status --json` (lazy, nur beim Öffnen).
  Nur `id`, `title` und `due.date` werden aus `ot today --json` gelesen – nie Beschreibungen.
- **Node.js-Erkennung:** Die Bash-Preamble prüft `command -v node` und Fallback-Pfade. Ohne Node
  zeigt der Script Filter eine Fehlermeldung als Item.
- **`{query}`:** Wird von Alfred in der Script-Preamble in `"{query}"` übergeben. Node.js empfängt
  den Text als `process.argv[2]` – kein weiteres Shell-Escaping nötig.

## Keine privaten Daten im Repo

Das Repo ist **öffentlich**. Niemals committen:

- absolute Home-Pfade, lokale Usernamen, Maschinennamen
- API-Tokens, `ot`-Tokens, Server-URLs, E-Mail-Adressen
- Inhalte aus `~/Library/Application Support/Alfred/`

`ot today --json` liefert auch `description`/`notes_doc` mit Kundendaten. **Nur `id`, `title` und
`due.date` verwenden.** Dasselbe gilt für die ot-Config.

Vor dem Commit prüfen:

```sh
grep -RInE '/Users/|ot_[A-Za-z0-9]{10,}|token|password|@[a-z0-9.-]+\.[a-z]{2,}' \
  --exclude-dir=node_modules --exclude-dir=.git --exclude='*.png' .
```

## CHANGELOG.md ist Pflicht

Jedes Feature, jede Verhaltensänderung und jeder Fix braucht einen Eintrag.

## Sprache & Stil

- Nutzersichtbare Texte auf **Deutsch**.
- Code, Bezeichner und Commit-Messages auf Englisch.
- `icon*.png` sind offizielle OpenTodo-Brand-Assets (AGPL-3.0), nicht von Hand verändern.
