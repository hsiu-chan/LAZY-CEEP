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
