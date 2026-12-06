# alfred-opentodo

[Alfred](https://www.alfredapp.com/workflows/)-Workflow für [Open Todo](https://open-todo.app/) –
schnell Todos hinzufügen, fällige ansehen und erledigen. Nutzt den lokal installierten
[`ot`-Client](https://open-todo.app/docs/cli/).

## Feature Set

| Feature | Beschreibung |
| --- | --- |
| **Todo hinzufügen** | `td <text>` → `ot add --natural` mit `#projekt`, `@label`, `p1–p4`, `morgen`, `every …`, `remind me …` |
| **Fällige Todos** | Zeigt heute fällige und überfällige Todos direkt unter der Eingabezeile |
| **Erledigt markieren** | `↵` auf einem Todo → `ot done <id>` |
| **Im Browser öffnen** | `⌘↵` auf einem Todo → öffnet `/?task=<id>` im Browser |
| **Workspace wählen** | `tdws` → Workspace-Dropdown; Auswahl wird gemerkt |
| **Einstellungen** | `ot`-Pfad, Sprache (`--lang`), Web-URL als Workflow-Variablen |

## Voraussetzungen

- **Alfred 4+** (empfohlen: Alfred 5) mit Powerpack
- **Node.js** (`brew install node`)
- **`ot` CLI** installiert und eingeloggt (`ot auth status`) – siehe [CLI-Doku](https://open-todo.app/docs/cli/)

## Installation

### Aus dem Release

1. `OpenTodo.alfredworkflow` aus [dist/](dist/) herunterladen
2. Doppelklick → Alfred installiert den Workflow automatisch

### Aus dem Source

```sh
git clone https://github.com/obstschale/alfred-opentodo.git
cd alfred-opentodo
./build.sh
# Dann dist/OpenTodo.alfredworkflow per Doppelklick installieren
```

## Benutzung

### Todo hinzufügen (`td`)

```
td Morgen Milch kaufen #home @einkauf p2
```

- **Erste Zeile**: `Todo hinzufügen: <text>` → `↵` legt das Todo an
- **Weitere Zeilen**: Fällige / überfällige Todos des aktuellen Workspace
  - `↵` → als erledigt markieren
  - `⌘↵` → im Browser öffnen

Beispiele, die `ot add --natural` versteht:

```
Morgen Milch kaufen #home @einkauf p2
Call the plumber tomorrow at 9
Water plants every Monday remind me at 8 #home
Freitag Steuererklärung abgeben p1
```

### Workspace wechseln (`tdws`)

```
tdws
```

Zeigt alle Workspaces an. `↵` wählt den Workspace aus. Die Auswahl wird gespeichert und bei `td` automatisch verwendet.

### Einstellungen

In Alfred: Rechtsklick auf den Workflow → **Configure Workflow** (oder `⌘,`):

| Variable | Bedeutung | Default |
| --- | --- | --- |
| `ot_path` | Absoluter Pfad zum `ot`-Binary. Leer → Auto-Detection über `PATH`, `~/go/bin/ot`, `/opt/homebrew/bin/ot`, `/usr/local/bin/ot` | *(leer)* |
| `ot_lang` | Sprachen für `--natural`. `de,en` erkennt deutsche Formulierungen wie „morgen" | `de,en` |
| `ot_web_url` | Basis-URL der Weboberfläche für „Im Browser öffnen". Leer → aus `ot`-Config | *(leer)* |

## Projektstruktur

```
alfred-opentodo/
├── build.sh                  # Erstellt dist/OpenTodo.alfredworkflow
├── src/
│   ├── info.plist            # Workflow-Definition (generiert)
│   ├── icon.png              # OpenTodo-Icon (512×512 PNG, AGPL-3.0)
│   ├── generate-plist.js     # Generiert info.plist
│   └── scripts/
│       ├── ot-lib.js         # Shared: ot-Pfad-Auflösung, Workspace-Storage, Server-URL
│       ├── filter.js         # Script Filter: Add-Zeile + fällige Todos
│       ├── dispatch.js       # Run Script: add / done / open dispatchen
│       ├── workspaces.js     # Script Filter: Workspace-Liste
│       └── select-ws.js      # Run Script: Workspace-Auswahl speichern
└── dist/
    └── OpenTodo.alfredworkflow   # Installierbare Workflow-Datei
```

## Datenablage

Der Workflow speichert nur die zuletzt gewählte Workspace-ID:

```
~/Library/Application Support/Alfred/Alfred.alfredpreferences/workflows/<uid>/workspace.json
```

Keine Tokens, Passwörter oder Todo-Inhalte. `ot` verwaltet seine Credentials selbst.

## Sicherheit

- **Keine Shell-Interpretation**: `ot` wird per `execFileSync(binary, args)` ohne Shell aufgerufen.
  Anführungszeichen, `$()`, Backticks im Todo-Text bleiben harmloser Text.
- **Keine privaten Daten im Repo**: Keine absoluten Pfade, Tokens, Server-URLs oder E-Mail-Adressen.
- **Nur `id`, `title`, `due`** werden aus `ot today --json` gelesen – nie Beschreibungen
  (die könnten Kundendaten enthalten).

## Fehlersuche

| Problem | Lösung |
| --- | --- |
| `ot nicht gefunden` | `ot_path` in den Workflow-Einstellungen setzen; `which ot` im Terminal vergleichen |
| `Node.js nicht gefunden` | `brew install node` |
| `Nicht erledigt` | `ot done <id>` manuell testen; `ot auth status` prüfen |
| `Keine Web-URL` | `ot_web_url` in den Einstellungen setzen oder `ot auth status` prüfen |
| `unknown workspace` | Workspace neu wählen mit `tdws` |
| Keine fälligen Todos | `ot today --json` manuell testen; Workspace prüfen |

## Deinstallieren

In Alfred: Rechtsklick auf den Workflow → **Delete**.

## Lizenz

MIT

## Icon

`icon.png` ist das unveränderte offizielle OpenTodo-App-Icon
([`brand/png/icon-512.png`](https://github.com/OpenTodoApp/OpenTodo/blob/main/brand/png/icon-512.png))
aus dem [Brand-Kit](https://github.com/OpenTodoApp/OpenTodo/tree/main/brand), 512×512 RGBA-PNG.
Die Marke steht unter AGPL-3.0.
