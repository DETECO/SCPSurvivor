"""Real browser WebAudio lifecycle, with measurable PCM seam; not a physical-phone listening test."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json

ROOT = Path(__file__).resolve().parents[1]
PROBE = """(() => {
 window.qaMenu = [];
 const AC = window.AudioContext || window.webkitAudioContext;
 const makeSource = AC.prototype.createBufferSource;
 AC.prototype.createBufferSource = function (...args) {
   const n = makeSource.apply(this, args), start = n.start.bind(n), stop = n.stop.bind(n);
   let entry = null;
   n.start = (...params) => {
     if (n.loop && n.buffer?.duration >= 50 && n.loopStart > 0) {
       entry = {source:n, originalOffset:params[1], ended:false, stopped:false};
       qaMenu.push(entry);
       // Time-compress the test to the first loop seam, but keep native DSP.
       params[1] = n.loopEnd - .25;
       n.addEventListener('ended', () => {entry.ended = true});
     }
     return start(...params);
   };
   n.stop = (...params) => {
     if(entry) entry.stopped = true;
     return stop(...params);
   };
   return n;
 };
})();"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass

def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    records = []
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True)
            try:
                for w,h in [(390,844),(844,390),(1280,900)]:
                    c = b.new_context(viewport={'width':w,'height':h},has_touch=w<900)
                    c.add_init_script(PROBE)
                    p = c.new_page()
                    errors = []
                    p.on('pageerror', lambda e: errors.append(str(e)))
                    p.goto(f'http://127.0.0.1:{server.server_port}/index.html?prueba=combate-v2')
                    p.wait_for_selector('#operations-menu:visible')
                    p.locator('[data-screen="home"] [data-open-screen="settings"]').click()
                    try:
                        p.wait_for_function("()=>qaMenu.length===1&&!qaMenu[0].ended&&G.Audio.running",timeout=15000)
                    except Exception as error:
                        diagnostic=p.evaluate("""() => ({sourceCount:qaMenu.length,track:G.Audio.track,running:G.Audio.running,gameState:G.Game.state,muted:G.Audio.settings.muted})""")
                        raise AssertionError('Menu audio did not start: '+json.dumps(diagnostic)) from error
                    initial=p.evaluate("""() => {
                      const n=qaMenu[0].source,b=n.buffer,s=Math.round(n.loopStart*b.sampleRate),end=b.length;
                      const seams=[];
                      for(let ch=0;ch<b.numberOfChannels;ch++){
                        const d=b.getChannelData(ch);
                        seams.push(Math.abs(d[end-1]-d[s]));
                      }
                      return {duration:b.duration,sampleRate:b.sampleRate,loop:n.loop,loopStart:n.loopStart,loopEnd:n.loopEnd,
                        sourceOffset:qaMenu[0].originalOffset,seams,track:G.Audio.track,audioContextRunning:G.Audio.running};
                    }""")
                    assert abs(initial['duration']-60) < .001
                    assert initial['loop'] and abs(initial['loopStart']-2.5) < .001
                    assert initial['loopEnd'] == initial['duration'] and initial['sourceOffset']==initial['loopStart']
                    assert max(initial['seams']) < .02 and initial['track']=='village' and initial['audioContextRunning']
                    # Captures real output after the offset-instrumented native loop crosses its boundary.
                    levels=p.evaluate("()=>G.Audio.debugMeter(850)")
                    assert levels['rms'] > .001 and not p.evaluate('qaMenu[0].ended')
                    p.evaluate("G.Audio.setVolume('music',.2);G.Audio.toggleMute()")
                    assert p.evaluate('G.Audio.settings.muted&&G.Audio.settings.music===.2')
                    p.evaluate('G.Audio.toggleMute()')
                    p.locator('[data-screen="settings"] button[data-open-screen="home"]').last.click()
                    p.click('#btn-technical-start')
                    p.wait_for_function("()=>G.Game.state==='playing'")
                    p.wait_for_function("()=>qaMenu[0].ended&&G.Audio.track!=='village'")
                    p.evaluate('G.Game.togglePause()')
                    assert p.evaluate('qaMenu[0].ended')
                    p.evaluate('G.Game.toUI()')
                    p.wait_for_function('()=>qaMenu.length===2&&!qaMenu[1].ended')
                    assert p.evaluate("qaMenu[0].source.buffer===qaMenu[1].source.buffer&&qaMenu[0].stopped&&G.Audio.track==='village'")
                    assert not errors,errors
                    records.append({'status':'PASS','viewport':[w,h],**initial,'activeInstances':1,'nativeLoopBoundaryPassed':True,
                        'loopOutput':levels,'muteVolumePassed':True,'stoppedInGameAndPause':True,'reusedDecodedBufferOnReturn':True})
                    c.close()
            finally:
                b.close()
    finally:
        server.shutdown()
        server.server_close()
    out=ROOT/'tests/artifacts/rev-est-0006/audio'
    out.mkdir(parents=True,exist_ok=True)
    (out/'browser.json').write_text(json.dumps({'status':'PASS','records':records,'humanListening':False,'physicalPhone':False,
        'method':'Real local Chromium WebAudio routing and native loop; PCM seam measurement and nonzero RMS after start-offset probe.'},indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':'PASS','scenarios':len(records)}))

if __name__=='__main__':
    main()
