import XCTest

// Opens the demo app in every language, screen by screen, and saves what it shows to /tmp/shots/<device>/<language>/.
final class Shots: XCTestCase {
	let app = XCUIApplication(bundleIdentifier: "pl.cyberman.familytree")
	let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
	let env = ProcessInfo.processInfo.environment
	let locales = ["en": "en_GB", "pl": "pl_PL", "de": "de_DE", "fr": "fr_FR", "es": "es_ES", "pt": "pt_BR", "hi": "hi_IN", "af": "af_ZA"]
	var pad: Bool { env["DEVICE"] == "ipad" }

	func pause(_ s: Double) { Thread.sleep(forTimeInterval: s) }

	/// Picks the family the demo server hands out next; answers with the ids of its people.
	func family(_ lang: String, gaps: Bool = false) -> (tree: String, people: [String: String]) {
		let data = try! Data(contentsOf: URL(string: "http://localhost:3218/family/\(lang)\(gaps ? "?gaps=1" : "")")!)
		let json = try! JSONSerialization.jsonObject(with: data) as! [String: Any]
		return (json["tree"] as! String, json["people"] as! [String: String])
	}

	func start(_ lang: String) {
		app.terminate()
		app.launchArguments = ["-AppleLanguages", "(\(lang == "pt" ? "pt-BR" : lang))", "-AppleLocale", locales[lang]!]
		for _ in 1...3 {
			app.launch()
			if app.state == .runningForeground { break }
			pause(4)
		}
		pause(4)
		for label in ["Allow", "Not Now"] where board.buttons[label].exists { board.buttons[label].tap(); pause(1) }
	}

	func go(_ path: String, _ seconds: Double = 2.2) {
		app.open(URL(string: "familytree://\(path)")!)
		pause(seconds)
	}

	func shot(_ lang: String, _ name: String) {
		let dir = "/tmp/shots/\(env["DEVICE"] ?? "iphone")/\(lang)"
		try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
		let image = XCUIScreen.main.screenshot().image
		let format = UIGraphicsImageRendererFormat()
		format.scale = image.scale
		format.opaque = true
		// Drawn once more, so that a landscape picture is stored upright.
		let upright = UIGraphicsImageRenderer(size: image.size, format: format).image { _ in image.draw(at: .zero) }
		try! upright.pngData()!.write(to: URL(fileURLWithPath: "\(dir)/\(name).png"))
	}

	func drag(_ from: CGPoint, by d: CGVector) {
		let a = app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: from.x, dy: from.y))
		a.press(forDuration: 0.05, thenDragTo: a.withOffset(d), withVelocity: .slow, thenHoldForDuration: 0.4)
	}

	func signIn() {
		_ = family("en")
		start("en")
		let have = app.buttons["I already have an account"]
		guard have.waitForExistence(timeout: 20) else { return }
		have.tap()
		pause(1.5)
		app.textFields.firstMatch.tap()
		app.typeText("demo")
		app.secureTextFields.firstMatch.tap()
		app.typeText("demo-demo\n")
		for _ in 0..<12 {
			pause(1)
			for label in ["Not Now", "Allow"] where board.buttons[label].exists { board.buttons[label].tap() }
			if app.buttons["Not Now"].exists { app.buttons["Not Now"].tap() }
		}
	}

	@MainActor
	func testShots() throws {
		XCUIDevice.shared.appearance = .light
		XCUIDevice.shared.orientation = pad ? .landscapeLeft : .portrait
		signIn()
		let size = app.frame.size
		let day = DateFormatter()
		day.locale = Locale(identifier: "en_US_POSIX")
		day.dateFormat = "yyyy-MM-dd"
		let birthday = day.string(from: Date().addingTimeInterval(3 * 86400))
		for lang in (env["LANGS"] ?? "en pl de fr es pt hi af").split(separator: " ").map(String.init) {
			_ = family(lang, gaps: true)
			start(lang)
			go("add-relationship")
			shot(lang, "link")
			let (tree, people) = family(lang)
			start(lang)
			shot(lang, "home")
			go("celebrate/\(people["b2"]!)?occasion=birthday&date=\(birthday)")
			shot(lang, "tone")
			go("dates")
			shot(lang, "dates")
			go("person/\(people["c5"]!)/path")
			shot(lang, "path")
			go("tree/\(tree)", 3)
			if pad { shot(lang, "all") }
			go("tree?focus=\(people["c1"]!)", 3)
			// The person's sheet covers the lower half; its round close button is the only small square one there.
			if let close = app.buttons.allElementsBoundByIndex.first(where: { $0.frame.minX > size.width * 0.8 && $0.frame.minY > size.height * 0.4 && abs($0.frame.width - $0.frame.height) < 2 && $0.frame.width < 60 }) {
				close.tap()
				pause(1.2)
			}
			if !pad { drag(CGPoint(x: size.width * 0.6, y: size.height * 0.66), by: CGVector(dx: -78, dy: 60)); pause(0.8) }
			shot(lang, "tree")
			XCUIDevice.shared.appearance = .dark
			pause(1.6)
			shot(lang, "dark")
			XCUIDevice.shared.appearance = .light
			pause(0.6)
			print("SHOTS| \(lang) done")
		}
	}
}
