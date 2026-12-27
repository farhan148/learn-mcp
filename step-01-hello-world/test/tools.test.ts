import { expect, it } from "vitest";
import { callTool, mcp } from "./mcp.ts";

it("lists both tools", async () => {
	const { tools } = await mcp<{ tools: { name: string }[] }>("tools/list");
	expect(tools.map((tool) => tool.name).sort()).toEqual(["get_time", "greet"]);
});

it("greets by name", async () => {
	const result = await callTool("greet", { name: "Ayesha" });
	expect(result.structuredContent).toEqual({ greeting: "Hello, Ayesha! Welcome to Stockroom." });
});

it.each([{}, { name: "   " }, { name: "x".repeat(101) }])("refuses a bad name", async (args) => {
	const result = await callTool("greet", args);
	expect(result.isError).toBe(true);
});

it("defaults to UTC", async () => {
	const result = await callTool("get_time", {});
	expect(result.structuredContent?.timezone).toBe("UTC");
	const age = Date.now() - Date.parse(String(result.structuredContent?.utcTime));
	expect(Math.abs(age)).toBeLessThan(60_000);
});

it("uses the timezone it is given", async () => {
	const result = await callTool("get_time", { timezone: "Asia/Karachi" });
	const { localTime, utcTime } = result.structuredContent as Record<string, string>;
	// Karachi is UTC+5 all year, so the hour can be worked out without the server's code.
	const hour = String((new Date(utcTime!).getUTCHours() + 5) % 24).padStart(2, "0");
	expect(localTime).toContain(` ${hour}:`);
});

it("explains how to fix an unknown timezone", async () => {
	const result = await callTool("get_time", { timezone: "Karachi" });
	expect(result.isError).toBe(true);
	expect(result.content[0]?.text).toContain("Asia/Karachi");
});
