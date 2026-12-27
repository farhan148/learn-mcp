# Step 01 notes: Hello World: A Minimal Remote MCP Server on Cloudflare

Live server: https://learn-mcp-step-01.send2farhan.workers.dev/mcp
Route: Semester edition 
Hours: in class 2 · at home 2 · total 4

## What I built and how to run it

A remote MCP server with two tools: `greet` returns a greeting for a name, and `get_time` returns the current time in a timezone (UTC if none is given). It runs on Cloudflare Workers and has no sign-in yet.

Run these from `step-01-hello-world/`:

| Job | Command |
| --- | --- |
| Install the packages | `npm install` |
| Run it on this computer | `npm run dev`, then use the `/mcp` path at the address it prints |
| Inspect it | `npx @modelcontextprotocol/inspector --server-url http://localhost:5173/mcp --transport http` |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test` |
| Rehearse a deploy | `npx cf build`, then `npx cf deploy --prebuilt --dry-run` |
| Deploy | `npx cf auth login` once, then `npm run deploy` |

## My decisions

i followed the steps and created an MCP server, deployed it on cloudflare. I created a API key which i accidently put in the chat, i rewind the chat. i re-auth claude with more permissions to Cloudflare which then was able to crate and setup server for me. Also i used my own server name not generic workers.dev.

## Practice

Practice:

## Reflection

- What I learned: how to create an MCP server, deploy it on cloudflare, connect on host like claude, chatgpt
- What was hard, and how I got past it: hosting on cloudflare, i had trouble connecting and creating a server there. created a API key which i accidently put in the chat, i rewind the chat. i re-auth claude with more permissions to Cloudflare which then was able to create and setup server for me. 
- What I will learn next on my own: i will add more functions on mcp and test it
