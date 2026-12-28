import { exports } from "cloudflare:workers";
import { expect, it } from "vitest";

// Real clients always send a Host header, and the MCP handler refuses requests without one.
const headers = { host: "localhost" };

it("serves MCP only at /mcp", async () => {
	const elsewhere = await exports.default.fetch("http://localhost/", { headers });
	expect(elsewhere.status).toBe(404);

	// MCP messages are sent with POST, so a plain GET finds the route but is refused.
	const mcp = await exports.default.fetch("http://localhost/mcp", { headers });
	expect(mcp.status).toBe(405);
});
