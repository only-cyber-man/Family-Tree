import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { notWithinItself } from "../ownScroll";

type Handlers = Record<string, ((event: never, context: never) => void) | undefined>;
const EXTENDED = 2;
const OPENED = 1;
const LOCKED = 0;
const UNLOCKED = 1;

const mockSheet = {
	animatedSheetState: { value: OPENED },
	animatedScrollableState: { set: () => undefined },
	animatedScrollableStatus: { value: LOCKED },
	animatedAnimationState: { get: () => ({ status: 0 }) },
	animatedHandleGestureState: { value: 0 },
};
let mockScrollTo: (y: number) => void = () => undefined;
jest.mock("react", () => ({ ...jest.requireActual("react"), useCallback: (f: unknown) => f }));
jest.mock("react-native-reanimated", () => ({ Easing: { out: (f: unknown) => f }, scrollTo: (_ref: unknown, _x: number, y: number) => mockScrollTo(y) }));
jest.mock("react-native-gesture-handler", () => ({ State: { ACTIVE: 4 } }));
jest.mock("@gorhom/bottom-sheet/lib/commonjs/hooks/useBottomSheetInternal", () => ({ useBottomSheetInternal: () => mockSheet }));

// The library's own code, not a copy.
const { useScrollEventsHandlersDefault } = require("@gorhom/bottom-sheet/lib/commonjs/hooks/useScrollEventsHandlersDefault") as { useScrollEventsHandlersDefault: (ref: unknown, offset: unknown) => Handlers };

/** The iPhone's side (RCTScrollViewComponentView): an order is cut to what the content allows, and every move is reported at once. */
function phone(handlers: Handlers, visible: number, content: number) {
	const context = {};
	const at = { y: 0, content, orders: 0 };
	const report = (name: string) => handlers[name]?.({ contentOffset: { x: 0, y: at.y } } as never, context as never);
	mockScrollTo = (y) => {
		at.orders++;
		const to = Math.min(Math.max(y, 0), Math.max(at.content - visible, 0.01));
		if (to === at.y) return;
		// A screen has three pixels to a point.
		at.y = Math.round(to * 3) / 3;
		report("handleOnScroll");
		report("handleOnMomentumEnd");
	};
	return { at, report };
}

/** The content is held in the middle while the sheet moves, then gets shorter: a person's sheet pulled down does that. */
function shrinkWhileHeld(handlers: Handlers) {
	const { at, report } = phone(handlers, 600, 1000);
	at.y = 300;
	report("handleOnBeginDrag");
	at.content = 700.4;
	at.y = 100.33333333333333;
	report("handleOnScroll");
	return at;
}

const library = () => useScrollEventsHandlersDefault({ current: null }, { value: 0 });
const guarded = () => Object.fromEntries(Object.entries(library()).map(([name, f]) => [name, notWithinItself(f)]));

describe("content held still while a sheet moves", () => {
	beforeEach(() => {
		mockSheet.animatedSheetState.value = OPENED;
		mockSheet.animatedScrollableStatus.value = LOCKED;
	});

	// Once this one fails, the library is mended and useSheetScroll can go.
	it("never ends with the library alone", () => {
		expect(() => shrinkWhileHeld(library())).toThrow(RangeError);
	});

	it("ends with the guard, as close to the wanted place as the content reaches", () => {
		const at = shrinkWhileHeld(guarded());
		expect(at.orders).toBe(1);
		expect(at.y).toBeCloseTo(100.33, 1);
	});

	it("still holds the content where it was", () => {
		const { at, report } = phone(guarded(), 600, 1000);
		at.y = 300;
		report("handleOnBeginDrag");
		for (const y of [310, 325, 340]) {
			at.y = y;
			report("handleOnScroll");
			expect(at.y).toBe(300);
		}
		expect(at.orders).toBe(3);
	});

	it("leaves an open sheet alone", () => {
		mockSheet.animatedSheetState.value = EXTENDED;
		mockSheet.animatedScrollableStatus.value = UNLOCKED;
		const { at, report } = phone(guarded(), 600, 1000);
		at.y = 250;
		report("handleOnScroll");
		expect(at).toMatchObject({ y: 250, orders: 0 });
	});

	it("works again after a handler has failed", () => {
		let calls = 0;
		const handle = notWithinItself(() => {
			calls++;
			throw new Error("expected");
		});
		const context = {} as never;
		expect(() => handle?.({}, context)).toThrow("expected");
		expect(() => handle?.({}, context)).toThrow("expected");
		expect(calls).toBe(2);
	});

	it("is used by every sheet that scrolls", () => {
		const root = join(__dirname, "../../..");
		const files = ["app", "src"].flatMap((dir) => (readdirSync(join(root, dir), { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => join(dir, f)));
		const uses = files.flatMap((f) => (readFileSync(join(root, f), "utf8").match(/<BottomSheet(?:ScrollView|FlatList|SectionList)[^>]*/g) ?? []).map((tag) => ({ f, tag })));
		expect(uses.map((u) => u.f).sort()).toEqual(["app/(tabs)/tree.tsx", "src/components/Sheet.tsx"]);
		for (const { tag } of uses) expect(tag).toContain("scrollEventsHandlersHook={useSheetScroll}");
	});
});
