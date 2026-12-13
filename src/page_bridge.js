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
