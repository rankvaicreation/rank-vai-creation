/* Rank Vai Creation — private meeting translator.
   Gemini 4 Live Translate (ephemeral token via /api/live-token?purpose=translator).
   Dual output: the same translated PCM plays to the monitor device (Janu
   hears it on his laptop/headphone) AND to the Zoom device (CABLE Input,
   which Zoom picks up as CABLE Output microphone). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $("status"), startBtn = $("startBtn"), transcriptEl = $("transcript");
  var micSelect = $("micSelect"), monitorSelect = $("monitorSelect"), zoomSelect = $("zoomSelect");

  var direction = "bn-en"; // or "en-bn"
  var ws = null, live = false, setupDone = false, starting = false;
  var micStream = null, micCtx = null, micNode = null;
  var srcLine = null, dstLine = null, startedAt = 0, timerInt = null;
  var monitorMuted = false;

  /* ---------- dual outputs ---------- */
  function makeOutput() {
    var ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
    var gain = ctx.createGain();
    gain.connect(ctx.destination);
    return { ctx: ctx, gain: gain, playAt: 0, sources: [] };
  }
  var monitor = null, zoomOut = null;
  function ensureOutputs() {
    if (!monitor) monitor = makeOutput();
    if (!zoomOut) zoomOut = makeOutput();
    applyMonitorVolume();
  }
  function applyMonitorVolume() {
    if (monitor) monitor.gain.gain.value = monitorMuted ? 0 : ($("monitorVol").value / 100);
  }
  function setSink(output, deviceId, label) {
    if (!output) return;
    if (output.ctx.setSinkId) {
      output.ctx.setSinkId(deviceId || "").catch(function () {
        setStatus("⚠️ " + label + " ডিভাইসটা বসানো গেল না — ডিফল্ট স্পিকারেই বাজবে।", "error");
      });
    }
  }
  function playOn(output, samples) {
    var ctx = output.ctx;
    if (ctx.state === "suspended") ctx.resume().catch(function () {});
    var buf = ctx.createBuffer(1, samples.length, 24000);
    buf.getChannelData(0).set(samples);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(output.gain);
    var now = ctx.currentTime;
    if (output.playAt < now) output.playAt = now + 0.06;
    src.start(output.playAt);
    output.playAt += buf.duration;
    output.sources.push(src);
    src.onended = function () {
      output.sources = output.sources.filter(function (s) { return s !== src; });
    };
  }
  function stopPlayback() {
    [monitor, zoomOut].forEach(function (o) {
      if (!o) return;
      o.sources.forEach(function (s) { try { s.stop(); } catch (e) {} });
      o.sources = []; o.playAt = 0;
    });
  }
  function playPCM(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var n = Math.floor(bytes.length / 2);
    var samples = new Float32Array(n);
    var view = new DataView(bytes.buffer, bytes.byteOffset, n * 2);
    for (var j = 0; j < n; j++) samples[j] = view.getInt16(j * 2, true) / 32768;
    ensureOutputs();
    playOn(monitor, samples);   // Janu hears it
    playOn(zoomOut, samples);   // Zoom hears it (CABLE Input)
  }

  /* ---------- UI helpers ---------- */
  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = kind || "";
  }
  function addLine(cls, label) {
    if (transcriptEl.querySelector(".hint")) transcriptEl.innerHTML = "";
    var d = document.createElement("div");
    d.className = "line " + cls;
    var b = document.createElement("b"); b.textContent = label + " ";
    d.appendChild(b);
    d.appendChild(document.createTextNode(""));
    transcriptEl.appendChild(d);
    transcriptEl.scrollTop = transcriptEl.scrollHeight;
    return d;
  }
  function appendLine(line, text) {
    line.lastChild.textContent += text;
    transcriptEl.scrollTop = transcriptEl.scrollHeight;
  }
  function srcLabel() { return direction === "bn-en" ? "তুমি (বাংলা):" : "ক্লায়েন্ট (English):"; }
  function dstLabel() { return direction === "bn-en" ? "অনুবাদ (English):" : "অনুবাদ (বাংলা):"; }

  /* ---------- devices ---------- */
  function fillSelect(sel, devices, keepValue) {
    var current = keepValue !== undefined ? keepValue : sel.value;
    sel.innerHTML = "";
    var def = document.createElement("option");
    def.value = ""; def.textContent = sel === micSelect ? "ডিফল্ট মাইক্রোফোন" : "ডিফল্ট স্পিকার";
    sel.appendChild(def);
    devices.forEach(function (d, i) {
      var o = document.createElement("option");
      o.value = d.deviceId;
      o.textContent = d.label || ("ডিভাইস " + (i + 1) + " (নাম দেখতে উপরের বাটন চাপো)");
      sel.appendChild(o);
    });
    if (current && devices.some(function (d) { return d.deviceId === current; })) sel.value = current;
    return devices;
  }
  function refreshDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve();
    return navigator.mediaDevices.enumerateDevices().then(function (all) {
      fillSelect(micSelect, all.filter(function (d) { return d.kind === "audioinput"; }));
      var outs = all.filter(function (d) { return d.kind === "audiooutput"; });
      fillSelect(monitorSelect, outs);
      fillSelect(zoomSelect, outs);
      var cable = outs.filter(function (d) { return /CABLE Input/i.test(d.label || ""); })[0];
      if (cable) {
        if (!zoomSelect.value) zoomSelect.value = cable.deviceId;
        $("cableHint").textContent = "✅ CABLE Input পাওয়া গেছে — Zoom-এর আউটপুটে বসানো আছে। Zoom-এর Microphone-এ CABLE Output রাখলেই English ওখানে যাবে।";
      } else {
        $("cableHint").textContent = "⚠️ CABLE Input পাওয়া যাচ্ছে না। VB-CABLE বসানো আছে কি না দেখো, তারপর উপরের বাটনে ডিভাইসের নাম দেখাও। CABLE ছাড়া Zoom-এ আওয়াজ যাবে না, শুধু ল্যাপটপে শুনবে।";
      }
    }).catch(function () {});
  }
  $("refreshDevices").addEventListener("click", function () {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      s.getTracks().forEach(function (t) { t.stop(); });
      refreshDevices();
    }).catch(function () {
      setStatus("মাইক্রোফোনের অনুমতি পাওয়া গেল না। ব্রাউজারের ঠিকানার পাশের আইকন থেকে Microphone Allow করো।", "error");
    });
  });
  monitorSelect.addEventListener("change", function () { ensureOutputs(); setSink(monitor, monitorSelect.value, "নিজের শোনার"); });
  zoomSelect.addEventListener("change", function () { ensureOutputs(); setSink(zoomOut, zoomSelect.value, "Zoom-এর"); });
  $("monitorVol").addEventListener("input", applyMonitorVolume);
  $("monitorMute").addEventListener("click", function () {
    monitorMuted = !monitorMuted;
    this.textContent = monitorMuted ? "নিজের শোনা চালু করো" : "নিজের শোনা বন্ধ করো";
    applyMonitorVolume();
  });
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener("devicechange", refreshDevices);
  }
  refreshDevices();

  /* ---------- direction ---------- */
  function setDirection(d) {
    direction = d;
    $("dirBnEn").classList.toggle("active", d === "bn-en");
    $("dirEnBn").classList.toggle("active", d === "en-bn");
    if (live) { stopSession(); startSession(); }
  }
  $("dirBnEn").addEventListener("click", function () { setDirection("bn-en"); });
  $("dirEnBn").addEventListener("click", function () { setDirection("en-bn"); });

  /* ---------- mic ---------- */
  function b64encode(buf) {
    var bytes = new Uint8Array(buf), s = "";
    for (var i = 0; i < bytes.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(s);
  }
  function startMic() {
    var audio = { echoCancellation: true, noiseSuppression: true, channelCount: 1 };
    if (micSelect.value) audio.deviceId = { exact: micSelect.value };
    return navigator.mediaDevices.getUserMedia({ audio: audio }).then(function (stream) {
      micStream = stream;
      micCtx = new (window.AudioContext || window.webkitAudioContext)();
      var src = micCtx.createMediaStreamSource(stream);
      micNode = micCtx.createScriptProcessor(4096, 1, 1);
      var inRate = micCtx.sampleRate;
      micNode.onaudioprocess = function (e) {
        if (!setupDone || !ws || ws.readyState !== 1) return;
        var input = e.inputBuffer.getChannelData(0);
        var ratio = inRate / 16000;
        var outLen = Math.floor(input.length / ratio);
        var pcm = new Int16Array(outLen);
        for (var i = 0; i < outLen; i++) {
          var v = input[Math.floor(i * ratio)];
          pcm[i] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
        }
        ws.send(JSON.stringify({
          realtimeInput: { audio: { data: b64encode(pcm.buffer), mimeType: "audio/pcm;rate=16000" } }
        }));
      };
      src.connect(micNode);
      micNode.connect(micCtx.destination);
      refreshDevices(); // labels now available
    });
  }

  /* ---------- session ---------- */
  function handleMessage(msg) {
    if (msg.setupComplete) {
      setupDone = true;
      startedAt = Date.now();
      setStatus("🟢 চালু আছে — " + (direction === "bn-en" ? "বাংলায় বলো, English বাজবে ল্যাপটপেও Zoom-এও।" : "English শুনলে বাংলায় বাজবে।"), "live");
      timerInt = setInterval(function () {
        var secs = Math.floor((Date.now() - startedAt) / 1000);
        var mm = String(Math.floor(secs / 60)).padStart(2, "0");
        var ss = String(secs % 60).padStart(2, "0");
        setStatus("🟢 চালু আছে (" + mm + ":" + ss + ") — " + (direction === "bn-en" ? "বাংলায় বলো।" : "English শোনো।"), "live");
      }, 1000);
      return;
    }
    if (msg.goAway) {
      setStatus("সংযোগটা শেষের দিকে — বন্ধ হলে আবার Start চাপো।", "error");
      return;
    }
    var sc = msg.serverContent;
    if (!sc) return;
    if (sc.interrupted) { stopPlayback(); }
    if (sc.inputTranscription && sc.inputTranscription.text) {
      if (!srcLine) srcLine = addLine("src", srcLabel());
      appendLine(srcLine, sc.inputTranscription.text);
    }
    if (sc.outputTranscription && sc.outputTranscription.text) {
      if (!dstLine) dstLine = addLine("dst", dstLabel());
      appendLine(dstLine, sc.outputTranscription.text);
    }
    if (sc.modelTurn && sc.modelTurn.parts) {
      sc.modelTurn.parts.forEach(function (part) {
        if (part.inlineData && part.inlineData.data) playPCM(part.inlineData.data);
      });
    }
    if (sc.turnComplete) { srcLine = null; dstLine = null; }
  }

  function cleanup() {
    live = false; setupDone = false; starting = false;
    if (timerInt) { clearInterval(timerInt); timerInt = null; }
    stopPlayback();
    if (micNode) { try { micNode.disconnect(); } catch (e) {} micNode = null; }
    if (micStream) { micStream.getTracks().forEach(function (t) { t.stop(); }); micStream = null; }
    if (micCtx) { try { micCtx.close(); } catch (e) {} micCtx = null; }
    if (ws) { var w = ws; ws = null; try { w.close(); } catch (e) {} }
    startBtn.disabled = false;
    startBtn.classList.remove("live");
    startBtn.textContent = "▶ চালু করো (Start)";
  }
  function stopSession() {
    cleanup();
    setStatus("বন্ধ করা হয়েছে। আবার চালু করতে Start চাপো।", "");
  }

  function startSession() {
    if (starting || live) return;
    starting = true;
    ensureOutputs();
    setSink(monitor, monitorSelect.value, "নিজের শোনার");
    setSink(zoomOut, zoomSelect.value, "Zoom-এর");
    if (monitor.ctx.state === "suspended") monitor.ctx.resume().catch(function () {});
    if (zoomOut.ctx.state === "suspended") zoomOut.ctx.resume().catch(function () {});
    startBtn.disabled = true;
    startBtn.textContent = "সংযোগ হচ্ছে…";
    setStatus("সংযোগ হচ্ছে… মাইক্রোফোনের অনুমতি চাইলে Allow করো।", "");

    fetch("/api/live-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose: "translator" })
    })
      .then(function (r) { if (!r.ok) throw new Error("token " + r.status); return r.json(); })
      .then(function (data) {
        var url = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=" + encodeURIComponent(data.token);
        ws = new WebSocket(url);
        var timer = setTimeout(function () {
          if (!setupDone) { cleanup(); setStatus("সংযোগ হতে দেরি হচ্ছে। ইন্টারনেট দেখে আবার Start চাপো।", "error"); }
        }, 20000);
        ws.onopen = function () {
          ws.send(JSON.stringify({
            setup: {
              model: data.model || "models/gemini-4-live-translate",
              generationConfig: {
                responseModalities: ["AUDIO"],
                translationConfig: {
                  targetLanguageCode: direction === "bn-en" ? "en" : "bn",
                  echoTargetLanguage: false
                },
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Arlo" } } }
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {}
            }
          }));
          startMic().catch(function () {
            clearTimeout(timer); cleanup();
            setStatus("মাইক্রোফোন পাওয়া গেল না। অনুমতি Allow করে আবার Start চাপো।", "error");
          });
        };
        ws.onmessage = function (ev) {
          var handle = function (text) {
            try { handleMessage(JSON.parse(text)); } catch (e) {}
            if (setupDone) {
              clearTimeout(timer);
              live = true; starting = false;
              startBtn.disabled = false;
              startBtn.classList.add("live");
              startBtn.textContent = "⏹ বন্ধ করো (Stop)";
            }
          };
          if (typeof ev.data === "string") handle(ev.data);
          else if (ev.data && ev.data.text) ev.data.text().then(handle);
        };
        ws.onerror = function () {};
        ws.onclose = function (ev) {
          clearTimeout(timer);
          var wasLive = live || setupDone;
          cleanup();
          if (wasLive) {
            setStatus("সংযোগ শেষ হয়ে গেছে (সময়সীমা বা নেটওয়ার্ক)। আবার Start চাপলেই চলবে।", "error");
          } else {
            setStatus("সংযোগ হয়নি (কোড " + ev.code + (ev.reason ? ": " + ev.reason : "") + ")। একটু পরে আবার Start চাপো। ফ্রি সীমা শেষ হলেও এমন হতে পারে।", "error");
          }
        };
      })
      .catch(function () {
        cleanup();
        setStatus("সার্ভার থেকে অনুমতি পাওয়া গেল না (ফ্রি সীমা/ব্যস্ত)। একটু পরে আবার Start চাপো।", "error");
      });
  }

  startBtn.addEventListener("click", function () {
    if (live || setupDone) stopSession();
    else startSession();
  });
})();
