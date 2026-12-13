// ==UserScript==
// @name         LAZY CEEP
// @namespace    https://ceep2.tmu.edu.tw/
// @version      1.1.8
// @description  北醫 CEEP2 牙科實習表單自動填寫助手（支援 DC2、DC3、牙科門診教學紀錄表、全人課後自評表，支援 UTF-8/Big5 自動辨識與多筆病歷匯入）
// @icon         https://raw.githubusercontent.com/hsiu-chan/LAZY-CEEP/main/src/icons/icon128.png
// @match        https://ceep2.tmu.edu.tw/admin/common/form/write/*
// @updateURL    https://raw.githubusercontent.com/hsiu-chan/LAZY-CEEP/main/dist/LAZY-CEEP.user.js
// @downloadURL  https://raw.githubusercontent.com/hsiu-chan/LAZY-CEEP/main/dist/LAZY-CEEP.user.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      generativelanguage.googleapis.com
// @run-at       document-idle
// ==/UserScript==

(function () {
  var css = "#ceep2-autofill-root {\n  position: fixed;\n  top: 76px;\n  right: 0;\n  z-index: 999999;\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Microsoft JhengHei\", sans-serif;\n  font-size: 13px;\n  color: #1f2937;\n}\n\n#ceep2-autofill-root * {\n  box-sizing: border-box;\n}\n\n.ceep2-toggle-tab {\n  position: absolute;\n  left: -40px;\n  top: 12px;\n  width: 40px;\n  padding: 12px 6px;\n  background: #0f766e;\n  color: #fff;\n  border: none;\n  border-radius: 8px 0 0 8px;\n  cursor: pointer;\n  writing-mode: vertical-rl;\n  text-orientation: upright;\n  letter-spacing: 2px;\n  font-weight: 600;\n  box-shadow: -2px 2px 8px rgba(0, 0, 0, 0.2);\n}\n\n.ceep2-toggle-tab:hover {\n  background: #0d9488;\n}\n\n.ceep2-drawer {\n  width: min(380px, calc(100vw - 44px));\n  max-height: calc(100dvh - 88px);\n  background: #ffffff;\n  border: 1px solid #d1d5db;\n  border-right: none;\n  border-radius: 10px 0 0 10px;\n  box-shadow: -4px 4px 20px rgba(0, 0, 0, 0.16);\n  display: flex;\n  flex-direction: column;\n  transition: transform 0.2s ease;\n}\n\n#ceep2-autofill-root.collapsed .ceep2-drawer {\n  display: none;\n}\n\n.ceep2-header {\n  padding: 10px 14px;\n  background: #0f766e;\n  color: #fff;\n  border-radius: 10px 0 0 0;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-shrink: 0;\n}\n\n.ceep2-title {\n  font-weight: 700;\n  font-size: 14px;\n}\n\n.ceep2-badge {\n  background: rgba(255, 255, 255, 0.2);\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 11px;\n  white-space: nowrap;\n}\n\n.ceep2-header-right {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.ceep2-settings-btn {\n  background: rgba(255, 255, 255, 0.18);\n  color: #fff;\n  border: none;\n  border-radius: 6px;\n  padding: 2px 7px;\n  font-size: 13px;\n  cursor: pointer;\n  line-height: 1.3;\n}\n\n.ceep2-settings-btn:hover {\n  background: rgba(255, 255, 255, 0.3);\n}\n\n.ceep2-hidden {\n  display: none !important;\n}\n\n.ceep2-settings-pane {\n  padding: 12px 14px;\n  background: #f8fafc;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  flex: 1;\n  min-height: 0;\n  overflow-y: auto;\n}\n\n.ceep2-drop-active {\n  outline: 2px dashed #0f766e !important;\n  outline-offset: -3px;\n  background: #f0fdfa !important;\n}\n\n#ceep2-autofill-root input[type=\"checkbox\"] {\n  display: inline-block !important;\n  opacity: 1 !important;\n  position: static !important;\n  width: 15px !important;\n  height: 15px !important;\n  margin: 0 !important;\n  appearance: auto !important;\n  -webkit-appearance: checkbox !important;\n  pointer-events: auto !important;\n}\n\n#ceep2-autofill-root select.ceep2-select {\n  display: block !important;\n  opacity: 1 !important;\n  height: auto !important;\n  min-height: 30px !important;\n  appearance: auto !important;\n  pointer-events: auto !important;\n}\n\n#ceep2-autofill-root input[type=\"text\"],\n#ceep2-autofill-root input[type=\"password\"],\n#ceep2-autofill-root input[type=\"date\"],\n#ceep2-autofill-root textarea,\n#ceep2-autofill-root button {\n  pointer-events: auto !important;\n  opacity: 1 !important;\n}\n\n.ceep2-checks-grid {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 4px 8px;\n  font-size: 11px;\n}\n\n.ceep2-checks-grid label {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  margin: 0;\n  font-weight: 400;\n}\n\n.ceep2-body {\n  padding: 12px 14px;\n  overflow-y: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.ceep2-field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.ceep2-row {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n}\n\n.ceep2-label {\n  font-weight: 600;\n  font-size: 12px;\n  color: #374151;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n\n.ceep2-input,\n.ceep2-select,\n.ceep2-textarea {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  border-radius: 6px;\n  padding: 6px 8px;\n  font-size: 12px;\n  font-family: inherit;\n  color: #111827;\n  background: #fff;\n}\n\n.ceep2-textarea {\n  resize: vertical;\n  line-height: 1.45;\n}\n\n.ceep2-input:focus,\n.ceep2-select:focus,\n.ceep2-textarea:focus {\n  outline: none;\n  border-color: #0f766e;\n  box-shadow: 0 0 0 2px rgba(15, 118, 110, 0.15);\n}\n\n.ceep2-btn-row {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.ceep2-btn {\n  border: none;\n  border-radius: 6px;\n  padding: 7px 12px;\n  font-size: 12px;\n  font-weight: 600;\n  cursor: pointer;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 4px;\n}\n\n.ceep2-btn-primary {\n  background: #0f766e;\n  color: #fff;\n  flex: 1;\n}\n\n.ceep2-btn-primary:hover {\n  background: #0d9488;\n}\n\n.ceep2-btn-secondary {\n  background: #2563eb;\n  color: #fff;\n  flex: 1;\n}\n\n.ceep2-btn-secondary:hover {\n  background: #1d4ed8;\n}\n\n.ceep2-btn-ghost {\n  background: #f1f5f9;\n  color: #334155;\n  border: 1px solid #cbd5e1;\n}\n\n.ceep2-btn-ghost:hover {\n  background: #e2e8f0;\n}\n\n.ceep2-checkbox-line {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 12px;\n  color: #374151;\n}\n\n.ceep2-status {\n  padding: 8px 10px;\n  border-radius: 6px;\n  font-size: 12px;\n  line-height: 1.4;\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  color: #334155;\n  white-space: pre-wrap;\n}\n\n.ceep2-status.ok {\n  background: #ecfdf5;\n  border-color: #a7f3d0;\n  color: #065f46;\n}\n\n.ceep2-status.warn {\n  background: #fffbeb;\n  border-color: #fde68a;\n  color: #92400e;\n}\n\n.ceep2-status.err {\n  background: #fef2f2;\n  border-color: #fecaca;\n  color: #991b1b;\n}\n\n.ceep2-hint {\n  font-size: 11px;\n  color: #6b7280;\n  line-height: 1.35;\n}\n\n@media (max-width: 600px) {\n  #ceep2-autofill-root {\n    top: 56px;\n  }\n  .ceep2-row {\n    grid-template-columns: 1fr;\n  }\n  .ceep2-input,\n  .ceep2-select,\n  .ceep2-textarea,\n  .ceep2-btn {\n    font-size: 14px;\n  }\n}\n";
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(css);
  } else {
    var st = document.createElement('style');
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }
})();

