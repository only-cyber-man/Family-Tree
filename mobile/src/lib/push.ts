import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";
import { PB_ID_LENGTH } from "./ids";

/** Record id of one phone's push address for one account: the same every time. */
export const pushId = (userId: string, token: string) => bytesToHex(sha256(utf8ToBytes(`${userId}|${token}`))).slice(0, PB_ID_LENGTH);
