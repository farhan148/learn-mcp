import {
	type McpServer,
	ProtocolError,
	ProtocolErrorCode,
	ResourceNotFoundError,
	ResourceTemplate,
} from "@modelcontextprotocol/server";
import { getNote, listNotes, NOTE_ID_PATTERN } from "./notes.ts";

// The SDK sends this list in one piece, so keep it short. Older notes can still be read by address.
const LISTED_NOTES = 100;

export function registerNoteResources(server: McpServer) {
	const notes = new ResourceTemplate("note://{id}", {
		list: () =>
			hideStorageError(async () => {
				const page = await listNotes({ limit: LISTED_NOTES });
				return {
					resources: page.notes.map((note) => ({
						uri: `note://${note.id}`,
						// Claude labels an attached note with this, so it says which customer the note is about.
						name: `${note.customer}, ${note.kind}, ${note.createdAt.slice(0, 10)}`,
						description: note.preview,
					})),
				};
			}),
	});

	server.registerResource(
		"note",
		notes,
		{
			description: "The full text of one saved customer note",
			mimeType: "text/plain",
			// Notes can be deleted and aren't public, so apps must not reuse or share a saved copy.
			cacheHint: { ttlMs: 0, cacheScope: "private" },
		},
		(uri, { id }) =>
			hideStorageError(async () => {
				const note = typeof id === "string" && NOTE_ID_PATTERN.test(id) ? await getNote(id) : null;
				if (!note) throw new ResourceNotFoundError(uri.href);
				return { contents: [{ uri: uri.href, mimeType: "text/plain", text: note.text }] };
			}),
	);
}

// Keeps technical details in the logs. "Not found" is a real answer, so it passes through.
async function hideStorageError<T>(run: () => Promise<T>): Promise<T> {
	try {
		return await run();
	} catch (error) {
		if (error instanceof ProtocolError) throw error;
		console.error("Notes storage failed:", error);
		throw new ProtocolError(
			ProtocolErrorCode.InternalError,
			"The notes can't be read right now. Try again in a few seconds.",
		);
	}
}
