"""Focused F3 integration over the built game with a mobile Chromium viewport.

QA controls the seed, position, active time, invulnerability and lethal hits.
Rendering, encounter transitions, combat, rewards and the HUD use the game.
"""
import json
import os
from pathlib import Path
import socket
import statistics
import subprocess

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("SCP_F3_OUTPUT", ROOT / "tests/artifacts/f3"))
STEP = """target => {
    const p = G.Game.player;
    const e = G.Expedition;
    const start = e.state.v2.mapTime;
    for (let i = 0; i < 2000 && e.state.v2.mapTime < target - 1e-8; i++) {
        if (e.state.phase === 'levelup') e.choose(0);
        e.update(Math.min(.10, target - e.state.v2.mapTime));
    }
    if (e.state.v2.mapTime < target - 1e-8)
        throw Error(`Origin stopped in ${e.state.phase} at ${e.state.v2.mapTime} on ${start} → ${target}`);
    return e.state.v2.mapTime;
}"""


def with_steps(page, script):
    return page.evaluate(f"() => ({script})({STEP})")

def frames(page):
    data = page.evaluate("""() => new Promise(resolve => {
        const deltas = [], population = [];
        let previous;
        function sample(now) {
            if (previous !== undefined) deltas.push(now - previous);
            previous = now;
            population.push(G.EnemyMgr.count);
            if (deltas.length < 45) requestAnimationFrame(sample);
            else resolve({deltas, population});
        }
        requestAnimationFrame(sample);
    })""")
    return {
        "frames": len(data["deltas"]),
        "mean_ms": round(statistics.mean(data["deltas"]), 2),
        "p95_ms": round(sorted(data["deltas"])[int(len(data["deltas"]) * .95) - 1], 2),
        "enemies": [min(data["population"]), max(data["population"])],
    }


def pause(page):
    page.locator("#btn-technical-pause").click()
    clock = """() => ({
        map: G.Expedition.state.v2.mapTime, room: G.RiftExpedition.state.time,
        remaining: G.RiftExpedition.state.portal?.remaining
    })"""
    frozen = page.evaluate(clock)
    page.wait_for_timeout(280)
    assert page.evaluate(clock) == frozen
    page.locator("#btn-technical-resume").click()


