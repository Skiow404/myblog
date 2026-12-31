// A two-second, 24 fps edit. One clock drives the playhead, frames and three drum hits.
(window.tideMount || ((_, start) => start(new AbortController().signal)))('cut', signal => {
  'use strict';
  const edit = document.querySelector('#skiow-about .editing');
  const find = selector => edit.querySelector(selector);
  const toggle = find('[data-scenelet=cut]');
  const deck = find('#sk-cuts');
  const audioButton = find('.unmute');
  const transport = find('.replay');
  const slider = find('.trim');
  const monitor = find('.monitor');
  const align = find('.align-beat');
  const pulses = [...edit.querySelectorAll('.pulse')];
  const beats = [8, 24, 40];
  const fps = 24;
  const duration = 48;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pending = 0, raf = 0, since = 0, frame = 0;
  let audio, sample, gain, audible = false;
  const playing = new Set();

  function showFrame(position) {
    frame = position;
    const at = frame % duration;
    deck.style.setProperty('--head', at / duration * 100 + '%');
    monitor.classList.toggle('boat-shot', at >= beats[1] + Number(slider.value));
    pulses.forEach((pulse, i) => pulse.classList.toggle('hit', at >= beats[i] && at < beats[i] + 3.5));
  }
  function showOffset() {
    const n = Number(slider.value);
    const note = n === 0 ? '正好踩点' : (n < 0 ? '早了 ' : '晚了 ') + Math.abs(n) + ' 帧';
    deck.style.setProperty('--at', (beats[1] + n) / duration * 100 + '%');
    deck.classList.toggle('lined', n === 0);
    slider.setAttribute('aria-valuetext', note);
    find('.timing').textContent = note;
    align.textContent = n === 0 ? '再错开 5 帧' : '对齐鼓点';
  }
  function playbackButton(isPlaying) {
    transport.setAttribute('aria-label', isPlaying ? '暂停预览' : '播放预览');
    transport.querySelector('path').setAttribute('d', isPlaying ? 'M7 5V19M17 5V19' : 'M6 4L19 12L6 20Z');
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    playing.forEach(node => { node.stop(); node.disconnect(); });
    playing.clear();
    playbackButton(false);
  }
  function time() {
    return audible ? audio.currentTime : performance.now() / 1000;
  }
  function play(from = 0) {
    pause();
    if (deck.hidden || document.hidden) return;
    const loops = reduced.matches ? 1 : 3;
    since = time() - from / fps;
    if (audible) {
      for (let loop = 0; loop < loops; ++loop) {
        for (const beat of beats) {
          const hit = beat + loop * duration;
          if (hit < from) continue;
          const source = audio.createBufferSource();
          source.buffer = sample;
          source.connect(gain);
          playing.add(source);
          source.onended = () => { source.disconnect(); playing.delete(source); };
          source.start(since + hit / fps);
        }
      }
    }
    playbackButton(true);
    function step() {
      const position = Math.max(0, (time() - since) * fps);
      if (position >= duration * loops) {
        pause();
        showFrame(0);
        return;
      }
      showFrame(position);
      raf = requestAnimationFrame(step);
    }
    step();
  }
  function sound(on) {
    audible = on;
    audioButton.setAttribute('aria-pressed', String(on));
    audioButton.setAttribute('aria-label', on ? '关闭鼓声' : '开启鼓声');
  }
  function stop() {
    ++pending;
    pause();
    sound(false);
    audioButton.disabled = false;
    if (audio?.state === 'running') audio.suspend().catch(() => {});
  }
  audioButton.addEventListener('click', async () => {
    if (audible) {
      const resume = !!raf;
      stop();
      if (resume) play(frame);
      return;
    }
    // Load the single drum sample only after an explicit user gesture.
    const request = ++pending;
    audioButton.disabled = true;
    try {
      if (!audio) {
        audio = new AudioContext();
        gain = audio.createGain();
        gain.gain.value = .56;
        gain.connect(audio.destination);
      }
      await audio.resume();
      if (!sample) {
        const response = await fetch(deck.dataset.drum);
        if (!response.ok) throw new Error('Drum sample unavailable');
        sample = await audio.decodeAudioData(await response.arrayBuffer());
      }
      if (pending !== request) return;
      sound(true);
      play();
    } catch {
      if (pending !== request) return;
      stop();
      audioButton.setAttribute('aria-label', '鼓声加载失败，点击重试');
      audioButton.querySelector('span').textContent = '重试';
    } finally {
      if (pending === request) {
        audioButton.disabled = false;
        audioButton.querySelector('span').textContent = '鼓声';
      }
    }
  });
  toggle.addEventListener('click', () => {
    const open = deck.hidden;
    deck.hidden = find('.edit-tools').hidden = !open;
    find('.takes p').hidden = open;
    toggle.setAttribute('aria-expanded', String(open));
    edit.classList.toggle('preview', open);
    stop();
    showOffset();
    showFrame(0);
    if (open && !reduced.matches) play();
  });
  transport.addEventListener('click', () => raf ? pause() : play(frame));
  align.addEventListener('click', () => {
    slider.value = Number(slider.value) ? 0 : 5;
    showOffset();
    play();
  });
  slider.addEventListener('input', () => {
    pause();
    showOffset();
    showFrame(beats[1]);
  });
  slider.addEventListener('change', () => play());
  find('.soundtrack').addEventListener('pointerdown', e => {
    if (e.target === slider || e.button !== 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    slider.value = Math.round((e.clientX - box.left) / box.width * duration) - beats[1];
    slider.focus({preventScroll:true});
    showOffset();
    play();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, {signal});
  signal.addEventListener('abort', () => { stop(); audio?.close().catch(() => {}); });
  window.addEventListener('pagehide', stop, {signal});
});
