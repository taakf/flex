import XCTest

/* The way a new user meets Flex: open it in Safari, add it to the home screen, open it there, do a session.
   Once more without internet, and once with the version before on the phone. */
final class FlexOnIPhone: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
  var n = 0
  var part = "a"
  /** the version of this branch; on the day a version is published the real address */
  let address: String = { let a = ProcessInfo.processInfo.environment["ADDRESS"] ?? ""; return a.isEmpty ? "http://localhost:4173/flex/" : a }()

  func shot(_ name: String) {
    n += 1
    let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    a.name = String(format: "%@%02d-%@", part, n, name); a.lifetime = .keepAlways; add(a)
  }
  func tree(_ app: XCUIApplication, _ name: String) {
    let a = XCTAttachment(string: app.debugDescription)
    a.name = String(format: "%@%02d-%@-tree", part, n, name); a.lifetime = .keepAlways; add(a)
  }
  /** tap the first of these that is there */
  @discardableResult func tap(_ list: [XCUIElement], _ what: String, wait: TimeInterval = 6) -> Bool {
    let end = Date().addingTimeInterval(wait)
    repeat {
      for e in list where e.exists && e.isHittable && e.isEnabled { e.tap(); return true }
      usleep(300_000)
    } while Date() < end
    print("NOT FOUND: \(what)"); return false
  }
  /** The last one of this name that can be tapped: while a page lies on top the one below still has its buttons, and some of them are named the same. */
  @discardableResult func press(_ app: XCUIElementTypeQueryProvider, _ names: [String], wait: TimeInterval = 10) -> Bool {
    let end = Date().addingTimeInterval(wait)
    repeat {
      for n in names {
        let all = app.buttons.matching(NSPredicate(format: "label == %@", n)).allElementsBoundByIndex
        for e in all.reversed() where e.exists && e.isHittable && e.isEnabled { e.tap(); return true }
      }
      usleep(300_000)
    } while Date() < end
    print("NOT FOUND: \(names)"); return false
  }
  /** one of several to choose from: the phone does not call these buttons */
  @discardableResult func choose(_ app: XCUIElement, _ name: String) -> Bool {
    let e = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", name)).firstMatch
    for _ in 0..<6 where !(e.exists && e.isHittable) { app.swipeUp(); sleep(1) }
    return tap([e], name, wait: 6)
  }
  func open(_ address: String) {
    XCUIDevice.shared.system.open(URL(string: address)!)
    XCTAssert(safari.wait(for: .runningForeground, timeout: 60))
    sleep(3)
    tap([safari.buttons["Continue"], safari.buttons["Not Now"]], "welcome", wait: 2)
  }

  /** a new Safari shows a tip over its menu button; until it is gone every tap only closes the tip */
  func closeTip(wait: Int = 12) {
    let tip = safari.otherElements["TipView"]
    for _ in 0..<wait where !tip.exists { sleep(1) }
    for i in 0..<4 where tip.exists {
      let cross = tip.buttons["Close"]
      if i % 2 == 0 && cross.exists { cross.tap() } else { safari.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap() }
      sleep(2)
    }
  }

  /** Safari: three dots, Share, View More, Add to Home Screen, Add. The simulator is slow, so every step waits for the next one. */
  func addToHomeScreen() {
    closeTip()
    let share = [safari.buttons["Share"], safari.buttons["ShareButton"]]
    for _ in 0..<5 where !share.contains(where: { $0.exists && $0.isHittable }) {
      closeTip(wait: 1)   // it can also come late
      tap([safari.buttons["MoreMenuButton"], safari.buttons["More"]], "three dots"); _ = share[0].waitForExistence(timeout: 15)
    }
    sleep(1); shot("menu"); tap(share, "share", wait: 10)
    let sheet = safari.collectionViews["activityCollectionView"]
    _ = sheet.waitForExistence(timeout: 30); sleep(4); shot("share"); tree(safari, "share")
    let add = [safari.cells.containing(.staticText, identifier: nil).matching(NSPredicate(format: "label == 'Add to Home Screen'")).firstMatch,
               sheet.staticTexts["Add to Home Screen"], safari.buttons["Add to Home Screen"], safari.cells["Add to Home Screen"]]
    if !tap(add, "add to home screen", wait: 2) {
      // the last button in the row of actions
      let more = sheet.cells.matching(identifier: "actionGroupCell")
      tap([sheet.staticTexts["View More"], more.element(boundBy: max(more.count - 1, 0))], "view more", wait: 10); sleep(4)
      for _ in 0..<5 where !add.contains(where: { $0.exists && $0.isHittable }) { sheet.swipeUp(); sleep(2) }
      shot("view-more"); tree(safari, "view-more")
      tap(add, "add to home screen, second try", wait: 10)
    }
    sleep(6); shot("add"); tree(safari, "add"); sleep(8); shot("add-later")
    // the dialog can stay empty for a while (Add is grey then), and a tip about the keyboard may lie over it
    let last = [safari.navigationBars.buttons["Add"], safari.buttons["Add"]]
    tap(last, "add", wait: 45); sleep(4)
    if safari.state == .runningForeground, last.contains(where: { $0.exists }) { tap([safari.buttons["Continue"]], "keyboard tip", wait: 2); tap(last, "add, second try", wait: 20) }
    sleep(6); shot("home")
  }

  /** Opens the newest Flex icon. The simulator can need more than ten seconds for it, and a tap can get lost while the home screen moves.
      The states tell a lost tap (1, never running) from an app that closes itself (4, then 1). */
  @discardableResult func openIcon(_ what: String) -> Bool {
    let icons = home.icons.matching(identifier: "Flex")
    for i in 1...4 {
      let icon = icons.element(boundBy: max(icons.count - 1, 0))
      for _ in 0..<3 where !(icon.exists && icon.isHittable) { home.swipeLeft(); sleep(2) }   // it may be on the next page
      tap([icon], what, wait: 20)
      var seen: [UInt] = []
      func look() { let s = web.state.rawValue; if seen.last != s { seen.append(s) } }
      for _ in 0..<60 where web.state != .runningForeground { look(); usleep(500_000) }
      for _ in 0..<12 { look(); usleep(500_000) }   // and it stays open
      print("ICON \(what), tap \(i): states \(seen)")
      if web.state == .runningForeground { return true }
      shot("not-open-\(i)")
    }
    return false
  }

  /** a button whose words begin like this: "Start 21 min" */
  func begins(_ app: XCUIApplication, _ words: String) -> XCUIElement { app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", words)).firstMatch }

  /** From the first page into the session. The very first time there is a page about the light, and its answer starts the session. */
  func begin(_ app: XCUIApplication, voice: Bool) {
    tap([begins(app, "Start")], "start", wait: 20); sleep(2); shot("first-time")
    tap([app.buttons[voice ? "Start with voice" : "Start with sounds only"]], "the answer", wait: 10); sleep(2)
  }

  /** In a session she herself is a button that stops the clock. */
  func runs(_ app: XCUIApplication, wait: TimeInterval = 20) -> Bool {
    let end = Date().addingTimeInterval(wait)
    repeat { if app.buttons.matching(identifier: "Pause").firstMatch.exists { return true }; usleep(400_000) } while Date() < end
    return false
  }

  /** the number of the clock */
  func number(_ app: XCUIApplication) -> String {
    // "1 of 8" stands above it: the clock is the largest one
    let all = app.staticTexts.matching(NSPredicate(format: "label MATCHES '[0-9]+(:[0-9]+)?'")).allElementsBoundByIndex.filter { $0.exists }
    return all.max { $0.frame.height < $1.frame.height }?.label ?? "none"
  }

  /** The app in Safari itself: the first day, one hold, a pause, the phone on its side, coming back to it, every exercise, the end, and every page. */
  func testA_inSafari() throws {
    continueAfterFailure = true
    open("http://localhost:4173/flex/")
    sleep(5); closeTip(); shot("safari")
    for _ in 0..<4 where !begins(safari, "Start").exists {
      tap([safari.buttons["Use it here instead"]], "use it here", wait: 15); sleep(3); closeTip(wait: 1)
    }
    shot("today"); tree(safari, "today")
    begin(safari, voice: false); XCTAssert(runs(safari), "the session has begun"); shot("ready"); tree(safari, "ready")
    usleep(700_000); shot("ready-moves"); usleep(900_000); shot("ready-moves-on")
    let page = safari.webViews
    // the clock runs by itself, from the first moment on
    let a = number(safari); sleep(4); let b = number(safari); print("ICON clock \(a) then \(b)"); XCTAssert(a != b, "the clock runs")
    press(page, ["Start now"], wait: 8); sleep(9)
    // on a slow Mac the tap can come when the button has long been "Pause"
    if begins(safari, "Go on").exists { print("ICON the tap on start came late"); tap([begins(safari, "Go on")], "go on", wait: 8); sleep(12) }
    shot("hold"); tree(safari, "hold")
    XCTAssert(tap([page.buttons.matching(identifier: "Pause").firstMatch], "pause", wait: 8), "a tap on her stops the clock"); sleep(2); shot("paused"); tree(safari, "paused")
    XCTAssert(page.buttons["It hurts"].exists, "everything else is there in the pause")
    press(page, ["It hurts"], wait: 8); sleep(2); shot("hurts"); tree(safari, "hurts"); press(page, ["Back"], wait: 8); sleep(2); shot("hurts-back")
    tap([begins(safari, "Go on")], "go on", wait: 8); sleep(3); shot("goes-on")
    XCUIDevice.shared.orientation = .landscapeLeft; sleep(4); shot("sideways"); sleep(6); shot("sideways-later"); XCUIDevice.shared.orientation = .portrait; sleep(3)
    XCUIDevice.shared.press(.home); sleep(3); safari.activate(); sleep(3); shot("came-back"); tree(safari, "came-back")
    XCTAssert(begins(safari, "Go on").waitForExistence(timeout: 40), "it waits when you come back")
    // one exercise to its end by itself
    tap([begins(safari, "Go on")], "go on", wait: 8); sleep(70); shot("after-the-first")
    // a look at the next exercises: does every picture appear, and does she move?
    var seen = 0
    let over = safari.staticTexts.matching(NSPredicate(format: "label == 'Practice saved.' OR label == 'Practice complete.' OR label == 'How low did you get?'")).firstMatch   // most of it is skipped here, and the page says so
    for i in 1...30 {
      if over.exists { break }
      if i < 12 { shot("next-\(i)"); usleep(1_300_000); shot("next-\(i)-later") }
      if press(page, ["Next"], wait: 6) { seen += 1 }
      sleep(2)
    }
    sleep(3); shot("done"); tree(safari, "done"); XCTAssert(seen >= 4, "the other exercises came, \(seen) of them")
    XCTAssert(over.exists, "the session ends")
    if press(page, ["Forearm"], wait: 5) { sleep(2); shot("done-said"); XCTAssert(press(page, ["Continue"], wait: 8), "it goes on when you say so"); sleep(3) }
    for i in 1...3 where page.buttons["Not yet"].exists || page.buttons["No"].exists { press(page, ["Not yet", "No"], wait: 3); sleep(3); shot("done-question-\(i)"); if page.buttons["Continue"].exists { press(page, ["Continue"], wait: 3); sleep(2) } }
    XCTAssert(press(page, ["Back to Today"], wait: 14), "back to the first page"); sleep(2); shot("first-page")
    XCTAssert(press(page, ["Progress"], wait: 12), "Progress opens"); sleep(2); shot("progress"); tree(safari, "progress")
    XCTAssert(tap([begins(safari, "Front oversplit")], "a goal", wait: 12), "a goal opens"); sleep(2); shot("goal")
    XCTAssert(press(page, ["Back"], wait: 12), "and closes"); sleep(2)
    XCTAssert(press(page, ["Stretches"], wait: 12), "Stretches opens"); sleep(2); shot("stretches"); tree(safari, "stretches")
    XCTAssert(tap([begins(safari, "Low lunge")], "a stretch", wait: 12), "a stretch opens"); usleep(250_000); shot("stretch-grows"); sleep(2); shot("stretch"); tree(safari, "stretch")
    // back the way the phone does it: from the left edge
    safari.coordinate(withNormalizedOffset: CGVector(dx: 0.02, dy: 0.4)).press(forDuration: 0.05, thenDragTo: safari.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.4))); sleep(2); shot("swiped-back")
    if page.buttons["Back"].exists { press(page, ["Back"], wait: 5); sleep(2) }
    XCTAssert(press(page, ["Today"], wait: 12), "and back to today"); sleep(2)
    XCTAssert(press(page, ["Change today"], wait: 12), "the panel opens"); sleep(2); shot("change"); tree(safari, "change")
    XCTAssert(press(page, ["Close"], wait: 12), "and closes"); sleep(2)
    XCTAssert(press(page, ["Settings"], wait: 12), "the settings open"); sleep(2); shot("settings"); tree(safari, "settings")
    XCTAssert(choose(safari, "Light"), "light"); sleep(1); shot("settings-light"); XCTAssert(choose(safari, "Lavender"), "another colour"); sleep(1); shot("settings-lavender")
    XCTAssert(press(page, ["Today"], wait: 12), "today"); sleep(2); shot("today-lavender")
  }

  /** The way the user gets it: from the address to the icon on the home screen, then a session from there. */
  func testB_homeScreen() throws {
    part = "b"; continueAfterFailure = true
    open(address); sleep(8); shot("safari")
    addToHomeScreen()
    XCTAssert(openIcon("first start"), "the icon opens the app")
    XCTAssert(begins(web, "Start").waitForExistence(timeout: 40), "Start is there"); shot("today"); tree(web, "today")
    begin(web, voice: true)
    XCTAssert(runs(web), "a session runs from the home screen"); shot("ready")
    sleep(45); shot("hold"); XCTAssert(web.buttons["Pause"].exists, "the hold has begun")
    // closed and opened again, as on the next day
    web.terminate(); sleep(2); XCUIDevice.shared.press(.home); sleep(3)
    XCTAssert(openIcon("second start"), "the icon opens the app again"); shot("opened-again")
    XCTAssert(begins(web, "Go on").waitForExistence(timeout: 40), "it goes on where it stopped"); sleep(1); shot("goes-on"); tree(web, "goes-on")
    tap([begins(web, "Go on")], "go on", wait: 8); sleep(4); shot("went-on")
    XCTAssert(runs(web, wait: 6) || begins(web, "Go on").exists, "and the session is there again")
    XCTAssert(press(web, ["Leave"], wait: 8), "it can be left"); sleep(2); shot("left")
    XCTAssert(press(web, ["Settings"], wait: 12), "the settings open"); sleep(2)
    for look in ["Light", "Dark", "Light"] { XCTAssert(choose(web, look), look); sleep(1); shot("look-\(look)") }
    XCTAssert(press(web, ["Today"], wait: 12), "today"); sleep(2); shot("today-light")
    web.terminate(); sleep(2); XCUIDevice.shared.press(.home); sleep(3); shot("home-again"); _ = openIcon("in light"); shot("opened-light"); sleep(4); shot("opened-light-later")
  }

  func testC_noInternet() throws {
    part = "c"; continueAfterFailure = true
    open("http://localhost:4173/flex/"); sleep(5); shot("safari")
    addToHomeScreen()
    XCTAssert(openIcon("new icon"), "the icon opens the app")
    XCTAssert(begins(web, "Start").waitForExistence(timeout: 40), "Start is there")
    // time to store the pictures; and the words have to stay on the screen all the time
    for i in 1...16 { sleep(5); print("ICON words \(i): \(begins(web, "Start").exists)"); if i % 4 == 0 { shot("online-\(i)") } }
    open("http://localhost:4173/__stop"); sleep(3)   // the internet is gone
    web.terminate(); sleep(1); XCUIDevice.shared.press(.home); sleep(3)
    XCTAssert(openIcon("no internet"), "the icon opens the app without internet"); shot("no-internet"); tree(web, "no-internet")
    XCTAssert(begins(web, "Start").waitForExistence(timeout: 40), "Start is there without internet"); shot("no-internet-start")
    begin(web, voice: false)
    XCTAssert(runs(web), "a session runs without internet"); sleep(8); shot("no-internet-session")
  }

  /** The version before is on the home screen, with a day in it. Then the new one is published. */
  func testD_update() throws {
    part = "d"; continueAfterFailure = true
    open("http://localhost:4174/flex/"); sleep(5); shot("safari")
    addToHomeScreen()
    XCTAssert(openIcon("the version before"), "the icon opens the app")
    XCTAssert(begins(web, "Start").waitForExistence(timeout: 40), "the version before is there"); sleep(45); shot("before")
    open("http://localhost:4174/__next"); sleep(3)
    web.terminate(); sleep(1); XCUIDevice.shared.press(.home); sleep(3)
    XCTAssert(openIcon("after the new version"), "the icon still opens the app"); shot("opened")
    let new = web.buttons["Progress"]   // the version before had other pages
    var words: [Bool] = []
    for i in 1...20 { words.append(web.buttons.count > 0); if new.exists { break }; if i % 4 == 0 { shot("waiting-\(i)") }; sleep(3) }
    print("ICON update: words on the screen \(words)")
    if !new.exists { web.terminate(); sleep(2); XCUIDevice.shared.press(.home); sleep(3); _ = openIcon("once more") }
    XCTAssert(new.waitForExistence(timeout: 60), "the new version is there"); sleep(2); shot("new"); tree(web, "new")
    begin(web, voice: false)
    XCTAssert(runs(web), "and its session runs"); sleep(6); shot("new-session")
  }

  /** Does she move on the phone? The page of a stretch plays its film: a picture about every second, and how much of the room changed from one to the next.
      In Safari, then from the home screen, and there once more with the app in the background in between. */
  func testE_films() throws {
    part = "e"; continueAfterFailure = true
    /** how much of the part of the screen where she is looks different, in percent */
    func changed(_ a: UIImage, _ b: UIImage) -> Double {
      func small(_ i: UIImage) -> [UInt8] {
        var p = [UInt8](repeating: 0, count: 60 * 130)
        p.withUnsafeMutableBytes { m in
          let c = CGContext(data: m.baseAddress, width: 60, height: 130, bitsPerComponent: 8, bytesPerRow: 60, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
          c.interpolationQuality = .high; c.draw(i.cgImage!, in: CGRect(x: 0, y: 0, width: 60, height: 130))
        }
        return Array(p[(60 * 15)..<(60 * 62)])
      }
      let x = small(a), y = small(b); return 100 * Double(zip(x, y).filter { abs(Int($0) - Int($1)) > 14 }.count) / Double(x.count)
    }
    func watch(_ app: XCUIApplication, _ name: String, _ track: String) {
      let page = app.webViews
      XCTAssert(press(page, ["Stretches"], wait: 20), "Stretches opens"); sleep(2)
      let tile = begins(app, name)
      for _ in 0..<12 where !(tile.exists && tile.isHittable) { app.swipeUp(); sleep(1) }
      XCTAssert(tap([tile], name, wait: 8), "\(name) opens")
      var last: UIImage?, by: [Double] = []
      for i in 1...10 { let s = XCUIScreen.main.screenshot().image; if let l = last { by.append((changed(l, s) * 10).rounded() / 10) }; last = s; shot("\(track)-\(i)"); usleep(500_000) }
      print("ICON \(track) \(name): changed by \(by) percent"); XCTAssert(by.filter { $0 > 1.5 }.count >= 2, "\(track): she moves in \(name)")
      press(page, ["Back"], wait: 10); sleep(2)
    }
    open("http://localhost:4173/flex/"); sleep(5); closeTip()
    for _ in 0..<4 where !begins(safari, "Start").exists { tap([safari.buttons["Use it here instead"]], "use it here", wait: 15); sleep(3); closeTip(wait: 1) }
    watch(safari, "Low lunge", "lunge"); watch(safari, "Jackknife", "jackknife")
    open("http://localhost:4173/flex/"); sleep(3); addToHomeScreen()
    XCTAssert(openIcon("the icon"), "the icon opens it"); XCTAssert(begins(web, "Start").waitForExistence(timeout: 40), "Start is there")
    watch(web, "Low lunge", "home-lunge")
    XCUIDevice.shared.press(.home); sleep(6); _ = openIcon("back again"); sleep(3); shot("home-back")
    watch(web, "Seated straddle", "home-straddle")
  }

  /** Photos of oneself: the feet, one after the other, kept on the phone, compared, measured, and still there afterwards. The camera is a drawn picture (camera.mjs). */
  func testG_photos() throws {
    part = "g"; continueAfterFailure = true
    let page = safari.webViews
    func feet() {
      open("http://localhost:4173/flex/"); sleep(5); closeTip(wait: 3)
      for _ in 0..<4 where !begins(safari, "Start").exists { tap([safari.buttons["Use it here instead"]], "use it here", wait: 15); sleep(3); closeTip(wait: 1) }
      XCTAssert(press(page, ["Progress"], wait: 12), "Progress opens"); sleep(2)
      let goal = begins(safari, "Point and arch")
      for _ in 0..<8 where !(goal.exists && goal.isHittable) { safari.swipeUp(); sleep(1) }
      XCTAssert(tap([goal], "the feet", wait: 12), "the page of the feet opens"); sleep(3)
    }
    func reach(_ e: XCUIElement) { for _ in 0..<6 where !(e.exists && e.isHittable) { safari.swipeUp(); sleep(1) } }
    func take(_ what: String) {
      XCTAssert(tap([begins(safari, "Start")], "start", wait: 20), "\(what): it can begin"); sleep(4); shot("\(what)-count")
      XCTAssert(page.buttons["Keep"].waitForExistence(timeout: 70), "\(what): it is taken"); sleep(1); shot("\(what)-look"); tree(safari, "\(what)-look")
      XCTAssert(tap([page.buttons["Keep"]], "keep", wait: 12), "\(what): and kept"); sleep(4)
    }
    feet(); shot("none"); let first = page.buttons["Take the first photos"]; reach(first)
    XCTAssert(tap([first], "take the first ones", wait: 12), "the camera page opens"); sleep(5); shot("set"); tree(safari, "set")
    take("point"); shot("standing"); take("standing")
    let pair = begins(safari, "Right foot"); XCTAssert(pair.waitForExistence(timeout: 20), "they are on the page"); shot("album"); tree(safari, "album"); reach(pair)
    XCTAssert(tap([pair], "the pair", wait: 12), "large"); sleep(3); shot("large"); tree(safari, "large")
    let measure = page.buttons["Measure"]; reach(measure); XCTAssert(tap([measure], "measure", wait: 12), "it can be measured"); sleep(3); shot("dots")
    safari.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45)).press(forDuration: 0.3, thenDragTo: safari.coordinate(withNormalizedOffset: CGVector(dx: 0.55, dy: 0.37))); sleep(1); shot("dots-moved"); tree(safari, "dots")
    XCTAssert(tap([page.buttons["Done"]], "done", wait: 12), "done"); sleep(3); shot("measured")
    feet(); XCTAssert(begins(safari, "Right foot").waitForExistence(timeout: 20), "and they are still there"); shot("still-there")
  }

  /** Watch yourself: the last ten seconds of a split, filmed and played once. The camera is a drawn picture that counts (camera.mjs film). */
  func testH_film() throws {
    part = "h"; continueAfterFailure = true
    let page = safari.webViews
    open("http://localhost:4173/flex/"); sleep(5); closeTip(wait: 3)
    for _ in 0..<4 where !begins(safari, "Start").exists { tap([safari.buttons["Use it here instead"]], "use it here", wait: 15); sleep(3); closeTip(wait: 1) }
    tap([begins(safari, "Start")], "start", wait: 20); XCTAssert(runs(safari), "the session has begun")
    let film = page.buttons["Watch yourself"], split = safari.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'slide front heel out'")).firstMatch
    // to the split, and there only the waiting is cut short: its last hold is the one that is filmed
    for i in 1...16 where !split.exists && !film.exists {
      press(page, ["Next"], wait: 6); sleep(2); if i == 1 { shot("shorter") }
    }
    let end = Date().addingTimeInterval(420)
    while !film.exists && Date() < end { if page.buttons["Start now"].exists && !film.exists { press(page, ["Start now"], wait: 2) }; sleep(3) }
    XCTAssert(film.exists, "the last hold of the split offers it"); shot("offer"); tap([film], "watch yourself", wait: 5); sleep(5); shot("set"); tree(safari, "set")
    XCTAssert(tap([begins(safari, "Hold begins in")], "begin", wait: 20), "the camera is on"); sleep(40); shot("hold")
    let on = begins(safari, "Goes on in")
    XCTAssert(on.waitForExistence(timeout: 90), "after the split it is shown"); sleep(1); shot("film-1"); sleep(2); shot("film-2"); sleep(3); shot("film-3"); tree(safari, "film")
    XCTAssert(page.buttons["Start now"].waitForExistence(timeout: 60), "and it goes on by itself"); shot("goes-on")
  }

  /** What the phone says about its own size: from the home screen, opened again, back from the background, and turned. */
  func testF_size() throws {
    part = "f"; continueAfterFailure = true
    open("http://localhost:4173/flex/"); sleep(4); shot("safari")
    addToHomeScreen()
    for i in 1...3 {
      _ = openIcon("start \(i)"); shot("start-\(i)"); sleep(5); shot("start-\(i)-later"); sleep(5); shot("start-\(i)-end")
      if i == 2 {
        XCUIDevice.shared.press(.home); sleep(4); _ = openIcon("back"); sleep(1); shot("back")
        XCUIDevice.shared.orientation = .landscapeLeft; sleep(3); shot("turned"); XCUIDevice.shared.orientation = .portrait; sleep(3); shot("upright-again")
      }
      web.terminate(); sleep(1); XCUIDevice.shared.press(.home); sleep(3)
    }
  }
}
