import { expect, it } from "vitest";
import { callTool } from "./mcp.ts";

it("keeps 20 notes saved at the same time separate", async () => {
	const customers = Array.from({ length: 20 }, (_, i) => `Customer ${i + 1}`);

	// Promise.all starts every call before waiting for any reply.
	const saved = await Promise.all(
		customers.map((customer) =>
			callTool("create_note", { customer, text: `Only for ${customer}.` }),
		),
	);
	const ids = saved.map((result) => result.content[0]!.text.match(/note_[0-9a-z]{15}/)![0]);
	expect(new Set(ids).size).toBe(20);

	const read = await Promise.all(ids.map((id) => callTool("get_note", { id })));
	read.forEach((result, i) => {
		expect(result.content[0]!.text).toContain(`Only for ${customers[i]}.`);
	});
});
