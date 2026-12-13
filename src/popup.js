(function () {
  'use strict';

  const DEFAULT_SETTINGS = {
    departments: ['8'],
    location: '牙科部兒童牙科',
    bedNo: '門診（兒童牙科）',
    autoInferDept: true,
    teachingTopics: ['1', '3', '4'],
    feedbackDuration: '1',
    coreCompetencies: ['1', '2', '4'],
    geminiApiKey: ''
  };

  function setCheckedValues(containerId, values) {
    const setVals = new Set(values || []);
    document.querySelectorAll(`#${containerId} input[type="checkbox"]`).forEach((cb) => {
      cb.checked = setVals.has(cb.value);
    });
  }

  function getCheckedValues(containerId) {
    return Array.from(document.querySelectorAll(`#${containerId} input[type="checkbox"]:checked`)).map(
      (cb) => cb.value
    );
  }

  const extStorage = (typeof browser !== 'undefined' && browser.storage && browser.storage.local)
    ? browser.storage.local
    : chrome.storage.local;

  function storageGet(keys) {
    if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
      return extStorage.get(keys);
    }
    return new Promise((resolve) => extStorage.get(keys, (res) => resolve(res || {})));
  }

  function storageSet(obj) {
    if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
      return extStorage.set(obj);
    }
    return new Promise((resolve) => extStorage.set(obj, () => resolve()));
  }

  storageGet(['ceep2Defaults']).then((res) => {
    const s = { ...DEFAULT_SETTINGS, ...((res && res.ceep2Defaults) || {}) };
    document.getElementById('dept').value = (s.departments && s.departments[0]) || '8';
    document.getElementById('location').value = s.location || '牙科部兒童牙科';
    document.getElementById('bedNo').value = s.bedNo || '門診（兒童牙科）';
    document.getElementById('autoInferDept').checked = s.autoInferDept !== false;
    setCheckedValues('topics', s.teachingTopics);
    document.getElementById('duration').value = s.feedbackDuration || '1';
    setCheckedValues('competencies', s.coreCompetencies);
    document.getElementById('geminiKey').value = s.geminiApiKey || '';
  });

  document.getElementById('saveBtn').addEventListener('click', () => {
    const next = {
      departments: [document.getElementById('dept').value],
      location: document.getElementById('location').value.trim() || '牙科部兒童牙科',
      bedNo: document.getElementById('bedNo').value.trim() || '門診（兒童牙科）',
      autoInferDept: document.getElementById('autoInferDept').checked,
      teachingTopics: getCheckedValues('topics'),
      feedbackDuration: document.getElementById('duration').value,
      coreCompetencies: getCheckedValues('competencies'),
      geminiApiKey: document.getElementById('geminiKey').value.trim()
    };

    storageSet({ ceep2Defaults: next }).then(() => {
      const st = document.getElementById('status');
      st.textContent = '設定已儲存！重新整理表單頁面即可套用新預設值。';
      setTimeout(() => {
        st.textContent = '';
      }, 3000);
    });
  });
})();
