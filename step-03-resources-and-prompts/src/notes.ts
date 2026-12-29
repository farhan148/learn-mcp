import { env } from "cloudflare:workers";

export const NOTE_KINDS = ["call", "meeting", "email", "other"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

export interface NoteSummary {
	id: string;
	customer: string;
	kind: NoteKind;
	createdAt: string;
	preview: string;
}

export interface Note {
	id: string;
	customer: string;
	kind: NoteKind;
	createdAt: string;
	text: string;
}

export const NOTE_ID_PATTERN = /^note_[0-9a-z]{15}$/;

// KV lists keys in alphabetical order. Counting down from a far-off date makes
// newer notes sort first, so the latest notes come back without reading them all.
function newNoteId(now: number): string {
	const countdown = (9_999_999_999_999 - now).toString(36).padStart(9, "0");
	const random = Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) =>
		(byte % 36).toString(36),
	).join("");
	return `note_${countdown}${random}`;
}

function makePreview(text: string): string {
	// Array.from keeps emoji whole, where slicing a string could cut one in half.
	const characters = Array.from(text.replace(/[\s\p{Cc}]+/gu, " "));
	return characters.length > 80 ? `${characters.slice(0, 80).join("")}…` : characters.join("");
}

export async function createNote(input: Pick<Note, "customer" | "kind" | "text">): Promise<Note> {
	const now = new Date();
	const note: Note = { id: newNoteId(now.getTime()), createdAt: now.toISOString(), ...input };
	const { text, ...rest } = note;
	const summary: NoteSummary = { ...rest, preview: makePreview(text) };
	// The summary is saved as metadata, which KV returns when listing, so a list needs no extra reads.
	await env.NOTES.put(note.id, JSON.stringify(note), { metadata: summary });
	return note;
}

export function getNote(id: string): Promise<Note | null> {
	return env.NOTES.get<Note>(id, "json");
}

// Returns false when there was no such note, because KV's own delete never says.
export async function deleteNote(id: string): Promise<boolean> {
	if ((await getNote(id)) === null) return false;
	await env.NOTES.delete(id);
	return true;
}

export interface NotePage {
	notes: NoteSummary[];
	// Pass this back as `after` to get the next page. Missing on the last page.
	nextAfter?: string;
}

// Looks through the 1,000 newest notes, which is the most KV lists in one request.
export async function listNotes(options: {
	customer?: string;
	limit: number;
	after?: string;
}): Promise<NotePage> {
	const { keys } = await env.NOTES.list<NoteSummary>({ prefix: "note_" });
	const wanted = options.customer?.toLowerCase();
	const matches = keys
		.flatMap((key) => (key.metadata ? [key.metadata] : []))
		.filter((note) => !wanted || note.customer.toLowerCase().includes(wanted))
		.filter((note) => !options.after || note.id > options.after);

	const notes = matches.slice(0, options.limit);
	return matches.length > notes.length ? { notes, nextAfter: notes.at(-1)?.id } : { notes };
}
