import { isRecordId } from "../ids";
import { pushId } from "../push";

it("gives each account on a phone one stable, valid record id", () => {
	expect(isRecordId(pushId("u1", "token"))).toBe(true);
	expect(pushId("u1", "token")).toBe(pushId("u1", "token"));
	expect(pushId("u2", "token")).not.toBe(pushId("u1", "token"));
	expect(pushId("u1", "other")).not.toBe(pushId("u1", "token"));
});
