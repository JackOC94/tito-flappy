import argparse
import base64
import json
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen

from websockets.sync.client import connect


class Tab:
    def __init__(self, socket):
        self.socket = socket
        self.id = 0
        self.errors = []

    def call(self, method, **params):
        self.id += 1
        self.socket.send(json.dumps({"id": self.id, "method": method, "params": params}))
        while True:
            message = json.loads(self.socket.recv(timeout=15))
            if message.get("id") == self.id:
                assert "error" not in message, message
                return message.get("result", {})
            name = message.get("method")
            data = message.get("params", {})
            if (name == "Runtime.exceptionThrown"
                    or name == "Log.entryAdded" and data["entry"]["level"] == "error"
                    or name == "Runtime.consoleAPICalled" and data["type"] == "error"):
                self.errors.append(message)

    def js(self, expression):
        result = self.call("Runtime.evaluate", expression=expression, returnByValue=True,
                           awaitPromise=True)
        assert "exceptionDetails" not in result, result
        return result["result"].get("value")

    def tap(self, x, y):
        self.call("Input.dispatchTouchEvent", type="touchStart", touchPoints=[{"x": x, "y": y}])
        self.call("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[])

    def shot(self, directory, name):
        if directory:
            data = self.call("Page.captureScreenshot", format="png")["data"]
            (directory / f"{name}.png").write_bytes(base64.b64decode(data))


def smoke(tab, url, shots):
    for domain in ["Page", "Runtime", "Log", "Network"]:
        tab.call(f"{domain}.enable")
    tab.call("Emulation.setDeviceMetricsOverride", width=390, height=844, deviceScaleFactor=3,
             mobile=True, screenOrientation={"type": "portraitPrimary", "angle": 0})
    tab.call("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=5)
    tab.call("Page.addScriptToEvaluateOnNewDocument", source="""
      let callbacks = [], stamp = 1000, seed = 7;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
      window.requestAnimationFrame = callback => callbacks.push(callback);
      function advance(n, hz = 120) {
        for (let i = 0; i < n; i++) {
          const batch = callbacks;
          callbacks = [];
          stamp += 1000 / hz;
          for (const callback of batch) callback(stamp);
        }
      }
    """)
    tab.call("Page.navigate", url=url)
    tab.js("""new Promise(resolve => {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', resolve, {once: true});
    })""")
    tab.js("advance(1)")
    assert tab.js("[state, innerWidth, innerHeight, devicePixelRatio]") == ["ready", 390, 844, 3]
    tab.shot(shots, "get-ready")
    print("GET READY renders at 390x844 with DPR 3.")
    assert tab.js("""(() => {
      const pipe = { x: 15, center: 250, gap: 100 };
      const clearsExit = !touchesPipe(pipe, 210, -.32);
      pipe.x = 60;
      return clearsExit && touchesPipe(pipe, 210, -.32) && touchesPipe(pipe, 294, -.32);
    })()"""), "A flap past the pipe should clear it; direct hits should collide"

    tab.tap(195, 435)
    assert tab.js("state") == "playing"
    assert tab.js("audio?.resume().then(() => audio.state)") == "running"
    playing_shot = False
    for _ in range(330):
        phase, current_score, dog_y, speed, target_y, pipe_x = tab.js("""(() => {
          advance(8);
          const nextPipe = pipes.find(pipe => !pipe.scored);
          return [state, score, y, velocity, nextPipe?.center, nextPipe?.x];
        })()""")
        assert phase == "playing", (phase, current_score, dog_y, speed, target_y, pipe_x)
        if pipe_x < 139 and not playing_shot:
            tab.shot(shots, "playing")
            playing_shot = True
        if current_score >= 10:
            break
        if dog_y > target_y + 13 and speed > -105:
            tab.tap(195, 435)
    assert current_score == 10
    tab.js("advance(280)")
    assert tab.js("[state, score, best, medal()?.name, localStorage.getItem(BEST_KEY)]") == [
        "over", 10, 10, "BRONZE", "10",
    ]
    assert tab.js("""[9, 10, 19, 20, 29, 30, 39, 40].map(n => {
      const savedScore = score;
      score = n;
      const result = medal()?.name;
      score = savedScore;
      return result;
    })""") == [None, "BRONZE", "BRONZE", "SILVER", "SILVER", "GOLD", "GOLD", "PLATINUM"]
    tab.shot(shots, "game-over")
    print("Touch play crossed 10 pipes, recorded a bronze medal, and saved the best score.")

    play_x, play_y = tab.js("""(() => {
      const { x, y, width, height } = action.getBoundingClientRect();
      return [x + width / 2, y + height / 2];
    })()""")
    tab.tap(play_x, play_y)
    assert tab.js("[state, score, best]") == ["playing", 0, 10]
    tab.js("advance(32, 60)")
    at_sixty = tab.js("[y, velocity, pipes[0].x]")
    tab.js("advance(280)")
    assert tab.js("state") == "over"
    tab.tap(play_x, play_y)
    tab.js("advance(64, 120)")
    at_one_twenty = tab.js("[y, velocity, pipes[0].x]")
    assert all(abs(first - second) <= tick for first, second, tick in
               zip(at_sixty, at_one_twenty, [4, 7, 0.875])), (at_sixty, at_one_twenty)
    assert tab.js("[visualViewport.scale, scrollX, scrollY]") == [1, 0, 0]
    print("Restart works twice; 60 and 120 Hz agree within one physics tick, with no touch zoom or scroll.")

    tab.js("""navigator.serviceWorker.ready.then(() => {
      if (navigator.serviceWorker.controller) return true;
      return new Promise(resolve => navigator.serviceWorker.addEventListener(
        'controllerchange', () => resolve(true), {once: true}));
    })""")
    tab.call("Network.emulateNetworkConditions", offline=True, latency=0,
             downloadThroughput=0, uploadThroughput=0)
    tab.call("Page.reload")
    assert tab.js("""new Promise(resolve => {
      const check = () => resolve([state, best, Boolean(navigator.serviceWorker.controller)]);
      if (document.readyState === 'complete') check();
      else window.addEventListener('load', check, {once: true});
    })""") == ["ready", 10, True]
    tab.js("advance(1)")
    tab.tap(195, 435)
    assert tab.js("state") == "playing"
    assert not tab.errors, tab.errors
    print("Subpath reload and play worked offline; no console errors.")


def run(test):
    parser = argparse.ArgumentParser()
    parser.add_argument("url")
    parser.add_argument("--chrome", default="http://127.0.0.1:9229")
    parser.add_argument("--shots", type=Path)
    args = parser.parse_args()
    target = json.load(urlopen(Request(f"{args.chrome}/json/new?{quote('about:blank')}", method="PUT")))
    try:
        with connect(target["webSocketDebuggerUrl"]) as ws:
            test(Tab(ws), args.url, args.shots)
    finally:
        urlopen(f"{args.chrome}/json/close/{target['id']}").close()


if __name__ == "__main__":
    run(smoke)
