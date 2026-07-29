# Care Completion OS

Static prototype for navigator care-completion workflows and admin performance/agent views.

## Quick start

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) for the navigator queue, or [http://localhost:3000/Admin.html](http://localhost:3000/Admin.html) for admin.

## Project layout

| File | Purpose |
|------|---------|
| `index.html` | Navigator queue UI (self-contained bundle) |
| `Admin.html` | Admin Performance & Agent UI (self-contained bundle) |
| `.cursor/environment.json` | Cloud Agent install/start/port config |

No build step is required. Both HTML files unpack their React app assets in the browser.
