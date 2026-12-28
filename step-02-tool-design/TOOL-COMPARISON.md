# A bad tool and a good one

Both tools save a note about a customer. The bad one is in [src/bad-tool.ts](src/bad-tool.ts) and is never added to the live server. The good one is `create_note` in [src/tools.ts](src/tools.ts).

## What the model sees

| | Bad: `save` | Good: `create_note` |
| --- | --- | --- |
| **Name** | `save`. Save what? | Says the action and the thing |
| **Description** | None | Says what it does, when to use it and what it returns |
| **Input** | One field, `data`, which can be anything | `customer`, `text` and `kind`, each described, with length limits and a fixed list for `kind` |
| **Labels** | None, so an app has to assume the worst | Says it adds data and destroys nothing |
| **Reply** | `ok` | The new note's ID, as text and as structured data |

## What happened when both got the same note

The request: Karachi Foods, a call, "Called Ali, wants a price list on Friday". Run on 27 December 2026 against the local test store.

| | Bad: `save` | Good: `create_note` |
| --- | --- | --- |
| **Reply** | `ok` | `Saved note note_2wnr7ggbpqkoeol for Karachi Foods.` |
| **Customer saved** | `unknown` | `Karachi Foods` |
| **Text saved** | `[object Object]` | `Called Ali, wants a price list on Friday` |

The bad tool lost the note and still reported success. Nobody would notice until the rep looked for it.

## Why the good one should be called correctly more often

1. **The model can find it.** It chooses from names and descriptions, and some apps search them for the user's words. "Write a note about Karachi Foods" matches `create_note`; nothing in `save` mentions notes or customers.
2. **The model knows what to send.** With `data`, it has to guess the shape. With named, described fields, there is little to guess.
3. **Wrong calls are refused, with a fix.** A missing customer gets "Give the customer's company name", so the model can try again. The bad tool accepts almost anything.
4. **The model can carry on.** The returned ID lets it read or delete that note next. `ok` leads nowhere.

The results above were measured. The four reasons are design reasoning: how often a model picks each tool was not measured here.
