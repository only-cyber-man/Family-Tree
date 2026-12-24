import { convertFormDataAsync } from "expo/src/winter/fetch/convertFormData";
import { nodeForm } from "../nodeForm";

jest.mock("expo-file-system", () => ({
	File: class {
		type = "image/jpeg";
		name: string;
		constructor(uri: string) {
			this.name = uri.split("/").pop() ?? "";
		}
		bytes() {
			return Promise.resolve(new TextEncoder().encode("PHOTO-BYTES"));
		}
	},
}));

// The app's FormData: React Native's, patched by Expo. Node's own would hide the bug.
beforeAll(() => {
	const { installFormDataPatch } = jest.requireActual("expo/src/winter/FormData");
	globalThis.FormData = installFormDataPatch(jest.requireActual("react-native/Libraries/Network/FormData").default);
});

const input = { name: " Żaneta ", gender: "female" as const, birthDate: { year: 1980, month: 12, day: 25 }, deathDate: null };
/** What Expo's fetch, the app's global fetch, really sends. */
const send = async (form: FormData) => new TextDecoder().decode((await convertFormDataAsync(form, "b")).body);

test("a photo is a part that Expo's fetch can send", async () => {
	const body = await send(nodeForm({ ...input, photo: { uri: "file:///cache/ImagePicker/a.jpg" } }, { tree: "t1", id: "n1" }));

	expect(body).toContain('name="picture"; filename="a.jpg"');
	expect(body).toContain("content-type: image/jpeg");
	expect(body).toContain("PHOTO-BYTES");
});

test("the plain fields are sent without a photo", async () => {
	const body = await send(nodeForm(input, { tree: "t1", id: "n1" }));

	expect(body).toContain("Żaneta");
	expect(body).not.toContain("picture");
});