def run(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.add_init_script("let s=9; Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)")
    page.goto(url, wait_until="domcontentloaded")
    page.get_by_role("button", name="Iniciar expedición", exact=True).click()
    page.wait_for_function("() => G.Game.state === 'playing' && G.World.fixture?.p1full?.id === 'm01'")
    page.evaluate("""() => {
        const p = G.Game.player;
        p.invuln = 1e6;
        for (const w of p.fieldWeapons) w.shotWait = 1e6;
    }""")
    early = with_steps(page, """step => {
        step(74.9);
        const absent = !G.RiftExpedition.state.portal;
        step(75.01);
        const {director, portal} = G.RiftExpedition.state;
        return {absent, count: director.appearanceCount, remaining: portal?.remaining, tier: portal?.tier};
    }""")
    assert early["absent"] and early["count"] == 1 and 19.9 < early["remaining"] <= 20, early
    expect(page.locator("#rift-locator")).to_be_visible()
    expect(page.locator("#rift-alert")).to_contain_text("Primera grieta anómala")
    pause(page)
    portal_frames = frames(page)
    entry = page.evaluate("""() => {
        const p = G.Game.player;
        const portal = G.RiftExpedition.state.portal;
        const enemies = G.EnemyMgr.all(), pickups = G.Pickups.all(), world = G.World.fixture;
        const shots = G.Projectiles.all(), weapons = p.fieldWeapons;
        G.Pickups.drop('xp', portal.x + 250, portal.y, 5);
        const move = () => {p.x = p._px = portal.x; p.y = p._py = portal.y;};
        move();
        G.Expedition.update(1/60);
        window.qaOrigin = {enemies,pickups,world,shots,weapons,xp:p.xp,time:G.Expedition.state.v2.mapTime};
        return {active:G.RiftExpedition.state.active,status:G.RiftExpedition.state.status};
    }""")
    assert entry == {"active": True, "status": "entering"}, entry
    page.wait_for_function("() => G.RiftExpedition.state.status === 'combat'")
    pause(page)
    room_frames = frames(page)
    victory = page.evaluate("""() => {
        const e = G.Expedition, p = G.Game.player;
        for (let i=0; i<265; i++) e.update(.10);
        const r = G.RiftExpedition.state;
        const boss = G.EnemyMgr.all().find(enemy => enemy.dimensional);
        const count = G.Pickups.all().length;
        const xp = p.xp;
        boss.hurt(1e6);
        e.update(1/60);
        return {active:r.active, time:r.time, origin:e.state.v2.mapTime === qaOrigin.time,
            xp:p.xp === xp && boss.xp === 0, loot:G.Pickups.all().length === count,
            id:G.RiftExpedition.state.reward?.cards[0].id, bossId:boss.bioId,
            chests:G.RiftPowers.levelCards().length, wins:G.RiftPowers.state.wins};
    }""")
    assert victory["active"] and victory["time"] > 20 and victory["origin"], victory
    assert victory["xp"] and victory["loot"] and victory["chests"] == 0, victory
    assert victory["id"] == victory["bossId"] and victory["wins"] == 1, victory
    page.locator("#rift-power-choice button:visible").first.click()
    returned = page.evaluate("""id => {
        const p = G.Game.player, r = G.RiftExpedition.state;
        const repeat = G.RiftExpedition.chooseReward(id).accepted;
        p.x = p._px = r.exit.x;
        p.y = p._py = r.exit.y;
        G.Expedition.update(1/60);
        return !repeat && !G.RiftExpedition.state.active && G.Expedition.state.v2.mapTime === qaOrigin.time &&
            qaOrigin.enemies === G.EnemyMgr.all() && qaOrigin.pickups === G.Pickups.all() &&
            qaOrigin.world === G.World.fixture && qaOrigin.shots === G.Projectiles.all() &&
            qaOrigin.weapons === p.fieldWeapons && qaOrigin.xp === p.xp &&
            G.RiftPowers.state.owned[0].id === id;
    }""", victory["id"])
    assert returned
    page.evaluate(STEP, 174)
    horde_frames = frames(page)
    boss = with_steps(page, """step => {
        const e = G.Expedition, p = G.Game.player;
        step(179.9);
        const pre = {count:G.EnemyMgr.count, cap:e.enemyCap, boss:e.state.v2.bossSpawned};
        step(180);
        const boss = G.EnemyMgr.all().find(x => x.boss);
        const boundary = {time:e.state.v2.mapTime, count:G.EnemyMgr.count, cap:e.enemyCap,
            boss:!!boss && !boss.dimensional, closed:e.state.v2.spawnClosed};
        const exit = {...e.state.exit};
        boss.hurt(1e6);
        const power = G.RiftPowers.state.owned[0].id;
        for (let i=0; i<15 && e.state.sector===1; i++) {
            const reward=G.ArmamentRewards.state.pending;
            if(reward)G.ArmamentRewards.choose(reward.models[0]);
            if(e.state.phase==='levelup')e.choose(0);
            p.x=p._px=exit.x;
            p.y=p._py=exit.y;
            e.update(1/60);
        }
        for (const w of p.fieldWeapons) w.shotWait = 1e6;
        return {pre,boundary,sector:e.state.sector, power:G.RiftPowers.state.owned[0]?.id===power};
    }""")
    assert boss["pre"]["count"] <= 79 and boss["pre"]["cap"] == 79 and not boss["pre"]["boss"], boss
    assert boss["boundary"]["time"] == 180 and boss["boundary"]["count"] <= 80, boss
    assert boss["boundary"]["boss"] and boss["boundary"]["closed"] and boss["boundary"]["cap"] == 80, boss
    assert boss["sector"] == 2 and boss["power"], boss
    expired = with_steps(page, """step => {
        const e=G.Expedition,p=G.Game.player;
        for(const window of [28,56,84,112]){
            step(window+.02);
            const r=G.RiftExpedition.state;
            if(r.portal?.status!=='open')continue;
            // Reach the portal only when its window has fully expired.
            const old={x:p.x,y:p.y};step(window+19.95);
            p.x=p._px=r.portal.x;p.y=p._py=r.portal.y;
            step(window+20.12);
            p.x=p._px=old.x;p.y=p._py=old.y;
            const after=G.RiftExpedition.state;
            return {window,id:after.portal.id,status:after.portal.status, active:after.active,
                notice: after.notice, wins:G.RiftPowers.state.wins};
        }
        return null;
    }""")
    assert expired and expired["status"] == "expired" and not expired["active"], expired
    assert expired["wins"] == 1 and "cerrada" in expired["notice"], expired
    assert not errors, errors
    return {"viewport": page.viewport_size, "intro": early, "entry": entry, "reward": victory,
            "exit": boss, "expired": expired, "frames": {"portal": portal_frames, "room": room_frames,
                                                     "late_horde": horde_frames}, "page_errors": errors}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with socket.socket() as reserved:
        reserved.bind(("127.0.0.1", 0))
        port = reserved.getsockname()[1]
    url = f"http://127.0.0.1:{port}/"
    server = subprocess.Popen(["node", "tools/serve-local.js"], cwd=ROOT, text=True,
                              stdout=subprocess.PIPE, env={**os.environ, "SCP_PORT": str(port)})
    try:
        assert url in server.stdout.readline()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.environ.get("SCP_TEST_CHROMIUM"))
            page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            result = run(page, url)
            browser.close()
        output = json.dumps(result, ensure_ascii=False, indent=2)
        (OUT / "browser.json").write_text(output + "\n", encoding="utf-8")
        print(output)
    finally:
        server.terminate()
        server.wait(timeout=5)


if __name__ == "__main__":
    main()
