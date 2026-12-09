"""End-to-end regression suite against the local Firebase emulators only."""
import functools
import http.server
import json
import os
import re
import secrets
import threading
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

source=Path("web/domain.js").read_text()
uid=re.search(r"export const UID='([^']+)'",source).group(1)
email=re.search(r"export const email='([^']+)'",source).group(1)
password=secrets.token_urlsafe(24)
request=urllib.request.Request(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-coach/accounts",
    data=json.dumps({"localId":uid,"email":email,"password":password,"emailVerified":True}).encode(),
    headers={"Authorization":"Bearer owner","Content-Type":"application/json"},
)
with urllib.request.urlopen(request,timeout=15) as response:
    assert response.status==200
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=os.environ["CA_TEST_WEB"]))
threading.Thread(target=server.serve_forever,daemon=True).start()
url="http://127.0.0.1:"+str(server.server_port)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=["--no-sandbox","--disable-gpu"])
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    def go(route):
        page.evaluate("route=>location.hash=route",route)
    def btn(name):
        return page.get_by_role("button",name=name,exact=True)
    def dialog():
        return page.locator("dialog[open]")
    def submit(name="Save"):
        dialog().get_by_role("button",name=name,exact=True).click()
        expect(dialog()).to_have_count(0,timeout=12000)
    def enter(key,value):
        field=page.locator('[data-set="0"][data-key="'+key+'"]')
        field.fill(value)
        field.press("Tab")
    page.goto(url)
    assert page.evaluate("""async()=>{const paths=['main','welcome','fitness','achievement'].flatMap(x=>[x+'.png',x+'.webp']);return (await Promise.all(paths.map(async p=>{const i=new Image();i.src='assets/'+p;try{await i.decode();return i.naturalWidth>0&&i.naturalHeight>0}catch{return false}}))).every(Boolean)}""")
    expect(page.locator(".gate img")).to_be_visible()
    page.get_by_label("Coach password").fill(password)
    btn("Open workspace").click()
    expect(page.get_by_text("Today’s schedule",exact=True)).to_be_visible(timeout=30000)
    go("clients")
    btn("Add client").click()
    dialog().get_by_label("Name",exact=True).fill("Test athlete")
    submit()
    expect(page.locator(".client-card").filter(has_text="Test athlete")).to_be_visible()
    go("schedule")
    expect(page.locator(".timetable.day")).to_be_visible()
    page.locator("[name=calendarView]").select_option("week")
    expect(page.locator(".calendar-day-head")).to_have_count(7)
    page.locator("[name=calendarView]").select_option("month")
    expect(page.locator(".month-date")).to_have_count(42)
    page.locator("[name=calendarView]").select_option("day")
    page.locator("[data-act=bookSlot]").first.click()
    expect(dialog().locator("[name=start]")).to_have_value("07:00")
    btn("Close").click()
    btn("Book session").click()
    dialog().locator("[name=client]").select_option(label="Test athlete")
    submit()
    btn("Record").click()
    btn("Add exercise").click()
    dialog().get_by_label("Find exercise").fill("Bench Press")
    page.locator(".exercise-option").first.click()
    submit("Add exercise")
    enter("weight","50")
    enter("reps","8")
    btn("Save session").click()
    submit("Save session")
    page.reload()
    expect(page.get_by_text("50 kg × 8 · working")).to_be_visible(timeout=20000)
    page.get_by_role("link",name="‹ Client profile").click()
    expect(page.get_by_role("heading",name="Test athlete",exact=True)).to_be_visible()
    expect(page.get_by_text("Exercise & activity progress",exact=True)).to_be_visible()
    expect(page.locator(".activity-card")).to_have_count(1)
    expect(page.locator(".activity-card").get_by_text("50 kg × 8 reps",exact=True).first).to_be_visible()
    btn("Record training").click()
    btn("Add exercise").click()
    dialog().get_by_label("Find exercise").fill("Bench Press")
    page.locator(".exercise-option").first.click()
    expect(dialog().locator("[name=mode]")).to_have_value("weighted")
    submit("Add exercise")
    enter("weight","55")
    enter("reps","9")
    btn("Add exercise").click()
    dialog().get_by_label("Find exercise").fill("Plank")
    page.locator('[data-pick="Plank"]').click()
    expect(dialog().locator("[name=mode]")).to_have_value("time")
    submit("Add exercise")
    page.locator('[data-entry="1"][data-set="0"][data-key="value"]').fill("45")
    btn("Save session").click()
    submit("Save session")
    page.get_by_role("link",name="‹ Client profile").click()
    expect(page.locator(".activity-card")).to_have_count(2)
    expect(page.locator(".activity-card").get_by_text("55 kg × 9 reps",exact=True).first).to_be_visible()
    expect(page.locator(".activity-card").get_by_text("45 sec",exact=True).first).to_be_visible()
    expect(page.locator(".activity-change").get_by_text("+5 kg",exact=True)).to_be_visible()
    expect(page.locator(".activity-record").get_by_text("55 kg × 9 reps",exact=True)).to_be_visible()
    expect(page.locator(".activity-record").get_by_text("Heaviest weight lifted",exact=True)).to_be_visible()
    page.locator("[data-activity-search]").fill("Plank")
    expect(page.locator(".activity-card:visible")).to_have_count(1)
    expect(page.locator(".activity-card:visible").get_by_text("Plank",exact=True)).to_be_visible()
    page.locator("[data-activity-search]").fill("")
    page.get_by_label("Filter activities").select_option("weighted")
    expect(page.locator(".activity-card:visible")).to_have_count(1)
    page.locator(".activity-card:visible .activity-history summary").click()
    expect(page.locator(".activity-card:visible .activity-history").get_by_text("50 kg × 8 reps",exact=True)).to_be_visible()
    page.get_by_label("Filter activities").select_option("")
    expect(page.locator(".activity-card:visible")).to_have_count(2)
    expect(page.get_by_role("heading",name="Training history (2)",exact=True)).to_be_visible()
    page.locator(".optional-body summary").click()
    btn("Log body weight").click()
    dialog().get_by_label("Body weight").fill("75")
    expect(dialog().locator("[name=unit] option")).to_have_count(2)
    submit()
    if not page.locator(".optional-body").evaluate("e=>e.open"):
        page.locator(".optional-body summary").click()
    expect(page.locator(".optional-body").get_by_text("75 kg",exact=True).first).to_be_visible()
    page.get_by_role("link",name="Detailed training history").click()
    page.reload()
    expect(page.get_by_text("Personal records",exact=True)).to_be_visible(timeout=20000)
    assert "50 kg × 8" in page.locator("main").inner_text()
    for width in [390,1366]:
        page.set_viewport_size({"width":width,"height":880})
        go("home")
        expect(page.get_by_text("Today’s schedule",exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.evaluate("Promise.all(Array.from(document.images,i=>i.decode().then(()=>i.naturalWidth>0))).then(a=>a.every(Boolean))")
    assert not errors,errors
    print("PASS: images, authentication, clients, calendar, training without checkboxes, reload, progress, optional weight and responsive layout",flush=True)
    browser.close()
