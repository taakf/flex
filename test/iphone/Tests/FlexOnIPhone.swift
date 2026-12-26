import XCTest

/* The way a new user meets Flex: open it in Safari, add it to the home screen, open it there, do a session.
   Once more without internet, and once with the version before on the phone. */
final class FlexOnIPhone: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
  var n = 0
  var part = "a"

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
    if tip.exists { safari.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap(); sleep(2) }
  }

  /** Safari: three dots, Share, View More, Add to Home Screen, Add. The simulator is slow, so every step waits for the next one. */
  func addToHomeScreen() {
    closeTip()
    let share = [safari.buttons["Share"], safari.buttons["ShareButton"]]
    for _ in 0..<4 where !share.contains(where: { $0.exists && $0.isHittable }) {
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
    sleep(6); shot("add"); tree(safari, "add")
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

  /** a button whose words begin like this: "Start 16 minutes" */
  func begins(_ app: XCUIApplication, _ words: String) -> XCUIElement { app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", words)).firstMatch }

  /** From the first page into the session. The very first time there is a page about the orange, and its answer starts the session. */
  func begin(_ app: XCUIApplication, answer: String) {
    tap([begins(app, "Start")], "start", wait: 20); sleep(2); shot("first-time")
    tap([app.buttons[answer]], "answer \(answer)", wait: 10); sleep(2)
  }

  /** The clock counts to the start, or waits for a tap where one needs time to get into the position. */
  func counts(_ app: XCUIApplication, wait: TimeInterval = 20) -> Bool {
    let end = Date().addingTimeInterval(wait)
    repeat { if app.buttons["Start now"].exists || app.buttons["Ready"].exists || app.buttons["Pause"].exists { return true }; usleep(400_000) } while Date() < end
    return false
  }

  /** The app in Safari itself: the first day, one hold, a pause, the phone on its side, and coming back to it. */
  func testA_inSafari() throws {
    continueAfterFailure = true
    open("http://localhost:4173/flex/")
    sleep(5); closeTip(); shot("safari")
    for _ in 0..<4 where !begins(safari, "Start").exists {
      tap([safari.buttons["Use it here instead"]], "use it here", wait: 15); sleep(3); closeTip(wait: 1)
    }
    shot("today"); tree(safari, "today")
    begin(safari, answer: "No"); shot("ready"); tree(safari, "ready")
    XCTAssert(counts(safari), "the clock counts to the start")
    tap([safari.buttons["Start now"], safari.buttons["Ready"]], "start now", wait: 8); sleep(9); shot("hold"); tree(safari, "hold")
    XCTAssert(safari.buttons["Pause"].exists, "the hold runs")
    tap([safari.buttons["Pause"]], "pause", wait: 8); sleep(2); shot("paused")
    XCTAssert(safari.buttons["It hurts"].exists, "everything else is there in the pause")
    tap([safari.buttons["Go on"]], "go on", wait: 8); sleep(3)
    XCUIDevice.shared.orientation = .landscapeLeft; sleep(4); shot("sideways"); sleep(6); shot("sideways-later"); XCUIDevice.shared.orientation = .portrait; sleep(3)
    XCUIDevice.shared.press(.home); sleep(3); safari.activate(); sleep(3); shot("came-back"); tree(safari, "came-back")
    XCTAssert(begins(safari, "Go on").exists, "it waits when you come back")
    // one exercise to its end: only then the day counts
    tap([safari.buttons["Go on"], begins(safari, "Go on")], "go on", wait: 8); sleep(70); shot("after-the-first")
    // a look at the next exercises: does every picture appear and move?
    // however many there are today: skip until the session is over
    var seen = 0
    let over = safari.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Tomorrow'")).firstMatch
    for i in 1...16 {
      if over.exists { break }
      tap([safari.webViews.buttons["Skip"]], "skip \(i)", wait: 8); sleep(3)
      if over.exists { break }
      seen += 1; sleep(6); shot("next-\(i)"); usleep(1_400_000); shot("next-\(i)-later")
    }
    sleep(2); shot("done"); XCTAssert(seen >= 4, "the other exercises came, \(seen) of them")
    XCTAssert(over.exists, "the session ends with what comes tomorrow")
    // the page's own buttons: Safari has some with the same names
    let page = safari.webViews
    XCTAssert(tap([page.buttons.matching(identifier: "Close").element(boundBy: 1), page.buttons.matching(identifier: "Close").firstMatch], "close", wait: 12), "back to the first page"); sleep(2); shot("first-page")
    XCTAssert(tap([page.buttons["Goals"]], "goals", wait: 12), "Goals opens from the bar"); sleep(2); shot("goals")
    XCTAssert(tap([begins(safari, "Front split")], "a goal", wait: 12), "a goal opens"); sleep(2); shot("goal")
    XCTAssert(tap([page.buttons.matching(identifier: "Back").firstMatch], "back", wait: 12), "and closes"); sleep(2)
    XCTAssert(tap([page.buttons["Stretches"]], "stretches", wait: 12), "Stretches opens from the bar"); sleep(2); shot("stretches")
    XCTAssert(tap([begins(safari, "Frog")], "a stretch", wait: 12), "a stretch opens"); sleep(2); shot("stretch"); tree(safari, "stretch")
    // back the way the phone does it: from the left edge
    safari.coordinate(withNormalizedOffset: CGVector(dx: 0.02, dy: 0.4)).press(forDuration: 0.05, thenDragTo: safari.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.4))); sleep(2); shot("swiped-back")
    if page.buttons.matching(identifier: "Back").firstMatch.exists { tap([page.buttons.matching(identifier: "Back").firstMatch], "back", wait: 5); sleep(2) }
    XCTAssert(tap([page.buttons["Today"]], "today", wait: 12), "and back to today"); sleep(2)
    XCTAssert(tap([page.buttons["Settings"]], "settings", wait: 12), "the settings open"); sleep(2); shot("settings"); tree(safari, "settings")
    XCTAssert(tap([page.buttons.matching(identifier: "Close").firstMatch], "close settings", wait: 12), "and close"); sleep(2); shot("today-again")
  }

  /** The way the user gets it: from the address to the icon on the home screen, then a session from there. */
  func testB_homeScreen() throws {
    part = "b"; continueAfterFailure = true
    open("https://taakf.github.io/flex/"); sleep(8); shot("safari")
    addToHomeScreen()
    XCTAssert(openIcon("first start"), "the icon opens the app")
    XCTAssert(begins(web, "Start").waitForExistence(timeout: 40), "Start is there"); shot("today"); tree(web, "today")
    begin(web, answer: "Yes")
    XCTAssert(counts(web), "a session runs from the home screen"); shot("ready")
    sleep(45); shot("hold"); XCTAssert(web.buttons["Pause"].exists, "the hold has begun")
    // closed and opened again, as on the next day
    web.terminate(); sleep(2); XCUIDevice.shared.press(.home); sleep(3)
    XCTAssert(openIcon("second start"), "the icon opens the app again"); shot("opened-again")
    XCTAssert(begins(web, "Go on").waitForExistence(timeout: 40), "it goes on where it stopped"); sleep(1); shot("goes-on"); tree(web, "goes-on")
    tap([begins(web, "Go on")], "go on", wait: 8); sleep(4); shot("went-on")
    XCTAssert(counts(web, wait: 6) || begins(web, "Go on").exists, "and the session is there again")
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
    begin(web, answer: "No")
    XCTAssert(counts(web), "a session runs without internet"); sleep(8); shot("no-internet-session")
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
    let new = web.buttons["Goals"]   // the version before had other pages
    var words: [Bool] = []
    for i in 1...20 { words.append(web.buttons.count > 0); if new.exists { break }; if i % 4 == 0 { shot("waiting-\(i)") }; sleep(3) }
    print("ICON update: words on the screen \(words)")
    if !new.exists { web.terminate(); sleep(2); XCUIDevice.shared.press(.home); sleep(3); _ = openIcon("once more") }
    XCTAssert(new.waitForExistence(timeout: 60), "the new version is there"); sleep(2); shot("new"); tree(web, "new")
    begin(web, answer: "No")
    XCTAssert(counts(web), "and its session runs"); sleep(6); shot("new-session")
  }

  /** The films: a page of its own plays a drawn one in every way a session does, and writes down whether each picture came in time.
      In Safari, then from the home screen, and there once more with the app in the background in between. */
  func testE_films() throws {
    part = "e"; continueAfterFailure = true
    let address = "http://localhost:4173/flex/test/iphone/film/index.html"
    func result(_ app: XCUIApplication, _ name: String) {
      let r = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'RESULT'")).firstMatch
      let there = r.waitForExistence(timeout: 120); shot("\(name)-result")
      for t in app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'ok' OR label BEGINSWITH 'BAD' OR label BEGINSWITH 'decoder' OR label BEGINSWITH 'RESULT'")).allElementsBoundByIndex { print("ICON \(name): \(t.label)") }
      XCTAssert(there && r.label == "RESULT good", "\(name): the film plays as it should")
    }
    open(address); sleep(8); shot("safari-in"); sleep(6); shot("safari-hold"); result(safari, "Safari")
    addToHomeScreen()
    XCTAssert(openIcon("film from the home screen"), "the icon opens it"); sleep(3); shot("home-in"); sleep(6); shot("home-hold")
    XCUIDevice.shared.press(.home); sleep(6); _ = openIcon("film, back again"); sleep(3); shot("home-back")
    result(web, "home screen")
  }
}
