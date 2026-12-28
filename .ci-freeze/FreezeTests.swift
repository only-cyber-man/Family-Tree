import XCTest

// Taps through "Link two people" the way a person does and checks, after every
// round, that the app still answers to touches.

struct Node {
	let label: String
	let frame: CGRect
	let type: XCUIElement.ElementType
	var center: CGPoint { CGPoint(x: frame.midX, y: frame.midY) }
}

final class FreezeTests: XCTestCase {
	@MainActor
	func testLinkTwoPeople() throws {
		continueAfterFailure = true
		let robot = Robot()
		robot.run()
		XCTAssertEqual(robot.frozen, [], "the app froze")
	}
}

@MainActor
final class Robot {
	let out = "/tmp/ft"
	let app = XCUIApplication(bundleIdentifier: "pl.cyberman.familytree")
	let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
	var screen = CGRect(x: 0, y: 0, width: 402, height: 874)
	var count = 0
	var frozen: [String] = []

	// ---- basics ----

	func say(_ text: String) {
		print("FT| \(text)")
		if let file = FileHandle(forWritingAtPath: "\(out)/log.txt") {
			file.seekToEndOfFile()
			file.write("\(Date()) \(text)\n".data(using: .utf8)!)
			file.closeFile()
		}
	}

	func shot(_ name: String) {
		count += 1
		let path = "\(out)/\(String(format: "%03d", count))-\(name).png"
		try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: path))
	}

	func pause(_ seconds: Double) {
		Thread.sleep(forTimeInterval: seconds)
	}

	/// Everything on screen, read in one go.
	func nodes() -> [Node] {
		var list: [Node] = []
		func walk(_ s: XCUIElementSnapshot) {
			list.append(Node(label: s.label, frame: s.frame, type: s.elementType))
			for child in s.children { walk(child) }
		}
		do {
			walk(try app.snapshot())
		} catch {
			say("the app did not answer when asked what is on screen: \(error.localizedDescription)")
		}
		return list
	}

	func tap(_ p: CGPoint) {
		app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0)).withOffset(CGVector(dx: p.x, dy: p.y)).tap()
	}

	func drag(_ a: CGPoint, _ b: CGPoint) {
		let zero = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
		zero.withOffset(CGVector(dx: a.x, dy: a.y)).press(forDuration: 0.05, thenDragTo: zero.withOffset(CGVector(dx: b.x, dy: b.y)))
	}

	/// The topmost element with this label (or beginning), at least `below` points down.
	func find(_ label: String, starts: Bool = false, below: CGFloat = 0, among list: [Node]? = nil) -> Node? {
		let all = list ?? nodes()
		let hits = all.filter { n in
			(starts ? n.label.hasPrefix(label) : n.label == label) && n.frame.height > 0 && n.frame.midY > below && n.frame.midY < screen.maxY && n.frame.midX > 0 && n.frame.midX < screen.maxX
		}
		return hits.min { $0.frame.minY < $1.frame.minY }
	}

	func wait(_ label: String, starts: Bool = false, below: CGFloat = 0, seconds: Double = 8) -> Node? {
		let end = Date().addingTimeInterval(seconds)
		repeat {
			if let hit = find(label, starts: starts, below: below) { return hit }
			pause(0.25)
		} while Date() < end
		return nil
	}

	func gone(_ label: String, seconds: Double = 6) -> Bool {
		let end = Date().addingTimeInterval(seconds)
		repeat {
			let list = nodes()
			if !list.isEmpty && find(label, among: list) == nil { return true }
			pause(0.25)
		} while Date() < end
		return false
	}

	func answerSystem() {
		for label in ["Allow", "Not Now"] {
			let button = board.buttons[label]
			if button.exists {
				say("system question: \(label)")
				button.tap()
				pause(1)
			}
		}
	}

	// ---- the app ----

	func openApp() -> Bool {
		app.terminate()
		// A slow Mac sometimes gives up on the first try.
		for n in 1...3 {
			app.launch()
			if app.state == .runningForeground { break }
			say("start \(n) of the app failed")
			pause(5)
		}
		pause(2)
		if app.frame.height > 0 { screen = app.frame }
		for _ in 0..<45 {
			let list = nodes()
			if let later = find("Not Now", among: list) {
				tap(later.center)
			} else if find("Link two people", among: list) != nil {
				// The question about notifications comes a moment after the first screen.
				pause(2.5)
				answerSystem()
				return true
			} else if let have = find("I already have an account", among: list) {
				tap(have.center)
			} else if let name = list.first(where: { $0.type == .textField }), let pass = list.first(where: { $0.type == .secureTextField }) {
				tap(name.center)
				_ = app.keyboards.element.waitForExistence(timeout: 10)
				pause(1)
				app.typeText("demo@example.test")
				tap(pass.center)
				pause(1.5)
				app.typeText("demo-password\n")
				for _ in 0..<30 where find("Link two people") == nil && find("Not Now") == nil { pause(1) }
				shot("signed-in")
			} else {
				answerSystem()
			}
			pause(1)
		}
		shot("no-home")
		say("could not reach Home")
		try? app.debugDescription.write(toFile: "\(out)/no-home.txt", atomically: true, encoding: .utf8)
		return false
	}

	func openForm() -> Bool {
		guard var link = wait("Link two people") else { return false }
		if link.frame.midY > screen.maxY - 110 {
			drag(CGPoint(x: 200, y: 600), CGPoint(x: 200, y: 400))
			pause(0.8)
			link = find("Link two people") ?? link
		}
		tap(link.center)
		return wait("Add relationship") != nil
	}

	func accept() -> Bool {
		guard let s = wait("Add: ", starts: true) else {
			say("no suggestion on screen")
			shot("no-suggestion")
			return false
		}
		say("accept: \(s.label)")
		// The right half, where the plus is; the newest version has a dismiss button at the edge.
		tap(CGPoint(x: s.frame.midX, y: s.frame.midY))
		return true
	}

	/// From, relation and To, all by tapping rows (or typing the second name).
	func fill(from person: String, typing: Bool = false) -> Bool {
		// Suggestions can push the list of people below the screen's edge.
		for _ in 0..<3 {
			if let label = wait("From"), let row = find(person, below: label.frame.maxY + 20), row.frame.maxY < screen.maxY - 40 { break }
			drag(CGPoint(x: 200, y: 700), CGPoint(x: 200, y: 420))
			pause(0.8)
		}
		guard let label = wait("From"), let row = find(person, below: label.frame.maxY + 20) else {
			say("\(person) is not on the list")
			shot("no-from")
			return false
		}
		tap(row.center)
		return rest(person, typing: typing)
	}

	/// The relation and the second person.
	func rest(_ person: String, typing: Bool = false) -> Bool {
		guard let chip = wait("Close friend", starts: true) else {
			say("no relation to choose")
			shot("no-chip")
			return false
		}
		tap(chip.center)
		pause(0.8)
		drag(CGPoint(x: 200, y: 640), CGPoint(x: 200, y: 340))
		pause(0.8)
		if typing, let to = find("To"), let field = nodes().filter({ $0.type == .textField && $0.frame.midY > to.frame.minY }).min(by: { $0.frame.minY < $1.frame.minY }) {
			tap(field.center)
			pause(0.8)
			app.typeText("Karol Klan0")
			pause(0.8)
		}
		let list = nodes()
		guard let to = find("To", among: list) else {
			say("no second person to choose")
			shot("no-to")
			return false
		}
		let rows = list.filter { ($0.label.hasPrefix("Karol Klan") || $0.label.hasPrefix("Anna Klan")) && $0.frame.height > 0 && $0.frame.midY > to.frame.maxY + 45 && $0.frame.maxY < screen.maxY - 8 }
		guard let second = rows.min(by: { $0.frame.minY < $1.frame.minY }) else {
			say("no row for the second person")
			shot("no-row")
			return false
		}
		say("\(person) -> \(second.label)\(typing ? " (keyboard up)" : "")")
		tap(second.center)
		pause(0.6)
		return true
	}

	func save() {
		guard let add = find("Add") else { return say("no Add button") }
		tap(add.center)
	}

	func cancel() {
		guard let button = wait("Cancel", seconds: 4) else { return say("no Cancel button") }
		tap(button.center)
	}

	/// The tab bar, the content of a tab and the form all still work.
	func alive() -> Bool {
		guard gone("Add relationship") else {
			say("the form did not close")
			return false
		}
		guard let dates = wait("Dates", starts: true, below: screen.maxY - 110) else { return false }
		tap(dates.center)
		guard wait("Export .ics") != nil else {
			say("the Dates tab does not open")
			return false
		}
		guard let home = wait("Home", starts: true, below: screen.maxY - 110) else { return false }
		tap(home.center)
		guard openForm() else {
			say("Home takes no touches")
			return false
		}
		cancel()
		guard gone("Add relationship") else {
			say("the form does not close any more")
			return false
		}
		return true
	}

	func round(_ name: String, _ steps: () -> Bool) {
		guard openApp() else { return }
		say("---- \(name)")
		guard openForm() else {
			say("SKIPPED \(name): the form did not open")
			return shot(name + "-skipped")
		}
		guard steps() else { return say("SKIPPED \(name)") }
		pause(0.4)
		shot(name + "-after")
		if alive() {
			say("OK \(name)")
			return
		}
		say("FROZEN \(name)")
		frozen.append(name)
		shot(name + "-FROZEN")
		try? app.debugDescription.write(toFile: "\(out)/\(name)-elements.txt", atomically: true, encoding: .utf8)
		// The script outside looks into the app now.
		FileManager.default.createFile(atPath: "\(out)/need-\(name)", contents: nil)
		let end = Date().addingTimeInterval(120)
		while !FileManager.default.fileExists(atPath: "\(out)/done-\(name)") && Date() < end { pause(1) }
	}

	// ---- one long session, like a real one ----

	func tab(_ name: String) {
		guard let t = wait(name, starts: true, below: screen.maxY - 110) else { return say("no tab \(name)") }
		tap(t.center)
	}

	/// Scrolls the form back up in small steps, so that it does not close.
	func backToTop() {
		for _ in 0..<2 {
			drag(CGPoint(x: 200, y: 420), CGPoint(x: 200, y: 540))
			pause(0.5)
		}
	}

	func fillAcceptSave(_ person: String) -> Bool {
		guard fill(from: person) else { return false }
		backToTop()
		guard let add = find("Add"), find("Add relationship") != nil else {
			say("the form closed while scrolling")
			return false
		}
		guard let s = find("Add: ", starts: true), s.frame.midY > 190 else {
			say("no suggestion for \(person)")
			shot("no-suggestion-for")
			return false
		}
		say("accept, then save at once: \(s.label)")
		tap(s.center)
		pause(0.7)
		tap(add.center)
		return true
	}

	/// How long the app takes to answer a simple question; a blocked main thread shows here.
	func answerTime() -> Double {
		let start = Date()
		_ = nodes()
		return Date().timeIntervalSince(start)
	}

	func step(_ name: String, _ steps: () -> Bool) -> Bool {
		say("---- \(name)")
		guard openForm() else {
			shot(name + "-no-form")
			say("the form did not open before \(name)")
			return report(name)
		}
		if !steps() {
			say("SKIPPED \(name)")
			shot(name + "-skipped")
			if find("Add relationship") != nil { cancel() }
			pause(1)
			return alive() || report(name)
		}
		let asked = answerTime()
		pause(0.3)
		shot(name + "-after")
		let start = Date()
		if alive() {
			say("OK \(name) (answered after \(String(format: "%.1f", asked)) s, round trip \(String(format: "%.1f", Date().timeIntervalSince(start))) s)")
			return true
		}
		return report(name)
	}

	/// Evidence for the script outside; false ends the session.
	func report(_ name: String) -> Bool {
		if app.state != .runningForeground { say("CRASHED \(name): the app is gone (\(app.state.rawValue))") }
		say("FROZEN? \(name)")
		frozen.append(name)
		shot(name + "-FROZEN")
		try? app.debugDescription.write(toFile: "\(out)/\(name)-elements.txt", atomically: true, encoding: .utf8)
		try? "\(screen.width * 0.7) \(screen.maxY - 62)".write(toFile: "\(out)/need-\(name)", atomically: true, encoding: .utf8)
		let end = Date().addingTimeInterval(150)
		while !FileManager.default.fileExists(atPath: "\(out)/done-\(name)") && Date() < end { pause(1) }
		return false
	}

	/// The longest the app keeps its main thread to itself within these seconds.
	func blocked(_ seconds: Double) -> Double {
		let end = Date().addingTimeInterval(seconds)
		var worst = 0.0
		repeat { worst = max(worst, answerTime()) } while Date() < end
		return worst
	}

	/// Apple's own questions (notifications, "Save Password?") cover the app until answered.
	func clearQuestions() {
		var quiet = 0
		for _ in 0..<16 where quiet < 6 {
			var found = false
			for label in ["Allow", "Not Now"] {
				if board.buttons[label].exists {
					say("system question: \(label)")
					board.buttons[label].tap()
					found = true
				} else if let here = find(label) {
					say("question in the app: \(label)")
					tap(here.center)
					found = true
				}
			}
			quiet = found ? 0 : quiet + 1
			pause(1.2)
		}
	}

	/// Asks the script outside to look into the running app; the test goes on afterwards.
	func look(_ name: String, at p: CGPoint) {
		try? "\(p.x) \(p.y)".write(toFile: "\(out)/need-\(name)", atomically: true, encoding: .utf8)
		let end = Date().addingTimeInterval(150)
		while !FileManager.default.fileExists(atPath: "\(out)/done-\(name)") && Date() < end { pause(1) }
		say("looked into \(name)")
		pause(1)
	}

	/// The moments within these seconds when something is on screen.
	func seen(_ label: String, _ seconds: Double) -> String {
		let start = Date()
		var times: [String] = []
		while Date().timeIntervalSince(start) < seconds {
			let there = find(label) != nil
			times.append(String(format: "%.1f", Date().timeIntervalSince(start)) + (there ? " yes" : " no"))
		}
		return times.joined(separator: ", ")
	}

	/// Does the tree take touches at all?
	func treeOnly() {
		guard openApp() else { return }
		clearQuestions()
		tab("Tree")
		pause(5)
		let me = CGPoint(x: screen.midX, y: screen.maxY * 0.475)
		shot("tree")
		drag(CGPoint(x: 230, y: 560), CGPoint(x: 130, y: 480))
		pause(1.2)
		shot("tree-after-drag")
		tab("Home")
		pause(1)
		tab("Tree")
		pause(1.5)
		if let reset = find("Reset view") { tap(reset.center) }
		pause(1.5)
		shot("tree-after-reset")
		tap(me)
		shot("tree-just-tapped")
		say("after the tap, the person's sheet is seen at: \(seen("Focus", 3))")
		shot("tree-after-tap")
		say("tap on a person: \(find("Focus") != nil ? "opened" : "nothing")")
		for held in [0.05, 0.12, 0.3] {
			if let away = find("Close") { tap(away.center); pause(1.5) }
			let before = find("Focus") != nil
			press(me, held)
			pause(1.8)
			say("a press of \(held) s on a person: \(before ? "the sheet did not close before" : find("Focus") != nil ? "opened" : "nothing")")
		}
		shot("tree-after-presses")
		press(me, 0.7)
		pause(1.5)
		shot("tree-after-long-press")
		say("long press on a person: \(find("Cancel") != nil ? "menu" : "nothing")")
		if let cancel = find("Cancel") { tap(cancel.center) }
		pause(1)
		if let search = nodes().first(where: { $0.type == .button && $0.frame.midY < 130 && $0.frame.midX > 280 && $0.frame.midX < 340 }) {
			tap(search.center)
			pause(1.5)
			shot("tree-after-search")
			say("search button on the tree: \(find("Cancel") != nil ? "opened" : "nothing")")
			if let cancel = find("Cancel") { tap(cancel.center) }
			pause(1.5)
		}
		tab("Home")
		pause(1)
		if let row = wait("Maria turns", starts: true) {
			tap(row.center)
			pause(1.5)
			if let focus = find("Focus on tree") {
				tap(focus.center)
				pause(3)
				shot("focus")
				say("focus from Home, blocked for up to \(String(format: "%.1f", blocked(3))) s")
				tap(CGPoint(x: 200, y: 300))
				pause(1.5)
				shot("focus-after-tap")
				drag(CGPoint(x: 200, y: 250), CGPoint(x: 130, y: 330))
				pause(1)
				shot("focus-after-drag")
				if fromTree("from-tree") {
					tab("Tree")
					pause(2)
					shot("focus-again")
					_ = fromTree("from-tree-2")
				}
			}
		}
	}

	func press(_ p: CGPoint, _ seconds: Double) {
		app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0)).withOffset(CGVector(dx: p.x, dy: p.y)).press(forDuration: seconds)
	}

	/// Opens a person in the tree, then the focus view, where the photos are.
	func openFocus(_ n: Int) -> Bool {
		tab("Tree")
		pause(5)
		shot("s\(n)-tree")
		let me = CGPoint(x: screen.midX, y: screen.maxY * 0.475)
		let touches: [(String, () -> Void)] = [
			("tap", { self.tap(me) }),
			("tap again", { self.tap(me) }),
			("press 0.12 s", { self.press(me, 0.12) }),
			("press 0.2 s", { self.press(me, 0.2) }),
		]
		var open = false
		for (kind, touch) in touches where !open {
			touch()
			pause(2.5)
			open = find("Focus") != nil
			say("tree, \(kind): \(open ? "the person opened" : "nothing")")
			shot("s\(n)-tree-\(kind.replacingOccurrences(of: " ", with: "-"))")
		}
		guard open, let focus = find("Focus") else { return false }
		tap(focus.center)
		say("focus: blocked for up to \(String(format: "%.1f", blocked(4))) s")
		shot("s\(n)-focus")
		return true
	}

	/// The form opened from a person inside the tree, so the tree redraws at every save.
	func fromTree(_ name: String) -> Bool {
		say("---- \(name)")
		if find("Add relationship") == nil {
			let top = (find("Focus") ?? find("How are we related?"))?.frame.minY ?? 600
			drag(CGPoint(x: 200, y: top - 75), CGPoint(x: 200, y: 150))
			pause(1.2)
		}
		if find("Add relationship") == nil {
			drag(CGPoint(x: 200, y: 700), CGPoint(x: 200, y: 300))
			pause(1)
		}
		if let hidden = find("Add relationship"), hidden.frame.maxY > screen.maxY - 100 {
			// Under the tab bar: scroll the sheet's list.
			drag(CGPoint(x: 200, y: 640), CGPoint(x: 200, y: 400))
			pause(1)
		}
		guard let open = find("Add relationship") else {
			say("SKIPPED \(name): no way to the form")
			shot(name + "-skipped")
			return true
		}
		tap(open.center)
		guard wait("From") != nil else {
			say("the form did not open over the tree")
			return report(name)
		}
		pause(0.8)
		if accept() { _ = timed("accepting over the tree", 5) }
		shot(name + "-accepted")
		if rest("the person in the tree") {
			// The script outside records what the app is busy with while it saves.
			FileManager.default.createFile(atPath: "\(out)/cpu-\(name)", contents: nil)
			pause(2)
			save()
			_ = timed("saving over the tree", 6)
			say("after saving over the tree, blocked for up to \(String(format: "%.1f", blocked(6))) s")
		} else {
			cancel()
		}
		shot(name + "-after")
		guard gone("Cancel") else {
			say("the form did not close")
			return report(name)
		}
		tab("Home")
		pause(1)
		if alive() {
			say("OK \(name)")
			return true
		}
		return report(name)
	}

	func session(_ n: Int) {
		guard openApp() else { return }
		clearQuestions()
		let photos = openFocus(n)
		say("photos on screen: \(photos ? "yes" : "no")")
		if photos && !fromTree("s\(n)-from-tree") { return }
		tab("Home")
		pause(1)
		let rounds: [(String, () -> Bool)] = [
			("accept-cancel", { self.accept() && self.timed("accepting", 3) && self.close() }),
			("accept-fill-save", { self.accept() && self.then(1) && self.fill(from: "Anna Klan003") && self.store() && self.timed("saving", 3) }),
			("fill-accept-save", { self.fillAcceptSave("Anna Klan001") && self.timed("accepting and saving", 4) }),
			("accept-twice-cancel", { self.accept() && self.then(1) && self.accept() && self.then(1) && self.close() }),
			("typing-save", { self.accept() && self.then(1) && self.fill(from: "Anna Klan003", typing: true) && self.store() && self.timed("saving", 3) }),
			("save-and-hurry-to-tree", { self.saveAndHurry() }),
			("fill-accept-save-2", { self.fillAcceptSave("Anna Klan001") && self.timed("accepting and saving", 4) }),
			("accept-swipe-down", { self.acceptAndSwipeDown() }),
			("accept-wait-save", { self.accept() && self.then(8) && self.fill(from: "Anna Klan003") && self.store() && self.timed("saving", 3) }),
			("accept-cancel-2", { self.accept() && self.then(0.3) && self.close() }),
			("accept-cancel-3", { self.accept() && self.close() }),
		]
		var fine = true
		for (name, work) in rounds where fine { fine = step("s\(n)-\(name)", work) }
		if fine { fine = fromPerson("s\(n)-from-person") }
		guard fine else { return }
		tab("Tree")
		say("back in the tree: blocked for up to \(String(format: "%.1f", blocked(4))) s")
		shot("s\(n)-tree-at-the-end")
	}

	func timed(_ what: String, _ seconds: Double) -> Bool {
		say("\(what): blocked for up to \(String(format: "%.1f", blocked(seconds))) s")
		return true
	}

	/// A person's page, then the form on top of it: two sheets at once.
	func fromPerson(_ name: String) -> Bool {
		say("---- \(name)")
		guard let row = wait("Maria turns", starts: true) ?? find("Barbara turns", starts: true) else {
			say("SKIPPED \(name): nobody on Home")
			shot(name + "-skipped")
			return true
		}
		tap(row.center)
		pause(1.5)
		shot(name + "-person")
		if find("Add relationship") == nil {
			drag(CGPoint(x: 200, y: 700), CGPoint(x: 200, y: 300))
			pause(1)
		}
		guard let open = find("Add relationship") else {
			say("SKIPPED \(name): no way to the form")
			shot(name + "-skipped")
			return true
		}
		tap(open.center)
		guard wait("From") != nil else {
			say("the form did not open over the person")
			return report(name)
		}
		pause(0.8)
		let accepted = accept()
		pause(1)
		shot(name + "-form")
		if accepted { say("accepted over a person") }
		cancel()
		pause(1.2)
		shot(name + "-after")
		// Down with the person's page as well.
		drag(CGPoint(x: 200, y: 300), CGPoint(x: 200, y: screen.maxY - 20))
		pause(1.2)
		if find("Link two people") == nil {
			tap(CGPoint(x: 200, y: 70))
			pause(1.2)
		}
		if alive() {
			say("OK \(name)")
			return true
		}
		return report(name)
	}

	/// Saves and goes for the Tree tab before the form is gone.
	func saveAndHurry() -> Bool {
		guard accept(), then(1), fill(from: "Anna Klan001") else { return false }
		store()
		for _ in 0..<8 {
			tap(CGPoint(x: screen.width * 0.305, y: screen.maxY - 62))
			pause(0.05)
		}
		pause(1)
		tab("Home")
		return true
	}

	func acceptAndSwipeDown() -> Bool {
		guard accept(), then(1.2), let title = find("Add relationship") else { return false }
		drag(title.center, CGPoint(x: title.center.x, y: screen.maxY - 20))
		return true
	}

	func then(_ seconds: Double) -> Bool {
		pause(seconds)
		return true
	}

	func close() -> Bool {
		cancel()
		return true
	}

	@discardableResult
	func store() -> Bool {
		save()
		return true
	}

	// ---- a slow connection and an impatient person ----

	/// Touches that do not wait until the app is quiet, just like real fingers.
	func raw(_ p: CGPoint) -> XCUICoordinate {
		board.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0)).withOffset(CGVector(dx: p.x, dy: p.y))
	}

	/// Where "Add", "Cancel" and the title are; read before the form gets busy.
	func corners() -> (add: CGPoint, cancel: CGPoint, title: CGPoint)? {
		let list = nodes()
		guard let add = find("Add", among: list), let cancel = find("Cancel", among: list), let title = find("Add relationship", among: list) else {
			say("the form's header is not there")
			return nil
		}
		return (add.center, cancel.center, title.center)
	}

	/// One impatient ending; the save itself takes 2.5 seconds.
	func ending(_ kind: String) -> Bool {
		guard let at = corners() else { return false }
		switch kind {
		case "save":
			raw(at.add).tap()
		case "hold-list":
			raw(at.add).tap()
			raw(CGPoint(x: 200, y: 640)).press(forDuration: 5)
		case "hold-scroll":
			raw(at.add).tap()
			raw(CGPoint(x: 200, y: 720)).press(forDuration: 0.05, thenDragTo: raw(CGPoint(x: 200, y: 320)), withVelocity: 90, thenHoldForDuration: 1)
		case "hold-handle":
			raw(at.add).tap()
			raw(at.title).press(forDuration: 0.05, thenDragTo: raw(CGPoint(x: at.title.x, y: at.title.y + 90)), withVelocity: 25, thenHoldForDuration: 1.5)
		case "double-add":
			raw(at.add).doubleTap()
		case "cancel-while-saving":
			raw(at.add).tap()
			raw(at.cancel).tap()
		case "swipe-while-saving":
			raw(at.add).tap()
			raw(at.title).press(forDuration: 0.05, thenDragTo: raw(CGPoint(x: at.title.x, y: screen.maxY - 20)))
		case "double-cancel":
			raw(at.cancel).doubleTap()
		case "double-cancel-while-saving":
			raw(at.add).tap()
			raw(at.cancel).doubleTap()
		default:
			return false
		}
		pause(3.5)
		return true
	}

	func openPerson() -> Bool {
		guard let row = wait("Maria turns", starts: true) else { return false }
		tap(row.center)
		pause(1.5)
		if find("Add relationship") == nil {
			drag(CGPoint(x: 200, y: 700), CGPoint(x: 200, y: 300))
			pause(1)
		}
		guard let open = find("Add relationship") else { return false }
		tap(open.center)
		return wait("From") != nil && then(0.8)
	}

	/// Puts whatever is still open away, the way a person would.
	func putAway() {
		for _ in 0..<3 {
			let list = nodes()
			if find("Link two people", among: list) != nil && find("Cancel", among: list) == nil { return }
			if let cancel = find("Cancel", among: list) {
				tap(cancel.center)
			} else {
				drag(CGPoint(x: 200, y: 300), CGPoint(x: 200, y: screen.maxY - 20))
			}
			pause(1.2)
		}
		if find("Link two people") == nil {
			tap(CGPoint(x: 200, y: 70))
			pause(1.2)
		}
	}

	func impatient() {
		guard openApp() else { return }
		clearQuestions()
		// The tree has been looked at before, as in real life.
		tab("Tree")
		pause(4)
		tab("Home")
		pause(1)
		let kinds = ["save", "double-add", "cancel-while-saving", "double-cancel", "double-cancel-while-saving", "swipe-while-saving", "hold-list", "hold-scroll", "hold-handle"]
		for place in ["person", "home"] {
			for kind in kinds {
				let name = "\(place)-\(kind)"
				say("---- \(name)")
				let there = place == "home" ? openForm() : openPerson()
				guard there, accept(), then(4), place == "home" ? fill(from: "Anna Klan003") : rest("the person"), ending(kind) else {
					say("SKIPPED \(name)")
					shot(name + "-skipped")
					guard openApp() else { return }
					continue
				}
				shot(name + "-after")
				say("just after: blocked for up to \(String(format: "%.1f", blocked(1.5))) s")
				putAway()
				if alive() {
					say("OK \(name)")
				} else {
					_ = report(name)
					guard openApp() else { return }
				}
			}
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	// ---- quick double taps on what opens a page ----

	func doubled() {
		guard openApp() else { return }
		clearQuestions()
		tab("Tree")
		pause(4)
		tab("Home")
		pause(1)
		for round in 1...2 {
			for name in ["double-link-save", "double-link-cancel", "double-link-accept-cancel", "double-person-form-save", "double-plus-cancel"] {
				say("---- \(name)-\(round)")
				var fine = true
				if name.hasPrefix("double-link") {
					guard let link = wait("Link two people") else { fine = false; break }
					raw(link.center).doubleTap()
				} else if name.hasPrefix("double-person") {
					guard let row = wait("Maria turns", starts: true) else { fine = false; break }
					raw(row.center).doubleTap()
				} else {
					raw(CGPoint(x: screen.midX, y: screen.maxY - 70)).doubleTap()
				}
				pause(2.5)
				shot("\(name)-\(round)-open")
				say("forms on top of each other: \(nodes().filter { $0.label == "Add relationship" || $0.label == "Add person" }.count)")
				if name.hasPrefix("double-person") {
					if find("Add relationship") == nil {
						drag(CGPoint(x: 200, y: 700), CGPoint(x: 200, y: 300))
						pause(1)
					}
					if let open = find("Add relationship") {
						raw(open.center).doubleTap()
						pause(2.5)
						shot("\(name)-\(round)-form")
					}
					fine = accept() && then(3) && rest("the person") && store() && then(2.5)
				} else if name == "double-link-save" {
					fine = accept() && then(3) && fill(from: "Anna Klan003") && store() && then(2.5)
				} else if name == "double-link-accept-cancel" {
					fine = accept() && then(2) && close() && then(1.5)
				} else {
					fine = close() && then(1.5)
				}
				if !fine { say("could not finish the steps of \(name)") }
				shot("\(name)-\(round)-after")
				say("still a form there: \(find("Cancel") != nil ? "yes" : "no")")
				putAway()
				if alive() {
					say("OK \(name)-\(round)")
				} else {
					_ = report("\(name)-\(round)")
					guard openApp() else { return }
				}
			}
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	// ---- long lists of people with photos ----

	/// Taps like a finger, then keeps asking the app something until it has been quick for a while.
	func stall(_ what: String, _ seconds: Double, record: Bool = false, _ touch: () -> Void) {
		if record { FileManager.default.createFile(atPath: "\(out)/cpu-\(what.replacingOccurrences(of: " ", with: "-"))", contents: nil); pause(2.5) }
		touch()
		let end = Date().addingTimeInterval(seconds)
		var worst = 0.0, total = 0.0
		repeat {
			let t = answerTime()
			worst = max(worst, t)
			if t > 0.5 { total += t }
		} while Date() < end
		say("STALL \(what): longest \(String(format: "%.1f", worst)) s, together \(String(format: "%.1f", total)) s")
	}

	func photoLists() {
		guard openApp() else { return }
		clearQuestions()
		for n in 1...3 {
			guard let link = wait("Link two people") else { say("no Home in round \(n)"); return shot("no-home-\(n)") }
			stall("form \(n)", 9, record: true) { raw(link.center).tap() }
			shot("form-\(n)")
			guard let s = wait("Add: ", starts: true) else { say("no suggestion in round \(n)"); return shot("no-suggestion-\(n)") }
			stall("accept \(n)", 5) { raw(CGPoint(x: s.frame.midX, y: s.frame.midY)).tap() }
			guard fill(from: "Anna Klan003"), let at = corners() else { return shot("no-fill-\(n)") }
			stall("save \(n)", 9, record: true) { raw(at.add).tap() }
			shot("saved-\(n)")
			putAway()
			guard let tree = wait("Tree", starts: true, below: screen.maxY - 110) else { return shot("no-tab-\(n)") }
			stall("tree \(n)", 9, record: true) { raw(tree.center).tap() }
			shot("tree-\(n)")
			tab("Home")
			pause(1.5)
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	// ---- the round that once held the app up for 100 seconds ----

	/// A fresh start each time; every second round leaves the form while it saves first.
	func again() {
		for n in 1...12 {
			guard openApp() else { return }
			if n == 1 { clearQuestions() }
			let busyBefore = n % 2 == 0
			say("---- again-\(n)\(busyBefore ? ", after leaving a form while it saves" : "")")
			if busyBefore {
				guard openPerson() else { say("SKIPPED again-\(n): no form over the person"); shot("again-\(n)-skipped"); continue }
				if accept() { pause(4) }
				guard rest("the person"), ending("cancel-while-saving") else { say("SKIPPED again-\(n)"); shot("again-\(n)-skipped"); continue }
				putAway()
			}
			guard let dates = wait("Dates", starts: true, below: screen.maxY - 110) else { say("SKIPPED again-\(n): no tabs"); continue }
			tap(dates.center)
			pause(1)
			guard let home = wait("Home", starts: true, below: screen.maxY - 110) else { say("SKIPPED again-\(n): no Home"); continue }
			tap(home.center)
			guard let link = wait("Link two people") else { say("SKIPPED again-\(n): nothing to tap"); continue }
			stall("again \(n)", 10) { raw(link.center).tap() }
			if find("Cancel") == nil { shot("again-\(n)-no-form") }
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	// ---- the evening it really happened: a new person, then at once the suggested parent ----

	/// Where the keyboard begins, or the bottom of the screen.
	func floor() -> CGFloat {
		let keys = app.keyboards.element
		return keys.exists && keys.frame.minY > 200 && keys.frame.minY < screen.maxY ? keys.frame.minY - 50 : screen.maxY - 36
	}

	/// A tap on a list that is still sliding only stops it, so this waits until it stands still.
	func still(_ label: String, starts: Bool = false, below: CGFloat = 130) -> Node? {
		var last: Node?
		for _ in 0..<14 {
			let now = find(label, starts: starts, below: below)
			if let a = last, let b = now, abs(a.frame.minY - b.frame.minY) < 0.5 { return b }
			last = now
			pause(0.2)
		}
		return last
	}

	/// Scrolls the open form until this is comfortably on screen and stands still.
	func reach(_ label: String, starts: Bool = false, bottom: CGFloat? = nil) -> Node? {
		for _ in 0..<9 {
			let edge = min(bottom ?? .infinity, floor())
			if let n = still(label, starts: starts), n.frame.maxY < edge { return n }
			drag(CGPoint(x: screen.maxX - 72, y: 480), CGPoint(x: screen.maxX - 72, y: 330))
			pause(0.3)
		}
		return still(label, starts: starts)
	}

	/// The middle button, name, gender, date, "child of", the parent typed in, Save.
	func addChild(_ name: String, boy: Bool, born: String, of parent: String?, waits: Bool = true) -> Bool {
		func miss(_ what: String) -> Bool {
			say("adding a person: no \(what)")
			shot("no-" + what.replacingOccurrences(of: " ", with: "-"))
			return false
		}
		raw(CGPoint(x: screen.midX, y: screen.maxY - 70)).tap()
		guard wait("Full name") != nil else { return miss("form") }
		_ = app.keyboards.element.waitForExistence(timeout: 6)
		pause(0.5)
		app.typeText(name)
		guard let sex = reach(boy ? "Male" : "Female") else { return miss("gender") }
		tap(sex.center)
		pause(0.3)
		guard let date = reach("Birth date:", starts: true) else { return miss("date") }
		tap(date.center)
		guard wait("Done") != nil, let year = nodes().first(where: { $0.type == .textField && $0.label == "Year" }) else { return miss("year") }
		pause(0.4)
		tap(CGPoint(x: year.frame.maxX - 12, y: year.frame.midY))
		pause(0.9)
		app.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 5) + born)
		pause(0.4)
		guard let done = find("Done") else { return miss("Done") }
		tap(done.center)
		guard gone("Done") else { return miss("way out of the date") }
		pause(0.4)
		func store() -> Bool {
			guard let save = find("Save") else { return miss("Save") }
			raw(save.center).tap()
			return !waits || gone("Full name", seconds: 8) || miss("end of saving")
		}
		guard let parent else { return store() }
		guard let link = reach("e.g. mother of", starts: true) else { return miss("link row") }
		tap(link.center)
		pause(0.6)
		guard let chip = reach(boy ? "Son of" : "Daughter of", starts: true) else { return miss("chip") }
		tap(chip.center)
		pause(0.5)
		guard reach("To", bottom: 560) != nil, let field = nodes().filter({ $0.type == .textField && $0.label == "Search by name" && $0.frame.midY > 130 && $0.frame.maxY < screen.maxY }).last else { return miss("second person") }
		tap(field.center)
		pause(0.8)
		app.typeText(String(parent.prefix(5)))
		pause(0.6)
		guard let row = nodes().filter({ $0.label == parent && $0.type == .button && $0.frame.midY > 130 && $0.frame.midY < 540 }).last else { return miss("row of the parent") }
		tap(row.center)
		pause(0.4)
		return store()
	}

	/// "From" and "To" both typed by name, the keyboard never put away.
	func typed(_ from: String, _ relation: String, _ to: String) -> Bool {
		func pick(_ title: String, _ person: String) -> Bool {
			guard let label = reach(title, bottom: 420), let field = nodes().filter({ $0.type == .textField && $0.frame.midY > label.frame.midY }).min(by: { $0.frame.minY < $1.frame.minY }) else {
				say("no field after \(title)")
				return false
			}
			tap(field.center)
			_ = app.keyboards.element.waitForExistence(timeout: 5)
			pause(0.5)
			app.typeText(person)
			pause(0.5)
			guard let row = reach(person), row.frame.midY > field.frame.midY - 160 else { say("no row for \(person)"); return false }
			tap(row.center)
			pause(0.5)
			return true
		}
		guard pick("From", from) else { shot("typed-from"); return false }
		guard let chip = reach(relation, starts: true) else { say("no relation \(relation)"); shot("typed-relation"); return false }
		tap(chip.center)
		pause(0.5)
		guard pick("To", to) else { shot("typed-to"); return false }
		return true
	}

	/// What the person does once the suggestion is accepted.
	func leave(_ kind: String) -> Bool {
		switch kind {
		case "cancel", "double-accept":
			pause(1.5)
			cancel()
		case "cancel-at-once":
			pause(0.3)
			cancel()
		case "wait-cancel":
			pause(8)
			cancel()
		case "swipe":
			pause(1.2)
			guard let title = find("Add relationship", among: nodes().filter { $0.frame.midY < 200 }) else { return false }
			drag(title.center, CGPoint(x: title.center.x, y: screen.maxY - 20))
		case "scrim":
			pause(1.2)
			tap(CGPoint(x: 200, y: 90))
		case "second":
			pause(1)
			_ = accept()
			pause(1)
			cancel()
		case "undo":
			pause(0.6)
			cancel()
			guard let undo = wait("Undo", seconds: 4) else { say("no Undo on screen"); return true }
			tap(undo.center)
		case "grey-add":
			pause(1)
			if let add = find("Add") { for _ in 0..<3 { raw(add.center).tap() } }
			pause(0.6)
			cancel()
		case "form":
			pause(1)
			guard fill(from: "Anna Klan003", typing: true) else { return false }
			save()
		default:
			return false
		}
		return true
	}

	/// Another page may simply be open; only an app that takes no touches at all is dead.
	func really(_ name: String) -> Bool {
		pause(0.6)
		if find("Search people") != nil, let cancel = find("Cancel") {
			say("a tap fell through to the search page")
			tap(cancel.center)
			pause(1.2)
		}
		if alive() { return true }
		shot(name + "-first-look")
		putAway()
		if alive() {
			say("RECOVERED \(name): the first look failed, the second did not")
			return true
		}
		return false
	}

	func evening() {
		let kinds = ["typed", "cancel", "typed-away", "swipe", "form", "cancel-at-once", "typed", "wait-cancel", "double-accept", "scrim", "second", "typed-double", "undo", "grey-add"]
		guard openApp() else { return }
		clearQuestions()
		tab("Tree")
		pause(3)
		tab("Home")
		pause(1)
		var n = 0
		for lap in 1...2 {
			for kind in kinds {
				n += 1
				let name = "\(lap)-\(kind)"
				say("---- \(name)")
				// Home scrolled so that the next button is on screen before the person is saved.
				if let link = wait("Link two people"), link.frame.midY > screen.maxY - 110 {
					drag(CGPoint(x: 200, y: 600), CGPoint(x: 200, y: 400))
					pause(0.8)
				}
				let young = n % 2 == 0
				let someone = "Nowa Osoba\(n)"
				let byHand = kind.hasPrefix("typed")
				guard addChild(someone, boy: byHand || n % 3 == 0, born: young || byHand ? "\(2010 + n % 9)" : "\(1985 + n % 9)", of: byHand ? nil : young ? "Zofia Nowak" : "Maria Nowak") else {
					say("SKIPPED \(name)")
					guard openApp() else { return }
					continue
				}
				let saved = Date()
				guard let link = wait("Link two people") else { say("SKIPPED \(name): no Home"); continue }
				raw(link.center).tap()
				if byHand {
					guard wait("Add relationship") != nil, typed(someone, "Son of", "Tomek Wilk"), let add = find("Add") else {
						say("SKIPPED \(name)")
						guard openApp() else { return }
						continue
					}
					if kind == "typed-double" { raw(add.center).doubleTap() } else { raw(add.center).tap() }
					say("saved by hand \(String(format: "%.1f", Date().timeIntervalSince(saved))) s after the person")
					if kind == "typed-away" { XCUIDevice.shared.press(.home); pause(2); app.activate(); pause(1) }
					pause(1.4)
					shot(name + "-after")
					if really(name) { say("OK \(name)") } else { _ = report(name); guard openApp() else { return } }
					continue
				}
				guard let s = wait("Add: ", starts: true) else {
					shot(name + "-no-suggestion")
					say("SKIPPED \(name): no suggestion")
					guard openApp() else { return }
					continue
				}
				if kind == "double-accept" { raw(s.center).doubleTap() } else { raw(s.center).tap() }
				say("accepted \(String(format: "%.1f", Date().timeIntervalSince(saved))) s after the person: \(s.label)")
				let left = leave(kind)
				if !left { say("could not finish \(name) as planned"); shot(name + "-unfinished"); putAway() }
				pause(0.4)
				shot(name + "-after")
				if really(name) {
					say("OK \(name)")
				} else {
					_ = report(name)
					guard openApp() else { return }
				}
			}
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	// ---- sheets: scrolling, closing, and the two fingers that can hang one ----

	func check(_ what: String, _ ok: Bool) {
		say("\(ok ? "SHEET ok" : "SHEET WRONG"): \(what)")
		if !ok { frozen.append("sheet: \(what)"); shot("sheet-wrong") }
	}

	func path(_ a: CGPoint, _ b: CGPoint, from: Double, arrive: Double, up: Double) -> [NSNumber] {
		let all: [Double] = [Double(a.x), Double(a.y), from, up, Double(b.x), Double(b.y), arrive]
		return all.map { NSNumber(value: $0) }
	}

	func sheets() {
		guard openApp() else { return }
		clearQuestions()
		let x = screen.midX, low = screen.maxY - 130
		func title() -> CGPoint? { nodes().filter { $0.label == "Add relationship" && $0.frame.midY < screen.midY }.map(\.center).first }
		func ended(_ what: String) -> Bool {
			let start = Date()
			let there = !nodes().isEmpty
			let took = Date().timeIntervalSince(start)
			let running = app.state == .runningForeground
			check("\(what): answers after \(String(format: "%.1f", took)) s\(running ? "" : ", but the app is gone")", there && running && took < 4)
			if there && running && took < 4 { return true }
			_ = report(what)
			return openApp() && false
		}
		for lap in 1...3 {
			say("---- sheets \(lap)")
			guard openForm(), let from = still("From") else { say("SKIPPED sheets \(lap)"); continue }
			// Scrolling, there and back.
			drag(CGPoint(x: x, y: low), CGPoint(x: x, y: low - 260))
			let moved = still("From", below: 0)?.frame.minY ?? -1000
			check("the form scrolls", moved < from.frame.minY - 60)
			for _ in 0..<4 { drag(CGPoint(x: x, y: 330), CGPoint(x: x, y: 560)); if let f = still("From"), abs(f.frame.minY - from.frame.minY) < 1 { break } }
			check("and back to the top", find("Add relationship") != nil && abs((still("From")?.frame.minY ?? 0) - from.frame.minY) < 2)
			// A small pull on the handle springs back.
			if let t = title() {
				raw(t).press(forDuration: 0.05, thenDragTo: raw(CGPoint(x: t.x, y: t.y + 90)), withVelocity: 120, thenHoldForDuration: 0.6)
				pause(1)
				check("a small pull on the handle springs back", abs((title()?.y ?? 0) - t.y) < 2)
			}
			// The same with the list scrolled, then with it at its very end.
			for far in [1, 6] {
				for _ in 0..<far { drag(CGPoint(x: x, y: low), CGPoint(x: x, y: low - 300)) }
				if let t = title() {
					raw(t).press(forDuration: 0.05, thenDragTo: raw(CGPoint(x: t.x, y: t.y + 120)), withVelocity: 60, thenHoldForDuration: 0.8)
					pause(1)
					guard ended("handle pulled, list \(far == 1 ? "scrolled" : "at its end")") else { break }
					check("the sheet is back in its place", abs((title()?.y ?? 0) - t.y) < 2)
				}
			}
			// One finger holds the list beyond its end while the other pulls the handle.
			var broke = false
			for (n, speed) in [0.25, 0.5, 0.12].enumerated() {
				guard let t = title() else { broke = true; break }
				let list = path(CGPoint(x: x + 60, y: low), CGPoint(x: x + 60, y: low - 420), from: 0, arrive: speed, up: 2.4)
				let handle = path(t, CGPoint(x: t.x, y: t.y + 110), from: speed + 0.12, arrive: speed + 1.2, up: 2.2)
				if let wrong = FTTouch([list, handle]) { say("two fingers: \(wrong)") }
				pause(0.8)
				guard ended("two fingers \(n + 1)") else { broke = true; break }
				check("the sheet is back in its place", abs((title()?.y ?? 0) - t.y) < 2)
				// Let go of the list first, pull the handle while it bounces.
				let flick = path(CGPoint(x: x + 60, y: low), CGPoint(x: x + 60, y: low - 420), from: 0, arrive: speed, up: speed + 0.02)
				let pull = path(t, CGPoint(x: t.x, y: t.y + 110), from: speed + 0.05, arrive: speed + 0.7, up: 1.8)
				if let wrong = FTTouch([flick, pull]) { say("flick and pull: \(wrong)") }
				pause(0.8)
				guard ended("flick and pull \(n + 1)") else { broke = true; break }
			}
			if broke { continue }
			// The keyboard, a drag that puts it away, and the list pulled down until the form closes.
			for _ in 0..<7 { drag(CGPoint(x: x, y: 330), CGPoint(x: x, y: 560)); if let f = still("From"), abs(f.frame.minY - from.frame.minY) < 1 { break } }
			if let label = still("From"), let field = nodes().filter({ $0.type == .textField && $0.frame.midY > label.frame.midY }).min(by: { $0.frame.minY < $1.frame.minY }) {
				tap(field.center)
				_ = app.keyboards.element.waitForExistence(timeout: 5)
				pause(0.6)
				app.typeText("Nowak")
				pause(0.4)
				raw(CGPoint(x: x, y: 420)).press(forDuration: 0.05, thenDragTo: raw(CGPoint(x: x, y: screen.maxY - 40)), withVelocity: 900, thenHoldForDuration: 0.1)
				pause(1)
				guard ended("keyboard dragged away") else { continue }
			}
			if find("Add relationship") != nil {
				for _ in 0..<4 where find("Add relationship") != nil { drag(CGPoint(x: x, y: 330), CGPoint(x: x, y: screen.maxY - 30)); pause(1) }
				check("pulling the list down closes the form", gone("Add relationship", seconds: 3))
			}
			putAway()
			check("everything still works", alive())
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	// ---- random quick taps: pages closed and tabs changed at the same moment ----

	/// Two or more fingers' worth of taps at exact moments (seconds from now).
	func quick(_ touches: [(CGPoint, Double)]) {
		let list = touches.map { [NSNumber(value: Double($0.0.x)), NSNumber(value: Double($0.0.y)), NSNumber(value: $0.1), NSNumber(value: $0.1 + 0.045)] }
		if let wrong = FTTouch(list) {
			say("exact taps: \(wrong)")
			for (p, _) in touches { raw(p).tap() }
		}
	}

	func swipe(_ a: CGPoint, _ b: CGPoint, _ seconds: Double, then p: CGPoint, after gap: Double) {
		let list = [
			[NSNumber(value: Double(a.x)), NSNumber(value: Double(a.y)), NSNumber(value: 0.0), NSNumber(value: seconds), NSNumber(value: Double(b.x)), NSNumber(value: Double(b.y))],
			[NSNumber(value: Double(p.x)), NSNumber(value: Double(p.y)), NSNumber(value: seconds + gap), NSNumber(value: seconds + gap + 0.045)],
		]
		if let wrong = FTTouch(list) { say("exact swipe: \(wrong)") }
	}

	func spot(_ i: Int) -> CGPoint {
		let unit = (screen.width - 16) / 5
		return CGPoint(x: 8 + unit * (CGFloat(i) + 0.5), y: screen.maxY - 62)
	}

	func wild() {
		var state = UInt64((try? String(contentsOfFile: "\(out)/only-wild", encoding: .utf8))?.trimmingCharacters(in: .whitespacesAndNewlines) ?? "") ?? 7
		func dice(_ n: Int) -> Int {
			state = state &* 6364136223846793005 &+ 1442695040888963407
			return Int((state >> 33) % UInt64(n))
		}
		/// Mostly during the closing animation, sometimes after it.
		func gap() -> Double { [0.02, 0.05, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.7][dice(15)] }
		func anyTab() -> CGPoint { spot([0, 1, 3, 4][dice(4)]) }
		guard openApp() else { return }
		clearQuestions()
		tab("Tree")
		pause(3)
		tab("Home")
		pause(1)
		let kinds = ["search-cancel", "search-early", "form-cancel", "form-again", "accept-cancel", "accept-early", "focus", "path-back", "path-swipe", "gifts-swipe", "gifts-back", "plus-cancel", "plus-early", "trees", "tabs", "save-tab"]
		let end = Date().addingTimeInterval(20 * 60)
		var n = 0
		while Date() < end {
			n += 1
			let kind = kinds[dice(kinds.count)]
			let (a, b) = (gap(), gap())
			let name = "\(n)-\(kind)"
			say("---- \(name) \(a) \(b)")
			// Home, scrolled to its top.
			if find("Link two people") == nil { tab("Home"); pause(0.8) }
			let home = nodes()
			var ready = true
			switch kind {
			case "search-cancel", "search-early":
				guard let field = find("Who are you looking for?", among: home) else { ready = false; break }
				let cancelAt = CGPoint(x: screen.maxX - 47, y: 99)
				if kind == "search-early" {
					quick([(field.center, 0), (cancelAt, a + 0.1), (anyTab(), a + 0.1 + b)])
				} else {
					raw(field.center).tap()
					guard let cancel = wait("Cancel", seconds: 4) else { ready = false; break }
					pause(Double(dice(3)) * 0.4)
					quick([(cancel.center, 0), (anyTab(), a)])
				}
			case "form-cancel", "form-again", "accept-cancel", "accept-early", "save-tab":
				guard let link = find("Link two people", among: home), openForm(), let at = corners() else { ready = false; break }
				if kind == "form-again" {
					quick([(at.cancel, 0), (link.center, a), (at.cancel, a + 0.15 + b)])
				} else if kind == "save-tab" {
					guard fill(from: "Anna Klan003") else { ready = false; break }
					quick([(at.add, 0), (anyTab(), 0.2 + a)])
				} else if kind == "form-cancel" {
					quick([(at.cancel, 0), (anyTab(), a)])
				} else {
					guard let s = find("Add: ", starts: true) else { ready = false; break }
					quick(kind == "accept-early" ? [(s.center, 0), (at.cancel, a), (anyTab(), a + b)] : [(s.center, 0), (at.cancel, 0.9 + a), (anyTab(), 0.9 + a + b)])
				}
			case "focus", "path-back", "path-swipe":
				guard let row = find("Maria turns", starts: true, among: home) else { ready = false; break }
				raw(row.center).tap()
				guard let focus = wait("Focus on tree", seconds: 4), let how = find("How are we related?") else { ready = false; break }
				pause(0.4)
				if kind == "focus" { quick([(focus.center, 0), (anyTab(), a)]); break }
				raw(how.center).tap()
				guard let back = wait("Back", seconds: 4) else { ready = false; break }
				pause(0.6)
				if kind == "path-back" {
					quick([(back.center, 0), (CGPoint(x: 40, y: 90), a), (anyTab(), a + b)])
				} else {
					swipe(CGPoint(x: 200, y: back.frame.minY + 4), CGPoint(x: 200, y: screen.maxY - 30), 0.22, then: CGPoint(x: 40, y: 90), after: a)
				}
			case "gifts-swipe", "gifts-back":
				guard let all = find("See all", among: home) else { ready = false; break }
				raw(all.center).tap()
				guard let back = wait("Back", seconds: 4) else { ready = false; break }
				pause(0.6)
				if kind == "gifts-back" { quick([(back.center, 0), (anyTab(), a)]) } else { swipe(CGPoint(x: 1, y: 420), CGPoint(x: 330, y: 425), 0.2, then: anyTab(), after: a) }
			case "plus-cancel":
				raw(spot(2)).tap()
				guard let cancel = wait("Cancel", seconds: 4) else { ready = false; break }
				pause(Double(dice(3)) * 0.4)
				quick([(cancel.center, 0), (anyTab(), a)])
			case "plus-early":
				quick([(spot(2), 0), (CGPoint(x: 45, y: 160), a + 0.1), (anyTab(), a + 0.1 + b)])
			case "trees":
				quick([(CGPoint(x: 90, y: 90), 0), (CGPoint(x: 40, y: 90), a + 0.35), (anyTab(), a + 0.35 + b)])
			default:
				quick((0..<7).map { (anyTab(), Double($0) * (0.05 + a / 4)) })
			}
			pause(1.1)
			if !ready { say("could not finish \(name) as planned") }
			if find("Cancel") != nil || find("Link two people") == nil { putAway() }
			if really(name) { say("OK \(name)"); continue }
			_ = report(name)
			guard openApp() else { return }
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	/// Every save is stored, but its first answer never arrives. The app has to say so by itself.
	func lost() {
		func recovers(_ what: String, _ done: () -> Bool) -> Bool {
			let start = Date()
			guard let again = wait("Try again", seconds: 40) else {
				say("LOST \(what): the app waits forever")
				shot("waits-forever")
				return false
			}
			say("\(what): \"Try again\" after \(String(format: "%.1f", Date().timeIntervalSince(start))) s")
			shot("try-again")
			tap(again.center)
			return done()
		}
		guard openApp() else { return }
		for n in 1...4 {
			say("---- link \(n)")
			guard openForm(), accept() else { frozen.append("link \(n) could not be tried"); continue }
			let ok = recovers("link \(n)") { wait("Relationship added", seconds: 8) != nil }
			shot("link-\(n)")
			cancel()
			if ok && alive() { say("OK link \(n)") } else { _ = report("link-\(n)"); guard openApp() else { return } }
		}
		say("---- person")
		_ = addChild("Nela Nowak", boy: false, born: "2020", of: nil, waits: false)
		if recovers("person", { gone("Full name", seconds: 8) }) && alive() { say("OK person") } else { _ = report("person") }
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}

	// ---- the app drives itself; the finger only checks that touches still arrive ----

	struct Pulse: Decodable {
		let at: Double
		let cycle: Int, saves: Int, lost: Int, missed: Int, touches: Int, hold: Int
		let step: String
	}

	func pulse() -> Pulse? {
		guard let data = FileManager.default.contents(atPath: "\(out)/pulse") else { return nil }
		return try? JSONDecoder().decode(Pulse.self, from: data)
	}

	func put(_ text: String, in file: String) {
		try? text.write(toFile: "\(out)/\(file)", atomically: true, encoding: .utf8)
	}

	func stress(_ mode: String, _ minutes: Double) {
		let end = Date().addingTimeInterval(minutes * 60)
		var rounds = 0, saves = 0, lost = 0, missed = 0, taps = 0, starts = 0, deaf = 0, dead = 0
		while Date() < end {
			put("idle", in: "mode")
			guard openApp() else {
				say("SKIPPED \(mode): no Home")
				break
			}
			starts += 1
			put(mode, in: "mode")
			pause(1)
			var touches = -1, heard = Date(), picture = Date().addingTimeInterval(7), last: Pulse?
			while Date() < end {
				put(String(Int(Date().timeIntervalSince1970 * 1000)), in: "tap")
				quick([(CGPoint(x: screen.width * CGFloat.random(in: 0.35...0.65), y: 112), 0)])
				taps += 1
				pause(Double.random(in: 0.05...0.3))
				guard let p = pulse() else { continue }
				last = p
				if p.touches != touches {
					touches = p.touches
					heard = Date()
				}
				if Date() > picture {
					shot("\(mode)-\(p.cycle)")
					picture = Date().addingTimeInterval(75)
				}
				let silent = Date().timeIntervalSince1970 - p.at / 1000, unheard = Date().timeIntervalSince(heard)
				guard silent > 8 || unheard > 9 else { continue }
				if silent > 8 { dead += 1 } else { deaf += 1 }
				let name = "\(mode)-\(starts)"
				say("\(silent > 8 ? "SILENT" : "DEAF") \(name): round \(p.cycle), step \(p.step), \(p.saves) saves, no touch for \(Int(unheard)) s, JavaScript heard \(String(format: "%.1f", silent)) s ago, app state \(app.state.rawValue)")
				frozen.append(name)
				shot(name + "-FROZEN")
				if deaf + dead <= 2 { look(name, at: CGPoint(x: screen.midX, y: 112)) }
				break
			}
			rounds += last?.cycle ?? 0
			saves += last?.saves ?? 0
			lost += last?.lost ?? 0
			missed += last?.missed ?? 0
		}
		put("idle", in: "mode")
		say("STRESS \(mode): \(rounds) rounds, \(saves) saves, \(lost) without an answer, \(missed) forms that did not open, \(taps) taps, \(starts) starts; took no touches \(deaf) times, JavaScript silent \(dead) times")
	}

	func run() {
		if FileManager.default.fileExists(atPath: "\(out)/only-stress") {
			let minutes = Double((try? String(contentsOfFile: "\(out)/only-stress", encoding: .utf8))?.trimmingCharacters(in: .whitespacesAndNewlines) ?? "") ?? 4
			stress("forms", minutes)
			stress("pages", minutes)
			return say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
		}
		if FileManager.default.fileExists(atPath: "\(out)/only-lost") { return lost() }
		if FileManager.default.fileExists(atPath: "\(out)/only-sheets") { return sheets() }
		if FileManager.default.fileExists(atPath: "\(out)/only-wild") { return wild() }
		if FileManager.default.fileExists(atPath: "\(out)/only-real") { return evening() }
		if FileManager.default.fileExists(atPath: "\(out)/only-tree") { return treeOnly() }
		if FileManager.default.fileExists(atPath: "\(out)/only-double") { return doubled() }
		if FileManager.default.fileExists(atPath: "\(out)/only-photos") { return photoLists() }
		if FileManager.default.fileExists(atPath: "\(out)/only-again") { return again() }
		if FileManager.default.fileExists(atPath: "\(out)/only-hold") { return impatient() }
		for n in 1...2 { session(n) }
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}
}
