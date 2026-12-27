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
		app.launch()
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
				pause(0.8)
				app.typeText("demo@example.test")
				tap(pass.center)
				pause(0.8)
				app.typeText("demo-password\n")
				pause(2)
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
		guard let label = wait("From"), let row = find(person, below: label.frame.maxY + 20) else {
			say("\(person) is not on the list")
			shot("no-from")
			return false
		}
		tap(row.center)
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

	func run() {
		for n in 1...2 {
			round("save-only-\(n)") {
				guard self.fill(from: "Anna Klan001") else { return false }
				self.save()
				return true
			}
			round("suggestion-cancel-\(n)") {
				guard self.accept() else { return false }
				self.pause(1.2)
				self.shot("accepted")
				self.cancel()
				return true
			}
			round("suggestion-wait-cancel-\(n)") {
				guard self.accept() else { return false }
				self.pause(8)
				self.cancel()
				return true
			}
			round("three-suggestions-cancel-\(n)") {
				for _ in 0..<3 {
					guard self.accept() else { return false }
					self.pause(1.2)
				}
				self.cancel()
				return true
			}
			round("suggestion-fill-save-\(n)") {
				guard self.accept() else { return false }
				self.pause(1)
				guard self.fill(from: "Anna Klan001") else { return false }
				self.shot("filled")
				self.save()
				return true
			}
			round("fill-suggestion-save-\(n)") {
				guard self.fill(from: "Anna Klan001") else { return false }
				self.drag(CGPoint(x: 200, y: 360), CGPoint(x: 200, y: 620))
				self.pause(0.8)
				guard let add = self.find("Add"), self.accept() else { return false }
				self.pause(0.7)
				self.tap(add.center)
				return true
			}
			round("suggestion-fill-typing-save-\(n)") {
				guard self.accept() else { return false }
				self.pause(1)
				guard self.fill(from: "Anna Klan001", typing: true) else { return false }
				self.shot("typed")
				self.save()
				return true
			}
			round("suggestion-swipe-down-\(n)") {
				guard self.accept() else { return false }
				self.pause(1.2)
				guard let title = self.find("Add relationship") else { return false }
				self.drag(title.center, CGPoint(x: title.center.x, y: self.screen.maxY - 20))
				return true
			}
		}
		say("frozen: \(frozen.isEmpty ? "never" : frozen.joined(separator: ", "))")
	}
}
