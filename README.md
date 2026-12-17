<div align="center">

# 🧹 SimSweep 📱

### Your MacBook called. It wants its 80 GB back.

![Platform](https://img.shields.io/badge/macOS-14%2B-000000?style=for-the-badge&logo=apple&logoColor=white)
![Swift](https://img.shields.io/badge/Swift-6-F05138?style=for-the-badge&logo=swift&logoColor=white)
![Status](https://img.shields.io/badge/status-concept-8957e5?style=for-the-badge)

**A tiny command-line tool that finds and clears the space Xcode quietly hoards.**

[✨ Features](#-features) • [🚀 Quick start](#-quick-start) • [🛡️ Safety](#️-safety-first) • [🗺️ Roadmap](#️-roadmap)

</div>

---

## 😩 The problem

You build one iPhone app. Months later, old simulators, build caches and device support files are filling your disk, and macOS just calls it "System Data".

## ✨ Features

| | Feature | What it does |
|:-:|:--|:--|
| 🔍 | **Deep scan** | Shows where your disk space went, biggest first |
| 📱 | **Simulator cleanup** | Finds simulators you no longer use |
| 🏗️ | **DerivedData purge** | Clears stale build caches |
| 🕰️ | **Age filter** | Only touches what you haven't used lately |
| 👀 | **Dry run** | Previews everything before deleting |

## 🚀 Quick start

```bash
brew install your-username/tap/simsweep

simsweep scan
simsweep clean --older-than 30d --dry-run
simsweep clean --older-than 30d
```

## 🖥️ Sneak preview

```console
$ simsweep scan

  CATEGORY              SIZE       LAST USED
  DerivedData           31.4 GB    3 weeks ago
  iOS Simulators        27.9 GB    5 months ago
  Device Support        18.2 GB    1 year ago
  Archives               6.5 GB    2 months ago
  ─────────────────────────────────────────────
  Reclaimable           84.0 GB
```

## ⚙️ How it works

```mermaid
flowchart LR
    A[🔍 Scan] --> B[📊 Rank by size] --> C[👀 Preview] --> D{Confirm?}
    D -->|yes| E[🧹 Clean]
    D -->|no| F[✋ Nothing changes]
```

## 🛡️ Safety first

> [!IMPORTANT]
> SimSweep never deletes anything without showing it to you and asking first.

> [!WARNING]
> Archives can hold the debug symbols for apps you've shipped, so they are skipped unless you pass `--include-archives`.

## 🗺️ Roadmap

- [x] Disk usage scan
- [x] Dry-run mode
- [ ] Menu bar app
- [ ] Weekly scheduled cleanup
- [ ] "Low disk space" notifications

---

<div align="center">

**Made with ☕ and a very full SSD**

</div>
