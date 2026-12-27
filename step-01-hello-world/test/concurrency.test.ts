import { expect, it } from "vitest";
import { callTool } from "./mcp.ts";

it("keeps 20 simultaneous greetings separate", async () => {
	const names = Array.from({ length: 20 }, (_, i) => `Customer ${i + 1}`);

	// Promise.all starts every call before waiting for any reply.
	const results = await Promise.all(names.map((name) => callTool("greet", { name })));

	expect(results.map((result) => result.structuredContent?.greeting)).toEqual(
		names.map((name) => `Hello, ${name}! Welcome to Stockroom.`),
	);
});
