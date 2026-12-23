// 사이트 설정 – 이 파일만 고치면 됩니다.
window.APP_CONFIG = {
  // Apps Script 웹 앱 URL (…/exec). 비워 두면 「미리 보기 모드」로, 이 기기 안에만 저장됩니다.
  API_URL: 'https://script.google.com/macros/s/AKfycbyKDLgq8KX9LIxRyna5DfE3b6y_f2Emu3ZAKEhqiuiXXV4Rkz9VFY_bZ81LlR95CVqs/exec',

  // 수업 정보 (첫 화면에 표시)
  LESSON: {
    title: '전기 그네 실험',
    subtitle: '자기장 안에서 전류가 흐르는 코일이 받는 힘',
    when: '2026. 12. 28.(월) 4교시',
    who: '2학년 5반',
    where: '제2과학실',
  },

  // 결과 공유 화면이 처음 보여 줄 반
  DEFAULT_CLASS: '5반',

  // 반·모둠 목록 (Apps Script 쪽 CLASSES, GROUPS 와 같게)
  CLASSES: ['1반', '2반', '3반', '4반', '5반', '6반', '7반'],
  GROUPS: ['1모둠', '2모둠', '3모둠', '4모둠', '5모둠', '6모둠', '7모둠', '8모둠'],
};
