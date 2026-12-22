import XCTest

/* The way a new user meets Flex: open it in Safari, add it to the home screen, open it there, do a session.
   And once more without internet. */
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

  /** The app in Safari itself: the first day, one hold, a pause, the phone on its side, and coming back to it. */
  func testA_inSafari() throws {
    continueAfterFailure = true
    open("http://localhost:4173/flex/")
    sleep(5); closeTip(); shot("safari")
    for _ in 0..<4 where !safari.buttons["Start"].exists {
      tap([safari.buttons["Use it here instead"]], "use it here", wait: 15); sleep(3); closeTip(wait: 1)
    }
    shot("today"); tree(safari, "today")
    tap([safari.buttons["Start"]], "start", wait: 10); sleep(2); shot("first-time")
    tap([safari.buttons.matching(identifier: "Start").element(boundBy: max(safari.buttons.matching(identifier: "Start").count - 1, 0))], "start on the first page", wait: 8)
    sleep(2); shot("ready")
    tap([safari.buttons["I\u{2019}m ready"]], "ready", wait: 8); sleep(6); shot("hold"); tree(safari, "hold")
    XCUIDevice.shared.orientation = .landscapeLeft; sleep(4); shot("sideways"); sleep(6); shot("sideways-cue"); XCUIDevice.shared.orientation = .portrait; sleep(3)
    XCUIDevice.shared.press(.home); sleep(3); safari.activate(); sleep(3); shot("came-back"); tree(safari, "came-back")
    XCTAssert(safari.buttons["Continue"].exists, "it waits when you come back")
    // a look at the next exercises: does every figure appear and move?
    // however many there are today: skip until the session is over
    var seen = 0
    for i in 1...14 {
      tap([safari.buttons["Skip"]], "skip \(i)", wait: 8); sleep(3)
      if safari.buttons["Done"].exists { break }
      seen += 1; shot("next-\(i)"); usleep(1_400_000); shot("next-\(i)-later")
      safari.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.35)).tap(); sleep(1)
    }
    sleep(2); shot("done"); XCTAssert(seen >= 5, "the other exercises came, \(seen) of them")
    XCTAssert(safari.buttons["Done"].exists, "the session ends with Done")
  }

  /** The way the user gets it: from the address to the icon on the home screen, then a session from there. */
  func testB_homeScreen() throws {
    part = "b"; continueAfterFailure = true
    open("https://taakf.github.io/flex/"); sleep(8); shot("safari")
    addToHomeScreen()
    XCTAssert(openIcon("first start"), "the icon opens the app"); shot("today"); tree(web, "today")
    tap([web.buttons["Start"]], "start", wait: 10); sleep(3); shot("first-time")
    tap([web.buttons.matching(identifier: "Start").element(boundBy: max(web.buttons.matching(identifier: "Start").count - 1, 0))], "start on the first page", wait: 8)
    sleep(8); shot("ready"); XCTAssert(web.buttons["I\u{2019}m ready"].exists, "a session runs from the home screen")
    sleep(25); shot("hold")
    // closed and opened again, as on the next day
    web.terminate(); sleep(2); XCUIDevice.shared.press(.home); sleep(3)
    XCTAssert(openIcon("second start"), "the icon opens the app again"); shot("opened-again")
    XCTAssert(web.buttons["Continue"].waitForExistence(timeout: 40), "it goes on where it stopped"); sleep(1); shot("goes-on"); tree(web, "goes-on")
  }

  func testC_noInternet() throws {
    part = "c"; continueAfterFailure = true
    open("http://localhost:4173/flex/"); sleep(5); shot("safari")
    addToHomeScreen()
    XCTAssert(openIcon("new icon"), "the icon opens the app")
    XCTAssert(web.buttons["Start"].waitForExistence(timeout: 40), "Start is there")
    // time to store the pictures; and the words have to stay on the screen all the time
    for i in 1...14 { sleep(4); print("ICON words \(i): \(web.buttons["Start"].exists)"); shot("online-\(i)") }
    open("http://localhost:4173/__stop"); sleep(3)   // the internet is gone
    web.terminate(); sleep(1); XCUIDevice.shared.press(.home); sleep(3)
    XCTAssert(openIcon("no internet"), "the icon opens the app without internet"); shot("no-internet"); tree(web, "no-internet")
    XCTAssert(web.buttons["Start"].waitForExistence(timeout: 40), "Start is there without internet"); shot("no-internet-start")
    tap([web.buttons["Start"]], "start", wait: 10); sleep(3)
    tap([web.buttons.matching(identifier: "Start").element(boundBy: max(web.buttons.matching(identifier: "Start").count - 1, 0))], "start on the first page", wait: 8)
    sleep(6); shot("no-internet-session")
    XCTAssert(web.buttons["I\u{2019}m ready"].exists, "a session runs without internet")
  }
}
