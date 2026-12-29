"""Optional offline end-to-end tests. Run with Python, Playwright and an installed browser."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--channel", choices=("msedge", "chrome", "chromium"), default="msedge")
parser.add_argument("--screens", type=Path, help="New images of the game only, saved in this folder.")
args = parser.parse_args()
if args.screens:
    args.screens.mkdir(parents=True, exist_ok=True)


def snap(page, name):
    if args.screens:
        page.screenshot(path=args.screens / (name + ".png"), full_page=True)


def page_for(browser, example="reference", width=1366, height=800, touch=False):
    page = browser.new_page(viewport={"width": width, "height": height}, offline=True,
                            has_touch=touch, reduced_motion="reduce")
    page.on("pageerror", lambda e: errors.append("page " + str(e)))
    page.on("console", lambda m: errors.append("console " + m.text) if m.type == "error" else None)
    page.on("request", lambda req: errors.append("external request " + req.url.split(":")[0])
            if req.url.startswith(("http:", "https:")) else None)
    page.goto((ROOT / example / "index.html").as_uri(), wait_until="networkidle")
    expect(page.locator("#engine")).to_contain_text("Phaser 3.90.0")
    expect(page.locator("canvas")).to_have_count(1)
    expect(page.locator("canvas")).to_be_visible()
    return page


def click_map(page, x, y, touch=False):
    canvas = page.locator('canvas')
    canvas.scroll_into_view_if_needed()
    box = canvas.bounding_box()
    pos = {"x": box["width"] * x / 1100, "y": box["height"] * y / 620}
    (canvas.tap if touch else canvas.click)(position=pos)


def probe_starter(browser):
    p = page_for(browser, "starter")
    click_map(p, 144, 438)
    expect(p.locator("#trace")).to_contain_text("所选 B")
    click_map(p, 322, 364)
    expect(p.locator("#trace")).to_contain_text('"type":"move"')
    p.locator("#restart").click()
    expect(p.locator("#trace")).to_contain_text("所选 A")
    snap(p, "starter")
    p.close()
    print("PASS starter / actual canvas input and reset", flush=True)


def desktop_voyage(browser):
    p = page_for(browser)
    get = lambda name: p.locator("#" + name)
    expect(get("clock")).to_have_text("01:15")
    expect(get("go")).to_be_enabled()
    snap(p, "ready")
    get("go").click()
    get("north").click()
    expect(get("notice")).to_contain_text("先驶入")
    click_map(p, 144, 182)
    click_map(p, 322, 254)
    expect(get("tip")).to_contain_text("提前放标")
    get("north").click()
    expect(get("stockA")).to_have_text("●○")
    get("north").click()
    expect(get("stockA")).to_have_text("●○")
    expect(get("notice")).to_contain_text("无需重复")
    click_map(p, 144, 438)
    expect(get("b")).to_have_attribute("aria-pressed", "true")
    click_map(p, 322, 364)
    p.keyboard.press("Space")
    expect(get("title")).to_have_text("航行暂停")
    frozen = get("clock").inner_text()
    p.wait_for_timeout(1120)  # intentionally span more than one countdown second
    expect(get("clock")).to_have_text(frozen)
    expect(get("south")).to_be_disabled()
    get("again").click()
    get("guide").click()
    expect(get("handbook")).to_be_visible()
    expect(get("go")).to_have_text("继续航行")
    p.keyboard.press("Escape")
    expect(get("go")).to_have_text("暂停航行")
    get("speed").click()
    expect(get("speed")).to_contain_text("2×")
    expect(get("notice")).to_contain_text("1 号驶入北线", timeout=15000)
    p.keyboard.press("e")
    expect(get("prompt")).to_contain_text("南标")
    expect(get("list")).to_contain_text("到岔口")
    snap(p, "dispatch")
    expect(get("notice")).to_contain_text("2 号驶入南线", timeout=18000)
    p.keyboard.press("q")
    expect(get("stockB")).to_have_text("○○")
    get("speed").click()
    expect(get("speed")).to_contain_text("4×")
    expect(get("title")).to_have_text("三船平安离港", timeout=22000)
    expect(get("safe")).to_have_text("3 / 3")
    expect(get("clock")).to_have_text("00:11")
    expect(get("reason")).to_contain_text("64.0 秒")
    snap(p, "victory")
    get("log").click()
    expect(get("entries")).to_contain_text("3 号安全离港")
    expect(get("entries")).to_contain_text("全部商船安全离港")
    p.keyboard.press("Escape")
    get("again").click()
    expect(get("speed")).to_contain_text("1×")
    expect(get("stockB")).to_have_text("●●")
    expect(get("clock")).to_have_text("01:15")
    p.close()
    print("PASS desktop / play, positions, commands, pause, dialogs, speed, win and reset", flush=True)


def mobile_voyage(browser):
    p = page_for(browser, width=390, height=844, touch=True)
    get = lambda name: p.locator("#" + name)
    for width in (320, 375, 430, 768, 1024, 390):
        p.set_viewport_size({"width":width, "height":844})
        if not p.evaluate("document.documentElement.scrollWidth<=innerWidth"):
            raise AssertionError("Horizontal overflow at width " + str(width))
    snap(p, "mobile")
    get("go").tap()
    click_map(p, 322, 254, touch=True)
    expect(get("tip")).to_contain_text("提前放标")
    get("south").tap()
    get("speed").tap()
    get("speed").tap()
    expect(get("ground")).to_have_text("1 / 2", timeout=12000)
    get("rescue").tap()
    expect(get("aid")).to_have_text("救援 × 0")
    get("north").tap()
    expect(get("notice")).to_contain_text("1 号驶入北线")
    expect(get("title")).to_have_text("调度失败", timeout=18000)
    expect(get("ground")).to_have_text("2 / 2")
    snap(p, "mobile-loss")
    get("restart").tap()
    expect(get("aid")).to_have_text("救援 × 1")
    expect(get("go")).to_have_text("开始调度")
    p.close()
    print("PASS touch / 6 widths, wrong signal, rescue, loss and reset", flush=True)

def tide_voyage(browser):
    # Keep the normal game clock. No state injection, timers or simulated tick calls.
    p = page_for(browser, width=1280, height=800)
    get = lambda name: p.locator("#" + name)
    get("challenge").click()
    expect(get("mode")).to_have_text("涨潮挑战")
    get("go").click()
    click_map(p, 322, 254)
    expect(get("list")).to_contain_text("等标", timeout=20000)
    expect(get("tide")).to_contain_text("北线封航")
    snap(p, "hold")
    expect(get("tide")).to_have_text("两线通航", timeout=10000)
    p.keyboard.press("q")
    expect(get("notice")).to_contain_text("1 号驶入北线")
    expect(get("list")).to_contain_text("等标", timeout=17000)
    expect(get("tide")).to_have_text("两线通航", timeout=6000)
    p.keyboard.press("e")
    expect(get("notice")).to_contain_text("2 号驶入南线")
    p.keyboard.press("2")
    click_map(p, 322, 364)
    expect(get("tip")).to_contain_text("提前放标",timeout=10000)
    p.keyboard.press("q")
    expect(get("title")).to_have_text("三船平安离港", timeout=70000)
    expect(get("reason")).to_contain_text("64.0 秒")
    expect(get("ground")).to_have_text("0 / 2")
    get("go").click()
    expect(get("records")).to_be_visible()
    get("records").get_by_text("返回调度台").click()
    get("again").click()
    expect(get("mode")).to_have_text("涨潮挑战")
    get("challenge").click()
    expect(get("mode")).to_have_text("标准潮")
    p.close()
    print("PASS challenge / normal speed, both tide windows, win at 64 s", flush=True)


if __name__ == "__main__":
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        print("Browser", args.channel, browser.version, flush=True)
        try:
            probe_starter(browser)
            desktop_voyage(browser)
            mobile_voyage(browser)
            tide_voyage(browser)
        finally:
            browser.close()
            for error in errors:
                print("ERROR", error)
    if errors:
        raise AssertionError("Page errors or network activity detected")
    print("PASS no HTTP(S) requests or browser errors")
