import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { NOTE_KINDS } from "./notes.ts";

const DAYS = 7;

// A prompt only writes the request. The model then does the work with the notes tools.
export function registerNotePrompts(server: McpServer) {
	server.registerPrompt(
		"summarize_notes",
		{
			title: "Summarize this week's notes",
			// Claude shows this beside the Tag box but not the tag's own description, so name the choices here.
			description: `Summarize the customer notes from the last ${DAYS} days, with follow-ups. Tag can be ${NOTE_KINDS.join(", ")}, or empty for all notes.`,
			argsSchema: z.object({
				// Some apps send an empty box as "", so that counts as no tag.
				tag: z
					.enum([...NOTE_KINDS, ""], { error: `Use one of: ${NOTE_KINDS.join(", ")}` })
					.optional()
					.describe(`Only notes of this kind: ${NOTE_KINDS.join(", ")}. Leave empty for all notes`),
			}),
		},
		({ tag }) => {
			// The model may not know today's date, so give it the first moment to include.
			const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000).toISOString();
			const which = tag ? `customer notes of the kind "${tag}"` : "customer notes";
			const text = [
				`Summarize my ${which} saved since ${since} (the last ${DAYS} days).`,
				"",
				"1. Find them with list_notes, which returns the newest first. Keep asking for the next page until you reach an older note or the last page.",
				"2. Previews are cut short. Read the full text of a note that ends in … with get_note, or from its resource, note://{id}.",
				"3. Group the summary by customer. Then list the follow-ups, with their dates if the notes give them.",
				"",
				"Use only what the notes say. If there are no notes for this period, say so.",
			].join("\n");
			return { messages: [{ role: "user", content: { type: "text", text } }] };
		},
	);
}
