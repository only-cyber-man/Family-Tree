import { Image, type ImageProps } from "expo-image";

/**
 * Someone's photo, read at the size it is shown in.
 *
 * Without `enforceEarlyResizing` iOS decodes every photo in full (48 MB for one
 * from a phone) and then shrinks it on the main thread, one after another, so
 * a list of people with photos makes the whole app stand still. Android always
 * shrinks while reading.
 */
export function Photo(props: ImageProps) {
	return <Image contentFit="cover" enforceEarlyResizing {...props} />;
}
