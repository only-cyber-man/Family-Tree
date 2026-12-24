import { File } from "expo-file-system";
import type { NodeInput } from "./api";
import { toISODate } from "./dates";

/** The multipart body that creates or updates a person. */
export function nodeForm(input: NodeInput, extra: { tree?: string; clearDeath?: boolean; id?: string }): FormData {
	const data = new FormData();
	if (extra.id) data.append("id", extra.id);
	data.append("name", input.name.trim());
	data.append("birthDate", toISODate(input.birthDate));
	if (input.deathDate) data.append("deathDate", toISODate(input.deathDate));
	else if (extra.clearDeath) data.append("deathDate", "");
	data.append("gender", input.gender);
	if (input.note !== undefined) data.append("note", input.note.trim());
	if (input.userId !== undefined) data.append("user", input.userId ?? "");
	if (input.photo) {
		// Expo's fetch, the global one, refuses React Native's { uri, name, type } parts.
		data.append("picture", new File(input.photo.uri) as unknown as Blob);
	}
	if (extra.tree) data.append("tree", extra.tree);
	return data;
}
