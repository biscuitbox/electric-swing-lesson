/**
 * 전기 그네 공개수업 사이트 – 조별 보고서 저장 서버 (Google Apps Script)
 *
 * 사이트(GitHub Pages)에서 모둠이 쓴 보고서를 이 구글 시트에 저장하고,
 * 결과 공유 화면이 반별 결과를 불러갈 수 있게 해 줍니다.
 *
 * 설치 (처음 한 번, 약 5분)
 *  1) 구글 드라이브에서 새 구글 시트를 만든다. (이름 예: 전기 그네 조별 보고서)
 *  2) 시트 메뉴 [확장 프로그램] → [Apps Script] → 이 코드를 모두 붙여넣고 저장
 *  3) 위쪽 함수 목록에서 setup 선택 → 실행 → 권한 허용
 *  4) 오른쪽 위 [배포] → [새 배포] → 유형: 웹 앱
 *       - 다음 사용자 인증 정보로 실행: 나
 *       - 액세스 권한이 있는 사용자: 모든 사용자
 *     → [배포] 후 나오는 「웹 앱 URL」(…/exec)을 복사
 *  5) 사이트 저장소의 config.js 에 그 URL을 붙여넣는다.
 *
 * 코드를 고친 뒤에는 [배포] → [배포 관리] → 연필 → 버전: 새 버전 → [배포] 해야 반영됩니다.
 *
 * 수업 코드(선택)
 *  - 아래 CLASS_CODE 에 숫자나 글자를 넣으면, 사이트에서 그 코드를 넣어야만 저장됩니다.
 *  - 비워 두면 코드 없이 저장됩니다.
 */

// ===== 학교에 맞게 바꿀 부분 =====
const CLASSES = ['1반', '2반', '3반', '4반', '5반', '6반', '7반'];
const GROUPS = ['1모둠', '2모둠', '3모둠', '4모둠', '5모둠', '6모둠', '7모둠', '8모둠'];
const CLASS_CODE = '';          // 예: '0528'  (비우면 코드 없이 저장)
// =================================

const SHEET = '보고서';
const QUIZ_ANSWER = ['○', '×', '○', '×'];
const N_EXP = 5, N_REASON = 6, N_QUIZ = 4, N_SELF = 4;

function headers_() {
  const h = ['저장 시각', '상태', '반', '모둠', '조원'];
  for (let i = 1; i <= N_EXP; i++) h.push('예측 ' + i);
  for (let i = 1; i <= N_EXP; i++) h.push('방향 ' + i);
  // 움직인 정도: 1 더 작게, 2 비슷하게, 3 더 크게
  h.push('정도 5 (4와 비교)');
  for (let i = 2; i <= N_EXP; i++) h.push('정도 ' + i + ' (1과 비교)');
  for (let i = 1; i <= N_EXP; i++) h.push('예측 일치 ' + i);
  h.push('전압 4 (V)', '전압 5 (V)');
  for (let i = 1; i <= N_REASON; i++) h.push('추리 ' + i);
  for (let i = 1; i <= N_QUIZ; i++) h.push('확인 ' + i);
  h.push('확인 점수');
  for (let i = 1; i <= N_SELF; i++) h.push('돌아보기 ' + i);
  h.push('새로 알게 된 것', '원본(JSON)');
  return h;
}

/** 처음 한 번 실행: 「보고서」 탭과 머리글을 만든다. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET, 0);
  const h = headers_();
  sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#14213D').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(4);
  sh.hideColumns(h.length);
  Logger.log('준비 완료. 이제 [배포] → [새 배포] → 웹 앱으로 배포하세요.');
}

/** 모든 보고서를 지운다 (다른 반 수업 전 연습 자료 정리용). 직접 실행할 때만 동작. */
function clearAllReports() {
  const sh = sheet_();
  if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { setup(); sh = ss.getSheetByName(SHEET); }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function allReports_() {
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const col = headers_().length;
  return sh.getRange(2, col, n, 1).getValues().map((r, i) => {
    try { const o = JSON.parse(r[0]); o._row = i + 2; return o; } catch (e) { return null; }
  }).filter(Boolean);
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'info') {
      return out_({ ok: true, codeRequired: !!CLASS_CODE, classes: CLASSES, groups: GROUPS });
    }
    if (p.action === 'load') {
      const r = allReports_().find((x) => x.cls === p.cls && x.grp === p.grp) || null;
      if (r) delete r._row;
      return out_({ ok: true, report: r });
    }
    if (p.action === 'results') {
      const list = allReports_().filter((x) => x.cls === p.cls).map((x) => {
        delete x._row; delete x.members; delete x.learn; return x;
      });
      return out_({ ok: true, reports: list });
    }
    return out_({ ok: false, error: '알 수 없는 요청' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (CLASS_CODE && String(body.code || '').trim() !== CLASS_CODE) {
      return out_({ ok: false, error: '수업 코드가 맞지 않아요.' });
    }
    const r = clean_(body.report || {});
    if (CLASSES.indexOf(r.cls) < 0 || GROUPS.indexOf(r.grp) < 0) {
      return out_({ ok: false, error: '반과 모둠을 골라 주세요.' });
    }
    r.savedAt = new Date().toISOString();
    const row = toRow_(r);
    const sh = sheet_();
    const found = allReports_().find((x) => x.cls === r.cls && x.grp === r.grp);
    if (found) sh.getRange(found._row, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
    return out_({ ok: true, savedAt: r.savedAt });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// 들어온 값을 정해진 모양으로 정리 (길이 제한, 숫자 변환)
function clean_(r) {
  const s = (v, n) => String(v == null ? '' : v).slice(0, n || 2000);
  const arr = (a, n, f) => { const o = []; for (let i = 0; i < n; i++) o.push(f(a && a[i])); return o; };
  const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? '' : Math.max(0, Math.min(100, Number(v))));
  const pick = (v, list) => (list.indexOf(v) >= 0 ? v : '');
  return {
    cls: s(r.cls, 10), grp: s(r.grp, 10), members: s(r.members, 300),
    status: pick(r.status, ['작성 중', '제출']) || '작성 중',
    pred: arr(r.pred, N_EXP, (v) => s(v, 1000)),
    dir: arr(r.dir, N_EXP, (v) => pick(v, ['안쪽', '바깥쪽', '움직이지 않음'])),
    dist: arr(r.dist, N_EXP, num),
    same: arr(r.same, N_EXP, (v) => pick(v, ['같다', '다르다'])),
    amp4: num(r.amp4), amp5: num(r.amp5),
    reason: arr(r.reason, N_REASON, (v) => s(v, 2000)),
    quiz: arr(r.quiz, N_QUIZ, (v) => pick(v, ['○', '×'])),
    self: arr(r.self, N_SELF, (v) => pick(v, ['잘함', '보통', '노력 필요'])),
    learn: s(r.learn, 1000),
  };
}

function toRow_(r) {
  const score = r.quiz.filter((v, i) => v && v === QUIZ_ANSWER[i]).length;
  return [new Date(r.savedAt), r.status, r.cls, r.grp, r.members]
    .concat(r.pred, r.dir, r.dist, r.same, [r.amp4, r.amp5], r.reason, r.quiz, [score], r.self, [r.learn, JSON.stringify(r)]);
}
