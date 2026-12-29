import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { createNote, deleteNote, getNote, listNotes, NOTE_ID_PATTERN, NOTE_KINDS } from "./notes.ts";

const ID_HELP = "Expected a note ID such as note_2wnr8oywr3esjf5. Use list_notes to find it";

const noteId = z
	.string({ error: ID_HELP })
	.regex(NOTE_ID_PATTERN, ID_HELP)
	.describe("The note's ID, exactly as list_notes or create_note returned it");

const customerName = z
	.string({ error: "Give the customer's company name" })
	.trim()
	.min(1, "Give the customer's company name")
	.max(100, "Use the customer's company name only, up to 100 characters")
	// Checked here and not with .regex(), which would send the pattern to clients. Some clients
	// use regex engines that don't know \p{...} and could refuse the whole server.
	.refine((name) => !/\p{Cc}/u.test(name), "Use a single line of text");

const READ_FAILED = "The notes can't be read right now. Try again in a few seconds.";
const SAVE_FAILED =
	"The note may not have been saved. Wait a minute and check list_notes before saving it again, so it isn't saved twice.";
const DELETE_FAILED =
	"The note may not have been deleted. Try again in a few seconds: deleting the same note twice is safe.";

function noteNotFound(id: string): CallToolResult {
	return toolError(
		`No note with ID ${id}. It may have been deleted already. Use list_notes to find the IDs of the notes that exist.`,
	);
}

function toolError(text: string): CallToolResult {
	return { isError: true, content: [{ type: "text", text }] };
}

// Runs a tool and, if storage fails, tells the model what to do next. The technical
// reason goes to the logs only, because the model and the user can't act on it.
function onStorageFailure<Args>(advice: string, run: (args: Args) => Promise<CallToolResult>) {
	return async (args: Args): Promise<CallToolResult> => {
		try {
			return await run(args);
		} catch (error) {
			console.error("Notes storage failed:", error);
			return toolError(advice);
		}
	};
}

// What the tools return. Programs read these fields, and the model reads the text beside them.
const noteFields = {
	id: z.string(),
	customer: z.string(),
	kind: z.enum(NOTE_KINDS),
	createdAt: z.string().describe("When the note was saved, in UTC, in ISO 8601 format"),
};
const noteSchema = z.object({ ...noteFields, text: z.string() });
const noteSummarySchema = z.object({
	...noteFields,
	preview: z.string().describe("The start of the note's text"),
});

// onNotesChanged runs after a note is really saved or deleted, never after a failed call.
export function registerNoteTools(server: McpServer, onNotesChanged: () => void) {
	server.registerTool(
		"list_notes",
		{
			title: "List customer notes",
			description:
				"List or find saved notes about customers, newest first, with a short preview and the ID of each. Use it when the user asks what notes they have, or what was said or agreed with a customer. Previews are cut short: use get_note to read a whole note.",
			inputSchema: z.object({
				customer: customerName
					.optional()
					.describe("Only notes whose customer name contains this, for example Karachi Foods. Leave out for all customers."),
				limit: z.number().int().min(1).max(20).default(10).describe("How many notes to return"),
				after: noteId
					.optional()
					.describe("To get the next page, the nextAfter value from the previous page"),
			}),
			outputSchema: z.object({
				notes: z.array(noteSummarySchema),
				nextAfter: z
					.string()
					.optional()
					.describe("Pass this as after to get the next page. Missing on the last page"),
			}),
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		onStorageFailure(READ_FAILED, async ({ customer, limit, after }) => {
			const page = await listNotes({ customer, limit, after });
			const { notes, nextAfter } = page;
			const lines = notes.map(
				(note) => `${note.id} | ${note.createdAt} | ${note.customer} | ${note.kind} | ${note.preview}`,
			);
			if (lines.length === 0) {
				lines.push(
					customer
						? `No notes found for "${customer}". Try a shorter part of the name, or leave customer out to list all notes.`
						: "No notes found.",
				);
			}
			if (nextAfter) lines.push(`More notes available: pass after="${nextAfter}".`);
			return { content: [{ type: "text", text: lines.join("\n") }], structuredContent: { ...page } };
		}),
	);

	server.registerTool(
		"get_note",
		{
			title: "Read one customer note",
			description:
				"Read the full text of one saved customer note by its ID. If you don't have the ID, find it with list_notes.",
			inputSchema: z.object({ id: noteId }),
			outputSchema: noteSchema,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		onStorageFailure(READ_FAILED, async ({ id }) => {
			const note = await getNote(id);
			if (!note) return noteNotFound(id);
			const text = `Note ${note.id}\nCustomer: ${note.customer}\nKind: ${note.kind}\nCreated: ${note.createdAt}\n\n${note.text}`;
			return { content: [{ type: "text", text }], structuredContent: { ...note } };
		}),
	);

	server.registerTool(
		"create_note",
		{
			title: "Save a customer note",
			description:
				"Save a new note about one customer. Use it when the user wants to write down, log or remember something about a customer. Returns the new note's ID. A new note can take up to a minute to appear in list_notes.",
			inputSchema: z.object({
				customer: customerName.describe("The customer's company name, for example Karachi Foods"),
				text: z
					.string({ error: "Give the text of the note" })
					.trim()
					.min(1, "Give the text of the note")
					.max(2000, "Notes hold up to 2,000 characters. Shorten the text, or split it into several notes")
					.describe("What to remember, including names and dates, for example: Called Ali, wants a price list on Friday"),
				kind: z
					.enum(NOTE_KINDS)
					.default("other")
					.describe("What the note is about: a call, a meeting, an email, or other"),
			}),
			outputSchema: noteSchema,
			// It adds a note and never changes an existing one. Calling it twice saves two notes.
			annotations: {
				readOnlyHint: false,
				destructiveHint: false,
				idempotentHint: false,
				openWorldHint: false,
			},
		},
		onStorageFailure(SAVE_FAILED, async ({ customer, text, kind }) => {
			const note = await createNote({ customer, text, kind });
			onNotesChanged();
			return {
				content: [{ type: "text", text: `Saved note ${note.id} for ${note.customer}.` }],
				structuredContent: { ...note },
			};
		}),
	);

	server.registerTool(
		"delete_note",
		{
			title: "Delete a customer note",
			description:
				"Permanently delete one saved customer note by its ID. This can't be undone. Use it only when the user asks to delete or remove a note. If you don't have the ID, find it with list_notes.",
			inputSchema: z.object({ id: noteId }),
			outputSchema: z.object({ deletedId: z.string() }),
			// Deleting the same note twice has no further effect, so it is safe to retry.
			annotations: {
				readOnlyHint: false,
				destructiveHint: true,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		onStorageFailure(DELETE_FAILED, async ({ id }) => {
			if (!(await deleteNote(id))) return noteNotFound(id);
			onNotesChanged();
			return {
				content: [{ type: "text", text: `Deleted note ${id}.` }],
				structuredContent: { deletedId: id },
			};
		}),
	);
}
