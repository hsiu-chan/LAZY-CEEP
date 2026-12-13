(function () {
  'use strict';

  const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const EXT_SOURCE = 'CEEP2_AUTOFILL_EXT';
  const BRIDGE_SOURCE = 'CEEP2_AUTOFILL_BRIDGE';

  const DEFAULT_SETTINGS = {
    departments: ['8'], // Pedo
    location: '牙科部兒童牙科',
    bedNo: '門診（兒童牙科）',
    autoInferDept: true,
    teachingTopics: ['1', '3', '4'], // 全人口腔照護, 鑑別診斷, 治療計畫
    feedbackDuration: '1', // 30分
    coreCompetencies: ['1', '2', '4'], // 病人照護, 醫學知識, 人際關係及溝通技巧
    geminiApiKey: ''
  };

  const FORM_LABELS = {
    SELF_EVAL: '全人醫療照護課後自評表',
    DC3: 'DC3-門診病歷寫作教學紀錄表',
    DC2: 'DC2-住診教學紀錄表',
    OUTPATIENT_HOLISTIC: '牙科門診教學紀錄表-全人',
    UNKNOWN: '未辨識表單'
  };

  const DEPT_OPTIONS = [
    ['1', 'GP'],
    ['2', 'OD'],
    ['3', 'Endo'],
    ['4', 'Ortho'],
    ['5', 'Prostho'],
    ['6', 'OS'],
    ['7', 'Perio'],
    ['8', 'Pedo'],
    ['9', 'Patho'],
    ['10', 'X光室'],
    ['11', '特殊需求']
  ];

  let reqCounter = 0;
  const pending = new Map();

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== BRIDGE_SOURCE) return;
    const resolver = pending.get(msg.requestId);
    if (resolver) {
      pending.delete(msg.requestId);
      resolver(msg.result);
    }
  });

  function callBridge(action, payload, timeoutMs = 15000) {
    if (typeof window.__CEEP2_BRIDGE_HANDLER__ === 'function') {
      return Promise.resolve().then(() => window.__CEEP2_BRIDGE_HANDLER__(action, payload));
    }
    return new Promise((resolve) => {
      const requestId = `req_${++reqCounter}_${Date.now()}`;
      pending.set(requestId, resolve);
      window.postMessage({ source: EXT_SOURCE, requestId, action, payload }, '*');
      setTimeout(() => {
        if (pending.has(requestId)) {
          pending.delete(requestId);
          resolve({ ok: false, error: 'Bridge timeout' });
        }
      }, timeoutMs);
    });
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function currentHourMin() {
    const d = new Date();
    return { hour: String(d.getHours()), minute: String(d.getMinutes()) };
  }

  async function waitForFormReady() {
    for (let i = 0; i < 34; i++) {
      const info = await callBridge('DETECT_FORM', undefined, 500);
      if (info && info.formReady) return info;
      await new Promise((r) => setTimeout(r, 300));
    }
    return callBridge('DETECT_FORM', undefined, 500);
  }

  const extStorage =
    typeof browser !== 'undefined' && browser.storage && browser.storage.local
      ? browser.storage.local
      : typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local
      ? chrome.storage.local
      : null;

  function getStorage(keys) {
    const keyList = Array.isArray(keys) ? keys : [keys];
    return new Promise((resolve) => {
      if (typeof GM_getValue === 'function') {
        Promise.all(
          keyList.map((k) =>
            Promise.resolve(GM_getValue(`lazy_ceep_${k}`, null)).then((raw) => {
              if (raw == null) return [k, undefined];
              if (typeof raw === 'string') {
                try {
                  return [k, JSON.parse(raw)];
                } catch (_e) {
                  return [k, raw];
                }
              }
              return [k, raw];
            })
          )
        )
          .then((pairs) => {
            const out = {};
            pairs.forEach(([k, v]) => {
              if (v !== undefined) out[k] = v;
            });
            resolve(out);
          })
          .catch(() => resolve({}));
        return;
      }
      if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
        browser.storage.local.get(keyList).then((res) => resolve(res || {}), () => resolve({}));
        return;
      }
      if (extStorage) {
        extStorage.get(keyList, (res) => resolve(res || {}));
        return;
      }
      const out = {};
      keyList.forEach((k) => {
        try {
          const raw = window.localStorage.getItem(`lazy_ceep_${k}`);
          if (raw != null) out[k] = JSON.parse(raw);
        } catch (_e) {}
      });
      resolve(out);
    });
  }

  function setStorage(obj) {
    return new Promise((resolve) => {
      if (typeof GM_setValue === 'function') {
        Promise.all(
          Object.entries(obj).map(([k, v]) =>
            Promise.resolve(GM_setValue(`lazy_ceep_${k}`, JSON.stringify(v)))
          )
        )
          .then(() => resolve())
          .catch(() => resolve());
        return;
      }
      if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
        browser.storage.local.set(obj).then(() => resolve(), () => resolve());
        return;
      }
      if (extStorage) {
        extStorage.set(obj, () => resolve());
        return;
      }
      Object.entries(obj).forEach(([k, v]) => {
        try {
          window.localStorage.setItem(`lazy_ceep_${k}`, JSON.stringify(v));
        } catch (_e) {}
      });
      resolve();
    });
  }

  function buildFieldPayload(formType, parsedCase, overrides, settings, reflectionText) {
    if (formType === 'SELF_EVAL') {
      const fields = [{ type: 'selectpicker', name: 'form_question[1][1][]', value: '12' }];
      for (let i = 1; i <= 13; i++) {
        fields.push({ type: 'radio', name: `form_question[2][${i}][]`, value: '1' });
      }
      return fields;
    }

    const nowHm = currentHourMin();
    const dateVal = overrides.date || parsedCase.evalDateIso || todayIso();
    const hourVal = parsedCase.procStartHour !== '' ? parsedCase.procStartHour : nowHm.hour;
    const minVal = parsedCase.procStartMin !== '' ? parsedCase.procStartMin : nowHm.minute;
    const sessionVal = overrides.session || parsedCase.clinicSession || '2';

    if (formType === 'DC3') {
      const historyWithPsycho = [
        parsedCase.history,
        parsedCase.evalDateLine,
        parsedCase.psychosocial
      ]
        .filter(Boolean)
        .join('\n\n');
      const planText = [
        parsedCase.planAndProcedure,
        parsedCase.nextVisit ? `NV: ${parsedCase.nextVisit}` : ''
      ]
        .filter(Boolean)
        .join('\n\n');

      return [
        { type: 'datetime', name: 'form_question[1][2]', value: { date: dateVal, hour: hourVal, minute: minVal } },
        { type: 'radio', name: 'form_question[1][3][]', value: sessionVal },
        { type: 'text', name: 'form_question[1][4]', value: parsedCase.mrn },
        { type: 'text', name: 'form_question[1][5]', value: parsedCase.patientName },
        { type: 'tinymce', name: 'form_question[1][6]', value: historyWithPsycho },
        { type: 'tinymce', name: 'form_question[1][7]', value: parsedCase.subjective },
        { type: 'tinymce', name: 'form_question[1][8]', value: parsedCase.objective },
        { type: 'tinymce', name: 'form_question[1][10]', value: parsedCase.assessment },
        { type: 'tinymce', name: 'form_question[1][11]', value: planText }
      ];
    }

    if (formType === 'DC2') {
      const bedVal = (overrides.bedNo !== undefined ? overrides.bedNo : settings.bedNo || '').trim();
      const fields = [
        { type: 'datetime', name: 'form_question[1][2]', value: { date: dateVal, hour: hourVal, minute: minVal } },
        { type: 'text', name: 'form_question[1][3]', value: parsedCase.mrn },
        { type: 'tinymce', name: 'form_question[1][5]', value: parsedCase.assessment },
        { type: 'tinymce', name: 'form_question[1][6]', value: parsedCase.psychosocial },
        { type: 'tinymce', name: 'form_question[1][7]', value: parsedCase.subjective },
        { type: 'tinymce', name: 'form_question[1][8]', value: parsedCase.objective },
        { type: 'tinymce', name: 'form_question[1][9]', value: parsedCase.nextVisit },
        { type: 'tinymce', name: 'form_question[1][10]', value: parsedCase.assessment },
        { type: 'tinymce', name: 'form_question[1][11]', value: parsedCase.planAndProcedure },
        { type: 'tinymce', name: 'form_question[1][13]', value: reflectionText }
      ];
      if (bedVal) {
        fields.splice(2, 0, { type: 'text', name: 'form_question[1][4]', value: bedVal });
      }
      return fields;
    }

    if (formType === 'OUTPATIENT_HOLISTIC') {
      const mrnAndMasked = [parsedCase.mrn, parsedCase.maskedName].filter(Boolean).join('，');
      const briefCase = [parsedCase.subjective, parsedCase.history].filter(Boolean).join('\n\n');
      const clinicalFindings = [
        parsedCase.objective,
        parsedCase.assessment ? `--A:\n${parsedCase.assessment}` : ''
      ]
        .filter(Boolean)
        .join('\n\n');
      const psychoWithDate = [parsedCase.evalDateLine, parsedCase.psychosocial].filter(Boolean).join('\n');
      const carePlan = [
        parsedCase.planAndProcedure,
        parsedCase.nextVisit ? `NV: ${parsedCase.nextVisit}` : ''
      ]
        .filter(Boolean)
        .join('\n\n');

      return [
        { type: 'selectpicker', name: 'form_question[1][1][]', value: overrides.dept ? [overrides.dept] : settings.departments },
        { type: 'text', name: 'form_question[1][2]', value: overrides.location || settings.location },
        { type: 'date', name: 'form_question[1][3][date]', value: dateVal },
        { type: 'radio', name: 'form_question[1][4][]', value: sessionVal },
        { type: 'checkbox', name: 'form_question[2][1][]', value: settings.teachingTopics },
        { type: 'radio', name: 'form_question[2][2][]', value: settings.feedbackDuration },
        { type: 'tinymce', name: 'form_question[3][1]', value: mrnAndMasked },
        { type: 'tinymce', name: 'form_question[3][2]', value: briefCase },
        { type: 'tinymce', name: 'form_question[3][3]', value: clinicalFindings },
        { type: 'tinymce', name: 'form_question[3][4]', value: psychoWithDate },
        { type: 'tinymce', name: 'form_question[3][5]', value: carePlan },
        { type: 'tinymce', name: 'form_question[3][6]', value: reflectionText },
        { type: 'selectpicker', name: 'form_question[3][7][]', value: settings.coreCompetencies }
      ];
    }

    return [];
  }

  async function initPanel() {
    if (document.getElementById('ceep2-autofill-root')) return;

    const info = await waitForFormReady();
    const formType = info?.formType || 'UNKNOWN';

    const stored = await getStorage(['ceep2Defaults', 'ceep2RawNotes', 'ceep2LastCaseIdx']);
    let rawDefaults = stored.ceep2Defaults;
    if (typeof rawDefaults === 'string') {
      try { rawDefaults = JSON.parse(rawDefaults); } catch (_e) { rawDefaults = {}; }
    }
    const settings = { ...DEFAULT_SETTINGS, ...(rawDefaults && typeof rawDefaults === 'object' ? rawDefaults : {}) };
    if (!Array.isArray(settings.departments) || !settings.departments.length) settings.departments = ['8'];
    if (!Array.isArray(settings.teachingTopics)) settings.teachingTopics = DEFAULT_SETTINGS.teachingTopics;
    if (!Array.isArray(settings.coreCompetencies)) settings.coreCompetencies = DEFAULT_SETTINGS.coreCompetencies;
    if (typeof settings.autoInferDept !== 'boolean') settings.autoInferDept = true;
    let rawNotes = stored.ceep2RawNotes || '';
    let parsedCases = [];
    let selectedIdx = Number.isInteger(stored.ceep2LastCaseIdx) ? stored.ceep2LastCaseIdx : 0;

    const root = document.createElement('div');
    root.id = 'ceep2-autofill-root';
    if (formType === 'UNKNOWN' || window.innerWidth <= 600) {
      root.classList.add('collapsed');
    }
    root.addEventListener('keydown', (e) => e.stopPropagation());
    root.addEventListener('mousedown', (e) => e.stopPropagation());

    const tabBtn = document.createElement('button');
    tabBtn.type = 'button';
    tabBtn.className = 'ceep2-toggle-tab';
    tabBtn.textContent = '自動填表';
    tabBtn.addEventListener('click', () => {
      root.classList.toggle('collapsed');
    });

    const settingsDeptOpts = DEPT_OPTIONS.map(
      ([v, label]) => `<option value="${v}" ${settings.departments.includes(v) ? 'selected' : ''}>${label}</option>`
    ).join('');

    const TOPIC_OPTIONS = [
      ['1', '全人口腔照護'],
      ['2', '醫學倫理與法律議題'],
      ['3', '鑑別診斷'],
      ['4', '治療計畫'],
      ['5', '其他']
    ];
    const COMP_OPTIONS = [
      ['1', '病人照護'],
      ['2', '醫學知識'],
      ['3', '從工作中學習及成長'],
      ['4', '人際關係及溝通技巧'],
      ['5', '專業素養'],
      ['6', '制度下之臨床工作']
    ];

    const drawer = document.createElement('div');
    drawer.className = 'ceep2-drawer';
    drawer.innerHTML = `
      <div class="ceep2-header">
        <span class="ceep2-title">LAZY CEEP v1.1.4</span>
        <div class="ceep2-header-right">
          <span class="ceep2-badge">${FORM_LABELS[formType] || formType}</span>
          <button type="button" class="ceep2-settings-btn" id="ceep2-settings-toggle" title="預設值與 API 設定">⚙</button>
        </div>
      </div>
      <div class="ceep2-settings-pane ceep2-hidden" id="ceep2-settings-pane">
        <div class="ceep2-row">
          <div class="ceep2-field">
            <label class="ceep2-label">預設科部</label>
            <select class="ceep2-select" id="ceep2-set-dept">${settingsDeptOpts}</select>
          </div>
          <div class="ceep2-field">
            <label class="ceep2-label">預設地點</label>
            <input type="text" class="ceep2-input" id="ceep2-set-location" value="${settings.location}">
          </div>
        </div>
        <div class="ceep2-row">
          <div class="ceep2-field">
            <label class="ceep2-label">DC2 預設床號</label>
            <input type="text" class="ceep2-input" id="ceep2-set-bedno" value="${settings.bedNo || '門診（兒童牙科）'}">
          </div>
          <div class="ceep2-field">
            <label class="ceep2-label">預設回饋時間</label>
            <select class="ceep2-select" id="ceep2-set-duration">
              <option value="1" ${settings.feedbackDuration === '1' ? 'selected' : ''}>30分</option>
              <option value="2" ${settings.feedbackDuration === '2' ? 'selected' : ''}>40分</option>
              <option value="3" ${settings.feedbackDuration === '3' ? 'selected' : ''}>50分以上</option>
            </select>
          </div>
        </div>
        <label class="ceep2-checkbox-line">
          <input type="checkbox" id="ceep2-set-autoinfer" ${settings.autoInferDept !== false ? 'checked' : ''}>
          依病歷自動推斷科部／地點（取消勾選則固定使用上方預設值）
        </label>
        <div class="ceep2-field">
          <label class="ceep2-label">預設教學內容（複選）</label>
          <div class="ceep2-checks-grid" id="ceep2-set-topics">
            ${TOPIC_OPTIONS.map(([v, l]) => `<label><input type="checkbox" value="${v}" ${settings.teachingTopics.includes(v) ? 'checked' : ''}>${l}</label>`).join('')}
          </div>
        </div>
        <div class="ceep2-field">
          <label class="ceep2-label">預設六大核心能力（複選）</label>
          <div class="ceep2-checks-grid" id="ceep2-set-competencies">
            ${COMP_OPTIONS.map(([v, l]) => `<label><input type="checkbox" value="${v}" ${settings.coreCompetencies.includes(v) ? 'checked' : ''}>${l}</label>`).join('')}
          </div>
        </div>
        <div class="ceep2-field">
          <label class="ceep2-label">Gemini API Key（選填）</label>
          <input type="password" class="ceep2-input" id="ceep2-set-apikey" value="${settings.geminiApiKey || ''}" placeholder="留空則使用離線心得範本">
        </div>
        <div class="ceep2-btn-row">
          <button type="button" class="ceep2-btn ceep2-btn-primary" id="ceep2-save-settings-btn">儲存預設設定</button>
          <button type="button" class="ceep2-btn ceep2-btn-ghost" id="ceep2-close-settings-btn">返回</button>
        </div>
        <div class="ceep2-status ceep2-hidden" id="ceep2-settings-status"></div>
      </div>
      <div class="ceep2-body" id="ceep2-body"></div>
    `;

    root.appendChild(tabBtn);
    root.appendChild(drawer);
    document.body.appendChild(root);

    const body = drawer.querySelector('#ceep2-body');
    const settingsPane = drawer.querySelector('#ceep2-settings-pane');
    const settingsStatus = drawer.querySelector('#ceep2-settings-status');

    function toggleSettingsPane(forceOpen) {
      const willOpen = typeof forceOpen === 'boolean' ? forceOpen : settingsPane.classList.contains('ceep2-hidden');
      if (willOpen) {
        settingsPane.classList.remove('ceep2-hidden');
        body.classList.add('ceep2-hidden');
      } else {
        settingsPane.classList.add('ceep2-hidden');
        body.classList.remove('ceep2-hidden');
      }
    }

    drawer.querySelector('#ceep2-settings-toggle').addEventListener('click', () => toggleSettingsPane());
    drawer.querySelector('#ceep2-close-settings-btn').addEventListener('click', () => toggleSettingsPane(false));
    drawer.querySelector('#ceep2-save-settings-btn').addEventListener('click', async () => {
      settings.departments = [drawer.querySelector('#ceep2-set-dept').value];
      settings.location = drawer.querySelector('#ceep2-set-location').value.trim() || '牙科部兒童牙科';
      settings.bedNo = drawer.querySelector('#ceep2-set-bedno').value.trim() || '門診（兒童牙科）';
      settings.autoInferDept = drawer.querySelector('#ceep2-set-autoinfer').checked;
      settings.feedbackDuration = drawer.querySelector('#ceep2-set-duration').value;
      settings.teachingTopics = Array.from(drawer.querySelectorAll('#ceep2-set-topics input:checked')).map((el) => el.value);
      settings.coreCompetencies = Array.from(drawer.querySelectorAll('#ceep2-set-competencies input:checked')).map((el) => el.value);
      settings.geminiApiKey = drawer.querySelector('#ceep2-set-apikey').value.trim();

      await setStorage({ ceep2Defaults: settings });
      const deptSel = drawer.querySelector('#ceep2-dept');
      const locIn = drawer.querySelector('#ceep2-location');
      const bedIn = drawer.querySelector('#ceep2-bedno');
      if (deptSel && settings.departments[0]) deptSel.value = settings.departments[0];
      if (locIn) locIn.value = settings.location;
      if (bedIn) bedIn.value = settings.bedNo;

      settingsStatus.className = 'ceep2-status ok';
      settingsStatus.textContent = '設定已儲存！';
      toggleSettingsPane(false);
      setStatus('設定已儲存！', 'ok');
    });

    function setStatus(text, kind = '') {
      const box = body.querySelector('#ceep2-status');
      if (!box) return;
      box.className = `ceep2-status ${kind}`.trim();
      box.textContent = text;
    }

    if (formType === 'UNKNOWN') {
      body.innerHTML = `
        <div class="ceep2-status warn">目前頁面尚未對應到 4 張預設表單。\n標題：${info?.docTitle || '(未知)'}</div>
      `;
      return;
    }

    if (formType === 'SELF_EVAL') {
      body.innerHTML = `
        <div class="ceep2-hint">偵測到「全人醫療照護課後自評表」，可一鍵設定層級為 <b>UGY</b>，並將第 1–13 題全部勾選為<b>已落實</b>。</div>
        <div class="ceep2-btn-row">
          <button type="button" class="ceep2-btn ceep2-btn-primary" id="ceep2-fill-btn">一鍵填入（UGY + 全選已落實）</button>
          <button type="button" class="ceep2-btn ceep2-btn-secondary" id="ceep2-fill-save-btn">填入並暫存</button>
        </div>
        <div class="ceep2-btn-row">
          <button type="button" class="ceep2-btn ceep2-btn-ghost" id="ceep2-clear-form-btn" style="width:100%;">一鍵清空表單</button>
        </div>
        <div class="ceep2-status" id="ceep2-status">準備就緒。提醒：送出前請自行確認內容，插件不會自動按「送出」。</div>
      `;

      const runSelfEval = async (andSave) => {
        const fields = buildFieldPayload('SELF_EVAL', {}, {}, settings, '');
        const res = await callBridge('FILL_FIELDS', { fields });
        let msg = `已填入 ${res.success}/${res.total} 個欄位（跳過 ${res.skipped}）。`;
        if (andSave) {
          const sv = await callBridge('TEMP_SAVE');
          msg += sv.ok ? '\n已觸發「暫存」。' : `\n暫存失敗：${sv.error}`;
        }
        setStatus(msg, res.success > 0 ? 'ok' : 'warn');
      };

      body.querySelector('#ceep2-fill-btn').addEventListener('click', () => runSelfEval(false));
      body.querySelector('#ceep2-fill-save-btn').addEventListener('click', () => runSelfEval(true));
      body.querySelector('#ceep2-clear-form-btn').addEventListener('click', async () => {
        const res = await callBridge('CLEAR_FIELDS', { formType });
        setStatus(`已清空表單欄位（${res.cleared} 項）。`, 'ok');
      });
      return;
    }

    // Clinical forms: DC3, DC2, OUTPATIENT_HOLISTIC
    const needsReflection = formType === 'DC2' || formType === 'OUTPATIENT_HOLISTIC';
    const deptOptionsHtml = DEPT_OPTIONS.map(
      ([v, label]) => `<option value="${v}" ${settings.departments.includes(v) ? 'selected' : ''}>${label}</option>`
    ).join('');

    body.innerHTML = `
      <div class="ceep2-field">
        <div class="ceep2-label">
          <span>病歷資料（貼上、匯入或拖曳 .txt）</span>
          <div style="display:flex;gap:4px;">
            <button type="button" class="ceep2-btn ceep2-btn-ghost" id="ceep2-import-btn" style="padding:2px 8px;font-size:11px;">匯入 .txt</button>
            <input type="file" id="ceep2-file-input" accept=".txt,text/plain" multiple style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;">
            <button type="button" class="ceep2-btn ceep2-btn-ghost" id="ceep2-clear-btn" style="padding:2px 8px;font-size:11px;">清空</button>
          </div>
        </div>
        <textarea class="ceep2-textarea" id="ceep2-raw-notes" rows="4" placeholder="貼上病歷文字，或直接拖曳 .txt 檔丟進來（支援多檔 / Big5 / UTF-8）..."></textarea>
      </div>

      <div class="ceep2-field">
        <div class="ceep2-label"><span>選擇個案</span><span id="ceep2-case-count" class="ceep2-hint"></span></div>
        <select class="ceep2-select" id="ceep2-case-select"></select>
      </div>

      <div class="ceep2-row">
        <div class="ceep2-field">
          <label class="ceep2-label">日期</label>
          <input type="date" class="ceep2-input" id="ceep2-date">
        </div>
        <div class="ceep2-field">
          <label class="ceep2-label">診次 / 時段</label>
          <select class="ceep2-select" id="ceep2-session">
            <option value="1">早診 (8:30~12:00)</option>
            <option value="2">午診 (13:30~17:00)</option>
            <option value="3">夜診 (18:00~21:00)</option>
          </select>
        </div>
      </div>

      ${
        formType === 'OUTPATIENT_HOLISTIC'
          ? `
      <div class="ceep2-row">
        <div class="ceep2-field">
          <label class="ceep2-label">科部單位</label>
          <select class="ceep2-select" id="ceep2-dept">${deptOptionsHtml}</select>
        </div>
        <div class="ceep2-field">
          <label class="ceep2-label">地點</label>
          <input type="text" class="ceep2-input" id="ceep2-location" value="${settings.location}">
        </div>
      </div>`
          : ''
      }

      ${
        formType === 'DC2'
          ? `
      <div class="ceep2-field">
        <label class="ceep2-label">床號</label>
        <input type="text" class="ceep2-input" id="ceep2-bedno" value="${settings.bedNo || '門診（兒童牙科）'}" placeholder="例：門診（兒童牙科）">
      </div>`
          : ''
      }

      ${
        info?.hasSignerLookup
          ? `
      <div class="ceep2-field">
        <div class="ceep2-label">
          <span>下一關簽核者（自動從 VS 帶入）</span>
        </div>
        <div class="ceep2-row" style="grid-template-columns: 1fr auto; align-items:center;">
          <input type="text" class="ceep2-input" id="ceep2-signer" placeholder="教師姓名或人事號">
          <label class="ceep2-checkbox-line"><input type="checkbox" id="ceep2-auto-signer" checked> 查詢帶入</label>
        </div>
      </div>`
          : ''
      }

      ${
        needsReflection
          ? `
      <div class="ceep2-field">
        <div class="ceep2-label">
          <span>學習心得（可編輯）</span>
          <div style="display:flex;gap:4px;">
            <button type="button" class="ceep2-btn ceep2-btn-ghost" id="ceep2-copy-prompt" style="padding:2px 8px;font-size:11px;">複製 AI 提示詞</button>
            <button type="button" class="ceep2-btn ceep2-btn-ghost" id="ceep2-regen-reflection" style="padding:2px 8px;font-size:11px;">重新產生心得</button>
          </div>
        </div>
        <textarea class="ceep2-textarea" id="ceep2-reflection" rows="4"></textarea>
      </div>`
          : ''
      }

      <div class="ceep2-btn-row">
        <button type="button" class="ceep2-btn ceep2-btn-primary" id="ceep2-fill-btn">一鍵填入表單</button>
        <button type="button" class="ceep2-btn ceep2-btn-secondary" id="ceep2-fill-save-btn">填入並暫存</button>
      </div>
      <div class="ceep2-btn-row">
        <button type="button" class="ceep2-btn ceep2-btn-ghost" id="ceep2-clear-form-btn" style="width:100%;">一鍵清空表單</button>
      </div>

      <div class="ceep2-status" id="ceep2-status">貼上病歷後即可一鍵填入。插件不會自動按「送出」。</div>
    `;

    const rawEl = body.querySelector('#ceep2-raw-notes');
    const selectEl = body.querySelector('#ceep2-case-select');
    const countEl = body.querySelector('#ceep2-case-count');
    const dateEl = body.querySelector('#ceep2-date');
    const sessionEl = body.querySelector('#ceep2-session');
    const signerEl = body.querySelector('#ceep2-signer');
    const reflectionEl = body.querySelector('#ceep2-reflection');

    rawEl.value = rawNotes;

    async function refreshReflectionForCurrent(useGeminiIfAvailable) {
      if (!reflectionEl) return;
      const c = parsedCases[selectedIdx];
      if (!c) {
        reflectionEl.value = '';
        return;
      }
      if (useGeminiIfAvailable && settings.geminiApiKey) {
        reflectionEl.value = '正在產生學習心得...';
        reflectionEl.value = await window.CEEP2Reflection.generateGeminiReflection(
          c,
          formType,
          settings.geminiApiKey
        );
      } else {
        reflectionEl.value = window.CEEP2Reflection.generateOfflineReflection(c, formType);
      }
    }

    function applySelectedCaseToControls() {
      const c = parsedCases[selectedIdx];
      if (!c) return;
      dateEl.value = c.evalDateIso || todayIso();
      sessionEl.value = c.clinicSession || '2';
      if (signerEl) {
        signerEl.value = c.vsName || '';
      }
      const deptSelect = body.querySelector('#ceep2-dept');
      const locInput = body.querySelector('#ceep2-location');
      const bedInput = body.querySelector('#ceep2-bedno');
      const inferred = settings.autoInferDept !== false && window.CEEP2Parser.inferDepartment
        ? window.CEEP2Parser.inferDepartment(c)
        : null;
      if (inferred) {
        if (deptSelect) deptSelect.value = inferred.deptCode;
        if (locInput) locInput.value = inferred.location;
        if (bedInput) bedInput.value = inferred.bedNo;
      } else {
        if (deptSelect && settings.departments[0]) deptSelect.value = settings.departments[0];
        if (locInput) locInput.value = settings.location;
        if (bedInput) bedInput.value = settings.bedNo || '門診（兒童牙科）';
      }
      refreshReflectionForCurrent(false);
    }

    function reparseRawNotes(text) {
      const chunks = window.CEEP2Parser.splitCases(text);
      parsedCases = chunks.map((chunk) => window.CEEP2Parser.parseCase(chunk));
      countEl.textContent = parsedCases.length ? `共 ${parsedCases.length} 筆` : '0 筆';

      if (!parsedCases.length) {
        selectEl.innerHTML = '<option value="">（尚未解析到病歷）</option>';
        return;
      }

      if (selectedIdx < 0 || selectedIdx >= parsedCases.length) {
        selectedIdx = 0;
      }

      selectEl.innerHTML = parsedCases
        .map((c, idx) => {
          const title = `${c.mrn || '無病歷號'} ${c.patientName || '未命名'} (${c.evalDateIso || c.evalDateRoc || '無日期'})`;
          return `<option value="${idx}" ${idx === selectedIdx ? 'selected' : ''}>${title}</option>`;
        })
        .join('');

      applySelectedCaseToControls();
    }

    reparseRawNotes(rawNotes);

    rawEl.addEventListener('input', () => {
      rawNotes = rawEl.value;
      setStorage({ ceep2RawNotes: rawNotes });
      reparseRawNotes(rawNotes);
    });

    async function importTxtFiles(fileList) {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      const results = await Promise.all(
        files.map(
          (file) =>
            new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = () => {
                const buf = reader.result;
                const bytes = new Uint8Array(buf);
                let str = '';
                let enc = 'UTF-8';
                if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
                  enc = 'UTF-16LE';
                  str = new TextDecoder('utf-16le').decode(buf);
                } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
                  enc = 'UTF-16BE';
                  str = new TextDecoder('utf-16be').decode(buf);
                } else {
                  try {
                    str = new TextDecoder('utf-8', { fatal: true }).decode(buf);
                  } catch (_e) {
                    enc = 'Big5';
                    try {
                      str = new TextDecoder('big5').decode(buf);
                    } catch (_e2) {
                      enc = 'UTF-8';
                      str = new TextDecoder('utf-8').decode(buf);
                    }
                  }
                }
                resolve({ name: file.name, enc, text: str.trim() });
              };
              reader.readAsArrayBuffer(file);
            })
        )
      );
      rawNotes = results.map((r) => r.text).filter(Boolean).join('\n\n');
      rawEl.value = rawNotes;
      selectedIdx = 0;
      setStorage({ ceep2RawNotes: rawNotes, ceep2LastCaseIdx: 0 });
      reparseRawNotes(rawNotes);
      const encInfo = results.map((r) => `${r.name}: ${r.enc}`).join('、');
      setStatus(`已匯入 ${files.length} 個檔案（${encInfo}），共 ${parsedCases.length} 筆個案。`, 'ok');
    }

    const fileInputEl = body.querySelector('#ceep2-file-input');
    body.querySelector('#ceep2-import-btn').addEventListener('click', () => {
      fileInputEl.click();
    });
    fileInputEl.addEventListener('change', async (e) => {
      await importTxtFiles(e.target.files);
      e.target.value = '';
    });

    [drawer, rawEl].forEach((dropZone) => {
      dropZone.addEventListener('dragenter', (e) => {
        e.preventDefault();
        e.stopPropagation();
        rawEl.classList.add('ceep2-drop-active');
      });
      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        rawEl.classList.add('ceep2-drop-active');
      });
      dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!drawer.contains(e.relatedTarget)) {
          rawEl.classList.remove('ceep2-drop-active');
        }
      });
      dropZone.addEventListener('drop', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        rawEl.classList.remove('ceep2-drop-active');
        const files = e.dataTransfer && e.dataTransfer.files;
        if (files && files.length) {
          await importTxtFiles(files);
        }
      });
    });

    body.querySelector('#ceep2-clear-btn').addEventListener('click', () => {
      rawNotes = '';
      rawEl.value = '';
      selectedIdx = 0;
      setStorage({ ceep2RawNotes: '', ceep2LastCaseIdx: 0 });
      reparseRawNotes('');
      if (reflectionEl) reflectionEl.value = '';
      setStatus('已清空病歷資料。');
    });

    selectEl.addEventListener('change', () => {
      selectedIdx = parseInt(selectEl.value, 10) || 0;
      setStorage({ ceep2LastCaseIdx: selectedIdx });
      applySelectedCaseToControls();
    });

    const copyPromptBtn = body.querySelector('#ceep2-copy-prompt');
    if (copyPromptBtn) {
      copyPromptBtn.addEventListener('click', async () => {
        const c = parsedCases[selectedIdx];
        if (!c) {
          setStatus('請先選擇個案。', 'warn');
          return;
        }
        const prompt = window.CEEP2Reflection.buildReflectionPrompt(c, formType);
        try {
          await navigator.clipboard.writeText(prompt);
          setStatus('已複製 AI 提示詞，可直接貼給 ChatGPT / Gemini / Claude 產生後貼回心得欄。', 'ok');
        } catch (_err) {
          setStatus('無法自動寫入剪貼簿，請確認瀏覽器權限。', 'warn');
        }
      });
    }

    const regenBtn = body.querySelector('#ceep2-regen-reflection');
    if (regenBtn) {
      regenBtn.addEventListener('click', () => refreshReflectionForCurrent(true));
    }

    async function executeFill(andSave) {
      const c = parsedCases[selectedIdx];
      if (!c) {
        setStatus('請先貼上或匯入病歷資料。', 'warn');
        return;
      }

      const overrides = {
        date: dateEl.value,
        session: sessionEl.value,
        dept: body.querySelector('#ceep2-dept')?.value || '',
        location: body.querySelector('#ceep2-location')?.value || '',
        bedNo: body.querySelector('#ceep2-bedno')?.value || ''
      };

      const reflectionText = reflectionEl ? reflectionEl.value : '';
      const fields = buildFieldPayload(formType, c, overrides, settings, reflectionText);
      const res = await callBridge('FILL_FIELDS', { fields });

      const lines = [`已填入 ${res.success}/${res.total} 個欄位（跳過 ${res.skipped}）。`];

      const autoSigner = body.querySelector('#ceep2-auto-signer');
      if (info?.hasSignerLookup && autoSigner && autoSigner.checked && signerEl && signerEl.value.trim()) {
        const sRes = await callBridge('LOOKUP_SIGNER', { query: signerEl.value.trim() });
        if (sRes.ok) {
          lines.push(`已帶入簽核者：${sRes.user.name}(${sRes.user.account})`);
        } else {
          lines.push(`簽核者帶入提醒：${sRes.error}`);
        }
      }

      if (andSave) {
        const sv = await callBridge('TEMP_SAVE');
        lines.push(sv.ok ? '已觸發「暫存」。' : `暫存失敗：${sv.error}`);
      }

      setStatus(lines.join('\n'), res.success > 0 ? 'ok' : 'warn');
    }

    body.querySelector('#ceep2-fill-btn').addEventListener('click', () => executeFill(false));
    body.querySelector('#ceep2-fill-save-btn').addEventListener('click', () => executeFill(true));
    body.querySelector('#ceep2-clear-form-btn').addEventListener('click', async () => {
      const res = await callBridge('CLEAR_FIELDS', { formType });
      setStatus(`已清空表單欄位（${res.cleared} 項）。`, 'ok');
    });
  }

  initPanel();
})();
