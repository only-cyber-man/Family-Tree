import XCTest

// Opens the demo app in every language, screen by screen, and saves what it shows to /tmp/shots/<device>/<language>/.
final class Shots: XCTestCase {
	let app = XCUIApplication(bundleIdentifier: "pl.cyberman.familytree")
	let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
	let env = ProcessInfo.processInfo.environment
	let locales = ["en": "en_GB", "pl": "pl_PL", "de": "de_DE", "fr": "fr_FR", "es": "es_ES", "pt": "pt_BR", "hi": "hi_IN", "af": "af_ZA"]
	var pad: Bool { env["DEVICE"] == "ipad" }

	func pause(_ s: Double) { Thread.sleep(forTimeInterval: s) }

	struct Family: Decodable { let tree: String; let people: [String: String]; let names: [String: String] }

	/// Picks the family the demo server hands out next.
	func family(_ lang: String, gaps: Bool = false) -> Family {
		try! JSONDecoder().decode(Family.self, from: Data(contentsOf: URL(string: "http://localhost:3218/family/\(lang)\(gaps ? "?gaps=1" : "")")!))
	}

	/// Until the screen stands still: three equal pictures in a row.
	func settle(_ limit: Double = 25) {
		let end = Date().addingTimeInterval(limit)
		var last = XCUIScreen.main.screenshot().pngRepresentation
		var same = 0
		while same < 2 && Date() < end {
			pause(0.6)
			let next = XCUIScreen.main.screenshot().pngRepresentation
			same = next == last ? same + 1 : 0
			last = next
		}
		if same < 2 { print("SHOTS| still moving after \(limit) s") }
	}

	/// Until the app shows this text.
	func see(_ text: String, _ limit: Double = 60) {
		let found = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
		if !found.waitForExistence(timeout: limit) { print("SHOTS| did not see \(text)") }
	}

	/// 0 is black, 1 is white.
	func brightness() -> Double {
		let image = XCUIScreen.main.screenshot().image
		let format = UIGraphicsImageRendererFormat()
		format.scale = 1
		let dot = UIGraphicsImageRenderer(size: CGSize(width: 1, height: 1), format: format).image { _ in image.draw(in: CGRect(x: 0, y: 0, width: 1, height: 1)) }
		guard let data = dot.cgImage?.dataProvider?.data, let p = CFDataGetBytePtr(data) else { return 1 }
		return Double(Int(p[0]) + Int(p[1]) + Int(p[2])) / 765
	}

	/// run.sh watches the file and asks the simulator too; the test's own way is ignored on some machines.
	func dark(_ on: Bool) {
		XCUIDevice.shared.appearance = on ? .dark : .light
		try? (on ? "dark" : "light").write(toFile: "/tmp/shots-look", atomically: true, encoding: .utf8)
		let end = Date().addingTimeInterval(20)
		while (brightness() < 0.45) != on && Date() < end { pause(0.5) }
		settle()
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

	func go(_ path: String) {
		let before = XCUIScreen.main.screenshot().pngRepresentation
		app.open(URL(string: "familytree://\(path)")!)
		let end = Date().addingTimeInterval(20)
		while XCUIScreen.main.screenshot().pngRepresentation == before && Date() < end { pause(0.4) }
		settle()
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
		dark(false)
		XCUIDevice.shared.orientation = pad ? .landscapeLeft : .portrait
		signIn()
		let size = app.frame.size
		let day = DateFormatter()
		day.locale = Locale(identifier: "en_US_POSIX")
		day.dateFormat = "yyyy-MM-dd"
		let birthday = day.string(from: Date().addingTimeInterval(3 * 86400))
		for lang in (env["LANGS"] ?? "en pl de fr es pt hi af").split(separator: " ").map(String.init) {
			let gaps = family(lang, gaps: true)
			start(lang)
			see(gaps.names["b2"]!)
			settle()
			go("add-relationship")
			shot(lang, "link")
			let it = family(lang)
			start(lang)
			see(it.names["b2"]!)
			settle()
			shot(lang, "home")
			go("celebrate/\(it.people["b2"]!)?occasion=birthday&date=\(birthday)")
			shot(lang, "tone")
			go("dates")
			shot(lang, "dates")
			go("person/\(it.people["c5"]!)/path")
			see(it.names["b3"]!)
			settle()
			shot(lang, "path")
			go("tree/\(it.tree)")
			if pad { shot(lang, "all") }
			go("tree?focus=\(it.people["c1"]!)")
			// The person's sheet covers the lower half; its round close button is the only small square one there.
			if let close = app.buttons.allElementsBoundByIndex.first(where: { $0.frame.minX > size.width * 0.8 && $0.frame.minY > size.height * 0.4 && abs($0.frame.width - $0.frame.height) < 2 && $0.frame.width < 60 }) {
				close.tap()
				settle()
			}
			if !pad { drag(CGPoint(x: size.width * 0.6, y: size.height * 0.66), by: CGVector(dx: 0, dy: 50)); settle() }
			shot(lang, "tree")
			dark(true)
			shot(lang, "dark")
			dark(false)
			print("SHOTS| \(lang) done")
		}
	}
}
