# Design System Auditor

**Keep your Figma files consistent with your design system — automatically.**

Design System Auditor scans your frames and surfaces compliance issues before they become inconsistencies in production. In one click, find every text layer missing a style, every spacing value that bypasses your tokens, and every hidden layer cluttering your file.

---

## What it checks

| Check | Severity | Description |
|-------|----------|-------------|
| **Unlinked text styles** | 🔴 Error | Text layers not bound to a text style from your library |
| **Raw spacing values** | 🟡 Warning | Auto-layout frames using hardcoded padding or gap instead of variables |
| **Hidden layers** | 🔵 Info | Layers marked hidden that may be stale or unused |

---

## How to use

1. Select a frame in your Figma file
2. Open **Design System Auditor** from the Plugins menu
3. Click **Scan frame**
4. Review the results — each issue shows the layer name, its path in the hierarchy, and a suggested fix
5. Click **Select layer** on any issue to jump directly to it in your canvas

---

## Results breakdown

After scanning, you'll see:
- **Total layers scanned** and **total issues found**
- Per-category counts for text styles, spacing, and hidden layers
- A filterable list of every issue with one-click layer selection

---

## Development

```bash
npm install
npm run dev       # start development server
npm run build     # production build
```

Built with React 18, TypeScript, Tailwind CSS, and Radix UI.

---

## About

Made by [Reuben Mathew](https://www.linkedin.com/in/reuben-mathew/).
