// Voice dictation (switched off by default; see VOICE_ENABLED in index.html).
// Records audio, sends it to the parse-voice Netlify Function (Gemini), and hands the
// parsed fields back through onResult(data). Needs GEMINI_API_KEY on Netlify.
(function (root) {
  const VOICE_HTML = `
  <!-- VOICE -->
  <section id="voice">
    <div class="card center">
      <h2>Voice Billing</h2>
      <p class="muted" id="micHint">Tap the microphone and dictate the buyer, bill number, PO, phone and each item (qty, description, rate, tax %).</p>
      <button class="mic" id="micBtn" aria-label="Record">🎙️</button>
      <div id="recTime" class="muted"></div>
      <audio id="playback" controls class="hidden"></audio>
      <div id="pinWrap" class="hidden" style="max-width:260px;margin:0 auto 12px;text-align:left">
        <label for="pin">App PIN</label>
        <input id="pin" type="password" inputmode="numeric" autocomplete="off">
      </div>
      <button class="primary block hidden" id="parseBtn">✨ Click to Generate Invoice</button>
      <div id="voiceMsg" class="note err hidden" style="margin-top:12px"></div>
    </div>
  </section>
`;

  function init(container, onResult) {
    container.insertAdjacentHTML('afterbegin', VOICE_HTML);
    const $ = (id) => document.getElementById(id);
    const fillFromVoice = onResult;

    let recorder = null, chunks = [], wavB64 = null, timer = null, started = 0;
    const MAX_SECONDS = 180;

    function showVoiceMsg(t) { $('voiceMsg').textContent = t; $('voiceMsg').classList.toggle('hidden', !t); }

    $('micBtn').onclick = async () => {
      if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
      showVoiceMsg('');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = []; wavB64 = null;
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          clearInterval(timer);
          $('micBtn').classList.remove('rec'); $('micBtn').textContent = '🎙️';
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          $('playback').src = URL.createObjectURL(blob); $('playback').classList.remove('hidden');
          $('recTime').textContent = 'Preparing audio…';
          try {
            wavB64 = await toWavBase64(blob);
            $('recTime').textContent = 'Recorded. Tap the mic again to re-record.';
            $('parseBtn').classList.remove('hidden');
          } catch (err) {
            showVoiceMsg('Could not read the recording: ' + err.message);
            $('recTime').textContent = '';
          }
        };
        recorder.start();
        started = Date.now();
        $('micBtn').classList.add('rec'); $('micBtn').textContent = '■';
        $('parseBtn').classList.add('hidden'); $('playback').classList.add('hidden');
        timer = setInterval(() => {
          const s = Math.floor((Date.now() - started) / 1000);
          $('recTime').textContent = 'Recording… ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' (tap to stop)';
          if (s >= MAX_SECONDS) recorder.stop();
        }, 250);
      } catch (err) {
        showVoiceMsg('Microphone not available: ' + err.message);
      }
    };

    // Re-encode whatever the browser recorded (webm/mp4) as 16 kHz mono WAV — a format Gemini always accepts.
    async function toWavBase64(blob) {
      const buf = await blob.arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const decoded = await new Promise((res, rej) => ctx.decodeAudioData(buf, res, rej));
      ctx.close && ctx.close();
      const rate = 16000;
      const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * rate), rate);
      const src = off.createBufferSource(); src.buffer = decoded; src.connect(off.destination); src.start();
      const rendered = await off.startRendering();
      const pcm = rendered.getChannelData(0);
      const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
      const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
      out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
      out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
      w(36, 'data'); out.setUint32(40, pcm.length * 2, true);
      for (let i = 0; i < pcm.length; i++) {
        const s = Math.max(-1, Math.min(1, pcm[i])); out.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      }
      const bytes = new Uint8Array(out.buffer); let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    }

    function savedPin() { try { return localStorage.getItem('invoicePin') || ''; } catch (e) { return ''; } }
    $('pin').value = savedPin();

    $('parseBtn').onclick = async () => {
      if (!wavB64) return;
      const btn = $('parseBtn'); btn.disabled = true; btn.textContent = 'Processing voice data…';
      showVoiceMsg('');
      try {
        const pin = $('pin').value.trim();
        const r = await fetch('/api/parse-voice', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audio: wavB64, mimeType: 'audio/wav', pin: pin })
        });
        const data = await r.json().catch(() => ({}));
        if (r.status === 401) { $('pinWrap').classList.remove('hidden'); throw new Error('Enter the app PIN and try again.'); }
        if (!r.ok) throw new Error(data.error || ('Server error ' + r.status));
        try { if (pin) localStorage.setItem('invoicePin', pin); } catch (e) {}
        fillFromVoice(data);
      } catch (err) {
        showVoiceMsg('Error compiling invoice: ' + err.message);
      } finally {
        btn.disabled = false; btn.textContent = '✨ Click to Generate Invoice';
      }
    };
  }

  root.VoiceMode = { init: init };
})(window);
