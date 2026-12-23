import C from "../../i18n/celebrate/en.json";
import { enterUrl, giftKey, giftPath, planCelebrations, toneOfAction, upcomingCelebrations } from "../celebrate";
import type { Celebration } from "../celebrations/plan";
import type { Edge, Person } from "../types";
import { planReminders, upcomingEvents } from "../upcoming";

const person = (id: string, name: string, gender: "male" | "female", birth?: [number, number, number], death?: [number, number, number]): Person => {
	const d = (x?: [number, number, number]) => (x ? { year: x[0], month: x[1], day: x[2] } : null);
	return { id, name, gender, birth: d(birth), death: d(death) } as Person;
};
const edge = (source: string, name: string, target: string): Edge => ({ id: source + target, source, target, typeId: name, name, group: "blood", bidirectional: false }) as unknown as Edge;

const graph = {
	persons: [person("me", "Zofia Nowak", "female", [1995, 1, 1]), person("mum", "Maria Nowak", "female", [1960, 5, 26]), person("gran", "Helena Nowak", "female", [1935, 3, 2]), person("dead", "Jan Nowak", "male", [1955, 6, 1], [2010, 1, 1])],
	edges: [edge("mum", "IS_MOTHER_OF", "me"), edge("dead", "IS_FATHER_OF", "me"), edge("gran", "IS_MOTHER_OF", "mum")],
};
const today = { year: 2027, month: 1, day: 10 };
const options = { country: "PL", extended: false };
const list = upcomingCelebrations(graph, "me", today, options);
const noon = new Date(2027, 0, 10, 12);
const make = (over: Partial<Celebration>): Celebration => ({ personId: "p", name: "Ada B", relation: "sister", occasion: "birthday", date: { year: 2027, month: 2, day: 1 }, daysUntil: 22, turns: 30, ...over });

describe("celebration reminders", () => {
	it("never plans the dead or the user", () => {
		expect(new Set(list.map((c) => c.personId))).toEqual(new Set(["mum", "gran"]));
	});

	it("fires at 10:00 the day before and at 9:00 on the day", () => {
		const plan = planCelebrations(list, [], noon, C);
		const gran = plan.filter((r) => r.single?.occasion === "grandmothers_day");
		expect(gran.map((r) => r.fireAt)).toEqual([new Date(2027, 0, 20, 10), new Date(2027, 0, 21, 9)]);
		expect(gran[0].title).toBe("Grandmother’s Day is tomorrow: Helena");
		expect(gran[0].single).toEqual({ personId: "gran", occasion: "grandmothers_day", date: "2027-01-21" });
	});

	it("goes quiet once the gift was sent", () => {
		const plan = planCelebrations(list, [giftKey("gran", "grandmothers_day", "2027-01-21")], noon, C);
		expect(plan.some((r) => r.single?.occasion === "grandmothers_day")).toBe(false);
		expect(plan.some((r) => r.single?.occasion === "birthday")).toBe(true);
	});

	it("puts everyone celebrated on one day in one notification, without the ones already done", () => {
		const three = ["Ada", "Ola", "Ewa"].map((name) => make({ personId: name, name: `${name} B` }));
		const [eve, day] = planCelebrations(three, [], noon, C);
		expect(eve.title).toBe("Tomorrow: Ada, Ola and 1 more");
		expect(eve.single).toBeNull();
		expect(day.title).toBe("Today: Ada, Ola and 1 more");
		expect(eve.eventKeys).toEqual(["b:Ada:2027", "b:Ola:2027", "b:Ewa:2027"]);
		const [left] = planCelebrations(three, [giftKey("Ada", "birthday", "2027-02-01"), giftKey("Ola", "birthday", "2027-02-01")], noon, C);
		expect(left.single?.personId).toBe("Ewa");
	});

	it("skips times that have passed but keeps the morning still to come", () => {
		const c = make({ date: { year: 2027, month: 1, day: 11 }, daysUntil: 1 });
		expect(planCelebrations([c], [], noon, C).map((r) => r.id)).toEqual(["c:2027-01-11:day"]);
	});

	it("takes over the old day-before birthday reminder, and only that one", () => {
		const prefs = { birthdays: true, remembrance: true, roundEarly: true };
		const events = upcomingEvents(graph.persons, today);
		const ids = (covered?: Set<string>) => planReminders(events, prefs, noon, undefined, undefined, covered).map((r) => r.id);
		expect(ids()).toContain("b:gran:2027:eve");
		const left = ids(new Set(["mum", "gran"]));
		expect(left).not.toContain("b:gran:2027:eve");
		expect(left).toContain("b:me:2028:eve");
		expect(left).toContain("r:dead:2028:day");
	});
});

describe("links", () => {
	const target = { treeId: "t1", personId: "p1", occasion: "birthday", date: "2027-02-01" };
	it("carries the tone and who I am, never a session", () => {
		expect(giftPath({ ...target, tone: "funny" }, "m1")).toBe("/celebrate/new?tree=t1&person=p1&occasion=birthday&date=2027-02-01&tone=funny&me=m1");
		expect(giftPath(target, null)).not.toContain("me=");
	});
	it("wraps the page in the one-time sign-in", () => {
		const url = new URL(enterUrl("https://example.test", giftPath(target, null), "abc", "pl"));
		expect(url.pathname).toBe("/celebrate/enter");
		expect(url.searchParams.get("code")).toBe("abc");
		expect(url.searchParams.get("to")).toBe(giftPath(target, null));
	});
	it("reads the tone button", () => {
		expect(toneOfAction("tone-funny")).toBe("funny");
		expect(toneOfAction("expo.modules.notifications.actions.DEFAULT")).toBeUndefined();
	});
});
