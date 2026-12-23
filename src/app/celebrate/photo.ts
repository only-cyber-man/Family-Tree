export const MAX_PHOTOS = 7;

export interface Photo {
	url: string;
	blob: Blob;
}

/** Shrinks a photo in the browser; redrawing it also drops its location data. */
export const readPhoto = async (file: File): Promise<Photo> => {
	const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
	const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	const context = canvas.getContext("2d");
	if (!context) {
		throw new Error("No canvas");
	}
	// See-through pictures would turn black as JPEG.
	context.fillStyle = "#fff";
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();
	const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No image"))), "image/jpeg", 0.84));
	return { url: URL.createObjectURL(blob), blob };
};
