(() => {
  const states = [0b00, 0b01, 0b11, 0b10];
  const history = [0];
  let stateIndex = 0;
  let count = 0;
  let direction = 0;
  let bounceEvents = 0;

  const $ = (id) => document.getElementById(id);
  const countOutput = $('count');
  const stateOutput = $('state');
  const directionOutput = $('direction');
  const phaseOutput = $('phaseText');
  const waveA = $('waveA').querySelector('path');
  const waveB = $('waveB').querySelector('path');
  const bounceToggle = $('bounceToggle');
  const decoderMode = $('decoderMode');

  function currentBits() {
    const value = states[stateIndex];
    return { a: (value >> 1) & 1, b: value & 1, text: value.toString(2).padStart(2, '0') };
  }

  function makePath(bitIndex) {
    const width = 560;
    const height = 80;
    const left = 0;
    const right = width;
    const step = width / Math.max(1, history.length - 1);
    let d = '';
    history.forEach((entry, i) => {
      const bit = bitIndex === 1 ? (entry >> 1) & 1 : entry & 1;
      const x = Math.round(i * step);
      const y = bit ? 19 : 60;
      if (i === 0) d = `M${left} ${y}`;
      else {
        const prevBit = bitIndex === 1 ? (history[i - 1] >> 1) & 1 : history[i - 1] & 1;
        d += ` H${x} V${y}`;
        if (prevBit === bit) d = d.replace(` H${x} V${y}`, ` H${x}`);
      }
    });
    if (history.length === 1) d += ` H${right}`;
    return d;
  }

  function update() {
    const bits = currentBits();
    countOutput.value = count > 0 ? `+${count}` : String(count);
    countOutput.textContent = count > 0 ? `+${count}` : String(count);
    stateOutput.textContent = bits.text;
    $('valueA').textContent = `${bits.a} / ${bits.a ? 'HIGH' : 'LOW'}`;
    $('valueB').textContent = `${bits.b} / ${bits.b ? 'HIGH' : 'LOW'}`;
    $('ledA').classList.toggle('on', bits.a === 1);
    $('ledB').classList.toggle('on', bits.b === 1);
    directionOutput.textContent = direction > 0 ? '時計回り' : direction < 0 ? '反時計回り' : '停止中';
    phaseOutput.textContent = `${history.length - 1}回の信号変化を記録`;
    waveA.setAttribute('d', makePath(1));
    waveB.setAttribute('d', makePath(0));
    $('knob').style.setProperty('--turn', `${count * 18}deg`);

    const noisy = bounceToggle.checked;
    $('bounceWave').classList.toggle('active', noisy);
    $('bounceStatus').textContent = noisy ? 'CONTACT BOUNCE / チャタリングあり' : 'CLEAN / 理想信号';
    if (!noisy) {
      $('bounceExplanation').textContent = '今は信号が一度ずつ切り替わる理想状態です。上のシミュレーターで1段進めてみてください。';
      $('bounceResult').textContent = '読み取り：安定';
    } else if (decoderMode.value === 'edge') {
      $('bounceExplanation').textContent = 'A相の立ち上がり付近に短い揺れを加えます。揺れも別の立ち上がりとして数えると、回転量を多く見積もる場合があります。';
      $('bounceResult').textContent = `単純エッジ読み：余分な変化が出る場合あり · 試行 ${bounceEvents}`;
    } else {
      $('bounceExplanation').textContent = 'A/Bの状態遷移を照合します。短い揺れは無効遷移として除外できますが、速い回転や取りこぼしがあるとカウントが少なくなる場合があります。';
      $('bounceResult').textContent = `状態遷移読み：不正な飛びを除外 · 試行 ${bounceEvents}`;
    }
  }

  function turn(step) {
    direction = step;
    stateIndex = (stateIndex + step + states.length) % states.length;
    const newState = states[stateIndex];
    const oldState = history[history.length - 1];
    const aRose = ((oldState >> 1) & 1) === 0 && ((newState >> 1) & 1) === 1;
    let delta = step;
    if (bounceToggle.checked) {
      bounceEvents += 1;
      if (decoderMode.value === 'edge' && aRose) delta += 1;
      if (decoderMode.value === 'quadrature' && bounceEvents % 3 === 0) delta = 0;
    }
    count += delta;
    history.push(newState);
    if (history.length > 12) history.shift();
    $('simHint').textContent = bounceToggle.checked
      ? 'チャタリングは説明用の模式的な揺れです。読み取り方式を切り替えて、結果の違いを確認してください。'
      : '1回押すと信号が1状態分進みます。順番を逆にするとカウントも逆向きになります。';
    update();
  }

  $('cw').addEventListener('click', () => turn(1));
  $('ccw').addEventListener('click', () => turn(-1));
  $('reset').addEventListener('click', () => {
    count = 0; direction = 0; stateIndex = 0; bounceEvents = 0; history.splice(0, history.length, 0); update();
  });
  bounceToggle.addEventListener('change', update);
  decoderMode.addEventListener('change', update);
  $('showAnswer').addEventListener('click', (event) => {
    const answer = $('answer');
    answer.hidden = !answer.hidden;
    event.currentTarget.setAttribute('aria-expanded', String(!answer.hidden));
    event.currentTarget.textContent = answer.hidden ? '答えを見る' : '答えを隠す';
  });

  // The simulator buttons are native controls, so Tab/Enter/Space work without custom key handling.
  update();
})();
