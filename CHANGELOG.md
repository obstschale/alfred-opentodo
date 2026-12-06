# Changelog

All notable changes to this project will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

## [0.1.0] - 2026-12-06

### Added

- **Alfred Workflow for OpenTodo** with the following features:
  - `td <text>`: Add todo via `ot add --natural` (supports `#project`, `@label`, `p1–p4`, `tomorrow`, `every …`, `remind me …`)
  - Shows due and overdue todos from the current workspace directly below the input line
  - `↵` on a todo: mark as completed (`ot done <id>`)
  - `⌘↵` on a todo: open in browser (`?task=<id>`)
  - `tdws`: Select workspace; selection is persisted
  - Workflow variables: `ot_path`, `ot_lang`, `ot_web_url`
  - Automatic `ot` and `node` detection with fallback paths
  - macOS notifications on success/failure
  - Official OpenTodo icon (512×512 PNG, AGPL-3.0)
