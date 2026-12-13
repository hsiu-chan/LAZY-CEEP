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
