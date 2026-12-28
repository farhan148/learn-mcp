# Step 02 notes: Designing Good Tools

Live server: https://learn-mcp-step-02.send2farhan.workers.dev/mcp
Route: Semester edition
Hours: in class 2 · at home 2 · total 4

## What I built and how to run it

i built a new MCP server on cloudflare, which uses Workers KV to store notes. it has multiple tools for create, get, list and delete note. it can be used by ChatGPT or Claude both. 

Run these from `step-02-tool-design/`:

| Job | Command |
| --- | --- |
| Install the packages | `npm install` |
| Run it on this computer | `npm run dev`, then use the `/mcp` path at the address it prints |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test` |
| Create the notes store (once) | `npx cf kv namespaces create --title learn-mcp-step-02-notes`, then put its ID in `cloudflare.config.ts` |
| Rehearse a deploy | `npx cf build`, then `npx cf deploy --prebuilt --dry-run` |
| Deploy | `npm run deploy` |

## My decisions

mostly followed the documentations

## Tool selection test

it all ran fine on both Claude and ChatGPT

## Practice

Practice:

## Reflection

- What I learned: i built a new MCP server on cloudflare, which uses Workers KV to store notes. it has multiple functions for create, get, list and delete note. it can be used by ChatGPT or Claude both. 
- What was hard, and how I got past it: first i couldnt add connector on ChatGPT due to some python characters, had to redeploy with the fix. 
- What I will learn next on my own: adding different usecase tools.
