from smoke import run


def race(tab, url, shots):
    def tap(button):
        tab.tap(*tab.js(f"""(() => {{
          const r = el('{button}').getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        }})()"""))

    def loaded():
        tab.js("""(async () => {
          if (document.readyState !== "complete") await new Promise(r => addEventListener("load", r));
          await document.fonts.ready;
          advance(1);
        })()""")
        assert tab.js("[mode, innerWidth, innerHeight, devicePixelRatio]") == ["menu", 390, 844, 3]

    for domain in ["Page", "Runtime", "Log", "Network"]:
        tab.call(f"{domain}.enable")
    tab.call("Emulation.setDeviceMetricsOverride", width=390, height=844, mobile=True, deviceScaleFactor=3)
    tab.call("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=5)
    tab.call("Page.addScriptToEvaluateOnNewDocument", source="""
        let pending, stamp = 1000;
        window.requestAnimationFrame = cb => pending = cb;
        function advance(n) {
          for (let i = 0; i < n; i++) pending(stamp += 100);
        }
    """)
    tab.call("Page.navigate", url=url)
    loaded()
    tab.shot(shots, "menu")
    assert tab.js("""(() => {
      const idle = newRace();
      for(let i=0; i<18000 && idle.z<finish; i++) tick(idle,0,1/120,()=>{});
      return idle.z>=finish && !idle.won;
    })()"""), "Steering should be necessary to win"
    assert tab.js("""[.20, .12].map(gap => {
      const race=newRace();
      Object.assign(race, {z:finish-.08, x:-5.5, speed:18});
      Object.assign(race.rivals[4], {z:finish-gap, speed:40});
      tick(race,0,1/120,()=>{});
      return race.won;
    })""") == [True, False], "Photo finishes should compare crossing times, not overshoot"
    tap("start")
    assert tab.js("advance(10); mode") == "count"
    assert tab.js("advance(31); mode") == "race"
    assert tab.js("audio?.resume().then(() => audio.state)") == "running"
    tap("sound")
    assert tab.js("advance(1); !enabled && volume.gain.value===0")
    tap("pause")
    assert tab.js("const frozen=car.time; advance(10); mode==='paused' && car.time===frozen")
    tap("again")
    assert tab.js("advance(2); mode==='race' && car.time>frozen")

    seen = set()
    directions = set()
    held = 0
    for _ in range(600):
        mode, x, target, lap, boost, bump = tab.js("""(() => {
          advance(2);
          const next = pads.find(([at]) => wrap(at-car.z)<45);
          return [mode, car.x, next?.[1] || 0, el('lap').textContent, car.boost, car.bump];
        })()""")
        if mode == "done":
            break
        if boost:
            seen.add("boost")
        if bump:
            seen.add("bump")
        if "turn" not in seen and tab.js("car.z>95"):
            tab.shot(shots, "turn")
            seen.add("turn")
        seen.add(lap)
        steer = 0 if abs(x-target) < 1.3 else (1 if target > x else -1)
        if held != steer:
            if held:
                tab.call("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[])
            held = steer
            if held:
                tab.call("Input.dispatchTouchEvent", type="touchStart",
                         touchPoints=[{"x": 330 if held > 0 else 60, "y": 778}])
                directions.add(held)
                assert tab.js("steer()") == held
    if held:
        tab.call("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[])
    assert directions == {-1, 1}
    assert seen == {"turn", "boost", "bump", "LAP 1/3", "LAP 2/3", "LAP 3/3"}, seen
    assert tab.js("mode==='done' && car.won && record===car.time"), tab.js("[mode, car.rank]")
    best = tab.js("record")
    tab.shot(shots, "finish")
    print(f"Touch race won in {best:.2f}s. Countdown, mute, pause, boosts, bumps and laps passed.")
    tap("again")
    assert tab.js("advance(32); mode==='race' && car.rank===6 && car.time<1")
    assert tab.js("""navigator.serviceWorker.ready.then(async reg => {
      const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('tito-turbo:'+reg.scope)));
      return reg.scope===location.href && (await cache.keys()).length===11;
    })""")
    tab.call("Network.emulateNetworkConditions", offline=True, latency=0,
             downloadThroughput=0, uploadThroughput=0)
    tab.call("Page.reload")
    loaded()
    assert tab.js("[record, enabled, !!navigator.serviceWorker.controller]") == [best, False, True]
    tap("start")
    assert tab.js("advance(40); mode==='race'")
    assert tab.js("""(() => {
      const previous=record;
      save("record",previous-2);
      car.time=previous-1;
      eventSound("finish");
      const kept=record===previous-2 && Number(read("record"))===record;
      save("record",previous);
      return kept;
    })()"""), "A faster time saved in another tab should survive"
    assert not tab.errors, tab.errors
    print("Restart, offline launch, record and mute persistence passed without console errors.")


if __name__ == "__main__":
    run(race)
