# Job desk

One page, phone first: every job and internship task still waiting, soonest first.

Open `index.html` or the GitHub Pages URL. Tap a row to open it: what the task is, what you have to do, the links to submit at, the deadline, and then the company, role and pay. Tap the circle on the left to mark a task done; it moves down to **Done**.

## Updating the list

Everything lives in `data.json`. No build step, no framework.

```json
{
  "id": "unique-slug",
  "title": "Shown as the row title",
  "company": "Company name",
  "role": "What the role is",
  "pay": "Stipend or CTC, or \"Not stated\"",
  "kind": "Full-time | Internship | Competition | Not stated",
  "location": "Where it is",
  "deadline": "2026-12-31T20:33:00+05:30",
  "deadlineLabel": "31 Dec, 8:33 PM",
  "tag": "deadline | decision | open",
  "summary": "One or two lines on what the task actually is",
  "steps": ["First thing to do", "Second thing to do"],
  "links": [{ "label": "Text on the button", "url": "https://…" }]
}
```

- `deadline` may be `null`; the row then reads "No deadline" and sorts last.
- Times are IST (`+05:30`). The page works out "Today", "Overdue" and "due within a week" from the real clock.
- Add a task by adding an object to `tasks`. Remove it by deleting the object.
- Bump `updated` when you edit, so the footer date is honest.

Marking done and ticking steps are saved in the browser (localStorage), per device. Editing `data.json` never wipes them.

## Publishing

Static site, no dependencies: `index.html`, `styles.css`, `app.js`, `data.json`. Commit to the repo and GitHub Pages serves it.