(function (root) {
  'use strict';

  const HEADER_RE = /^\s*(\d{6,10})\s+([^\d\s][^\r\n]{1,20})\s*$/;
  const SEP_RE = /^-{5,}\s*$/;
  const SIG_PATTERNS = [
    /^\s*(?:I|R\d*|Y|Clerk|PGY|VS|V)[^\r\n]*\/[^\r\n]*(?:VS|V)\s*([^\r\n/]+)/i,
    /^\s*(?:I|R\d*|Y)[\u4e00-\u9fff]{2,4}\s*(?:VS|V)\s*([\u4e00-\u9fff]{2,4})\s*$/i,
    /^\s*(?:VS|V)\s*([\u4e00-\u9fff]{2,4})\s*$/i
  ];

  function cleanLines(lines) {
    const arr = lines.filter((l) => !SEP_RE.test(l.trim()));
    while (arr.length && !arr[0].trim()) arr.shift();
    while (arr.length && !arr[arr.length - 1].trim()) arr.pop();
    return arr.join('\n').trim();
  }

  function maskName(name) {
    const s = (name || '').trim();
    if (!s) return '';
    if (s.length <= 1) return s;
    if (s.length === 2) return s[0] + 'x';
    return s[0] + 'x' + s.slice(2);
  }

  function rocToIso(rocStr) {
    if (!rocStr) return '';
    const trimmed = rocStr.trim();
    const compact = trimmed.match(/^(\d{3})(\d{2})(\d{2})$/);
    if (compact) {
      const y = parseInt(compact[1], 10) + 1911;
      return `${y}-${compact[2]}-${compact[3]}`;
    }
    const m = trimmed.match(/^(\d{2,3})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (!m) return '';
    const y = parseInt(m[1], 10) + 1911;
    const mm = String(parseInt(m[2], 10)).padStart(2, '0');
    const dd = String(parseInt(m[3], 10)).padStart(2, '0');
    return `${y}-${mm}-${dd}`;
  }

  function parseTimeStr(raw) {
    if (!raw) return null;
    const m = raw.trim().match(/^(\d{1,2}):?(\d{2})/);
    if (!m) return null;
    const hour = parseInt(m[1], 10);
    const minute = parseInt(m[2], 10);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return { hour: String(hour), minute: String(minute) };
  }

  function matchSignature(line) {
    for (const re of SIG_PATTERNS) {
      const m = line.match(re);
      if (m) return m[1].trim();
    }
    return '';
  }

  function splitCases(rawText) {
    const lines = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const indices = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(HEADER_RE);
      if (m) {
        indices.push(i);
      }
    }
    if (indices.length === 0) {
      const trimmed = String(rawText || '').trim();
      return trimmed ? [trimmed] : [];
    }
    const cases = [];
    for (let k = 0; k < indices.length; k++) {
      const start = indices[k];
      const end = k + 1 < indices.length ? indices[k + 1] : lines.length;
      const chunk = cleanLines(lines.slice(start, end));
      if (chunk) cases.push(chunk);
    }
    return cases;
  }

  function parseCase(caseText) {
    const lines = String(caseText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

    let mrn = '';
    let patientName = '';
    let bodyStart = 0;

    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(HEADER_RE);
      if (m) {
        mrn = m[1].trim();
        patientName = m[2].trim();
        bodyStart = i + 1;
        break;
      }
    }

    const maskedName = maskName(patientName);

    let evalDateRoc = '';
    let evalDateIso = '';
    let evalDateLine = '';
    let procStartHour = '';
    let procStartMin = '';
    let vsName = '';
    let behavior = '';

    let idxEvalDate = -1;
    let idxPsychoStart = -1;
    let idxPsychoEnd = -1;
    let idxPresentDentition = -1;
    let idxAssessment = -1;
    let idxThis = -1;
    let idxPlan = -1;
    let idxCharge = -1;
    let idxNV = -1;
    let idxSig = -1;

    for (let i = bodyStart; i < lines.length; i++) {
      const l = lines[i];
      const t = l.trim();
      if (SEP_RE.test(t)) continue;

      if (idxEvalDate === -1) {
        const em = t.match(/^-*\s*Evaluation\s+date\s*:\s*(\d{2,3}[-/]\d{1,2}[-/]\d{1,2}|\d{7})/i);
        if (em) {
          idxEvalDate = i;
          evalDateRoc = em[1];
          evalDateIso = rocToIso(evalDateRoc);
          evalDateLine = t.replace(/^-+\s*/, '');
        }
      }

      if (idxPsychoStart === -1 && /^-*\s*Psycho-Social-Spiritual\s+Evaluation\s*:/i.test(t)) {
        idxPsychoStart = i;
      }

      if (idxPsychoStart !== -1 && idxPsychoEnd === -1 && /^(?:\d+\.\s*)?Other\s+aspects\s*:/i.test(t)) {
        idxPsychoEnd = i;
      }

      if (idxPresentDentition === -1 && /^-+\s*Present\s+dentition\s*:/i.test(t)) {
        idxPresentDentition = i;
      }

      if (idxAssessment === -1 && /^-*\s*(?:A|DX)\s*:/i.test(t)) {
        idxAssessment = i;
      }

      if (idxThis === -1 && /^This\s+\d/i.test(t)) {
        idxThis = i;
      }

      if (idxCharge === -1 && /^charge\s*:/i.test(t)) {
        idxCharge = i;
      }

      if (
        idxPlan === -1 &&
        /^(?:Plan\s*:|特定疾病病人牙科就醫安全|-*\s*Treatment\s+procedures\s*:)/i.test(t)
      ) {
        idxPlan = i;
      }

      if (!procStartHour) {
        const pm = t.match(/^Procedure\s*:\s*(\d{1,2}:?\d{2})/i);
        if (pm) {
          const parsed = parseTimeStr(pm[1]);
          if (parsed) {
            procStartHour = parsed.hour;
            procStartMin = parsed.minute;
          }
        }
      }

      if (!behavior && /^Behavior\s*:/i.test(t)) {
        behavior = t.replace(/^Behavior\s*:\s*/i, '').trim();
      }

      if (idxNV === -1 && /^-?\s*(?:NV|Next\s+visit)\s*:/i.test(t)) {
        idxNV = i;
      }

      const sig = matchSignature(l);
      if (sig) {
        idxSig = i;
        vsName = sig;
      }
    }

    let clinicSession = '2';
    if (procStartHour !== '') {
      const h = parseInt(procStartHour, 10);
      if (h < 12) clinicSession = '1';
      else if (h < 18) clinicSession = '2';
      else clinicSession = '3';
    }

    const planStart =
      idxCharge !== -1 && (idxPlan === -1 || idxCharge < idxPlan) ? idxCharge : idxPlan;

    // Determine preObjEnd
    let preObjEnd = lines.length;
    if (idxPresentDentition !== -1) {
      preObjEnd = idxPresentDentition;
    } else if (idxPsychoEnd !== -1 && (idxAssessment === -1 || idxAssessment > idxPsychoEnd)) {
      preObjEnd = idxPsychoEnd + 1;
    } else if (idxAssessment !== -1) {
      preObjEnd = idxAssessment;
    }

    const historyLines = [];
    const physicalLines = [];
    const psychoLines = [];

    let inPhysical = false;
    let inPsychoBlock = false;
    let passedPsychoEnd = false;

    for (let i = bodyStart; i < preObjEnd; i++) {
      const l = lines[i];
      const t = l.trim();
      if (SEP_RE.test(t)) continue;

      if (/^-*\s*Evaluation\s+date\s*:/i.test(t)) {
        inPhysical = false;
        continue;
      }

      if (/^-*\s*Physical\s+(?:evaluation|examination)\s*:/i.test(t)) {
        inPhysical = true;
        physicalLines.push(l.replace(/^\s*-+\s*/, ''));
        continue;
      }

      if (inPhysical) {
        if (/^-*\s*(?:FM\s*hx|Oral\s*habits|Dental\s*Hx|Trauma\s*Hx|Psycho-Social-Spiritual)/i.test(t)) {
          inPhysical = false;
        } else if (t !== '') {
          physicalLines.push(l);
          continue;
        } else {
          inPhysical = false;
          continue;
        }
      }

      if (/^-*\s*Psycho-Social-Spiritual\s+Evaluation\s*:/i.test(t)) {
        inPsychoBlock = true;
        psychoLines.push(l.replace(/^\s*-+\s*/, ''));
        continue;
      }

      if (inPsychoBlock && !passedPsychoEnd) {
        if (/^(?:FM\s*hx|Oral\s*habits|Dental\s*Hx|Trauma\s*Hx)/i.test(t)) {
          inPsychoBlock = false;
          historyLines.push(l);
        } else {
          psychoLines.push(l);
          if (/^(?:\d+\.\s*)?Other\s+aspects\s*:/i.test(t)) {
            passedPsychoEnd = true;
            inPsychoBlock = false;
          }
        }
        continue;
      }

      historyLines.push(l);
    }

    // Objective & early subjective (for adult/perio notes without --Present dentition:)
    let objective = '';
    const earlySubjectiveLines = [];
    if (idxPresentDentition !== -1) {
      const objEnd = idxAssessment !== -1 ? idxAssessment : (idxThis !== -1 ? idxThis : lines.length);
      objective = cleanLines(lines.slice(idxPresentDentition, objEnd));
    } else if (idxPsychoEnd !== -1 && idxAssessment > idxPsychoEnd) {
      const between = lines.slice(idxPsychoEnd + 1, idxAssessment);
      const dashIdx = between.findIndex((bl) => /^-{3,}\s*$/.test(bl.trim()));
      const objectiveLines = [];
      if (dashIdx !== -1) {
        between.slice(0, dashIdx).forEach((bl) => {
          if (bl.trim()) historyLines.push(bl);
        });
        between.slice(dashIdx + 1).forEach((bl) => {
          if (bl.trim()) objectiveLines.push(bl);
        });
      } else {
        between.forEach((bl) => {
          const bt = bl.trim();
          if (!bt || SEP_RE.test(bt)) return;
          if (/^ask\s+for\b/i.test(bt)) {
            earlySubjectiveLines.push(bl);
          } else {
            objectiveLines.push(bl);
          }
        });
      }
      objective = cleanLines(objectiveLines);
    }

    const history = cleanLines(historyLines);
    const physicalText = cleanLines(physicalLines);
    const psychoBlockText = cleanLines(psychoLines);
    const psychosocial = [physicalText, psychoBlockText].filter(Boolean).join('\n');

    // Assessment block
    let assessment = '';
    let assBlockEnd = -1;
    if (idxAssessment !== -1) {
      const maxEnd = idxThis !== -1
        ? idxThis
        : (planStart !== -1 ? planStart : (idxNV !== -1 ? idxNV : (idxSig !== -1 ? idxSig : lines.length)));
      const assLines = [];
      let hasContent = false;
      let stop = maxEnd;
      for (let i = idxAssessment; i < maxEnd; i++) {
        let cur = lines[i];
        if (i === idxAssessment) {
          cur = cur.replace(/^\s*-*\s*(?:A|DX)\s*:\s*/i, '');
        }
        if (cur.trim() === '') {
          if (hasContent) {
            stop = i;
            break;
          }
          continue;
        }
        hasContent = true;
        assLines.push(cur);
      }
      assBlockEnd = stop;
      assessment = cleanLines(assLines);
    }

    // Subjective
    let subjective = '';
    const postPlanBoundary = idxNV !== -1 ? idxNV : (idxSig !== -1 ? idxSig : lines.length);
    if (idxThis !== -1) {
      const subjEnd = planStart !== -1 ? planStart : postPlanBoundary;
      subjective = cleanLines(lines.slice(idxThis, subjEnd));
    } else if (planStart !== -1 && assBlockEnd !== -1 && assBlockEnd < planStart) {
      subjective = cleanLines(lines.slice(assBlockEnd, planStart));
    } else if (earlySubjectiveLines.length) {
      subjective = cleanLines(earlySubjectiveLines);
    }

    // Plan and Procedure
    let planAndProcedure = '';
    if (planStart !== -1) {
      planAndProcedure = cleanLines(lines.slice(planStart, postPlanBoundary));
    } else if (earlySubjectiveLines.length && assBlockEnd !== -1 && assBlockEnd < postPlanBoundary) {
      planAndProcedure = cleanLines(lines.slice(assBlockEnd, postPlanBoundary));
    }

    // Next visit
    let nextVisit = '';
    if (idxNV !== -1) {
      const nvEnd = idxSig !== -1 && idxSig > idxNV ? idxSig : lines.length;
      const rawNv = lines.slice(idxNV, nvEnd);
      if (rawNv.length) {
        rawNv[0] = rawNv[0].replace(/^\s*-?\s*(?:NV|Next\s+visit)\s*:\s*/i, '');
      }
      nextVisit = cleanLines(rawNv);
    }

    return {
      mrn,
      patientName,
      maskedName,
      evalDateRoc,
      evalDateIso,
      evalDateLine,
      procStartHour,
      procStartMin,
      clinicSession,
      vsName,
      behavior,
      history,
      psychosocial,
      objective,
      assessment,
      subjective,
      planAndProcedure,
      nextVisit,
      raw: caseText
    };
  }

  function inferDepartment(parsedCase) {
    if (!parsedCase) return null;
    const text = [
      parsedCase.raw,
      parsedCase.history,
      parsedCase.objective,
      parsedCase.assessment,
      parsedCase.subjective,
      parsedCase.planAndProcedure
    ]
      .filter(Boolean)
      .join('\n');

    if (/\b(?:boy|girl|mom|dad|parent|parents|grandma|TSD|SSC|IPT|EF delivery|band\s*&\s*loop|knee to knee)\b|乳牙|兒童/i.test(text)) {
      return { deptCode: '8', deptName: 'Pedo', location: '牙科部兒童牙科', bedNo: '門診（兒童牙科）' };
    }
    if (/\b(?:periodontitis|root\s*planing|crown\s*lengthening|plaque\s*score|deep\s*pockets|curettage|last\s*charting|re-chart)\b|牙周/i.test(text)) {
      return { deptCode: '7', deptName: 'Perio', location: '牙科部牙周病科', bedNo: '門診（牙周病科）' };
    }
    if (/\b(?:RCT|root\s*canal|pulpectomy|endodontic|apical\s*periodontitis|working\s*length)\b|根管/i.test(text)) {
      return { deptCode: '3', deptName: 'Endo', location: '牙科部牙髓病科', bedNo: '門診（牙髓病科）' };
    }
    if (/\b(?:bracket|orthodontic|RPE|Hawley|retainer|malocclusion|DBS|cephalometric)\b|矯正/i.test(text)) {
      return { deptCode: '4', deptName: 'Ortho', location: '牙科部齒顎矯正科', bedNo: '門診（齒顎矯正科）' };
    }
    if (/\b(?:odontectomy|impaction|surgical\s*extraction|biopsy|suturing|suture\s*removal)\b|拔牙|口外/i.test(text)) {
      return { deptCode: '6', deptName: 'OS', location: '牙科部口腔顎面外科', bedNo: '門診（口腔顎面外科）' };
    }
    if (/\b(?:prostho|denture|bridge|impression\s*for\s*crown|veneer|implant\s*prosthesis)\b|贋復|假牙/i.test(text)) {
      return { deptCode: '5', deptName: 'Prostho', location: '牙科部贋復牙科', bedNo: '門診（贋復牙科）' };
    }
    if (/\b(?:cavity\s*preparation|CRF|composite\s*resin|amalgam|inlay|onlay)\b|補牙|牙體復形/i.test(text)) {
      return { deptCode: '2', deptName: 'OD', location: '牙科部牙體復形科', bedNo: '門診（牙體復形科）' };
    }
    return null;
  }

  const api = {
    splitCases,
    parseCase,
    maskName,
    rocToIso,
    inferDepartment
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CEEP2Parser = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

(function (root) {
  'use strict';

  function isPediatricCase(parsedCase) {
    const raw = [
      parsedCase.raw,
      parsedCase.subjective,
      parsedCase.history,
      parsedCase.planAndProcedure
    ]
      .filter(Boolean)
      .join('\n');
    return /\b(?:boy|girl|mom|dad|parent|parents|grandma|TSD|SSC)\b|乳牙|兒童/i.test(raw);
  }

  function extractPatientSummary(parsedCase, isPedo) {
    const m = String(parsedCase.subjective || '').match(/This\s+(\d+\s*[yY]\s*\d*\s*[mM]?)\s+(boy|girl|male|female|patient)/i);
    if (m) {
      const age = m[1].replace(/\s+/g, '').replace(/y/i, ' 歲 ').replace(/m/i, ' 個月').trim();
      const gender = /girl|female/i.test(m[2]) ? '女童' : '男童';
      return `${age}的${gender}`;
    }
    return isPedo ? '兒童牙科門診病患' : '牙科門診病患';
  }

  function extractPlanTitle(planAndProcedure) {
    const m = String(planAndProcedure || '').match(/^Plan\s*:\s*([^\r\n]+)/im);
    if (m) return m[1].trim();
    const lines = String(planAndProcedure || '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !/^特定疾病病人牙科就醫安全/i.test(l) && !/^-*\s*Treatment\s+procedures\s*:/i.test(l));
    return lines[0] || '口腔檢查與臨床處置';
  }

  function buildReflectionPrompt(parsedCase, formType) {
    const isHolistic = formType === 'OUTPATIENT_HOLISTIC';
    const formatInstr = isHolistic
      ? '結構請明確分為「自我學習心得」與「待改善之處」兩段（各約 200–250 字，合計約 400–500 字），不要使用 Markdown 符號（如 # 或 *）。'
      : '請分成 3 段連貫的繁體中文臨床學習心得與待改善之處，合計約 400–500 字，不要使用條列標題或 Markdown 符號。';

    return [
      '請以臺北醫學大學牙科見實習醫師（UGY）的第一人稱視角，根據以下原始病歷內容撰寫專業、嚴謹且具臨床反思深度的繁體中文心得（專有名詞可附英文）。',
      '嚴禁捏造病歷中未提及的數據或處置。',
      formatInstr,
      '',
      `目標表單：${formType === 'DC2' ? 'DC2-住診教學紀錄表' : '牙科門診教學紀錄表-全人'}`,
      `主訴與病患概況：${parsedCase.subjective || '無'}`,
      `病史與系統性疾病：${parsedCase.history || '無'}`,
      `身心靈社會評估：${parsedCase.psychosocial || '無'}`,
      `臨床與影像發現：${parsedCase.objective || '無'}`,
      `診斷/評估：${parsedCase.assessment || '無'}`,
      `處置與治療計畫：${parsedCase.planAndProcedure || '無'}`,
      `行為表現：${parsedCase.behavior || '無'}`,
      `下次追蹤：${parsedCase.nextVisit || '無'}`
    ].join('\n');
  }

  function generateAdultReflection(parsedCase, formType) {
    const assessment = (parsedCase.assessment || '').replace(/\n+/g, '、').trim() || '口腔治療需求';
    const planTitle = extractPlanTitle(parsedCase.planAndProcedure);
    const nv = parsedCase.nextVisit ? `並已安排後續追蹤（${parsedCase.nextVisit}），` : '並向病患說明術後與返診追蹤重點，';

    const combined = `${parsedCase.history}\n${parsedCase.psychosocial}\n${parsedCase.objective}\n${parsedCase.planAndProcedure}`;
    let safetyNote = '診療前透過完整的系統性疾病與用藥史詢問，確認無特殊手術禁忌症並進行風險評估。';
    if (/aspirin|rivaroxaban|高血壓|valsartan/i.test(combined)) {
      safetyNote = '考量病患具心血管疾病並長期服用抗凝血／抗血小板藥物（如 Aspirin、Rivaroxaban）與降血壓藥物，處置前特別留意血壓監測、出血風險與局部止血評估，落實特定疾病病人牙科就醫安全。';
    } else if (/prolia/i.test(combined)) {
      safetyNote = '考量病患長期使用抗骨吸收藥物 Prolia，診療時特別留意藥物相關顎骨壞死（MRONJ）之風險控管，並以非侵入性牙周清創與口腔衛生強化為首要照護策略。';
    } else if (/hba1c|糖尿病|dm\b/i.test(combined)) {
      safetyNote = '考量病患合併第二型糖尿病且血糖控制仍需密切追蹤（HbA1c 紀錄），治療前除確認用藥與進食情形外，也向病患衛教血糖控制與牙周發炎之間的雙向關聯。';
    }

    const clinicalNote = /plaque|scaling|root planing|periodontitis/i.test(combined)
      ? '在牙周照護流程中，透過菌斑染色劑（disclosing agent）讓病患直觀了解清潔死角，配合超音波洗牙、局部搔刮或牙根整平術移除致病菌斑與牙結石，並強調日常牙線與牙間刷的正確操作。'
      : '在臨床手術與處置過程中，確實執行局部麻醉、無菌操作與軟組織保護，並於術後給予詳盡的傷口照護衛教，確保組織癒合順利。';

    if (formType === 'OUTPATIENT_HOLISTIC') {
      const p1 = `自我學習心得：\n本次於牙科門診照護一位診斷為「${assessment}」的病患，當次臨床處置重點為「${planTitle}」。${safetyNote}${clinicalNote}透過身心靈社會評估與治療前說明，能以全人照護視角兼顧病患的系統性健康與口腔功能需求，讓診療流程更加安全且順暢。`;
      const p2 = `待改善之處：\n在臨床溝通與時間掌握上，面對合併多種慢性病或需長期追蹤的個案，應更加有條理地整理檢驗數據與用藥風險，並將衛教重點轉化為病患容易執行的日常步驟。${nv}期許自己持續精進牙科臨床操作細節與跨系統風險評估能力，提升整體門診照護品質。`;
      return `${p1}\n\n${p2}`;
    }

    const p1 = `本次臨床學習個案主要評估為「${assessment}」，當次處置重點為「${planTitle}」。${safetyNote}`;
    const p2 = `${clinicalNote}同時透過完整的身心靈社會評估，掌握病患對治療的期待與配合度，建立良好的醫病信任關係。`;
    const p3 = `待改善之處方面，面對合併多重系統性疾病或特定手術需求的病患，應進一步強化術前風險檢核表與衛教溝通的結構化表達。${nv}未來將持續累積臨床實作經驗，提升處置精準度與全人照護能力。`;
    return `${p1}\n\n${p2}\n\n${p3}`;
  }

  function generateOfflineReflection(parsedCase, formType) {
    const isPedo = isPediatricCase(parsedCase);
    if (!isPedo) {
      return generateAdultReflection(parsedCase, formType);
    }

    const patientDesc = extractPatientSummary(parsedCase, true);
    const assessment = (parsedCase.assessment || '').replace(/\n+/g, '、').trim() || '口腔健康照護需求';
    const planTitle = extractPlanTitle(parsedCase.planAndProcedure);
    const behavior = parsedCase.behavior ? `病患在診療過程中表現為「${parsedCase.behavior}」，` : '';
    const nv = parsedCase.nextVisit ? `並已安排後續追蹤（${parsedCase.nextVisit}），` : '並叮囑家屬按時回診追蹤，';

    const hasPlaqueOrGingivitis = /plaque|gingivitis|poor|fair/i.test(parsedCase.objective || '');
    const hasXray = /X-ray findings/i.test(parsedCase.objective || '');
    const hasSnacksOrBrush = /Snacks|Brushing|Flossing|含飯/i.test(parsedCase.history || '');

    const clinicalDetail = [
      hasPlaqueOrGingivitis
        ? '口內檢查可見齒列仍有牙菌斑堆積與局部牙齦發炎（gingivitis），提醒我們除了當次臨床處置外，更需落實病患端與照顧者的口腔衛生衛教（OHI）。'
        : '口內檢查與咬合發育評估結果皆已完整記錄並向家屬說明，確保後續治療計畫的連貫性。',
      hasXray
        ? '同時結合影像學檢查（X-ray findings）進行全面性鑑別診斷，有助於及早發現潛在齒列或萌發異常。'
        : ''
    ]
      .filter(Boolean)
      .join('');

    const habitDetail = hasSnacksOrBrush
      ? '檢視個案的飲食與潔牙習慣（如零食頻率、含氟牙膏與牙線使用情形），臨床上應針對照顧者的實際操作困難給予具體示範，避免僅止於口頭衛教。'
      : '面對兒牙個案與家屬的多元提問，更需要以結構化且具同理心的語言溝通治療選項與預後。';

    if (formType === 'OUTPATIENT_HOLISTIC') {
      const part1 = `自我學習心得：\n本次於牙科門診接觸一位${patientDesc}，主要診斷與評估為「${assessment}」，當次處置重點為「${planTitle}」。透過完整的病史詢問、口腔檢查與身心靈社會評估，得以掌握病患的家庭支持系統與心理預期對就診配合度的影響。${behavior}在臨床引導上，運用 Tell-Show-Do 等行為管理技巧並向家屬充分說明治療計畫及注意事項，有效穩定看診情緒。${clinicalDetail}`;
      const part2 = `待改善之處：\n${habitDetail}${nv}未來在門診跟診與實作時，期許自己能更精進不同年齡層兒童的行為引導節奏與時間掌控，並在有限的門診時段內，更有條理地完成病歷書寫與衛教溝通，將全人照護理念落實於每一次的醫病互動中。`;
      return `${part1}\n\n${part2}`;
    }

    const p1 = `本次臨床學習個案為一位${patientDesc}，主要評估為「${assessment}」，當次臨床處置重點為「${planTitle}」。透過完整的系統性病史詢問、口腔檢查與身心靈社會評估，得以更全面掌握病患的既往醫療史、牙科就診經驗以及家庭照顧者對治療配合度的影響。`;
    const p2 = `${behavior}在行為引導與醫病溝通上，藉由循序漸進的行為管理策略與充分的治療前說明（informed consent），有效降低病患的焦慮並建立良好互信。${clinicalDetail}`;
    const p3 = `待改善之處方面，${habitDetail}${nv}未來應持續精進臨床操作流暢度與衛教溝通技巧，依據病患配合度彈性調整處置步調，協助病患與家屬建立長期穩定的口腔健康習慣。`;

    return `${p1}\n\n${p2}\n\n${p3}`;
  }

  function postJson(url, payload) {
    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: 'POST',
          url,
          headers: { 'Content-Type': 'application/json' },
          data: JSON.stringify(payload),
          onload(resp) {
            if (resp.status >= 200 && resp.status < 300) {
              try {
                resolve(JSON.parse(resp.responseText));
              } catch (e) {
                reject(e);
              }
            } else {
              reject(new Error(`HTTP ${resp.status}`));
            }
          },
          onerror(err) {
            reject(err || new Error('GM_xmlhttpRequest error'));
          }
        });
      });
    }
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then((resp) => {
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return resp.json();
    });
  }

  async function generateGeminiReflection(parsedCase, formType, apiKey) {
    const key = (apiKey || '').trim();
    if (!key) {
      return generateOfflineReflection(parsedCase, formType);
    }

    const prompt = buildReflectionPrompt(parsedCase, formType);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;

    try {
      const data = await postJson(url, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 1000 }
      });
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || generateOfflineReflection(parsedCase, formType);
    } catch (_err) {
      return generateOfflineReflection(parsedCase, formType);
    }
  }

  const api = {
    buildReflectionPrompt,
    generateOfflineReflection,
    generateGeminiReflection
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CEEP2Reflection = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

(function () {
  'use strict';

  const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const EXT_SOURCE = 'CEEP2_AUTOFILL_EXT';
  const BRIDGE_SOURCE = 'CEEP2_AUTOFILL_BRIDGE';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function textToHtml(text) {
    const normalized = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!normalized) return '<p><br></p>';
    const blocks = normalized.split(/\n{2,}/);
    return blocks
      .map((blk) => `<p>${escapeHtml(blk).replace(/\n/g, '<br>')}</p>`)
      .join('');
  }

  function detectFormInfo() {
    const titleEl =
      document.querySelector('.panel-heading, .box-title, h1, h2, h3, .form_title') ||
      document.querySelector('title');
    const docTitle = document.title || '';
    const bodyText = (titleEl ? titleEl.textContent : '') + ' ' + docTitle;
    const allHeadings = Array.from(document.querySelectorAll('.panel-heading, .describe_title, h1, h2, h3, title'))
      .map((el) => el.textContent.trim())
      .join(' | ');
    const combined = `${docTitle} | ${allHeadings} | ${bodyText}`;

    let formType = 'UNKNOWN';
    if (combined.includes('全人醫療照護課後自評表')) {
      formType = 'SELF_EVAL';
    } else if (combined.includes('DC3') || combined.includes('門診病歷寫作教學紀錄表')) {
      formType = 'DC3';
    } else if (combined.includes('DC2') || combined.includes('住診教學紀錄表')) {
      formType = 'DC2';
    } else if (combined.includes('牙科門診教學紀錄表')) {
      formType = 'OUTPATIENT_HOLISTIC';
    }

    const hasSignerLookup = Boolean(document.querySelector('#next_valid_process_account'));
    const hasTempSave = typeof pageWin.temp_save_form === 'function';
    const formReady = document.querySelectorAll('#customize_form [name^="form_question"]').length > 0;

    return {
      formType,
      docTitle,
      hasSignerLookup,
      hasTempSave,
      formReady
    };
  }

  function setTextField(name, value) {
    const el = document.querySelector(`#customize_form [name="${CSS.escape(name)}"]`);
    if (!el || el.disabled) return { ok: false, reason: 'missing_or_disabled' };
    el.value = value == null ? '' : String(value);
    if (pageWin.jQuery) {
      pageWin.jQuery(el).trigger('input').trigger('change');
    } else {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return { ok: true };
  }

  function setDateField(name, isoDate) {
    const el = document.querySelector(`#customize_form [name="${CSS.escape(name)}"]`);
    if (!el || el.disabled) return { ok: false, reason: 'missing_or_disabled' };
    if (!isoDate) return { ok: false, reason: 'empty_date' };
    el.value = isoDate;
    if (pageWin.jQuery) {
      const $el = pageWin.jQuery(el);
      if (typeof $el.datepicker === 'function') {
        try {
          $el.datepicker('update', isoDate);
        } catch (_e) {}
      }
      $el.trigger('change');
    } else {
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return { ok: true };
  }

  function setDatetimeField(baseName, dt) {
    if (!dt) return { ok: false, reason: 'empty_datetime' };
    const results = [];
    if (dt.date) {
      results.push(setDateField(`${baseName}[date]`, dt.date));
    }
    if (dt.hour !== undefined && dt.hour !== '') {
      const hEl = document.querySelector(`#customize_form select[name="${CSS.escape(baseName + '[hour]')}"]`);
      if (hEl && !hEl.disabled) {
        hEl.value = String(parseInt(dt.hour, 10));
        if (pageWin.jQuery) pageWin.jQuery(hEl).trigger('change');
        results.push({ ok: true });
      }
    }
    if (dt.minute !== undefined && dt.minute !== '') {
      const mEl = document.querySelector(`#customize_form select[name="${CSS.escape(baseName + '[minute]')}"]`);
      if (mEl && !mEl.disabled) {
        mEl.value = String(parseInt(dt.minute, 10));
        if (pageWin.jQuery) pageWin.jQuery(mEl).trigger('change');
        results.push({ ok: true });
      }
    }
    return { ok: results.some((r) => r.ok) };
  }

  function setRadioField(name, value) {
    const els = Array.from(document.querySelectorAll(`#customize_form input[type="radio"][name="${CSS.escape(name)}"]`));
    if (!els.length) return { ok: false, reason: 'missing' };
    const target = els.find((el) => el.value === String(value) && !el.disabled);
    if (!target) return { ok: false, reason: 'option_not_found_or_disabled' };
    target.checked = true;
    if (pageWin.jQuery) {
      pageWin.jQuery(target).trigger('change');
    } else {
      target.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return { ok: true };
  }

  function setCheckboxField(name, values) {
    const els = Array.from(document.querySelectorAll(`#customize_form input[type="checkbox"][name="${CSS.escape(name)}"]`));
    if (!els.length) return { ok: false, reason: 'missing' };
    const setVals = new Set((Array.isArray(values) ? values : [values]).map(String));
    let count = 0;
    els.forEach((el) => {
      if (el.disabled) return;
      el.checked = setVals.has(el.value);
      count++;
      if (pageWin.jQuery) {
        pageWin.jQuery(el).trigger('change');
      } else {
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    return { ok: count > 0 };
  }

  function setSelectpickerField(name, value) {
    const el = document.querySelector(`#customize_form select[name="${CSS.escape(name)}"]`);
    if (!el || el.disabled) return { ok: false, reason: 'missing_or_disabled' };
    if (pageWin.jQuery) {
      const $el = pageWin.jQuery(el);
      if (typeof $el.selectpicker === 'function') {
        $el.selectpicker('val', value);
        $el.selectpicker('refresh');
        $el.trigger('change');
      } else {
        $el.val(value).trigger('change');
      }
    } else {
      el.value = value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return { ok: true };
  }

  function setTinyMceField(name, text) {
    const el = document.querySelector(`#customize_form textarea[name="${CSS.escape(name)}"]`);
    if (!el || el.disabled) return { ok: false, reason: 'missing_or_disabled' };
    const html = textToHtml(text);
    const editorId = el.id;
    if (pageWin.tinymce && editorId && pageWin.tinymce.get(editorId)) {
      const ed = pageWin.tinymce.get(editorId);
      ed.setContent(html);
      ed.fire('change');
      pageWin.tinymce.triggerSave();
      return { ok: true, mode: 'tinymce' };
    }
    el.value = text == null ? '' : String(text);
    if (pageWin.jQuery) pageWin.jQuery(el).trigger('change');
    return { ok: true, mode: 'textarea_fallback' };
  }

  function fillFields(fields) {
    const summary = { total: fields.length, success: 0, skipped: 0, details: [] };
    for (const f of fields) {
      let res;
      switch (f.type) {
        case 'text':
          res = setTextField(f.name, f.value);
          break;
        case 'date':
          res = setDateField(f.name, f.value);
          break;
        case 'datetime':
          res = setDatetimeField(f.name, f.value);
          break;
        case 'radio':
          res = setRadioField(f.name, f.value);
          break;
        case 'checkbox':
          res = setCheckboxField(f.name, f.value);
          break;
        case 'selectpicker':
          res = setSelectpickerField(f.name, f.value);
          break;
        case 'tinymce':
          res = setTinyMceField(f.name, f.value);
          break;
        default:
          res = { ok: false, reason: 'unknown_type' };
      }
      if (res && res.ok) summary.success++;
      else summary.skipped++;
      summary.details.push({ name: f.name, type: f.type, ...res });
    }
    if (pageWin.tinymce && typeof pageWin.tinymce.triggerSave === 'function') {
      try {
        pageWin.tinymce.triggerSave();
      } catch (_e) {}
    }
    return summary;
  }

  function lookupSigner(query) {
    return new Promise((resolve) => {
      const q = (query || '').trim();
      if (!q) {
        resolve({ ok: false, error: '未提供簽核者姓名或人事號' });
        return;
      }
      const $acc = pageWin.jQuery && pageWin.jQuery('#next_valid_process_account');
      const $proc = pageWin.jQuery && pageWin.jQuery('#next_process_account');
      if (!$acc || !$acc.length || !$proc || !$proc.length) {
        resolve({ ok: false, error: '此表單目前無需設定下一關簽核者' });
        return;
      }
      const roleId = $acc.data('workflow-role-id');
      pageWin.jQuery.ajax({
        url: '/admin/system/user_picker/ajax_search_account_info',
        type: 'POST',
        dataType: 'json',
        data: {
          maxRows: 12,
          account: q,
          data: { workflow_role_id: roleId }
        },
        success(res) {
          const list = (res && res.account_data) || [];
          if (!list.length) {
            resolve({ ok: false, error: `查無符合「${q}」的簽核人員` });
            return;
          }
          const exact = list.find((u) => u.name === q || u.account === q) || list[0];
          $proc.val(exact.account).trigger('change');
          $acc.val(`${exact.name}(${exact.account})`).trigger('change');
          resolve({ ok: true, user: exact });
        },
        error(xhr, status) {
          resolve({ ok: false, error: `查詢簽核人員失敗 (${status})` });
        }
      });
    });
  }

  function triggerTempSave() {
    if (typeof pageWin.temp_save_form === 'function') {
      pageWin.temp_save_form();
      return { ok: true };
    }
    const btn = Array.from(document.querySelectorAll('#divSurveyControl button')).find(
      (b) => b.textContent.trim() === '暫存'
    );
    if (btn) {
      btn.click();
      return { ok: true };
    }
    return { ok: false, error: '找不到暫存按鈕' };
  }

  function clearFormFields(formType) {
    let cleared = 0;

    if (formType === 'SELF_EVAL') {
      const sel = document.querySelector('#customize_form select[name="form_question[1][1][]"]');
      if (sel && !sel.disabled) {
        if (pageWin.jQuery && typeof pageWin.jQuery(sel).selectpicker === 'function') {
          pageWin.jQuery(sel).selectpicker('val', '').selectpicker('refresh').trigger('change');
        } else {
          sel.value = '';
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        cleared++;
      }
      for (let i = 1; i <= 13; i++) {
        const radios = document.querySelectorAll(`#customize_form input[type="radio"][name="form_question[2][${i}][]"]`);
        radios.forEach((r) => {
          if (!r.disabled && r.checked) {
            r.checked = false;
            if (pageWin.jQuery) pageWin.jQuery(r).trigger('change');
            else r.dispatchEvent(new Event('change', { bubbles: true }));
            cleared++;
          }
        });
      }
      return { ok: true, cleared };
    }

    const skipStudentName = formType === 'DC2' || formType === 'DC3';

    // Text & date inputs
    document.querySelectorAll('#customize_form input[name^="form_question"]').forEach((el) => {
      if (el.disabled) return;
      const t = (el.type || '').toLowerCase();
      if (t === 'hidden') return;
      if (t === 'radio' || t === 'checkbox') {
        if (el.checked) {
          el.checked = false;
          if (pageWin.jQuery) pageWin.jQuery(el).trigger('change');
          else el.dispatchEvent(new Event('change', { bubbles: true }));
          cleared++;
        }
        return;
      }
      if (skipStudentName && el.name === 'form_question[1][1]') return;
      if (el.value !== '') {
        el.value = '';
        if (pageWin.jQuery) pageWin.jQuery(el).trigger('input').trigger('change');
        else {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        cleared++;
      }
    });

    // Selects (including selectpicker & hour/minute)
    document.querySelectorAll('#customize_form select[name^="form_question"]').forEach((el) => {
      if (el.disabled) return;
      if (pageWin.jQuery && typeof pageWin.jQuery(el).selectpicker === 'function') {
        pageWin.jQuery(el).selectpicker('val', el.multiple ? [] : '').selectpicker('refresh').trigger('change');
      } else {
        el.selectedIndex = 0;
        if (pageWin.jQuery) pageWin.jQuery(el).trigger('change');
        else el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      cleared++;
    });

    // TinyMCE textareas
    document.querySelectorAll('#customize_form textarea[name^="form_question"]').forEach((el) => {
      if (el.disabled) return;
      if (pageWin.tinymce && el.id && pageWin.tinymce.get(el.id)) {
        const ed = pageWin.tinymce.get(el.id);
        ed.setContent('');
        ed.fire('change');
      }
      el.value = '';
      if (pageWin.jQuery) pageWin.jQuery(el).trigger('change');
      cleared++;
    });

    if (pageWin.tinymce && typeof pageWin.tinymce.triggerSave === 'function') {
      try {
        pageWin.tinymce.triggerSave();
      } catch (_e) {}
    }

    // Clear signer lookup inputs if present
    if (pageWin.jQuery) {
      ['#next_process_account', '#next_valid_process_account'].forEach((sel) => {
        const $el = pageWin.jQuery(sel);
        if ($el.length && $el.val()) {
          $el.val('').trigger('change');
          cleared++;
        }
      });
    }

    return { ok: true, cleared };
  }

  async function handleBridgeAction(action, payload) {
    try {
      if (action === 'DETECT_FORM') {
        return detectFormInfo();
      }
      if (action === 'FILL_FIELDS') {
        return fillFields(payload?.fields || []);
      }
      if (action === 'CLEAR_FIELDS') {
        return clearFormFields(payload?.formType);
      }
      if (action === 'LOOKUP_SIGNER') {
        return await lookupSigner(payload?.query);
      }
      if (action === 'TEMP_SAVE') {
        return triggerTempSave();
      }
      return { ok: false, error: 'unknown_action' };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  }

  window.__CEEP2_BRIDGE_HANDLER__ = handleBridgeAction;

  window.addEventListener('message', async (event) => {
    if (event.source !== window && event.source !== pageWin) return;
    const msg = event.data;
    if (!msg || msg.source !== EXT_SOURCE) return;

    const result = await handleBridgeAction(msg.action, msg.payload);

    window.postMessage(
      {
        source: BRIDGE_SOURCE,
        requestId: msg.requestId,
        result
      },
      '*'
    );
  });
})();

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
      const mrnAndName = [parsedCase.mrn, parsedCase.patientName].filter(Boolean).join('，');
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
        { type: 'tinymce', name: 'form_question[3][1]', value: mrnAndName },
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
        <span class="ceep2-title">LAZY CEEP v1.1.8</span>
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
