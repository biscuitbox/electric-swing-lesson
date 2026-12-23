// 서버(Apps Script) 연결. API_URL이 비어 있으면 이 기기의 브라우저 저장소를 쓰는 미리 보기 모드.
(function () {
  const cfg = window.APP_CONFIG || {};
  const URL_ = (cfg.API_URL || '').trim();
  const DEMO_KEY = 'esl-demo-reports';

  const demoAll = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY) || '{}'); } catch (e) { return {}; } };
  const demoPut = (o) => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(o)); } catch (e) {} };

  // 가상 예시 반(10반): 서버로 보내지 않고 이 기기에서만 동작
  const SKEY = 'esl-sample';
  const isSample = (c) => !!window.SAMPLE && c === window.SAMPLE.cls;
  const sampleAll = () => {
    let ov = {}; try { ov = JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch (e) {}
    return window.SAMPLE.reports.map((r) => ov[r.grp] || r);
  };

  async function get(params) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(URL_ + (URL_.includes('?') ? '&' : '?') + q, { cache: 'no-store' });
    if (!res.ok) throw new Error('서버 응답 오류 (' + res.status + ')');
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || '서버 오류');
    return j;
  }

  window.API = {
    live: !!URL_,
    isSample,
    sampleReset() { try { Object.keys(localStorage).filter((k) => k === SKEY || k.startsWith('esl-draft|' + window.SAMPLE.cls)).forEach((k) => localStorage.removeItem(k)); } catch (e) {} },
    async info() {
      if (!URL_) return { codeRequired: false };
      return get({ action: 'info' });
    },
    async load(cls, grp) {
      if (isSample(cls)) return sampleAll().find((r) => r.grp === grp) || null;
      if (!URL_) return demoAll()[cls + '|' + grp] || null;
      return (await get({ action: 'load', cls, grp })).report;
    },
    async save(report, code) {
      if (isSample(report.cls)) {
        const r = Object.assign({}, report, { savedAt: new Date().toISOString() });
        let ov = {}; try { ov = JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch (e) {}
        ov[r.grp] = r; try { localStorage.setItem(SKEY, JSON.stringify(ov)); } catch (e) {}
        return { savedAt: r.savedAt };
      }
      if (!URL_) {
        const all = demoAll();
        const r = Object.assign({}, report, { savedAt: new Date().toISOString() });
        all[r.cls + '|' + r.grp] = r; demoPut(all);
        return { savedAt: r.savedAt };
      }
      // text/plain 본문이라 사전 요청(CORS preflight) 없이 바로 보냄
      const res = await fetch(URL_, { method: 'POST', body: JSON.stringify({ report, code: code || '' }) });
      if (!res.ok) throw new Error('서버 응답 오류 (' + res.status + ')');
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || '저장하지 못했어요');
      return j;
    },
    async results(cls) {
      if (isSample(cls)) return sampleAll();
      if (!URL_) return Object.values(demoAll()).filter((r) => r.cls === cls);
      return (await get({ action: 'results', cls })).reports;
    },
    // 미리 보기 모드에서 결과 화면을 시험해 볼 예시 자료
    demoFill(cls) {
      const all = demoAll();
      const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) * 10) / 10;
      (cfg.GROUPS || []).slice(0, 7).forEach((grp, i) => {
        const flip = i === 5; // 한 모둠은 실험 1이 반대로 나온 것처럼
        const base = flip ? '바깥쪽' : '안쪽', other = flip ? '안쪽' : '바깥쪽';
        const d1 = rnd(1.5, 2.6), d4 = rnd(3.0, 4.2), d5 = rnd(4.6, 6.4);
        all[cls + '|' + grp] = {
          cls, grp, status: i < 5 ? '제출' : '작성 중', members: '',
          pred: ['안쪽으로 조금 움직일 것 같다', '반대로 움직일 것 같다', '반대로 움직일 것 같다', '더 많이 움직일 것 같다', '더 많이 움직일 것 같다'],
          dir: [base, other, i === 3 ? base : other, base, base],
          dist: [d1, rnd(1.5, 2.6), rnd(1.4, 2.5), d4, d5],
          same: ['같다', '같다', i === 3 ? '다르다' : '같다', '같다', i % 3 === 0 ? '다르다' : '같다'],
          amp4: 2, amp5: 2,
          reason: [
            '코일 주위의 자기장과 자석의 자기장이 서로 밀고 당겨서 움직였다.',
            '전류의 방향, 자석의 극(자기장의 방향)',
            '원래 방향으로 움직인다. 두 번 반대로 바뀌면 다시 처음 방향이 되기 때문이다.',
            '전류의 세기, 자기장의 세기',
            '자기장의 세기만 바꾸어 비교하려고',
            '코일이 자석 사이에서 계속 힘을 받아 회전한다.',
          ].map((t) => (i % 4 === 1 ? '' : t)),
          quiz: ['○', i === 2 ? '○' : '×', '○', i === 4 ? '○' : '×'],
          self: ['잘함', '잘함', '보통', '잘함'],
          learn: '', savedAt: new Date().toISOString(),
        };
      });
      demoPut(all);
    },
    demoClear() { demoPut({}); },
  };

  // 공통 위쪽 막대
  window.renderTopbar = function (current) {
    const L = cfg.LESSON || {};
    const items = [
      ['video.html', '실험 안내 영상'], ['slides.html', '수업 슬라이드'],
      ['report.html', '조별 보고서'], ['results.html', '결과 함께 보기'],
    ];
    const el = document.createElement('header');
    el.className = 'topbar';
    el.innerHTML = '<a class="home" href="index.html"><span class="dot"></span>' + (L.title || '전기 그네 실험') + '</a><nav>' +
      items.map(([h, t]) => '<a href="' + h + '"' + (h === current ? ' aria-current="page"' : '') + '>' + t + '</a>').join('') + '</nav>';
    document.body.prepend(el);
  };

  window.toast = function (msg, isErr) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.toggle('err', !!isErr); t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  };
})();
