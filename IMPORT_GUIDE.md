# QuizPlatform package format · version 1

## Transferring local media

Use **Export JSON** after preparing media to create one portable file. For editing with separate local media in 1.1, use **Import folder** and explicitly select one folder with a single top-level JSON file plus a media subfolder. Use ordinary v1 syntax with a folder-only source such as `"media":{"mime":"image/png","src":"media/नेपाल flag.png"}`. Use exact case and forward slashes. Nested folders under media are allowed. Paths must start with media/ and have no empty segments, dot segments, trailing dots or spaces, percent escapes, control characters or Windows-reserved punctuation. Use filenames that are valid on all target desktops. NFC-equivalent duplicate names are rejected.

The editor checks the structure and resolves only files explicitly selected in that folder, checks sizes and validates the embedded result before preview. There is no ZIP extraction or server-side local file lookup. Ordinary JSON imports reject relative and absolute filesystem paths. Export after folder import to embed the bytes for older v1 readers. Saved event progress and browser permissions are separate from JSON.

One UTF-8 JSON file describes a reusable event. The file contains private answers. Keep it off the projector. Use the laptop’s [private setup page](http://127.0.0.1:8787/studio) to import it, examine the preview and choose **Use this package**. This changes the editor only. **Save event** stores a copy by name. **Export JSON** downloads the current complete package, without device bindings or live results.

Start with [minimal.json](examples/minimal.json) or [all-rounds.json](examples/all-rounds.json). The latter includes all seven formats, matching Rapid Fire sets, a reserve and an embedded flag image.

[Full demo](examples/demonstration.json) includes all seven formats across nine rounds with embedded image, WAV and MP4. Import UTF-8 JSON with or without a leading BOM. Sudden death requires positive points at both round and question level. Export prepared packages separately from live SQLite backups. A JSON package does not include live scores or device bindings.

## Syntax and limits

Use double quotes, JSON booleans and integer-valued numbers. No comments, trailing commas, duplicate keys, unknown fields, explicit nulls, numeric strings or Markdown fences. Escape quotation marks and newlines inside strings as `\"` and `\n`. Omit optional fields to inherit defaults. Text must be nonblank. Lengths count UTF-16 code units. The server accepts at most 64,000,000 code units including base64 and whitespace. For reliable portability keep packages below 60 MB. An individual local file may be at most 47,000,000 bytes. Prefer short compressed clips.

```json
{
  "version": 1,
  "name": "School finals",
  "teams": ["North", "East", "West"],
  "negative": false,
  "rounds": [
    {
      "type": "pass",
      "name": "Science",
      "settings": {"start": 2, "passes": 2, "penalty": 2},
      "questions": [
        {
          "prompt": "Which element has the symbol Fe?",
          "answer": "Iron",
          "alternatives": ["Ferrum"],
          "explanation": "The symbol comes from the Latin name.",
          "settings": {"seconds": 15}
        }
      ]
    }
  ]
}
```

## Event and round fields

| Field | Required | Rule |
|---|---|---|
| version | yes | Number 1. v1 readers reject unsupported versions. Keep v1 defaults when extending the format. |
| name | yes | Up to 100 characters. The exact name identifies the saved event. Use a fresh name to keep another edition. |
| teams | yes | 2–32 unique names in clockwise order. Each has 1–32 characters, no outer whitespace or ASCII controls. Comparison normalizes Unicode and ignores case. Seat numbers start at 1. |
| negative | no | Boolean, default false. Clamp each team's total at zero after every change unless true. |
| rounds | yes | Ordered array of 1–100 round objects. Repeating a type creates an independent round. |
| rounds[].name | yes | Display name, up to 100 characters. |
| rounds[].type | yes | One lowercase type from the table below. |
| rounds[].settings | no | Object containing only settings allowed for this type. |
| rounds[].questions | yes | Array of 1–3,200 question objects including at least one non-reserve. |

## Round types

| Type | Allowed round settings | Behavior |
|---|---|---|
| direct | start, points, penalty, seconds | Rotate one original seat per question. |
| pass | All direct fields plus passes, passSeconds, passPoints | Wrong, skip or timeout advances clockwise. Each seat gets at most one attempt. The next original seat follows the scheduled rotation. |
| rapid | start, points, penalty, count, duration, revisit | One set per seat in clockwise order. Questions retain file order within each team. Supply exactly count active questions per team. |
| buzzer | points, penalty, seconds, reopen | Host opens the queue. The first eligible buzz starts its answer clock. Next eligible phone takes over on failure. |
| media | mode, replay and the settings of the chosen mode | Every question requires media. Start playback or inspect the image, then start guessing. |
| category | start, penalty, seconds | First seat chooses a tile, then choices rotate. Each tile scores its value once. |
| tie | points, penalty, seconds, reopen | Only the selected group on equal scores can buzz. First correct answer ends sudden death. Additional questions can be entered live if exhausted. Use positive points to move the winner ahead. |

## Settings and defaults

All numeric settings use integers. A question's settings override round settings, which override these defaults. Only keys in the relevant type's row are legal.

| Key | Default | Meaning and range | Question override |
|---|---|---|---|
| start | 1 | First seat, 1 through team count | no |
| points | 10 | Correct or original answer, 0–10,000 | yes |
| penalty | 0 | Deduction for a wrong answer, 0–10,000. Skips, invalidations and timeouts cost zero. | yes |
| seconds | 20 | Initial answer time, 1–3,600 seconds | yes |
| passPoints | 5 | Correct answer after any pass, 0–10,000 | yes |
| passSeconds | 10 | Time per pass, 1–3,600 seconds | yes |
| passes | 31 | Maximum passes, 0–31. Capped at team count minus one. | yes |
| count | 8 | Questions per rapid set, 1–100 | no |
| duration | 60 | Continuous seconds per set, 1–3,600 | no |
| revisit | true | Boolean. Append each skipped question once to this team's queue. | no |
| reopen | "manual" | "manual" waits for host, "auto" immediately reopens, "never" closes the question when the queue runs out. Tried teams stay excluded. | yes |
| mode | "direct" | "direct", "pass" or "buzzer" for media | no |
| replay | true | Boolean. Allow repeated host playback commands for media rounds. | yes |

## Question objects

All formats use spoken answers judged by the organizer. A question belongs to the round containing it. The engine does no automatic answer matching.

| Field | Rule |
|---|---|
| prompt | Required public text, up to 2,000 characters. |
| answer | Required private answer, up to 2,000 characters. Be precise about units and acceptable precision. |
| alternatives | Optional array of 0–50 acceptable answers, each up to 2,000 characters. Host only. |
| explanation | Optional text up to 2,000 characters. Shown publicly with explicit reveal. |
| difficulty | Optional integer 1–5 from easiest to hardest. Used for editorial comparison. It does not multiply points. |
| settings | Optional object of permitted overrides above. Never include settings that belong to a different type. |
| team | Required in rapid, including rapid reserves. Optional in direct, pass and media with direct or pass rules. Seat 1 through team count. Overrides only that original turn. Other types disallow it. |
| reserve | Optional boolean, default false. Replacements are outside the normal rotation. A reserve must match the active round and any seat restriction. Category replacements must match category and value. |
| category | Required only for category, up to 60 characters. Use exactly the same spelling for tiles in a column. |
| value | Required only for category, integer 1–10,000. Every active category/value pair must be unique. |
| media | Required for media rounds, optional elsewhere. Object containing exactly mime and src. |

## Media

Use a supported MIME type and matching bytes. Supported values are `image/png`, `image/jpeg`, `image/webp`, `audio/mpeg`, `audio/wav`, `audio/ogg`, `video/mp4` and `video/webm`.

An embedded src starts with `data:`, the exact MIME type and `;base64,` followed by standard unbroken base64 with padding where required. Attach files in the editor to get this automatically. Do not invent base64. Packages with prepared media are self-contained.

External example for a permitted source, replacing the example domain with your direct file link:

```json
{"mime":"audio/mpeg","src":"https://example.org/clip.mp3"}
```

Use HTTPS without embedded credentials. External references can be saved as drafts. Before launch, use **Prepare permitted URLs** while online. The source must allow browser cross-origin reads and return a supported media content type. Streaming pages, login pages and protected streams are unsupported. If permitted, attach a local file instead. Preparation replaces the URL with embedded bytes. Save and export again. Check offline readiness validates signatures plus browser image decoding or audio/video metadata. Rehearse actual playback on the projector because codec and sound permissions vary.

## Generating and validating packages

1. Output one JSON object only. Keep version 1 and put teams in the exact requested clockwise order.
2. Map each requested round to a type above. Omit unused optional keys. For fair rotation use multiples of the team count in direct and pass rounds unless a different length is requested.
3. For rapid sets use distinct questions with equivalent topics, reading lengths and difficulty sequences. For three teams at defaults supply 24 active questions with eight for each seat.
4. Keep answers and hints out of public prompts, team names, titles and media. Use reserves for disputed questions. Use real accessible media only.
5. Validate using the import preview. Error paths use zero-based array indices. For example, `rounds[1].questions[2].team` refers to the third question in the second round. Team seat numbers remain one-based. Resolve all errors and check offline readiness before launch.

Version 1 is the first supported package schema. Stage 1 SQLite snapshots are live session data and cannot be imported as JSON packages.
