# Step 03 notes: Resources and Prompts

Live server: https://learn-mcp-step-03.send2farhan.workers.dev/mcp
Route: Semester edition
Hours: in class 2 · at home 2 · total 4

## What I built and how to run it

built mcp server 3

Run these from `step-03-resources-and-prompts/`:

| Job | Command |
| --- | --- |
| Install the packages | `npm install` |
| Run it on this computer | `npm run dev`, then use the `/mcp` path at the address it prints |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test` |
| Create the notes store (once) | `npx cf kv namespaces create --title learn-mcp-step-03-notes`, then put its ID in `cloudflare.config.ts` |
| Rehearse a deploy | `npx cf build`, then `npx cf deploy --prebuilt --dry-run` |
| Deploy | `npm run deploy` |

## Why MCP prompts are rarely used, and how a skill differs

(Drafted by Claude, as the step asks.)

A prompt waits for a person to pick it from a menu. Many apps show that menu in a hard-to-find place or not at all, and people usually just type what they want. The prompt then helps nobody, because the model can't pick it. MCP prompts are still in the spec, but the bootcamp notes that MCP's maintainers say they have mostly fallen out of use.

A skill (step 10) is a written procedure that the server offers as a resource.

| | Prompt | Skill served over MCP |
| --- | --- | --- |
| **Who picks it** | The person, from a menu | Usually the model, when the request matches the skill's description |
| **When it loads** | Only when picked, all at once | The short description first, and the full instructions only when needed |
| **Across apps** | Needs a prompt menu in every app | Doesn't need a menu, but the app must still support skills, and support is still rolling out |

For example, a manager who types "what happened with customers this week?" gets nothing from `summarize_notes` unless they know it exists. A skill with the same instructions could be used without the manager knowing about it.

## Tool, resource or prompt?

(Drafted by Claude, as the step asks.)

The test for each feature is: who should decide to use it?

| Feature | What it is | Why |
| --- | --- | --- |
| `list_notes` | Tool | The model needs to search while it answers, and it chooses the customer to look for |
| `get_note` | Tool | The model reads a note when the question needs it, without the person attaching anything |
| `create_note` | Tool | It changes data. Resources only read, and prompts only write a request |
| `delete_note` | Tool | It changes data, and its label lets the app ask the person first |
| `note://{id}` | Resource | A person wants to attach one note they already have in mind. It is read-only and has a fixed address |
| `summarize_notes` | Prompt | A person starts the same task every week, and wants it worded the same way each time |

**Should anything move?**

- **`get_note` and `note://{id}` return the same note.** Keep both: some apps don't show resources, and the model can't be relied on to open one by itself.
- **`summarize_notes` should become a skill in step 10**, so the model can use it when someone simply asks for a summary.
- **Nothing else should move.** `create_note` and `delete_note` have to stay tools.

## My decisions

followed steps

## Practice

Practice:

## Reflection

- What I learned: created resources and prompts in mcp
- What was hard, and how I got past it: none 
- What I will learn next on my own: none
