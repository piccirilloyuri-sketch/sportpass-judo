/* ==========================================================================
   SportPass - Judo | Modulo Organizzatore Eventi
   ========================================================================== */

const ORG_EVENTI_META_KEY_ = 'sp_eventi_extra_meta_v1';
const ORG_SESSION_KEY_ = 'sp_session_organizzatore';
let _lastCreatedOrgEventId = '';
let _editingOrgEventId = '';
let _orgSelectedCategorie = [];

const ORG_CAT_TUTTE_LABEL_ = 'Tutte le categorie (M/F)';
const ORG_CATEGORIE_AMMESSE_BASE_ = [
  ORG_CAT_TUTTE_LABEL_,
  'Solo Maschile (M)',
  'Solo Femminile (F)',
  'Tutte le cinture (Open)',
  'Cinture Colorate (Bianca – Marrone)',
  'Cinture Marroni e Nere'
];

function parseCategorieAmmesseOrg_(raw) {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map((x) => String(x || '').trim()).filter(Boolean)));
  }
  const str = String(raw || '').trim();
  if (!str) return [];
  return Array.from(new Set(str.split(',').map((x) => x.trim()).filter(Boolean)));
}

function getCategorieAmmesseOrgString_() {
  if (_orgSelectedCategorie.length) {
    return _orgSelectedCategorie.join(', ');
  }
  return String(document.getElementById('orgEvCategorie')?.value || '').trim();
}

function renderCategorieAmmesseChipsOrg_() {
  const wrap = document.getElementById('orgEvCategorieChips');
  const btnTutte = document.getElementById('btnOrgCatTutte');
  const btnClear = document.getElementById('btnOrgCatClear');

  if (btnTutte) {
    btnTutte.classList.toggle('is-active', _orgSelectedCategorie.length === 1 && _orgSelectedCategorie[0] === ORG_CAT_TUTTE_LABEL_);
  }
  if (btnClear) {
    btnClear.classList.toggle('hidden', _orgSelectedCategorie.length === 0);
  }
  if (!wrap) return;

  wrap.innerHTML = _orgSelectedCategorie
    .map((cat) => `
      <span class="org-cat-chip">
        <span>${escHtml_(cat)}</span>
        <button type="button" class="org-cat-chip-remove js-org-cat-remove" data-cat="${escHtml_(cat)}" aria-label="Rimuovi ${escHtml_(cat)}" title="Rimuovi">×</button>
      </span>
    `)
    .join('');
}

function aggiungiCategoriaAmmessaOrg_(valore) {
  const val = String(valore || '').trim();
  if (!val) return;
  if (val === ORG_CAT_TUTTE_LABEL_) {
    _orgSelectedCategorie = [ORG_CAT_TUTTE_LABEL_];
  } else {
    _orgSelectedCategorie = _orgSelectedCategorie.filter((c) => c !== ORG_CAT_TUTTE_LABEL_);
    if (!_orgSelectedCategorie.includes(val)) {
      _orgSelectedCategorie.push(val);
    }
  }
  renderCategorieAmmesseChipsOrg_();
}

function rimuoviCategoriaAmmessaOrg_(valore) {
  const val = String(valore || '').trim();
  _orgSelectedCategorie = _orgSelectedCategorie.filter((c) => c !== val);
  renderCategorieAmmesseChipsOrg_();
}

function impostaSelectValoreOrg_(selectId, valore) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const val = String(valore || '').trim();
  if (!val) {
    sel.value = '';
    return;
  }
  const hasOpt = Array.from(sel.options).some((o) => o.value === val);
  if (!hasOpt) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = val;
    sel.appendChild(opt);
  }
  sel.value = val;
}

function popolaCategorieAmmesseOrg_(classeEta, selectedVal) {
  const sel = document.getElementById('orgEvCategorie');
  if (!sel) return;
  const cls = String(classeEta || '').trim();

  sel.innerHTML = '<option value="">+ Aggiungi categoria ammessa...</option>';
  ORG_CATEGORIE_AMMESSE_BASE_.forEach((label) => {
    const opt = document.createElement('option');
    opt.value = label;
    opt.textContent = label;
    sel.appendChild(opt);
  });

  const hasM = typeof PESI_JUDO_M !== 'undefined' && Array.isArray(PESI_JUDO_M[cls]);
  const hasF = typeof PESI_JUDO_F !== 'undefined' && Array.isArray(PESI_JUDO_F[cls]);
  if (cls && (hasM || hasF)) {
    const grp = document.createElement('optgroup');
    grp.label = `Categorie peso · ${cls}`;
    [
      `Tutti i pesi ${cls} (M/F)`,
      `Tutti i pesi ${cls} (M)`,
      `Tutti i pesi ${cls} (F)`
    ].forEach((label) => {
      const opt = document.createElement('option');
      opt.value = label;
      opt.textContent = label;
      grp.appendChild(opt);
    });
    if (hasM) {
      PESI_JUDO_M[cls].forEach((p) => {
        const val = `${cls} M · ${p}`;
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        grp.appendChild(opt);
      });
    }
    if (hasF) {
      PESI_JUDO_F[cls].forEach((p) => {
        const val = `${cls} F · ${p}`;
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        grp.appendChild(opt);
      });
    }
    sel.appendChild(grp);
  }

  if (selectedVal !== undefined) {
    _orgSelectedCategorie = parseCategorieAmmesseOrg_(selectedVal);
  }
  sel.value = '';
  renderCategorieAmmesseChipsOrg_();
}

function getLabelInizioEventoOrg_(tipo) {
  if (tipo === 'STAGE') return 'Inizio stage';
  if (tipo === 'COLLEGIALE') return 'Inizio collegiale';
  if (tipo === 'GARA') return 'Inizio gare';
  return 'Inizio gare / stage';
}

function buildProgrammaOrariStringOrg_(oraAccredito, oraPeso, oraInizio, tipo, oraFineAccredito, noteOrari) {
  const parts = [];
  if (oraAccredito && oraFineAccredito) {
    parts.push(`Accredito ${oraAccredito}–${oraFineAccredito}`);
  } else if (oraAccredito) {
    parts.push(`Accredito ${oraAccredito}`);
  } else if (oraFineAccredito) {
    parts.push(`Chiusura accredito ${oraFineAccredito}`);
  }
  if (oraPeso) parts.push(`Peso ${oraPeso}`);
  if (oraInizio) parts.push(`${getLabelInizioEventoOrg_(tipo)} ${oraInizio}`);
  if (noteOrari) parts.push(String(noteOrari).trim());
  return parts.join(' · ');
}

function validaOrariEScadenzeEventoOrg_(dati) {
  if (!dati) return '';
  const { data, dataFine, scadenzaIscrizioni, scadenzaOra, oraAccredito, oraFineAccredito, oraPeso, oraInizio } = dati;

  if (data && dataFine && dataFine < data) {
    return 'La data di fine evento non può precedere la data di inizio.';
  }
  if (oraAccredito && oraFineAccredito && oraFineAccredito < oraAccredito) {
    return 'La chiusura accredito non può precedere l\'apertura accredito.';
  }
  if (oraAccredito && oraPeso && oraPeso < oraAccredito) {
    return 'L\'orario del Peso non può precedere l\'apertura accredito.';
  }
  if (oraPeso && oraInizio && oraInizio < oraPeso) {
    return 'L\'orario di Inizio non può precedere l\'orario del Peso.';
  }
  if (oraFineAccredito && oraInizio && oraInizio < oraFineAccredito) {
    return 'L\'orario di Inizio non può precedere la chiusura accredito.';
  }
  if (oraAccredito && !oraPeso && !oraFineAccredito && oraInizio && oraInizio < oraAccredito) {
    return 'L\'orario di Inizio non può precedere l\'apertura accredito.';
  }
  if (scadenzaIscrizioni && data && scadenzaIscrizioni > data) {
    return 'La scadenza iscrizioni non può essere successiva alla data dell\'evento.';
  }
  if (scadenzaIscrizioni && data && scadenzaIscrizioni === data && scadenzaOra) {
    const limiteEventoOra = oraInizio || oraPeso || oraFineAccredito || oraAccredito;
    if (limiteEventoOra && scadenzaOra > limiteEventoOra) {
      return 'L\'ora di scadenza iscrizioni non può superare l\'orario di inizio evento.';
    }
  }
  return '';
}

function aggiornaAvvisoValidazioneEventoOrg_() {
  const warnEl = document.getElementById('orgEvScheduleWarn');
  if (!warnEl) return '';
  const msg = validaOrariEScadenzeEventoOrg_({
    data: document.getElementById('orgEvData')?.value || '',
    dataFine: document.getElementById('orgEvDataFine')?.value || '',
    scadenzaIscrizioni: document.getElementById('orgEvScadIscr')?.value || '',
    scadenzaOra: document.getElementById('orgEvScadOra')?.value || '',
    oraAccredito: document.getElementById('orgEvOraAccredito')?.value || '',
    oraFineAccredito: document.getElementById('orgEvOraFineAccredito')?.value || '',
    oraPeso: document.getElementById('orgEvOraPeso')?.value || '',
    oraInizio: document.getElementById('orgEvOraInizio')?.value || ''
  });
  if (msg) {
    warnEl.textContent = '⚠️ ' + msg;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.textContent = '';
    warnEl.classList.add('hidden');
  }
  return msg;
}

function estraiOrariDaProgrammaLegacyOrg_(programma) {
  const txt = String(programma || '');
  const findTime = (regex) => {
    const m = txt.match(regex);
    return m ? m[1] : '';
  };
  return {
    oraAccredito: findTime(/accredito[^\d]{0,12}(\d{2}:\d{2})/i),
    oraPeso: findTime(/peso[^\d]{0,12}(\d{2}:\d{2})/i),
    oraInizio: findTime(/inizio[^\d]{0,20}(\d{2}:\d{2})/i)
  };
}

function formatDataItOrg_(isoDate) {
  const s = String(isoDate || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}

function addDaysIsoOrg_(isoDate, deltaDays) {
  const m = String(isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
}

function aggiornaScadenzaDaRegolaOrg_(fromManualInput) {
  const regolaEl = document.getElementById('orgEvScadRegola');
  const scadDataEl = document.getElementById('orgEvScadIscr');
  const scadOraEl = document.getElementById('orgEvScadOra');
  const previewEl = document.getElementById('orgEvScadPreview');
  if (!regolaEl || !scadDataEl || !scadOraEl) return;

  if (fromManualInput) {
    regolaEl.value = 'MANUALE';
  }

  const regola = regolaEl.value || 'MANUALE';
  const evData = document.getElementById('orgEvData')?.value || '';
  const oraAcc = document.getElementById('orgEvOraAccredito')?.value || '';
  const oraPeso = document.getElementById('orgEvOraPeso')?.value || '';
  const oraInizio = document.getElementById('orgEvOraInizio')?.value || '';

  if (regola !== 'MANUALE' && evData) {
    if (regola === 'GIORNO_PRIMA_20') {
      scadDataEl.value = addDaysIsoOrg_(evData, -1);
      scadOraEl.value = '20:00';
    } else if (regola === '48H_PRIMA') {
      scadDataEl.value = addDaysIsoOrg_(evData, -2);
      scadOraEl.value = oraAcc || oraInizio || '20:00';
    } else if (regola === '72H_PRIMA') {
      scadDataEl.value = addDaysIsoOrg_(evData, -3);
      scadOraEl.value = oraAcc || oraInizio || '20:00';
    } else if (regola === '7G_PRIMA') {
      scadDataEl.value = addDaysIsoOrg_(evData, -7);
      scadOraEl.value = '20:00';
    } else if (regola === 'PRIMA_ACCREDITO') {
      scadDataEl.value = evData;
      scadOraEl.value = oraAcc || '08:30';
    } else if (regola === 'PRIMA_PESO') {
      scadDataEl.value = evData;
      scadOraEl.value = oraPeso || oraAcc || '09:00';
    } else if (regola === 'PRIMA_INIZIO') {
      scadDataEl.value = evData;
      scadOraEl.value = oraInizio || oraPeso || oraAcc || '09:30';
    }
  }

  if (previewEl) {
    const dVal = scadDataEl.value || '';
    const tVal = scadOraEl.value || '';
    if (dVal) {
      const txt = `Chiusura iscrizioni prevista: ${formatDataItOrg_(dVal)}${tVal ? ' alle ' + tVal : ' (fine giornata)'}`;
      previewEl.textContent = txt;
      previewEl.classList.remove('hidden');
    } else if (regola !== 'MANUALE') {
      previewEl.textContent = 'Seleziona la Data inizio evento per calcolare automaticamente la scadenza iscrizioni.';
      previewEl.classList.remove('hidden');
    } else {
      previewEl.textContent = '';
      previewEl.classList.add('hidden');
    }
  }
  aggiornaAvvisoValidazioneEventoOrg_();
}

function getStatoScadenzaIscrizioniOrg_(ev) {
  if (!ev || !ev.scadenzaIscrizioni) {
    return { code: 'NONE', label: 'Scadenza non impostata', cls: 'is-neutral', detail: '' };
  }
  const m = String(ev.scadenzaIscrizioni).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    return { code: 'OPEN', label: 'Scadenza impostata', cls: 'is-open', detail: ev.scadenzaIscrizioni };
  }
  const oraStr = String(ev.scadenzaOra || '').trim();
  const tm = oraStr.match(/^(\d{2}):(\d{2})$/);
  const hh = tm ? parseInt(tm[1], 10) : 23;
  const min = tm ? parseInt(tm[2], 10) : 59;
  const deadline = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), hh, min, 59);
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  const dateLabel = `${formatDataItOrg_(ev.scadenzaIscrizioni)}${oraStr ? ' · ' + oraStr : ''}`;

  if (diffMs < 0) {
    return { code: 'CLOSED', label: 'Iscrizioni chiuse', cls: 'is-closed', detail: `Scadute il ${dateLabel}` };
  }
  if (diffMs <= 48 * 60 * 60 * 1000) {
    return { code: 'SOON', label: 'In scadenza', cls: 'is-soon', detail: `Chiudono il ${dateLabel}` };
  }
  return { code: 'OPEN', label: 'Iscrizioni aperte', cls: 'is-open', detail: `Fino al ${dateLabel}` };
}

function resetFormEventoOrg_() {
  _editingOrgEventId = '';
  const tipoEl = document.getElementById('orgEvTipo');
  if (tipoEl) tipoEl.value = 'GARA';
  ['orgEvTitolo', 'orgEvData', 'orgEvDataFine', 'orgEvScadIscr', 'orgEvScadOra', 'orgEvCitta', 'orgEvLuogo', 'orgEvQuota', 'orgEvOraAccredito', 'orgEvOraFineAccredito', 'orgEvOraPeso', 'orgEvOraInizio', 'orgEvNoteOrari', 'orgEvProgramma', 'orgEvContatti', 'orgEvNote']
    .forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  const limEl = document.getElementById('orgEvLimiteModifiche');
  if (limEl) limEl.value = '3';
  const regolaEl = document.getElementById('orgEvScadRegola');
  if (regolaEl) regolaEl.value = 'MANUALE';
  impostaSelectValoreOrg_('orgEvClasseEta', '');
  popolaCategorieAmmesseOrg_('', '');
  const titleEl = document.querySelector('#orgCreaGaraCard .card-title');
  if (titleEl) titleEl.textContent = 'Registra Nuovo Evento';
  const btn = document.getElementById('btnOrgCreaEvento');
  if (btn) {
    btn.textContent = 'Registra e Pubblica Evento';
    btn.dataset.origText = 'Registra e Pubblica Evento';
  }
  onCambioTipoEventoOrg();
  aggiornaScadenzaDaRegolaOrg_(false);
}

function apriModificaEventoOrg_(eventId) {
  const gare = APP_STATE.organizzatore.gare || [];
  const ev = gare.find((g) => g.id === eventId) || getSelectedOrgEvent_();
  if (!ev) return;

  _editingOrgEventId = ev.id;
  const card = document.getElementById('orgCreaGaraCard');
  if (!card) return;

  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v !== undefined && v !== null ? v : '';
  };

  setVal('orgEvTipo', ev.tipo || 'GARA');
  setVal('orgEvQuota', ev.quota || '');
  setVal('orgEvTitolo', ev.titolo || '');
  setVal('orgEvData', ev.data || '');
  setVal('orgEvDataFine', ev.dataFine || '');
  setVal('orgEvScadRegola', ev.scadenzaRegola || 'MANUALE');
  setVal('orgEvScadIscr', ev.scadenzaIscrizioni || '');
  setVal('orgEvScadOra', ev.scadenzaOra || '');
  setVal('orgEvLimiteModifiche', ev.limiteModifiche !== undefined && ev.limiteModifiche !== null ? String(ev.limiteModifiche) : '3');
  setVal('orgEvCitta', ev.citta || '');
  setVal('orgEvLuogo', ev.impianto || (!ev.citta ? (ev.luogo || '') : ''));
  impostaSelectValoreOrg_('orgEvClasseEta', ev.classeEta || '');
  popolaCategorieAmmesseOrg_(ev.classeEta || '', ev.categorie || '', true);
  const legacyTimes = estraiOrariDaProgrammaLegacyOrg_(ev.programma);
  setVal('orgEvOraAccredito', ev.oraAccredito || legacyTimes.oraAccredito || '');
  setVal('orgEvOraFineAccredito', ev.oraFineAccredito || '');
  setVal('orgEvOraPeso', ev.oraPeso || legacyTimes.oraPeso || '');
  setVal('orgEvOraInizio', ev.oraInizio || legacyTimes.oraInizio || '');
  setVal('orgEvNoteOrari', ev.noteOrari || '');
  setVal('orgEvProgramma', ev.programma || '');
  setVal('orgEvContatti', ev.contatti || '');
  setVal('orgEvNote', ev.note || '');

  const titleEl = document.querySelector('#orgCreaGaraCard .card-title');
  if (titleEl) titleEl.textContent = 'Modifica Evento';
  const btn = document.getElementById('btnOrgCreaEvento');
  if (btn) {
    btn.textContent = 'Salva Modifiche Evento';
    btn.dataset.origText = 'Salva Modifiche Evento';
  }
  onCambioTipoEventoOrg();
  aggiornaScadenzaDaRegolaOrg_(false);
  mostraConfermaEventoCreato_(null);
  card.classList.remove('hidden');
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function loadEventiExtraMeta_() {
  try {
    const raw = typeof spSafeGetStorage_ === 'function'
      ? spSafeGetStorage_(ORG_EVENTI_META_KEY_)
      : localStorage.getItem(ORG_EVENTI_META_KEY_);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    if (typeof spQuarantineCorruptedStorage_ === 'function') {
      try { spQuarantineCorruptedStorage_(ORG_EVENTI_META_KEY_, localStorage.getItem(ORG_EVENTI_META_KEY_)); } catch (_) {}
    }
    return {};
  }
}

function saveEventoExtraMeta_(eventId, meta) {
  if (!eventId || !meta) return;
  try {
    const all = loadEventiExtraMeta_();
    all[eventId] = meta;
    const serialized = JSON.stringify(all);
    if (typeof spSafeSetStorage_ === 'function') {
      spSafeSetStorage_(ORG_EVENTI_META_KEY_, serialized);
    } else {
      localStorage.setItem(ORG_EVENTI_META_KEY_, serialized);
    }
    if (typeof spRecordAutoSnapshot_ === 'function') {
      spRecordAutoSnapshot_('Aggiornamento metadati evento');
    }
  } catch (e) {}
}

function hydrateEventiWithExtraMeta_(list) {
  if (!Array.isArray(list)) return [];
  const metaMap = loadEventiExtraMeta_();
  return list.map((ev) => {
    if (!ev || !ev.id) return ev;
    const extra = metaMap[ev.id];
    return extra ? Object.assign({}, ev, extra) : ev;
  });
}

function saveOrgSession_(profile) {
  try {
    if (!profile || !profile.email) return;
    localStorage.setItem(ORG_SESSION_KEY_, JSON.stringify({
      email: String(profile.email).trim().toLowerCase(),
      nome: profile.nome || '',
      citta: profile.citta || ''
    }));
  } catch (e) {}
}

function loadOrgSession_() {
  try {
    const raw = localStorage.getItem(ORG_SESSION_KEY_);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && parsed.email ? parsed : null;
  } catch (e) {
    return null;
  }
}

function clearOrgSession_() {
  try {
    localStorage.removeItem(ORG_SESSION_KEY_);
  } catch (e) {}
}

function getOrgInitials_(nome, email) {
  const src = String(nome || email || 'OR').trim();
  const parts = src.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return src.slice(0, 2).toUpperCase() || 'OR';
}

function mostraVistaAuthOrganizzatore_(mode) {
  const isRegister = mode === 'register';
  const loginBox = document.getElementById('orgLoginFormBox');
  const regForm = document.getElementById('orgRegisterForm');
  const createCard = document.getElementById('orgCreaGaraCard');

  if (loginBox) loginBox.classList.toggle('hidden', isRegister);
  if (regForm) {
    regForm.classList.toggle('hidden', !isRegister);
    if (isRegister) {
      document.getElementById('orgRegNome')?.focus();
    }
  }
  if (!APP_STATE.organizzatore.loggedIn && createCard) {
    createCard.classList.add('hidden');
  }
}

function mostraConfermaEventoCreato_(ev) {
  const confirmBox = document.getElementById('orgEventoCreatoConfirm');
  const summaryEl = document.getElementById('orgEventoCreatoSummary');
  const formBody = document.getElementById('orgCreaEventoFormBody');
  if (!confirmBox) return;

  if (!ev) {
    confirmBox.classList.add('hidden');
    if (formBody) formBody.classList.remove('hidden');
    return;
  }

  _lastCreatedOrgEventId = ev.id || '';
  if (summaryEl) {
    const progTxt = buildProgrammaOrariStringOrg_(ev.oraAccredito, ev.oraPeso, ev.oraInizio, ev.tipo, ev.oraFineAccredito, ev.noteOrari) || ev.programma || '';
    const scadTxt = ev.scadenzaIscrizioni
      ? `Scadenza iscrizioni: ${formatDataItOrg_(ev.scadenzaIscrizioni)}${ev.scadenzaOra ? ' · ' + ev.scadenzaOra : ''}`
      : '';
    const parts = [
      ev.titolo || '',
      ev.tipo || '',
      ev.data || '',
      ev.luogo || '',
      ev.classeEta ? `Classe: ${ev.classeEta}` : '',
      ev.categorie ? `Categorie: ${ev.categorie}` : '',
      progTxt ? `Orari: ${progTxt}` : '',
      scadTxt
    ].filter(Boolean);
    summaryEl.textContent = parts.join(' · ');
  }
  confirmBox.classList.remove('hidden');
  if (formBody) formBody.classList.add('hidden');
}

function apriGestioneEventoCreato_() {
  if (_lastCreatedOrgEventId) {
    APP_STATE.organizzatore.selectedEventId = _lastCreatedOrgEventId;
  }
  document.getElementById('org-auth-box')?.classList.add('hidden');
  document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
  document.getElementById('org-dashboard')?.classList.remove('hidden');
  mostraConfermaEventoCreato_(null);

  ricaricaDatiOrganizzatore().then(() => {
    document.getElementById('org-dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function toggleCreaGaraBox(forceShow) {
  const card = document.getElementById('orgCreaGaraCard');
  if (!card) return;
  if (!APP_STATE.organizzatore.loggedIn) {
    showGlobalMsg('Accedi o registra prima il tuo profilo organizzatore per creare un evento.', 'warn');
    mostraVistaAuthOrganizzatore_('login');
    return;
  }
  const isCurrentlyOpen = typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === card;
  const shouldShow = typeof forceShow === 'boolean' ? forceShow : !isCurrentlyOpen;
  if (shouldShow) {
    mostraConfermaEventoCreato_(null);
    if (typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(card, _editingOrgEventId ? 'Modifica evento' : 'Registra nuovo evento', {
        onClose: () => { _editingOrgEventId = ''; }
      });
    } else {
      card.classList.remove('hidden');
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } else {
    if (isCurrentlyOpen && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    card.classList.add('hidden');
    _editingOrgEventId = '';
  }
}

function onCambioTipoEventoOrg() {
  const tipo = document.getElementById('orgEvTipo')?.value || 'GARA';
  const lblInizio = document.getElementById('lblOrgEvOraInizio');
  if (lblInizio) {
    lblInizio.textContent = getLabelInizioEventoOrg_(tipo);
  }
  const sub = document.querySelector('#orgCreaGaraCard .card-sub');
  if (sub) {
    if (tipo === 'STAGE') {
      sub.textContent = 'Stage Tecnico: atleti illimitati, turni dedicati e iscrizioni ricercabili dai Tecnici.';
    } else if (tipo === 'COLLEGIALE') {
      sub.textContent = 'Collegiale: allenamenti condivisi con gestione convocati e presenze società.';
    } else if (tipo === 'ALTRO') {
      sub.textContent = 'Evento Judo personalizzato: subito visibile nel tuo profilo e ricercabile dai Tecnici.';
    } else {
      sub.textContent = 'Gara: gratuita fino a 100 iscritti, subito visibile nel tuo profilo e ricercabile dai Tecnici.';
    }
  }
}

function toggleRichiestaFormatoBox(forceShow) {
  const box = document.getElementById('orgRichiestaFormatoBox');
  if (!box) return;
  const isCurrentlyOpen = typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === box;
  const shouldShow = typeof forceShow === 'boolean' ? forceShow : !isCurrentlyOpen;
  if (shouldShow && typeof spOpenSubsectionModal_ === 'function') {
    spOpenSubsectionModal_(box, 'Richiesta formato');
  } else {
    if (isCurrentlyOpen && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    box.classList.toggle('hidden', !shouldShow);
  }
}

function logoutOrganizzatore() {
  clearOrgSession_();
  APP_STATE.organizzatore = {
    loggedIn: false,
    email: '',
    profile: null,
    gare: [],
    iscrizioni: [],
    staffEvento: [],
    tecnici: [],
    tecniciByEventCount: {},
    notifiche: [],
    modificheCount: 0,
    limiteModifiche: 3,
    selectedEventId: '',
    colConfigOpen: false,
    subtab: 'iscrizioni',
    giornoGaraFilter: 'TUTTI'
  };
  switchOrgSubtab_('iscrizioni');
  toggleOrgColConfig(false);
  const passInp = document.getElementById('orgLoginPass');
  if (passInp) passInp.value = '';
  document.getElementById('org-auth-box')?.classList.remove('hidden');
  document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
  document.getElementById('org-dashboard')?.classList.add('hidden');
  mostraVistaAuthOrganizzatore_('login');
  showToast('Disconnesso dal Profilo Organizzatore.');
}

function eseguiRegistrazioneOrganizzatore_(event) {
  if (event) event.preventDefault();
  const nome = (document.getElementById('orgRegNome')?.value || '').trim();
  const email = (document.getElementById('orgRegEmail')?.value || '').trim().toLowerCase();
  const password = document.getElementById('orgRegPass')?.value || '';
  const citta = (document.getElementById('orgRegCitta')?.value || '').trim();

  if (!nome || !email || !password) {
    showGlobalMsg('Compila nome/denominazione, email e password per registrarti.', 'warn');
    return;
  }
  if (password.length < 6) {
    showGlobalMsg('La password deve contenere almeno 6 caratteri.', 'warn');
    return;
  }

  const btn = document.getElementById('btnOrgRegisterSubmit');
  setBtnBusy(btn, true, 'Registrazione...');

  callServer('apiRegistraOrganizzatore', { nome, email, password, citta })
    .then((res) => {
      const profile = (res && res.organizzatore) || { nome, email, citta };
      APP_STATE.organizzatore.loggedIn = true;
      APP_STATE.organizzatore.email = profile.email || email;
      APP_STATE.organizzatore.profile = profile;
      APP_STATE.organizzatore.selectedEventId = '';
      saveOrgSession_(profile);

      const form = document.getElementById('orgRegisterForm');
      if (form) form.reset();

      document.getElementById('org-auth-box')?.classList.add('hidden');
      document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
      document.getElementById('org-dashboard')?.classList.remove('hidden');
      toggleOrgColConfig(false);
      applicaDatiOrganizzatore(res);
      showGlobalMsg('Profilo Organizzatore creato! Ora puoi registrare e gestire i tuoi eventi.', 'ok');
      showToast('Profilo Organizzatore attivato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore durante la registrazione del profilo organizzatore.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function confermaCreaGaraOrganizzatore() {
  const orgEmail = String(APP_STATE.organizzatore.email || '').trim().toLowerCase();
  if (!APP_STATE.organizzatore.loggedIn || !orgEmail) {
    showGlobalMsg('Accedi al tuo profilo organizzatore prima di registrare un evento.', 'warn');
    return;
  }

  const val = (id) => (document.getElementById(id)?.value || '').trim();
  const titolo = val('orgEvTitolo');
  const tipo = document.getElementById('orgEvTipo')?.value || 'GARA';
  const data = document.getElementById('orgEvData')?.value || '';
  const dataFine = document.getElementById('orgEvDataFine')?.value || '';
  const scadenzaRegola = document.getElementById('orgEvScadRegola')?.value || 'MANUALE';
  const scadenzaIscrizioni = document.getElementById('orgEvScadIscr')?.value || '';
  const scadenzaOra = document.getElementById('orgEvScadOra')?.value || '';
  const citta = val('orgEvCitta');
  const impianto = val('orgEvLuogo');
  const luogo = [citta, impianto].filter(Boolean).join(' · ');
  const classeEta = val('orgEvClasseEta');
  const categorie = getCategorieAmmesseOrgString_();
  const quota = val('orgEvQuota');
  const oraAccredito = document.getElementById('orgEvOraAccredito')?.value || '';
  const oraFineAccredito = document.getElementById('orgEvOraFineAccredito')?.value || '';
  const oraPeso = document.getElementById('orgEvOraPeso')?.value || '';
  const oraInizio = document.getElementById('orgEvOraInizio')?.value || '';
  const noteOrari = val('orgEvNoteOrari');
  const rawLim = document.getElementById('orgEvLimiteModifiche')?.value;
  const parsedLim = rawLim !== undefined && rawLim !== '' ? parseInt(rawLim, 10) : 3;
  const limiteModifiche = isNaN(parsedLim) ? 3 : Math.max(0, Math.min(99, parsedLim));
  const programma = buildProgrammaOrariStringOrg_(oraAccredito, oraPeso, oraInizio, tipo, oraFineAccredito, noteOrari);
  const progHidden = document.getElementById('orgEvProgramma');
  if (progHidden) progHidden.value = programma;
  const contatti = val('orgEvContatti');
  const note = val('orgEvNote');

  if (!titolo || !data) {
    showGlobalMsg('Inserisci almeno titolo e data di inizio dell\'evento.', 'warn');
    return;
  }
  const validationErr = validaOrariEScadenzeEventoOrg_({
    data,
    dataFine,
    scadenzaIscrizioni,
    scadenzaOra,
    oraAccredito,
    oraFineAccredito,
    oraPeso,
    oraInizio
  });
  if (validationErr) {
    aggiornaAvvisoValidazioneEventoOrg_();
    showGlobalMsg(validationErr, 'warn');
    return;
  }

  const extraMeta = {
    citta,
    impianto,
    dataFine,
    scadenzaIscrizioni,
    scadenzaOra,
    scadenzaRegola,
    limiteModifiche,
    classeEta,
    categorie,
    quota,
    oraAccredito,
    oraFineAccredito,
    oraPeso,
    oraInizio,
    noteOrari,
    programma,
    contatti,
    note,
    organizzatoreEmail: orgEmail
  };

  const isEditing = Boolean(_editingOrgEventId);
  const editingId = _editingOrgEventId;
  const btn = document.getElementById('btnOrgCreaEvento');
  setBtnBusy(btn, true, isEditing ? 'Salvataggio...' : 'Pubblicazione...');

  if (isEditing) {
    callServer('apiModificaEventoOrganizzatore', Object.assign({ id: editingId, titolo, tipo, data, luogo, email: orgEmail }, extraMeta))
      .then((res) => {
        saveEventoExtraMeta_(editingId, extraMeta);
        APP_STATE.organizzatore.selectedEventId = editingId;
        resetFormEventoOrg_();
        toggleCreaGaraBox(false);
        applicaDatiOrganizzatore(res);
        if (typeof renderGaraMaestro === 'function') renderGaraMaestro();
        showGlobalMsg('Evento "' + titolo + '" aggiornato!', 'ok');
        showToast('Modifiche evento salvate!');
      })
      .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio modifiche evento.', 'err'))
      .finally(() => setBtnBusy(btn, false));
    return;
  }

  callServer('apiCreaEventoOrganizzatore', Object.assign({ titolo, tipo, data, luogo, email: orgEmail }, extraMeta))
    .then((res) => {
      const created = (res && res.createdEvent) ||
        (res && Array.isArray(res.orgGareList) && res.orgGareList[0]) ||
        (res && Array.isArray(res.gareList) && res.gareList[0]) || {
          id: 'ev-' + Date.now(),
          titolo,
          tipo,
          data,
          luogo,
          organizzatoreEmail: orgEmail
        };
      saveEventoExtraMeta_(created.id, extraMeta);
      const enrichedCreated = Object.assign({}, created, extraMeta);

      resetFormEventoOrg_();

      APP_STATE.organizzatore.selectedEventId = enrichedCreated.id;
      applicaDatiOrganizzatore(res);
      if (typeof renderGaraMaestro === 'function') renderGaraMaestro();

      mostraConfermaEventoCreato_(enrichedCreated);
      showGlobalMsg('Evento "' + titolo + '" registrato e collegato al tuo profilo!', 'ok');
      showToast('Evento pubblicato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore creazione evento.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function eseguiLoginOrganizzatore() {
  const email = (document.getElementById('orgLoginEmail')?.value || '').trim().toLowerCase();
  const password = document.getElementById('orgLoginPass')?.value || '';
  if (!email || !password) {
    showGlobalMsg('Inserisci email e password organizzatore.', 'warn');
    return;
  }

  const btn = document.getElementById('btnOrgLogin');
  setBtnBusy(btn, true, 'Accesso...');

  callServer('apiLoginOrganizzatore', { email, password })
    .then((res) => {
      const profile = (res && res.organizzatore) || { nome: email, email, citta: '' };
      APP_STATE.organizzatore.loggedIn = true;
      APP_STATE.organizzatore.email = profile.email || email;
      APP_STATE.organizzatore.profile = profile;
      APP_STATE.organizzatore.selectedEventId = '';
      saveOrgSession_(profile);

      document.getElementById('org-auth-box')?.classList.add('hidden');
      document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
      document.getElementById('org-dashboard')?.classList.remove('hidden');
      toggleOrgColConfig(false);
      applicaDatiOrganizzatore(res);
      showToast('Accesso al Profilo Organizzatore effettuato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Credenziali organizzatore non valide.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function ricaricaDatiOrganizzatore() {
  return callServer('apiGetDatiOrganizzatore', { email: APP_STATE.organizzatore.email })
    .then((res) => applicaDatiOrganizzatore(res))
    .catch((err) => showGlobalMsg(err.message || 'Errore caricamento dati evento.', 'err'));
}

function filtraEventiPerEmailOrganizzatore_(allEvents, orgEmail) {
  const norm = String(orgEmail || '').trim().toLowerCase();
  if (!Array.isArray(allEvents)) return [];
  if (!norm) return allEvents;
  return allEvents.filter((ev) => {
    const owner = String((ev && ev.organizzatoreEmail) || '').trim().toLowerCase();
    if (owner) return owner === norm;
    return norm === 'eventi@sportpass.it';
  });
}

function applicaDatiOrganizzatore(res) {
  if (!res) return;
  if (res.organizzatore) {
    APP_STATE.organizzatore.profile = res.organizzatore;
    if (res.organizzatore.email) {
      APP_STATE.organizzatore.email = res.organizzatore.email;
    }
  }
  if (Array.isArray(res.gareList)) {
    const hydratedAll = hydrateEventiWithExtraMeta_(res.gareList);
    APP_STATE.gareList = hydratedAll;
    const rawOrgGare = Array.isArray(res.orgGareList)
      ? hydrateEventiWithExtraMeta_(res.orgGareList)
      : filtraEventiPerEmailOrganizzatore_(hydratedAll, APP_STATE.organizzatore.email);
    APP_STATE.organizzatore.gare = rawOrgGare;
  } else if (Array.isArray(res.orgGareList)) {
    APP_STATE.organizzatore.gare = hydrateEventiWithExtraMeta_(res.orgGareList);
  }

  if (Array.isArray(res.societaList)) {
    APP_STATE.societaList = res.societaList;
    popolaSelectSocieta();
  }

  const orgGare = APP_STATE.organizzatore.gare || [];
  const curSel = APP_STATE.organizzatore.selectedEventId || '';
  if (orgGare.length) {
    const exists = curSel && orgGare.some((g) => g.id === curSel);
    if (!exists) {
      APP_STATE.organizzatore.selectedEventId = orgGare[0].id;
    }
  } else {
    APP_STATE.organizzatore.selectedEventId = '';
  }

  APP_STATE.organizzatore.iscrizioni = typeof dedupeIscrizioniList_ === 'function'
    ? dedupeIscrizioniList_(res.iscrizioni || [])
    : (res.iscrizioni || []);
  APP_STATE.organizzatore.staffEvento = Array.isArray(res.staffEventoList) ? res.staffEventoList : [];
  APP_STATE.organizzatore.tecnici = res.tecnici || [];
  APP_STATE.organizzatore.tecniciByEventCount = res.tecniciByEventCount || {};
  APP_STATE.organizzatore.notifiche = res.notifiche || [];
  APP_STATE.organizzatore.modificheCount = res.modificheCount || 0;
  const selEvAfterLoad = getSelectedOrgEvent_();
  if (selEvAfterLoad && typeof selEvAfterLoad.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = selEvAfterLoad.limiteModifiche;
  } else if (typeof res.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = res.limiteModifiche;
  }

  ensureOrgExtraControls_();
  renderProfiloOrganizzatore_();
  popolaSelectEventiOrganizzatore_();
  const selEv = getSelectedOrgEvent_();
  if (selEv && typeof selEv.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = selEv.limiteModifiche;
  }

  aggiornaSogliaBannerOrganizzatore();
  popolaFiltriOrganizzatore();
  renderOrgColsOrderList();
  renderOrganizzatore();
  renderStaffEventoOrganizzatore_();
  renderGiornoGaraOrganizzatore_();
  aggiornaSubtabCountsOrganizzatore_();
}

function getSelectedOrgEvent_() {
  const gare = APP_STATE.organizzatore.gare || [];
  const selId = APP_STATE.organizzatore.selectedEventId || '';
  if (!selId) return gare[0] || null;
  return gare.find((g) => g.id === selId) || gare[0] || null;
}

function getIscrizioniEventoAttivoOrg_() {
  const all = APP_STATE.organizzatore.iscrizioni || [];
  const selEv = getSelectedOrgEvent_();
  if (!selEv) return [];
  const filtered = all.filter((item) => item && item.eventoId === selEv.id);
  return typeof dedupeIscrizioniList_ === 'function' ? dedupeIscrizioniList_(filtered) : filtered;
}

function renderProfiloOrganizzatore_() {
  const profile = APP_STATE.organizzatore.profile || {
    nome: APP_STATE.organizzatore.email || 'Organizzatore',
    email: APP_STATE.organizzatore.email || '',
    citta: ''
  };
  const gareCount = (APP_STATE.organizzatore.gare || []).length;

  const avatarEl = document.getElementById('orgProfileAvatar');
  const nameEl = document.getElementById('orgProfileName');
  const emailEl = document.getElementById('orgProfileEmail');
  const metaEl = document.getElementById('orgProfileMeta');
  const countEl = document.getElementById('orgProfileEventsCount');

  if (avatarEl) avatarEl.textContent = getOrgInitials_(profile.nome, profile.email);
  if (nameEl) nameEl.textContent = profile.nome || 'Organizzatore';
  if (emailEl) emailEl.textContent = profile.email || '';
  if (metaEl) {
    if (profile.citta) {
      metaEl.textContent = profile.citta;
      metaEl.classList.remove('hidden');
    } else {
      metaEl.textContent = '';
      metaEl.classList.add('hidden');
    }
  }
  if (countEl) {
    countEl.textContent = gareCount === 1 ? '1 evento' : `${gareCount} eventi`;
  }
}

function popolaSelectEventiOrganizzatore_() {
  const sel = document.getElementById('orgEventSelect');
  if (!sel) return;

  const gare = APP_STATE.organizzatore.gare || [];
  const iscrizioni = APP_STATE.organizzatore.iscrizioni || [];
  const selectedId = APP_STATE.organizzatore.selectedEventId || '';

  if (!gare.length) {
    sel.innerHTML = '<option value="">Nessun evento registrato</option>';
    sel.value = '';
    sel.disabled = true;
    return;
  }

  sel.disabled = false;
  sel.innerHTML = gare.map((g) => {
    const countIscr = iscrizioni.filter((i) => i.eventoId === g.id && i.stato !== 'Ritirato').length;
    const parts = [g.titolo || 'Evento senza titolo'];
    if (g.tipo) parts.push(g.tipo);
    if (g.data) parts.push(g.data);
    const label = `${parts.join(' · ')} (${countIscr} iscr.)`;
    return `<option value="${escHtml_(g.id)}">${escHtml_(label)}</option>`;
  }).join('');

  const validSel = selectedId && gare.some((g) => g.id === selectedId) ? selectedId : gare[0].id;
  APP_STATE.organizzatore.selectedEventId = validSel;
  sel.value = validSel;
}

function onCambioEventoSelezionatoOrg_() {
  const sel = document.getElementById('orgEventSelect');
  if (!sel) return;
  APP_STATE.organizzatore.selectedEventId = sel.value || '';

  const s = document.getElementById('orgFiltroSoc');
  const c = document.getElementById('orgFiltroCat');
  if (s) s.value = '';
  if (c) c.value = '';

  const selEv = getSelectedOrgEvent_();
  if (selEv && typeof selEv.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = selEv.limiteModifiche;
  }

  aggiornaSogliaBannerOrganizzatore();
  popolaFiltriOrganizzatore();
  renderOrganizzatore();
  renderStaffEventoOrganizzatore_();
  renderGiornoGaraOrganizzatore_();
  aggiornaSubtabCountsOrganizzatore_();
}

function aggiornaSogliaBannerOrganizzatore() {
  const banner = document.getElementById('orgSogliaBanner');
  if (!banner) return;

  const list = getIscrizioniEventoAttivoOrg_();
  const iscrittiAttivi = list.filter((x) => x.stato !== 'Ritirato').length;

  if (iscrittiAttivi > 800) {
    banner.textContent = '🚨 Mega Evento (>800 iscritti): ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €240 / evento (sconto 30% con Pass Stagionale).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 401) {
    banner.textContent = '⚠️ Maxi Evento (401–800 iscritti): ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €160 / evento (sconto 30% con Pass Stagionale).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 201) {
    banner.textContent = '📌 Fascia 201–400 iscritti: ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €90 / evento (incluso nel Pass Stagionale €250/anno).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 101) {
    banner.textContent = '📌 Fascia 101–200 iscritti: ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €45 / evento (incluso nel Pass Stagionale €250/anno).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 80) {
    banner.textContent = 'ℹ️ Vicino alla soglia gratuita (≤100 iscritti): ' + iscrittiAttivi + '/100 iscritti attivi (Gara/Stage) — €0 (oltre 100: €45 / evento).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi > 0) {
    banner.textContent = '✅ Fascia gratuita (≤100 iscritti): ' + iscrittiAttivi + '/100 iscritti attivi (Gara/Stage) — €0.';
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function popolaFiltriOrganizzatore() {
  const socSel = document.getElementById('orgFiltroSoc');
  const catSel = document.getElementById('orgFiltroCat');
  const list = getIscrizioniEventoAttivoOrg_();

  if (socSel) {
    const prev = socSel.value;
    const societa = Array.from(new Set(list.map((i) => i.societa).filter(Boolean))).sort();
    socSel.innerHTML = '<option value="">Tutte le società</option>' +
      societa.map((s) => `<option value="${escHtml_(s)}">${escHtml_(s)}</option>`).join('');
    if (prev && societa.includes(prev)) socSel.value = prev;
  }

  if (catSel) {
    const prev = catSel.value;
    const cats = Array.from(new Set(list.map((i) => i.fascia).filter(Boolean))).sort();
    catSel.innerHTML = '<option value="">Tutte le categorie</option>' +
      cats.map((c) => `<option value="${escHtml_(c)}">${escHtml_(c)}</option>`).join('');
    if (prev && cats.includes(prev)) catSel.value = prev;
  }
}

function resetFiltriOrganizzatore() {
  const s = document.getElementById('orgFiltroSoc');
  const c = document.getElementById('orgFiltroCat');
  if (s) s.value = '';
  if (c) c.value = '';
  clearSearchOrg();
  renderOrganizzatore();
}

function clearSearchOrg() {
  const inp = document.getElementById('orgSearchInput');
  if (inp) inp.value = '';
  renderOrganizzatore();
}

function getFilteredOrgList() {
  const q = (document.getElementById('orgSearchInput')?.value || '').trim().toLowerCase();
  const soc = document.getElementById('orgFiltroSoc')?.value || '';
  const cat = document.getElementById('orgFiltroCat')?.value || '';

  return getIscrizioniEventoAttivoOrg_().filter((item) => {
    if (soc && item.societa !== soc) return false;
    if (cat && item.fascia !== cat) return false;
    if (q) {
      const hay = [item.cognome, item.nome, item.societa, item.fascia, item.peso, item.evento, item.cintura]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderEventiOrganizzatore_() {
  const box = document.getElementById('orgListaEventiAttivi');
  if (!box) return;
  const gare = APP_STATE.organizzatore.gare || [];
  const selected = getSelectedOrgEvent_();

  if (!gare.length || !selected) {
    box.innerHTML = `
      <div class="org-event-empty-state">
        <strong>Nessun evento ancora registrato</strong>
        <p>Usa <strong>+ Registra nuovo evento</strong> per creare il tuo primo evento: verrà collegato automaticamente alla tua email e comparirà nella tendina qui sopra.</p>
      </div>
    `;
    return;
  }

  const iscrizioniEv = getIscrizioniEventoAttivoOrg_();
  const countIscr = iscrizioniEv.filter((i) => i.stato !== 'Ritirato').length;
  const dateRange = selected.dataFine ? `${selected.data || ''} → ${selected.dataFine}` : (selected.data || '');
  const metaParts = [dateRange, selected.luogo || ''].filter(Boolean);
  const detailsParts = [
    selected.classeEta ? `Classe d'età: ${selected.classeEta}` : '',
    selected.categorie ? `Categorie ammesse: ${selected.categorie}` : '',
    selected.quota ? `Quota: ${selected.quota}` : '',
    selected.contatti ? `Contatti: ${selected.contatti}` : ''
  ].filter(Boolean);

  const scheduleChips = [];
  if (selected.oraAccredito && selected.oraFineAccredito) {
    scheduleChips.push(`<span class="org-schedule-chip"><strong>Accredito:</strong> ${escHtml_(selected.oraAccredito)}–${escHtml_(selected.oraFineAccredito)}</span>`);
  } else if (selected.oraAccredito) {
    scheduleChips.push(`<span class="org-schedule-chip"><strong>Accredito:</strong> ${escHtml_(selected.oraAccredito)}</span>`);
  } else if (selected.oraFineAccredito) {
    scheduleChips.push(`<span class="org-schedule-chip"><strong>Chiusura accredito:</strong> ${escHtml_(selected.oraFineAccredito)}</span>`);
  }
  if (selected.oraPeso) scheduleChips.push(`<span class="org-schedule-chip"><strong>Peso:</strong> ${escHtml_(selected.oraPeso)}</span>`);
  if (selected.oraInizio) scheduleChips.push(`<span class="org-schedule-chip"><strong>${escHtml_(getLabelInizioEventoOrg_(selected.tipo))}:</strong> ${escHtml_(selected.oraInizio)}</span>`);
  const scheduleHtml = (scheduleChips.length
    ? `<div class="org-event-schedule-strip">${scheduleChips.join('')}</div>`
    : (selected.programma ? `<div class="org-event-card-note"><strong>Programma:</strong> ${escHtml_(selected.programma)}</div>` : '')) +
    (selected.noteOrari ? `<div class="org-event-card-note"><strong>Note orari:</strong> ${escHtml_(selected.noteOrari)}</div>` : '');

  const scadState = getStatoScadenzaIscrizioniOrg_(selected);
  const limMod = typeof selected.limiteModifiche === 'number' ? selected.limiteModifiche : null;
  const limPillHtml = limMod !== null
    ? `<span class="org-deadline-pill ${limMod === 0 ? 'is-closed' : 'is-neutral'}">${limMod === 0 ? 'Modifiche bloccate' : `Max ${limMod} modifiche/ritiri`}</span>`
    : '';
  const scadHtml = `
    <div class="org-deadline-status-row">
      <span class="org-deadline-pill ${scadState.cls}">${escHtml_(scadState.label)}</span>
      ${scadState.detail ? `<span>${escHtml_(scadState.detail)}</span>` : ''}
      ${limPillHtml}
    </div>
  `;

  box.innerHTML = `
    <div class="org-event-card is-selected" data-event-id="${escHtml_(selected.id)}">
      <div class="org-event-card-head">
        <div class="org-event-card-info">
          <div class="compact-name-line">
            <span class="compact-name">${escHtml_(selected.titolo)}</span>
            <span class="role-pill">${escHtml_(selected.tipo || 'GARA')}</span>
          </div>
          <div class="compact-meta">${escHtml_(metaParts.join(' · ') || 'Dettagli da completare')}</div>
        </div>
        <span class="role-pill">${countIscr} iscr.</span>
      </div>
      ${scadHtml}
      ${scheduleHtml}
      ${detailsParts.length ? `<div class="org-event-card-details">${escHtml_(detailsParts.join(' · '))}</div>` : ''}
      ${selected.note ? `<div class="org-event-card-note"><strong>Note:</strong> ${escHtml_(selected.note)}</div>` : ''}
      <div class="org-event-card-actions">
        <button type="button" class="btn btn-secondary btn-sm js-org-edit-event" data-event-id="${escHtml_(selected.id)}">Modifica evento</button>
      </div>
    </div>
  `;
}

function formatDataOraNotificaOrg_(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${min}`;
  } catch (e) {
    return '';
  }
}

function renderNotificheOrganizzatore_() {
  const card = document.getElementById('orgNotificheCard');
  const listEl = document.getElementById('orgNotificheList');
  const badgeEl = document.getElementById('orgNotificheBadge');
  const btnRead = document.getElementById('btnOrgSegnaNotificheLette');
  if (!card || !listEl) return;

  const selEv = getSelectedOrgEvent_();
  const selEvId = selEv ? selEv.id : '';
  const rawList = selEvId
    ? (APP_STATE.organizzatore.notifiche || []).filter((n) => !n.eventoId || n.eventoId === selEvId)
    : [];

  if (!rawList.length) {
    card.classList.add('hidden');
    listEl.innerHTML = '';
    if (badgeEl) badgeEl.classList.add('hidden');
    return;
  }

  const list = rawList.slice().sort((a, b) => {
    const aPend = a.statoRichiesta === 'IN_ATTESA' ? 1 : 0;
    const bPend = b.statoRichiesta === 'IN_ATTESA' ? 1 : 0;
    if (aPend !== bPend) return bPend - aPend;
    return String(b.dataOra || '').localeCompare(String(a.dataOra || ''));
  });

  const pendingCount = list.filter((n) => n.statoRichiesta === 'IN_ATTESA').length;
  const unreadNonPending = list.filter((n) => !n.letta && n.statoRichiesta !== 'IN_ATTESA').length;
  const badgeCount = pendingCount + unreadNonPending;

  card.classList.remove('hidden');
  if (badgeEl) {
    badgeEl.textContent = String(badgeCount);
    badgeEl.classList.toggle('hidden', badgeCount === 0);
  }
  if (btnRead) {
    btnRead.classList.toggle('hidden', unreadNonPending === 0);
  }

  listEl.innerHTML = list.map((n) => {
    const isRitiro = n.tipo === 'RITIRO';
    const isPending = n.statoRichiesta === 'IN_ATTESA';
    const isConfirmed = n.statoRichiesta === 'CONFERMATA';
    const typeLabel = isRitiro ? 'Richiesta di ritiro' : 'Richiesta di modifica dati';
    const actionText = isPending
      ? (isRitiro
        ? `ha richiesto il <strong>ritiro gara</strong> per <strong>${escHtml_(n.atletaNome)}</strong> (${escHtml_(n.eventoTitolo || 'gara')})`
        : `ha richiesto una <strong>modifica dati</strong> per <strong>${escHtml_(n.atletaNome)}</strong> (${escHtml_(n.eventoTitolo || 'gara')})`)
      : (isRitiro
        ? `ritiro di <strong>${escHtml_(n.atletaNome)}</strong> da <strong>${escHtml_(n.eventoTitolo || 'gara')}</strong>`
        : `modifica dati di <strong>${escHtml_(n.atletaNome)}</strong> (${escHtml_(n.eventoTitolo || 'gara')})`);
    const timeTxt = formatDataOraNotificaOrg_(n.dataOra);
    const statePillHtml = isPending
      ? '<span class="org-notifica-state-pill is-pending">In attesa di conferma</span>'
      : (isConfirmed ? '<span class="org-notifica-state-pill is-confirmed">Confermata</span>' : '');
    const reqId = escHtml_(n.richiestaId || n.id || '');
    const invioId = escHtml_(n.invioId || '');
    const atlId = escHtml_(n.atletaId || '');

    return `
      <div class="org-notifica-item ${isRitiro ? 'is-ritiro' : 'is-modifica'} ${isPending ? 'is-pending is-unread' : (n.letta ? 'is-read' : 'is-unread')} ${isConfirmed ? 'is-confirmed' : ''}">
        <div class="org-notifica-top">
          <div class="org-notifica-pills">
            <span class="org-notifica-pill ${isRitiro ? 'is-ritiro' : 'is-modifica'}">${typeLabel}</span>
            ${statePillHtml}
          </div>
          ${timeTxt ? `<span class="org-notifica-time">${escHtml_(timeTxt)}</span>` : ''}
        </div>
        <div class="org-notifica-msg">
          Tecnico <strong>${escHtml_(n.tecnico || 'Tecnico')}</strong> (${escHtml_(n.societa || 'Società')}): ${actionText}.
        </div>
        ${n.dettaglio ? `<div class="org-notifica-detail"><strong>Dettagli:</strong> ${escHtml_(n.dettaglio)}</div>` : ''}
        ${isPending ? `
          <div class="org-notifica-actions">
            <button type="button" class="btn btn-success btn-sm js-org-confirm-req" data-req-id="${reqId}" data-invio-id="${invioId}" data-atl-id="${atlId}">Conferma / Accetta</button>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function confermaRichiestaOrganizzatore_(reqId, invioId, atletaId, btnEl) {
  if (!reqId && !(invioId && atletaId)) return;
  if (btnEl) setBtnBusy(btnEl, true, 'Conferma...');

  callServer('apiConfermaRichiestaOrganizzatore', {
    richiestaId: reqId || '',
    invioId: invioId || '',
    atletaId: atletaId || '',
    eventoId: APP_STATE.organizzatore.selectedEventId || '',
    email: APP_STATE.organizzatore.email || ''
  })
    .then((res) => {
      applicaDatiOrganizzatore(res);
      if (APP_STATE.maestro && APP_STATE.maestro.loggedIn && typeof ricaricaSquadraMaestro === 'function') {
        ricaricaSquadraMaestro();
      }
      showToast('Richiesta confermata ed elenco iscritti aggiornato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore durante la conferma della richiesta.', 'err'))
    .finally(() => {
      if (btnEl) setBtnBusy(btnEl, false);
    });
}

function segnaNotificheOrganizzatoreLette_() {
  const evId = APP_STATE.organizzatore.selectedEventId || '';
  callServer('apiSegnaNotificheOrganizzatoreLette', { eventoId: evId, email: APP_STATE.organizzatore.email })
    .then((res) => {
      applicaDatiOrganizzatore(res);
      showToast('Avvisi segnati come letti.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore aggiornamento avvisi.', 'err'));
}

function renderOrganizzatore() {
  renderProfiloOrganizzatore_();
  renderEventiOrganizzatore_();
  renderNotificheOrganizzatore_();

  const selEv = getSelectedOrgEvent_();
  const evIscrizioni = getIscrizioniEventoAttivoOrg_();
  const filtered = getFilteredOrgList();
  const tecniciMap = APP_STATE.organizzatore.tecniciByEventCount || {};
  const tecCount = selEv
    ? (typeof tecniciMap[selEv.id] === 'number' ? tecniciMap[selEv.id] : 0)
    : 0;

  const kpiAtl = document.getElementById('orgKpiAtl');
  const kpiTec = document.getElementById('orgKpiTec');
  const kpiMod = document.getElementById('orgKpiMod');
  if (kpiAtl) kpiAtl.textContent = String(filtered.filter((i) => i.stato !== 'Ritirato').length);
  if (kpiTec) kpiTec.textContent = String(tecCount);
  if (kpiMod) {
    kpiMod.textContent = String(selEv
      ? evIscrizioni.filter((i) => i.variazione || (i.richiestaPendente && i.richiestaPendente.stato === 'IN_ATTESA')).length
      : 0);
  }

  const box = document.getElementById('orgListaIscrizioni');
  if (!box) return;

  if (!selEv) {
    box.innerHTML = '<p class="muted">Registra o seleziona un evento dalla tendina per visualizzare le iscrizioni.</p>';
    return;
  }

  if (!filtered.length) {
    box.innerHTML = '<p class="muted">Nessuna iscrizione trovata per questo evento.</p>';
    return;
  }

  box.innerHTML = filtered.map((item) => {
    const beltCls = 'belt-' + escHtml_(item.cintura || 'Bianca');
    const isRitirato = item.stato === 'Ritirato';
    const pendingReq = item.richiestaPendente && item.richiestaPendente.stato === 'IN_ATTESA' ? item.richiestaPendente : null;
    const isPending = Boolean(pendingReq);
    const isMod = !isRitirato && !isPending && item.variazioneTipo === 'MODIFICA_DATI';
    const statusCls = isRitirato
      ? 'role-pill is-ritirato'
      : (isPending ? 'role-pill is-pending' : (isMod ? 'role-pill is-modificato' : 'role-pill'));
    const statusLabel = isPending ? 'In attesa di conferma' : (item.stato || 'Confermato');
    const pendingTitle = pendingReq
      ? (pendingReq.tipo === 'RITIRO' ? 'Richiesta di ritiro gara' : 'Richiesta di modifica dati')
      : '';
    return `
      <div class="athlete-compact ${item.variazione || isPending ? 'has-var' : ''} ${isRitirato ? 'is-ritirato' : ''} ${isPending ? 'has-pending-req' : ''}">
        <div class="compact-main">
          <div class="compact-info">
            <div class="compact-name">${escHtml_(item.cognome)} ${escHtml_(item.nome)} · ${escHtml_(item.peso || '')}</div>
            <div class="compact-meta">
              <span class="${beltCls}">${escHtml_(item.cintura || 'Bianca')}</span>
              <span>${escHtml_(item.societa)}</span>
              <span>${escHtml_(item.fascia)} (${escHtml_(item.sesso || 'M')})</span>
            </div>
          </div>
          <span class="${statusCls}">${escHtml_(statusLabel)}</span>
        </div>
        <div class="conv-box-inline">
          <span>${escHtml_(item.evento || '')} ${item.turno ? '· ' + escHtml_(item.turno) : ''}</span>
          <span class="muted">Tess: ${escHtml_(item.tessera || '-')}</span>
        </div>
        ${renderBadgeLiveGiornoGaraInlineOrg_(item)}
        ${isPending ? `
          <div class="org-iscr-pending-box ${pendingReq.tipo === 'RITIRO' ? 'is-ritiro' : 'is-modifica'}">
            <div class="org-iscr-pending-text">
              <strong>${escHtml_(pendingTitle)}:</strong> ${escHtml_(pendingReq.dettaglio || '')}
            </div>
            <button type="button" class="btn btn-success btn-sm js-org-confirm-req" data-req-id="${escHtml_(pendingReq.id || '')}" data-invio-id="${escHtml_(item.invioId || '')}" data-atl-id="${escHtml_(item.atletaId || item.id || '')}">Conferma / Accetta</button>
          </div>
        ` : ''}
        ${!isPending && item.variazioneNota ? `<div class="org-iscr-var-note ${isRitirato ? 'is-ritiro' : ''}">${escHtml_(item.variazioneNota)}</div>` : ''}
      </div>
    `;
  }).join('');
}

function inviaRichiestaFormatoSuMisura() {
  const nota = (document.getElementById('orgRichiestaFormatoNota')?.value || '').trim();
  if (!nota) {
    showGlobalMsg('Descrivi il formato export personalizzato richiesto.', 'warn');
    return;
  }
  callServer('apiInviaRichiestaFormato', { nota, email: APP_STATE.organizzatore.email })
    .then(() => {
      document.getElementById('orgRichiestaFormatoNota').value = '';
      toggleRichiestaFormatoBox(false);
      showGlobalMsg('Richiesta formato inviata al supporto SportPass!', 'ok');
      showToast('Richiesta inviata!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore invio richiesta.', 'err'));
}

const ORG_EXPORT_FIELD_OPTIONS_ = [
  { key: 'societa', label: 'Società' },
  { key: 'cognome', label: 'Cognome' },
  { key: 'nome', label: 'Nome' },
  { key: 'anno', label: 'Anno di nascita' },
  { key: 'dataNascita', label: 'Data di nascita' },
  { key: 'fascia', label: 'Classe / Fascia' },
  { key: 'sesso', label: 'Sesso' },
  { key: 'cintura', label: 'Cintura' },
  { key: 'peso', label: 'Categoria Peso' },
  { key: 'evento', label: 'Evento' },
  { key: 'turno', label: 'Turno' },
  { key: 'tessera', label: 'N. Tessera' },
  { key: 'idFederale', label: 'ID Federale / IJF' },
  { key: 'cf', label: 'Codice Fiscale' },
  { key: 'nazionalita', label: 'Nazionalità' },
  { key: 'stato', label: 'Stato' },
  { key: 'accreditato', label: 'Accreditato' },
  { key: 'oraAccredito', label: 'Ora Accredito' },
  { key: 'pesoUfficialeKg', label: 'Peso Ufficiale (kg)' },
  { key: 'pesoEsito', label: 'Esito Peso' }
];

/* Struttura preset gestionali facilmente estendibile con nuovi formati in futuro */
const ORG_EXPORT_PRESETS_ = [
  {
    id: 'standard',
    label: 'Standard SportPass (Completo)',
    cols: [
      { key: 'societa', label: 'Società', enabled: true },
      { key: 'cognome', label: 'Cognome', enabled: true },
      { key: 'nome', label: 'Nome', enabled: true },
      { key: 'anno', label: 'Anno', enabled: true },
      { key: 'fascia', label: 'Classe', enabled: true },
      { key: 'sesso', label: 'Sesso', enabled: true },
      { key: 'cintura', label: 'Cintura', enabled: true },
      { key: 'peso', label: 'Categoria Peso', enabled: true },
      { key: 'evento', label: 'Evento', enabled: true },
      { key: 'turno', label: 'Turno', enabled: true },
      { key: 'tessera', label: 'N. Tessera', enabled: true },
      { key: 'idFederale', label: 'ID Federale / IJF', enabled: false },
      { key: 'stato', label: 'Stato', enabled: true }
    ]
  },
  {
    id: 'gara_base',
    label: 'Gara Base (Società, Atleta, Classe, Peso)',
    cols: [
      { key: 'societa', label: 'Società', enabled: true },
      { key: 'cognome', label: 'Cognome', enabled: true },
      { key: 'nome', label: 'Nome', enabled: true },
      { key: 'anno', label: 'Anno', enabled: true },
      { key: 'sesso', label: 'Sesso', enabled: true },
      { key: 'fascia', label: 'Classe', enabled: true },
      { key: 'peso', label: 'Categoria Peso', enabled: true },
      { key: 'cintura', label: 'Cintura', enabled: true }
    ]
  },
  {
    id: 'gestionale_federale',
    label: 'Gestionale Federale (Tessera, Cognome, Nome, Peso, Società)',
    cols: [
      { key: 'tessera', label: 'N. Tessera', enabled: true },
      { key: 'cognome', label: 'Cognome', enabled: true },
      { key: 'nome', label: 'Nome', enabled: true },
      { key: 'anno', label: 'Anno', enabled: true },
      { key: 'sesso', label: 'Sesso', enabled: true },
      { key: 'fascia', label: 'Classe', enabled: true },
      { key: 'peso', label: 'Peso', enabled: true },
      { key: 'cintura', label: 'Cintura', enabled: true },
      { key: 'societa', label: 'Società', enabled: true }
    ]
  },
  {
    id: 'gestionale_internazionale',
    label: 'Gestionale Internazionale (First/Last Name, Gender, Weight, Club)',
    cols: [
      { key: 'nome', label: 'First Name', enabled: true },
      { key: 'cognome', label: 'Last Name', enabled: true },
      { key: 'sesso', label: 'Gender', enabled: true },
      { key: 'anno', label: 'Birth Year', enabled: true },
      { key: 'fascia', label: 'Division', enabled: true },
      { key: 'peso', label: 'Weight', enabled: true },
      { key: 'cintura', label: 'Belt', enabled: true },
      { key: 'societa', label: 'Club', enabled: true },
      { key: 'nazionalita', label: 'Country', enabled: true },
      { key: 'idFederale', label: 'Federation ID', enabled: true }
    ]
  },
  {
    id: 'stage_accredito',
    label: 'Stage / Collegiale (Accredito e Turni)',
    cols: [
      { key: 'societa', label: 'Società', enabled: true },
      { key: 'cognome', label: 'Cognome', enabled: true },
      { key: 'nome', label: 'Nome', enabled: true },
      { key: 'cintura', label: 'Cintura', enabled: true },
      { key: 'fascia', label: 'Classe', enabled: true },
      { key: 'turno', label: 'Turno', enabled: true },
      { key: 'stato', label: 'Stato', enabled: true }
    ]
  }
];

let _orgActivePresetId = 'standard';
let _orgTemplateFileName = '';
let _orgIsCustomTemplate = false;

function popolaOrgExportPresetsSelect_() {
  const sel = document.getElementById('orgExportPresetSelect');
  if (!sel) return;
  const opts = ORG_EXPORT_PRESETS_.map((p) =>
    `<option value="${escHtml_(p.id)}">${escHtml_(p.label)}</option>`
  );
  if (_orgIsCustomTemplate) {
    opts.push(`<option value="__custom_template__">File esempio: ${escHtml_(_orgTemplateFileName || 'personalizzato')}</option>`);
  }
  sel.innerHTML = opts.join('');
  sel.value = _orgIsCustomTemplate ? '__custom_template__' : _orgActivePresetId;
}

function updateOrgTemplateStatusUI_() {
  const statusBox = document.getElementById('orgTemplateStatusBox');
  const statusText = document.getElementById('orgTemplateStatusText');
  if (!statusBox || !statusText) return;
  if (_orgIsCustomTemplate) {
    const cols = APP_STATE.exportColsOrg || [];
    const matched = cols.filter((c) => Boolean(c.key)).length;
    statusText.textContent = `File esempio attivo: ${_orgTemplateFileName || 'modello'} (${matched}/${cols.length} colonne abbinate)`;
    statusBox.classList.remove('hidden');
  } else {
    statusText.textContent = '';
    statusBox.classList.add('hidden');
  }
}

function applicaPresetExportOrg_(presetId) {
  if (presetId === '__custom_template__') return;
  const preset = ORG_EXPORT_PRESETS_.find((p) => p.id === presetId) || ORG_EXPORT_PRESETS_[0];
  if (!preset) return;
  _orgActivePresetId = preset.id;
  _orgIsCustomTemplate = false;
  _orgTemplateFileName = '';
  APP_STATE.exportColsOrg = preset.cols.map((c) => ({ ...c }));
  popolaOrgExportPresetsSelect_();
  renderOrgColsOrderList();
  showToast(`Modello impostato: ${preset.label}`);
}

async function caricaFileEsempioOrg_(inputEl) {
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  if (!file) return;
  try {
    if (typeof parseSpreadsheetHeadersFromFile_ !== 'function') {
      throw new Error('Modulo lettura modelli non disponibile.');
    }
    const headers = await parseSpreadsheetHeadersFromFile_(file);
    const allowedKeys = ORG_EXPORT_FIELD_OPTIONS_.map((f) => f.key);
    APP_STATE.exportColsOrg = headers.map((h) => ({
      label: h,
      key: typeof autoMatchHeaderToFieldKey_ === 'function' ? autoMatchHeaderToFieldKey_(h, allowedKeys) : '',
      enabled: true
    }));
    _orgIsCustomTemplate = true;
    _orgTemplateFileName = file.name || 'modello';
    popolaOrgExportPresetsSelect_();
    renderOrgColsOrderList();
    const matched = APP_STATE.exportColsOrg.filter((c) => Boolean(c.key)).length;
    showToast(`File esempio caricato: ${matched}/${APP_STATE.exportColsOrg.length} colonne abbinate.`);
  } catch (err) {
    showGlobalMsg(err.message || 'Errore lettura file esempio.', 'warn');
  } finally {
    if (inputEl) inputEl.value = '';
  }
}

function updateOrgExportSummary_() {
  const summaryEl = document.getElementById('orgExportColsSummary');
  if (!summaryEl) return;
  const cols = APP_STATE.exportColsOrg || [];
  const enabledCount = cols.filter((c) => c.enabled).length;
  summaryEl.textContent = `${enabledCount}/${cols.length} colonne attive · Ordine ed export Excel / CSV`;
}

function toggleOrgColConfig(forceOpen) {
  const nextOpen = typeof forceOpen === 'boolean'
    ? forceOpen
    : !Boolean(APP_STATE.organizzatore.colConfigOpen);
  APP_STATE.organizzatore.colConfigOpen = nextOpen;

  const panelEl = document.getElementById('orgExportPanel');
  const btnEl = document.getElementById('btnToggleOrgExportPanel');
  const listEl = document.getElementById('orgColsOrderList');

  if (panelEl) {
    panelEl.classList.toggle('hidden', !nextOpen);
  } else if (listEl) {
    listEl.classList.toggle('hidden', !nextOpen);
  }
  if (btnEl) {
    btnEl.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    btnEl.classList.toggle('is-open', nextOpen);
  }
  if (nextOpen) {
    popolaOrgExportPresetsSelect_();
    renderOrgColsOrderList();
  }
}

function renderOrgColsOrderList() {
  const listEl = document.getElementById('orgColsOrderList');
  if (!listEl) return;
  const cols = APP_STATE.exportColsOrg || [];
  updateOrgTemplateStatusUI_();

  listEl.innerHTML = cols
    .map((col, idx) => {
      const mapSelectHtml = _orgIsCustomTemplate
        ? `
          <select class="export-tpl-map-select js-org-tpl-map ${!col.key ? 'is-unmatched' : ''}" data-idx="${idx}" aria-label="Campo per colonna ${escHtml_(col.label)}">
            <option value="" ${!col.key ? 'selected' : ''}>— Lascia vuoto —</option>
            ${ORG_EXPORT_FIELD_OPTIONS_.map((f) =>
              `<option value="${escHtml_(f.key)}" ${col.key === f.key ? 'selected' : ''}>${escHtml_(f.label)}</option>`
            ).join('')}
          </select>
        `
        : '';
      return `
        <div class="col-order-row mae-export-col-row ${_orgIsCustomTemplate ? 'is-template-row' : ''}" data-idx="${idx}">
          <label class="mae-export-col-check">
            <input type="checkbox" class="js-org-col-chk" data-idx="${idx}" ${col.enabled ? 'checked' : ''}>
            <span>${escHtml_(col.label)}</span>
          </label>
          ${mapSelectHtml}
          <div class="mae-export-col-moves">
            <button type="button" class="btn btn-secondary btn-sm mae-col-move-btn js-org-col-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Sposta ${escHtml_(col.label)} su" title="Sposta su">↑</button>
            <button type="button" class="btn btn-secondary btn-sm mae-col-move-btn js-org-col-down" data-idx="${idx}" ${idx === cols.length - 1 ? 'disabled' : ''} aria-label="Sposta ${escHtml_(col.label)} giù" title="Sposta giù">↓</button>
          </div>
        </div>
      `;
    })
    .join('');
  updateOrgExportSummary_();
}

function moveOrgCol(index, direction) {
  const cols = APP_STATE.exportColsOrg;
  const target = index + direction;
  if (index < 0 || index >= cols.length || target < 0 || target >= cols.length) return;
  const tmp = cols[index];
  cols[index] = cols[target];
  cols[target] = tmp;
  renderOrgColsOrderList();
}

function getValoreCampoIscrittoOrg_(item, key) {
  if (!key || !item) return '';
  if (key === 'nazionalita') return item.nazionalita || 'ITA';
  if (key === 'cf') return item.cf || item.codiceFiscale || '';
  if (key === 'evento') return item.evento || (getSelectedOrgEvent_() && getSelectedOrgEvent_().titolo) || '';
  if (key === 'accreditato') return item.accreditato ? 'SI' : 'NO';
  if (key === 'oraAccredito') return item.accreditoDataOra ? formatDataOraNotificaOrg_(item.accreditoDataOra) : '';
  if (key === 'pesoUfficialeKg') {
    const hasP = item.pesoUfficialeKg !== undefined && item.pesoUfficialeKg !== null && item.pesoUfficialeKg !== '';
    return hasP ? formatKgValueOrg_(item.pesoUfficialeKg) : '';
  }
  if (key === 'pesoEsito') {
    if (!item.pesoEsito) return '';
    return item.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO';
  }
  if (key === 'anno') {
    if (item.anno) return item.anno;
    if (item.dataNascita && typeof estraiAnnoDaData_ === 'function') {
      const y = estraiAnnoDaData_(item.dataNascita);
      return Number.isFinite(y) ? String(y) : '';
    }
    return '';
  }
  return item[key] ?? '';
}

function esportaGaraOrganizzatore(mode) {
  const cols = (APP_STATE.exportColsOrg || []).filter((c) => c.enabled);
  if (!cols.length) {
    showGlobalMsg('Seleziona almeno una colonna da esportare.', 'warn');
    return;
  }

  const list = mode === 'all' ? getIscrizioniEventoAttivoOrg_() : getFilteredOrgList();
  if (!list.length) {
    showGlobalMsg('Nessun iscritto da esportare.', 'warn');
    return;
  }

  const headers = cols.map((c) => c.label);
  const rows = list.map((item) => cols.map((c) => getValoreCampoIscrittoOrg_(item, c.key)));
  const isCsv = mode === 'csv';
  const filename = isCsv ? 'sportpass-evento.csv' : (mode === 'all' ? 'sportpass-evento-tutti.xlsx' : 'sportpass-evento-filtrati.xlsx');

  if (typeof downloadSpreadsheetFile_ !== 'function') {
    showGlobalMsg('Modulo esportazione non disponibile. Ricarica la pagina.', 'err');
    return;
  }
  const ok = downloadSpreadsheetFile_(filename, headers, rows, isCsv ? 'csv' : 'xlsx');
  if (ok) {
    showToast('Export ' + (isCsv ? 'CSV' : 'Excel (.xlsx)') + ' completato!');
  }
}

function ensureOrgExtraControls_() {
  const btnReset = document.getElementById('btnOrgResetFiltri');
  if (btnReset && !btnReset.dataset.boundOrg) {
    btnReset.dataset.boundOrg = '1';
    btnReset.addEventListener('click', resetFiltriOrganizzatore);
  }
  const btnToggleReq = document.getElementById('btnOrgToggleReqFmt');
  if (btnToggleReq && !btnToggleReq.dataset.boundOrg) {
    btnToggleReq.dataset.boundOrg = '1';
    btnToggleReq.addEventListener('click', () => toggleRichiestaFormatoBox());
  }
  const btnInviaReq = document.getElementById('btnOrgInviaReqFmt');
  if (btnInviaReq && !btnInviaReq.dataset.boundOrg) {
    btnInviaReq.dataset.boundOrg = '1';
    btnInviaReq.addEventListener('click', inviaRichiestaFormatoSuMisura);
  }
}

function ripristinaSessioneOrganizzatore_() {
  const saved = loadOrgSession_();
  if (!saved || !saved.email) return;

  callServer('apiGetDatiOrganizzatore', { email: saved.email })
    .then((res) => {
      if (!res || !res.organizzatore) {
        clearOrgSession_();
        return;
      }
      APP_STATE.organizzatore.loggedIn = true;
      APP_STATE.organizzatore.email = res.organizzatore.email || saved.email;
      APP_STATE.organizzatore.profile = res.organizzatore;
      document.getElementById('org-auth-box')?.classList.add('hidden');
      document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
      document.getElementById('org-dashboard')?.classList.remove('hidden');
      toggleOrgColConfig(false);
      applicaDatiOrganizzatore(res);
    })
    .catch(() => {});
}

function initOrganizzatoreListeners_() {
  document.getElementById('btnOrgShowRegister')?.addEventListener('click', () => mostraVistaAuthOrganizzatore_('register'));
  document.getElementById('btnOrgBackToLogin')?.addEventListener('click', () => mostraVistaAuthOrganizzatore_('login'));
  document.getElementById('orgRegisterForm')?.addEventListener('submit', eseguiRegistrazioneOrganizzatore_);
  document.getElementById('btnOrgProfileLogout')?.addEventListener('click', logoutOrganizzatore);
  document.getElementById('orgEventSelect')?.addEventListener('change', onCambioEventoSelezionatoOrg_);

  document.getElementById('btnOrgChiudiCrea')?.addEventListener('click', () => {
    resetFormEventoOrg_();
    toggleCreaGaraBox(false);
  });
  document.getElementById('btnOrgDashNuovoEvento')?.addEventListener('click', () => {
    resetFormEventoOrg_();
    toggleCreaGaraBox(true);
  });
  document.getElementById('orgListaEventiAttivi')?.addEventListener('click', (e) => {
    const editBtn = e.target && typeof e.target.closest === 'function' ? e.target.closest('.js-org-edit-event') : null;
    if (editBtn) apriModificaEventoOrg_(editBtn.dataset.eventId);
  });
  document.getElementById('btnOrgGestisciEventoCreato')?.addEventListener('click', apriGestioneEventoCreato_);
  document.getElementById('btnOrgCreaAltroEvento')?.addEventListener('click', () => {
    resetFormEventoOrg_();
    mostraConfermaEventoCreato_(null);
    document.getElementById('orgEvTitolo')?.focus();
  });

  document.getElementById('btnOrgLogin')?.addEventListener('click', eseguiLoginOrganizzatore);
  ['orgLoginEmail', 'orgLoginPass'].forEach((id) => {
    document.getElementById(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        eseguiLoginOrganizzatore();
      }
    });
  });

  document.getElementById('orgEvTipo')?.addEventListener('change', onCambioTipoEventoOrg);
  document.getElementById('orgEvClasseEta')?.addEventListener('change', (e) => {
    popolaCategorieAmmesseOrg_(e.target.value);
  });
  document.getElementById('orgEvCategorie')?.addEventListener('change', (e) => {
    const chosen = e.target.value || '';
    if (chosen) {
      aggiungiCategoriaAmmessaOrg_(chosen);
      e.target.value = '';
    }
  });
  document.getElementById('btnOrgCatTutte')?.addEventListener('click', () => {
    aggiungiCategoriaAmmessaOrg_(ORG_CAT_TUTTE_LABEL_);
  });
  document.getElementById('btnOrgCatClear')?.addEventListener('click', () => {
    _orgSelectedCategorie = [];
    renderCategorieAmmesseChipsOrg_();
  });
  document.getElementById('orgEvCategorieChips')?.addEventListener('click', (e) => {
    const btn = e.target && typeof e.target.closest === 'function' ? e.target.closest('.js-org-cat-remove') : null;
    if (btn) rimuoviCategoriaAmmessaOrg_(btn.dataset.cat || '');
  });
  popolaCategorieAmmesseOrg_(document.getElementById('orgEvClasseEta')?.value || '', '');
  document.getElementById('orgEvScadRegola')?.addEventListener('change', () => aggiornaScadenzaDaRegolaOrg_(false));
  ['orgEvData', 'orgEvDataFine', 'orgEvOraAccredito', 'orgEvOraFineAccredito', 'orgEvOraPeso', 'orgEvOraInizio'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => aggiornaScadenzaDaRegolaOrg_(false));
    document.getElementById(id)?.addEventListener('input', () => aggiornaScadenzaDaRegolaOrg_(false));
  });
  ['orgEvScadIscr', 'orgEvScadOra'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => aggiornaScadenzaDaRegolaOrg_(true));
    document.getElementById(id)?.addEventListener('input', () => aggiornaScadenzaDaRegolaOrg_(true));
  });
  document.getElementById('btnOrgCreaEvento')?.addEventListener('click', confermaCreaGaraOrganizzatore);

  document.getElementById('orgSearchInput')?.addEventListener('input', renderOrganizzatore);
  document.getElementById('orgFiltroSoc')?.addEventListener('change', renderOrganizzatore);
  document.getElementById('orgFiltroCat')?.addEventListener('change', renderOrganizzatore);

  document.getElementById('btnToggleOrgExportPanel')?.addEventListener('click', () => toggleOrgColConfig());
  document.getElementById('orgExportPresetSelect')?.addEventListener('change', (e) => {
    applicaPresetExportOrg_(e.target.value);
  });
  document.getElementById('btnOrgUploadTemplate')?.addEventListener('click', () => {
    document.getElementById('orgTemplateFileInput')?.click();
  });
  document.getElementById('orgTemplateFileInput')?.addEventListener('change', (e) => {
    caricaFileEsempioOrg_(e.target);
  });
  document.getElementById('btnOrgResetTemplate')?.addEventListener('click', () => {
    applicaPresetExportOrg_('standard');
  });
  document.getElementById('btnExpOrgFilter')?.addEventListener('click', () => esportaGaraOrganizzatore('filtered'));
  document.getElementById('btnExpOrgAll')?.addEventListener('click', () => esportaGaraOrganizzatore('all'));
  document.getElementById('btnExpOrgCsv')?.addEventListener('click', () => esportaGaraOrganizzatore('csv'));
  document.getElementById('btnOrgSegnaNotificheLette')?.addEventListener('click', segnaNotificheOrganizzatoreLette_);

  const handleConfirmReqClick_ = (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;
    const btn = targetEl.closest('.js-org-confirm-req');
    if (btn) {
      confermaRichiestaOrganizzatore_(btn.dataset.reqId, btn.dataset.invioId, btn.dataset.atlId, btn);
    }
  };
  document.getElementById('orgNotificheList')?.addEventListener('click', handleConfirmReqClick_);
  document.getElementById('orgListaIscrizioni')?.addEventListener('click', handleConfirmReqClick_);

  const colsList = document.getElementById('orgColsOrderList');
  if (colsList) {
    colsList.addEventListener('change', (e) => {
      const chk = e.target.closest('.js-org-col-chk');
      if (chk) {
        const idx = parseInt(chk.dataset.idx, 10);
        if (APP_STATE.exportColsOrg[idx]) {
          APP_STATE.exportColsOrg[idx].enabled = chk.checked;
          updateOrgExportSummary_();
        }
        return;
      }
      const sel = e.target.closest('.js-org-tpl-map');
      if (sel) {
        const idx = parseInt(sel.dataset.idx, 10);
        if (APP_STATE.exportColsOrg[idx]) {
          APP_STATE.exportColsOrg[idx].key = sel.value || '';
          sel.classList.toggle('is-unmatched', !APP_STATE.exportColsOrg[idx].key);
          updateOrgTemplateStatusUI_();
        }
      }
    });
    colsList.addEventListener('click', (e) => {
      const up = e.target.closest('.js-org-col-up');
      if (up) return moveOrgCol(parseInt(up.dataset.idx, 10), -1);
      const down = e.target.closest('.js-org-col-down');
      if (down) return moveOrgCol(parseInt(down.dataset.idx, 10), 1);
    });
  }

  popolaOrgExportPresetsSelect_();
  ensureOrgExtraControls_();
  toggleOrgColConfig(false);
  initGiornoGaraEStaffListeners_();
  initOrgDesktopWideObserver_();
  ripristinaSessioneOrganizzatore_();
  ripristinaSessioneStaffGara_();
}

let _orgDesktopWideObserverBound = false;

function syncOrgDesktopWideClass_() {
  const secOrg = document.getElementById('sec-organizzatore');
  if (!secOrg) return;
  const isOrgVisible = !secOrg.classList.contains('hidden');
  document.body.classList.toggle('org-desktop-wide', isOrgVisible);
}

function initOrgDesktopWideObserver_() {
  if (_orgDesktopWideObserverBound) {
    syncOrgDesktopWideClass_();
    return;
  }
  const secOrg = document.getElementById('sec-organizzatore');
  if (!secOrg) return;
  _orgDesktopWideObserverBound = true;
  syncOrgDesktopWideClass_();
  if (typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => syncOrgDesktopWideClass_());
    obs.observe(secOrg, { attributes: true, attributeFilter: ['class'] });
  }
}

/* ==========================================================================
   GESTIONE STAFF EVENTO, VISTA GIORNO DI GARA & MODALITÀ OPERATIVA STAFF
   ========================================================================== */

const STAFF_GARA_SESSION_KEY_ = 'sp_staff_gara_session_v1';
const STAFF_RUOLI_CONFIG_ = {
  ACCREDITI: {
    key: 'ACCREDITI',
    label: 'Accrediti',
    badge: 'POSTAZIONE ACCREDITI',
    desc: 'Verifica iscrizione, documenti, quota e conferma accredito'
  },
  PESO: {
    key: 'PESO',
    label: 'Controllo Peso',
    badge: 'CONTROLLO PESO UFFICIALE',
    desc: 'Inserimento peso rilevato, confronto categoria ed esito'
  },
  TATAMI: {
    key: 'TATAMI',
    label: 'Area Gara / Tatami',
    badge: 'AREA GARA · TATAMI',
    desc: 'Chiamata e verifica rapida dati essenziali atleta'
  },
  ARBITRI: {
    key: 'ARBITRI',
    label: 'Arbitri',
    badge: 'TAVOLO ARBITRALE',
    desc: 'Consultazione rapida categoria, accredito ed esito peso'
  }
};

let _staffQrStream = null;
let _staffQrScanTimer = null;
let _staffQrScanningActive = false;
let _staffPesoManualEsitoOverride = '';
let _staffLastUnregisteredScan = null;

function formatKgValueOrg_(val) {
  const n = Math.round(Number(val) * 100) / 100;
  if (!isFinite(n)) return '';
  const r1 = Math.round(n * 10) / 10;
  return Math.abs(n - r1) > 0.001 ? n.toFixed(2) : r1.toFixed(1);
}

function formatScartoKgOrg_(val) {
  if (val === null || val === undefined || val === '' || !isFinite(Number(val))) return '';
  const n = Math.round(Number(val) * 100) / 100;
  if (n === 0) return '0.0 kg';
  return (n > 0 ? '+' : '-') + formatKgValueOrg_(Math.abs(n)) + ' kg';
}

function formatOraBreveOrg_(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  } catch (e) {
    return '';
  }
}

function hasPesoRilevatoGara_(item) {
  return Boolean(item && item.pesoUfficialeKg !== undefined && item.pesoUfficialeKg !== null && item.pesoUfficialeKg !== '' && isFinite(Number(item.pesoUfficialeKg)));
}

function getStatoTatamiAtleta_(item, tipoEvento) {
  if (!item) return { code: 'NONE', label: 'N/D', cls: 'is-neutral' };
  if (item.stato === 'Ritirato') {
    return { code: 'RITIRATO', label: 'RITIRATO DALLA GARA', short: 'Ritirato', cls: 'is-over' };
  }
  const isStage = String(tipoEvento || item.tipoEvento || '').toUpperCase() === 'STAGE';
  const accOk = Boolean(item.accreditato);
  const pesato = hasPesoRilevatoGara_(item);
  const inPeso = pesato && item.pesoEsito !== 'FUORI_PESO';
  const fuoriPeso = pesato && item.pesoEsito === 'FUORI_PESO';

  if (fuoriPeso) {
    return { code: 'FUORI_PESO', label: 'FUORI PESO · NON IN CATEGORIA', short: 'Fuori peso', cls: 'is-over' };
  }
  if (isStage) {
    return accOk
      ? { code: 'IDONEO', label: 'IDONEO · ACCREDITATO STAGE', short: 'Idoneo', cls: 'is-ok' }
      : { code: 'DA_ACCREDITARE', label: 'ACCREDITO MANCANTE', short: 'Da accreditare', cls: 'is-warn' };
  }
  if (accOk && inPeso) {
    return { code: 'IDONEO', label: 'IDONEO AL TATAMI (ACCREDITATO + IN PESO)', short: 'Idoneo gara', cls: 'is-ok' };
  }
  if (!accOk && inPeso) {
    return { code: 'MANCA_ACC', label: 'IN PESO · MANCA CONFERMA ACCREDITO', short: 'Manca accredito', cls: 'is-warn' };
  }
  if (accOk && !pesato) {
    return { code: 'DA_PESARE', label: 'ACCREDITATO · IN ATTESA DI PESO', short: 'Da pesare', cls: 'is-warn' };
  }
  return { code: 'INCOMPLETO', label: 'DA ACCREDITARE E PESARE', short: 'Da verificare', cls: 'is-neutral' };
}

function renderBadgeLiveGiornoGaraInlineOrg_(item) {
  if (!item || item.stato === 'Ritirato') return '';
  const hasAcc = Boolean(item.accreditato);
  const hasPeso = hasPesoRilevatoGara_(item);
  if (!hasAcc && !hasPeso) return '';

  const pills = [];
  if (hasAcc) {
    const ora = formatOraBreveOrg_(item.accreditoDataOra);
    pills.push(`<span class="gg-mini-pill is-ok">✓ Accreditato${ora ? ' ' + escHtml_(ora) : ''}</span>`);
  }
  if (hasPeso) {
    const isFuori = item.pesoEsito === 'FUORI_PESO';
    const kgTxt = formatKgValueOrg_(item.pesoUfficialeKg);
    pills.push(`<span class="gg-mini-pill ${isFuori ? 'is-over' : 'is-ok'}">⚖️ ${escHtml_(kgTxt)} kg · ${isFuori ? 'Fuori peso' : 'In peso'}</span>`);
  }
  return `<div class="gg-inline-pills-row">${pills.join('')}</div>`;
}

function switchOrgSubtab_(targetSubtab) {
  const valid = ['iscrizioni', 'staff', 'giornogara'];
  const next = valid.includes(targetSubtab) ? targetSubtab : 'iscrizioni';
  APP_STATE.organizzatore.subtab = next;

  const iscrView = document.getElementById('orgSubtabIscrizioniView');
  const staffView = document.getElementById('orgSubtabStaffView');
  const ggView = document.getElementById('orgSubtabGiornoGaraView');

  if (iscrView) iscrView.classList.remove('hidden');

  document.querySelectorAll('#orgDashboardSubtabs .subtab-btn').forEach((btn) => {
    const isAct = btn.dataset.orgSubtab === next;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });

  if (next === 'iscrizioni') {
    if (typeof _spActiveSubsectionState !== 'undefined' && (_spActiveSubsectionState?.el === staffView || _spActiveSubsectionState?.el === ggView) && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    if (staffView) staffView.classList.add('hidden');
    if (ggView) ggView.classList.add('hidden');
    return;
  }

  if (next === 'staff') {
    renderStaffEventoOrganizzatore_();
    if (staffView && typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(staffView, 'Staff evento', {
        onClose: () => switchOrgSubtab_('iscrizioni')
      });
    }
  } else if (next === 'giornogara') {
    renderGiornoGaraOrganizzatore_();
    if (ggView && typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(ggView, 'Giorno di gara', {
        onClose: () => switchOrgSubtab_('iscrizioni')
      });
    }
  }
}

function getStaffEventoAttivoOrg_() {
  const selEv = getSelectedOrgEvent_();
  if (!selEv) return [];
  return (APP_STATE.organizzatore.staffEvento || []).filter((s) => s && s.eventoId === selEv.id);
}

function aggiornaSubtabCountsOrganizzatore_() {
  const evIscr = getIscrizioniEventoAttivoOrg_();
  const attivi = evIscr.filter((i) => i && i.stato !== 'Ritirato');
  const staffEv = getStaffEventoAttivoOrg_();
  const staffAttivi = staffEv.filter((s) => s.attivo).length;
  const accreditati = attivi.filter((i) => i.accreditato).length;

  const iscrBadge = document.getElementById('orgSubtabIscrCount');
  const staffBadge = document.getElementById('orgSubtabStaffCount');
  const ggBadge = document.getElementById('orgSubtabGgCount');

  if (iscrBadge) iscrBadge.textContent = String(attivi.length);
  if (staffBadge) {
    staffBadge.textContent = String(staffAttivi);
    staffBadge.classList.toggle('has-selected', staffAttivi > 0);
  }
  if (ggBadge) {
    ggBadge.textContent = `${accreditati}/${attivi.length}`;
    ggBadge.classList.toggle('has-selected', accreditati > 0);
  }
}

function renderStaffEventoOrganizzatore_() {
  const listEl = document.getElementById('orgListaStaffEvento');
  const subEl = document.getElementById('orgStaffEventSubtitle');
  const badgeEl = document.getElementById('orgStaffActiveBadge');
  if (!listEl) return;

  const selEv = getSelectedOrgEvent_();
  if (!selEv) {
    if (subEl) subEl.textContent = 'Registra o seleziona un evento per abilitare lo staff operativo.';
    if (badgeEl) badgeEl.textContent = '0 attivi';
    listEl.innerHTML = '<p class="muted">Nessun evento selezionato.</p>';
    return;
  }

  const list = getStaffEventoAttivoOrg_();
  const attiviCount = list.filter((s) => s.attivo).length;
  if (subEl) {
    subEl.textContent = `Evento attivo: ${selEv.titolo} · Assegna ruoli e postazioni operative.`;
  }
  if (badgeEl) {
    badgeEl.textContent = `${attiviCount}/${list.length} attivi`;
    badgeEl.classList.toggle('has-selected', attiviCount > 0);
  }

  if (!list.length) {
    listEl.innerHTML = `
      <div class="org-event-empty-state" style="margin-top: 10px;">
        <strong>Nessun membro dello staff configurato per questo evento</strong>
        <p>Compila il modulo qui sopra per aggiungere addetti ad Accrediti, Controllo Peso, Tatami o Arbitri e generare il loro codice operativo.</p>
      </div>
    `;
    return;
  }

  const roleKeys = Object.keys(STAFF_RUOLI_CONFIG_);
  listEl.innerHTML = list.map((st) => {
    const roleCfg = STAFF_RUOLI_CONFIG_[st.ruolo] || STAFF_RUOLI_CONFIG_.ACCREDITI;
    const roleOpts = roleKeys.map((rk) =>
      `<option value="${rk}" ${st.ruolo === rk ? 'selected' : ''}>${escHtml_(STAFF_RUOLI_CONFIG_[rk].label)}</option>`
    ).join('');

    return `
      <div class="org-staff-card ${st.attivo ? 'is-active' : 'is-disabled'}" data-staff-id="${escHtml_(st.id)}">
        <div class="org-staff-card-top">
          <div class="org-staff-identity">
            <div class="org-staff-name-row">
              <span class="org-staff-name">${escHtml_(st.nome)}</span>
              <span class="staff-state-dot ${st.attivo ? 'is-on' : 'is-off'}">${st.attivo ? '● Abilitato' : '○ Disattivato'}</span>
            </div>
            <div class="org-staff-sub">
              <span class="staff-role-pill role-${escHtml_(st.ruolo)}">${escHtml_(roleCfg.label)}</span>
              ${st.postazione ? `<span>· ${escHtml_(st.postazione)}</span>` : ''}
            </div>
          </div>
          <button type="button" class="org-staff-code-chip js-org-copy-staff-code" data-code="${escHtml_(st.codice)}" title="Tocca per copiare il codice operativo">
            <span>Codice:</span>
            <strong>${escHtml_(st.codice)}</strong>
          </button>
        </div>

        <div class="org-staff-controls-row">
          <div class="org-staff-role-field">
            <label class="sr-only" for="staffRoleSel-${escHtml_(st.id)}">Ruolo postazione</label>
            <select id="staffRoleSel-${escHtml_(st.id)}" class="js-org-staff-role-change" data-staff-id="${escHtml_(st.id)}" aria-label="Cambia ruolo per ${escHtml_(st.nome)}">
              ${roleOpts}
            </select>
          </div>
          <div class="org-staff-btns">
            <button type="button" class="btn ${st.attivo ? 'btn-primary' : 'btn-secondary'} btn-sm js-org-launch-staff" data-staff-id="${escHtml_(st.id)}" ${st.attivo ? '' : 'disabled'} title="${st.attivo ? 'Apri vista operativa sul campo' : 'Abilita lo staff per aprire la postazione'}">
              Apri Postazione
            </button>
            <button type="button" class="btn btn-secondary btn-sm js-org-toggle-staff" data-staff-id="${escHtml_(st.id)}">
              ${st.attivo ? 'Disattiva' : 'Attiva'}
            </button>
            <button type="button" class="btn btn-secondary btn-sm btn-danger-outline js-org-remove-staff" data-staff-id="${escHtml_(st.id)}" aria-label="Rimuovi ${escHtml_(st.nome)}">
              Rimuovi
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function aggiungiStaffEventoOrganizzatore_(event) {
  if (event) event.preventDefault();
  const selEv = getSelectedOrgEvent_();
  if (!selEv) {
    showGlobalMsg('Registra o seleziona prima un evento.', 'warn');
    return;
  }
  const nome = (document.getElementById('orgStaffNome')?.value || '').trim();
  const ruolo = document.getElementById('orgStaffRuolo')?.value || 'ACCREDITI';
  const postazione = (document.getElementById('orgStaffPostazione')?.value || '').trim();
  const codice = (document.getElementById('orgStaffCodice')?.value || '').trim().toUpperCase();

  if (!nome) {
    showGlobalMsg('Inserisci nome e cognome del membro dello staff.', 'warn');
    document.getElementById('orgStaffNome')?.focus();
    return;
  }

  const btn = document.getElementById('btnOrgAddStaffEvento');
  setBtnBusy(btn, true, 'Salvataggio...');

  callServer('apiSalvaStaffEventoOrganizzatore', {
    eventoId: selEv.id,
    nome,
    ruolo,
    postazione,
    codice,
    attivo: true,
    email: APP_STATE.organizzatore.email
  })
    .then((res) => {
      document.getElementById('orgStaffEventoForm')?.reset();
      const ruoloEl = document.getElementById('orgStaffRuolo');
      if (ruoloEl) ruoloEl.value = ruolo;
      applicaDatiOrganizzatore(res);
      showToast(`Staff "${nome}" abilitato (${STAFF_RUOLI_CONFIG_[ruolo]?.label || ruolo})!`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio membro staff.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function aggiornaStatoORuoloStaffOrg_(staffId, extraPayload) {
  if (!staffId) return;
  callServer('apiToggleStaffEventoOrganizzatore', Object.assign({
    staffId,
    email: APP_STATE.organizzatore.email
  }, extraPayload || {}))
    .then((res) => {
      applicaDatiOrganizzatore(res);
      showToast('Configurazione staff aggiornata.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore aggiornamento staff.', 'err'));
}

function rimuoviStaffEventoOrg_(staffId) {
  if (!staffId) return;
  callServer('apiRimuoviStaffEventoOrganizzatore', {
    staffId,
    email: APP_STATE.organizzatore.email
  })
    .then((res) => {
      if (APP_STATE.staffGara && APP_STATE.staffGara.staff && APP_STATE.staffGara.staff.id === staffId) {
        APP_STATE.staffGara.active = false;
        APP_STATE.staffGara.staff = null;
      }
      applicaDatiOrganizzatore(res);
      showToast('Membro dello staff rimosso dall\'evento.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore rimozione staff.', 'err'));
}

/* --- Vista Organizzatore: Giorno di Gara & Elenchi Scaricabili --- */

function calcolaRiepilogoLocaleOrg_(list) {
  if (typeof calcolaRiepilogoGiornoGara_ === 'function') {
    return calcolaRiepilogoGiornoGara_(list);
  }
  const attivi = (list || []).filter((i) => i && i.stato !== 'Ritirato');
  const accreditati = attivi.filter((i) => Boolean(i.accreditato)).length;
  const pesatiList = attivi.filter((i) => hasPesoRilevatoGara_(i));
  return {
    totaleIscritti: attivi.length,
    ritirati: (list || []).length - attivi.length,
    accreditati,
    mancantiAccredito: Math.max(0, attivi.length - accreditati),
    pesati: pesatiList.length,
    inPeso: pesatiList.filter((i) => i.pesoEsito !== 'FUORI_PESO').length,
    fuoriPeso: pesatiList.filter((i) => i.pesoEsito === 'FUORI_PESO').length,
    mancantiPeso: Math.max(0, attivi.length - pesatiList.length)
  };
}

function renderGiornoGaraOrganizzatore_() {
  const selEv = getSelectedOrgEvent_();
  const subEl = document.getElementById('orgGgEventSubtitle');
  const listEl = document.getElementById('orgGgListaAtleti');
  const countBadge = document.getElementById('orgGgListCountBadge');
  const quickBar = document.getElementById('orgGgQuickStationsBar');
  if (!listEl) return;

  const evIscr = getIscrizioniEventoAttivoOrg_();
  if (selEv && selEv.id && typeof RaceDayStore !== 'undefined') {
    RaceDayStore.syncFromIscrizioni(selEv.id, evIscr);
  }
  const riep = calcolaRiepilogoLocaleOrg_(evIscr);

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  setTxt('orgGgKpiIscritti', riep.totaleIscritti);
  setTxt('orgGgKpiAccreditati', riep.accreditati);
  setTxt('orgGgKpiMancantiAcc', riep.mancantiAccredito);
  setTxt('orgGgKpiPesati', riep.pesati);
  setTxt('orgGgKpiInPeso', riep.inPeso);
  setTxt('orgGgKpiFuoriPeso', riep.fuoriPeso);

  const accMeta = document.getElementById('orgGgExpAccMeta');
  const pesoMeta = document.getElementById('orgGgExpPesoMeta');
  const genMeta = document.getElementById('orgGgExpGenMeta');
  if (accMeta) accMeta.textContent = `${riep.accreditati} atleti accreditati pronti per l'esportazione (${riep.mancantiAccredito} mancanti).`;
  if (pesoMeta) pesoMeta.textContent = `${riep.pesati} atleti pesati (${riep.inPeso} in peso · ${riep.fuoriPeso} fuori peso · ${riep.mancantiPeso} da pesare).`;
  if (genMeta) genMeta.textContent = `${evIscr.length} righe totali aggiornate (iscritti attivi, stato accredito, peso ed esito gara).`;

  if (!selEv) {
    if (subEl) subEl.textContent = 'Seleziona un evento per visualizzare il riepilogo operativo.';
    if (quickBar) quickBar.innerHTML = '';
    if (countBadge) countBadge.textContent = '0 atleti';
    listEl.innerHTML = '<p class="muted">Nessun evento selezionato.</p>';
    return;
  }

  if (subEl) {
    subEl.textContent = `${selEv.titolo} · ${riep.accreditati}/${riep.totaleIscritti} accreditati · ${riep.pesati}/${riep.totaleIscritti} pesati`;
  }

  if (quickBar) {
    const activeStaff = getStaffEventoAttivoOrg_().filter((s) => s.attivo);
    if (activeStaff.length) {
      quickBar.innerHTML = `
        <div class="gg-quick-stations-title">Avvio rapido postazione sul campo:</div>
        <div class="gg-quick-stations-btns">
          ${activeStaff.map((s) => {
            const rLbl = STAFF_RUOLI_CONFIG_[s.ruolo]?.label || s.ruolo;
            return `<button type="button" class="btn btn-secondary btn-sm js-org-launch-staff" data-staff-id="${escHtml_(s.id)}">🎯 ${escHtml_(rLbl)} (${escHtml_(s.nome)})</button>`;
          }).join('')}
        </div>
      `;
    } else {
      quickBar.innerHTML = `
        <div class="gg-quick-stations-empty">
          <span>Nessuna postazione staff attiva per questo evento.</span>
          <button type="button" class="link-subtle" id="btnGgGoToStaffSubtab">Configura Staff →</button>
        </div>
      `;
      document.getElementById('btnGgGoToStaffSubtab')?.addEventListener('click', () => switchOrgSubtab_('staff'));
    }
  }

  const curFilter = APP_STATE.organizzatore.giornoGaraFilter || 'TUTTI';
  document.querySelectorAll('#orgGgFilterChips .gg-filter-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.ggFilter === curFilter);
  });

  const q = (document.getElementById('orgGgSearchInput')?.value || '').trim().toLowerCase();
  const filtered = evIscr.filter((item) => {
    if (!item) return false;
    const isAttivo = item.stato !== 'Ritirato';
    if (curFilter === 'ACCREDITATI' && (!isAttivo || !item.accreditato)) return false;
    if (curFilter === 'MANCANTI_ACC' && (!isAttivo || item.accreditato)) return false;
    if (curFilter === 'IN_PESO' && (!isAttivo || !hasPesoRilevatoGara_(item) || item.pesoEsito === 'FUORI_PESO')) return false;
    if (curFilter === 'FUORI_PESO' && (!isAttivo || !hasPesoRilevatoGara_(item) || item.pesoEsito !== 'FUORI_PESO')) return false;
    if (curFilter === 'DA_PESARE' && (!isAttivo || hasPesoRilevatoGara_(item))) return false;

    if (q) {
      const hay = [item.cognome, item.nome, item.societa, item.fascia, item.peso, item.tessera, item.cintura]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (countBadge) {
    countBadge.textContent = filtered.length === 1 ? '1 atleta' : `${filtered.length} atleti`;
  }

  if (!filtered.length) {
    listEl.innerHTML = '<p class="muted" style="margin-top: 8px;">Nessun atleta corrisponde al filtro selezionato.</p>';
    return;
  }

  listEl.innerHTML = filtered.map((item) => {
    const beltCls = 'belt-' + escHtml_(item.cintura || 'Bianca');
    const tatamiSt = getStatoTatamiAtleta_(item, selEv.tipo);
    const accPill = item.accreditato
      ? `<span class="gg-mini-pill is-ok">✓ Accreditato${item.accreditoDataOra ? ' ' + escHtml_(formatOraBreveOrg_(item.accreditoDataOra)) : ''}</span>`
      : '<span class="gg-mini-pill is-warn">⏳ Da accreditare</span>';
    const pesoPill = hasPesoRilevatoGara_(item)
      ? `<span class="gg-mini-pill ${item.pesoEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok'}">⚖️ ${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg · ${item.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO'}</span>`
      : (selEv.tipo === 'STAGE' ? '' : '<span class="gg-mini-pill is-neutral">⚖️ Da pesare</span>');

    return `
      <div class="athlete-compact ${item.stato === 'Ritirato' ? 'is-ritirato' : ''}">
        <div class="compact-main">
          <div class="compact-info">
            <div class="compact-name">${escHtml_(item.cognome)} ${escHtml_(item.nome)} · ${escHtml_(item.peso || 'N/D')}</div>
            <div class="compact-meta">
              <span class="${beltCls}">${escHtml_(item.cintura || 'Bianca')}</span>
              <span>${escHtml_(item.societa || '')}</span>
              <span>${escHtml_(item.fascia || '')} (${escHtml_(item.sesso || 'M')})</span>
              ${item.tessera ? `<span>· Tess: ${escHtml_(item.tessera)}</span>` : ''}
            </div>
          </div>
          <span class="gg-tatami-pill ${tatamiSt.cls}">${escHtml_(tatamiSt.short || tatamiSt.label)}</span>
        </div>
        <div class="gg-inline-pills-row">
          ${item.stato === 'Ritirato' ? '<span class="gg-mini-pill is-over">Ritirato</span>' : `${accPill}${pesoPill}`}
        </div>
      </div>
    `;
  }).join('');
}

function buildSlugEventoExport_(ev) {
  const raw = String((ev && ev.titolo) || 'evento').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return raw.slice(0, 36) || 'evento';
}

function ordinaIscrizioniOperativeExport_(list) {
  return (list || []).slice().sort((a, b) => {
    const sCmp = String(a.societa || '').localeCompare(String(b.societa || ''), 'it');
    if (sCmp !== 0) return sCmp;
    const fCmp = String(a.fascia || '').localeCompare(String(b.fascia || ''), 'it');
    if (fCmp !== 0) return fCmp;
    const pCmp = String(a.peso || '').localeCompare(String(b.peso || ''), 'it');
    if (pCmp !== 0) return pCmp;
    const cCmp = String(a.cognome || '').localeCompare(String(b.cognome || ''), 'it');
    if (cCmp !== 0) return cCmp;
    return String(a.nome || '').localeCompare(String(b.nome || ''), 'it');
  });
}

function esportaElencoGiornoGaraOrg_(tipoElenco, format) {
  const selEv = getSelectedOrgEvent_();
  if (!selEv) {
    showGlobalMsg('Seleziona prima un evento.', 'warn');
    return;
  }
  if (typeof downloadSpreadsheetFile_ !== 'function') {
    showGlobalMsg('Modulo esportazione non disponibile. Ricarica la pagina.', 'err');
    return;
  }

  const allIscr = ordinaIscrizioniOperativeExport_(getIscrizioniEventoAttivoOrg_());
  const slug = buildSlugEventoExport_(selEv);
  const fmt = format === 'csv' ? 'csv' : 'xlsx';
  let headers = [];
  let rows = [];
  let baseFilename = '';

  if (tipoElenco === 'accreditati') {
    const list = allIscr.filter((i) => i && i.stato !== 'Ritirato' && Boolean(i.accreditato));
    if (!list.length) {
      showGlobalMsg('Nessun atleta risulta ancora accreditato per questo evento.', 'warn');
      return;
    }
    baseFilename = `sportpass-accreditati-${slug}`;
    headers = [
      'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
      'Categoria Peso', 'N. Tessera', 'ID Federale', 'Turno',
      'Pagamento / Quota', 'Stato Accredito', 'Ora Accredito', 'Operatore Accredito', 'Note Accredito'
    ];
    rows = list.map((i) => [
      i.societa || '',
      i.cognome || '',
      i.nome || '',
      i.sesso || 'M',
      getValoreCampoIscrittoOrg_(i, 'anno'),
      i.fascia || '',
      i.cintura || '',
      i.peso || '',
      i.tessera || '',
      i.idFederale || '',
      i.turno || '',
      (i.accreditoPagamentoOk || i.quotaSocietaOk) ? 'Regolare' : 'Da verificare',
      'ACCREDITATO',
      formatDataOraNotificaOrg_(i.accreditoDataOra),
      i.accreditoOperatore || '',
      i.accreditoNota || ''
    ]);
  } else if (tipoElenco === 'pesati') {
    const list = allIscr.filter((i) => i && i.stato !== 'Ritirato' && hasPesoRilevatoGara_(i));
    if (!list.length) {
      showGlobalMsg('Nessun atleta ha ancora effettuato il controllo peso per questo evento.', 'warn');
      return;
    }
    baseFilename = `sportpass-controllo-peso-${slug}`;
    headers = [
      'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
      'Categoria Iscritta', 'Peso Rilevato (kg)', 'Scarto (kg)', 'Esito Peso',
      'Stato Accredito', 'Ora Peso', 'Operatore Peso', 'Note Peso', 'N. Tessera'
    ];
    rows = list.map((i) => [
      i.societa || '',
      i.cognome || '',
      i.nome || '',
      i.sesso || 'M',
      getValoreCampoIscrittoOrg_(i, 'anno'),
      i.fascia || '',
      i.cintura || '',
      i.peso || '',
      formatKgValueOrg_(i.pesoUfficialeKg),
      formatScartoKgOrg_(i.pesoScartoKg),
      i.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO',
      i.accreditato ? 'ACCREDITATO' : 'DA ACCREDITARE',
      formatDataOraNotificaOrg_(i.pesoDataOra),
      i.pesoOperatore || '',
      i.pesoNota || '',
      i.tessera || ''
    ]);
  } else {
    if (!allIscr.length) {
      showGlobalMsg('Nessun iscritto presente per questo evento.', 'warn');
      return;
    }
    baseFilename = `sportpass-stato-gara-${slug}`;
    headers = [
      'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
      'Categoria Peso', 'N. Tessera', 'ID Federale', 'Turno',
      'Stato Iscrizione', 'Pagamento / Quota', 'Accreditato', 'Ora Accredito',
      'Peso Rilevato (kg)', 'Scarto (kg)', 'Esito Peso', 'Idoneità Gara / Tatami'
    ];
    rows = allIscr.map((i) => {
      const hasP = hasPesoRilevatoGara_(i);
      const esitoP = hasP ? (i.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO') : (selEv.tipo === 'STAGE' ? 'N/R' : 'DA PESARE');
      const tatamiSt = getStatoTatamiAtleta_(i, selEv.tipo);
      return [
        i.societa || '',
        i.cognome || '',
        i.nome || '',
        i.sesso || 'M',
        getValoreCampoIscrittoOrg_(i, 'anno'),
        i.fascia || '',
        i.cintura || '',
        i.peso || '',
        i.tessera || '',
        i.idFederale || '',
        i.turno || '',
        i.stato || 'Confermato',
        (i.accreditoPagamentoOk || i.quotaSocietaOk) ? 'Regolare' : 'Da verificare',
        i.accreditato ? 'SI' : 'NO',
        formatDataOraNotificaOrg_(i.accreditoDataOra),
        hasP ? formatKgValueOrg_(i.pesoUfficialeKg) : '',
        hasP ? formatScartoKgOrg_(i.pesoScartoKg) : '',
        esitoP,
        tatamiSt.short || tatamiSt.label
      ];
    });
  }

  const ok = downloadSpreadsheetFile_(baseFilename + '.' + fmt, headers, rows, fmt);
  if (ok) {
    showToast(`File ${fmt.toUpperCase()} scaricato (${rows.length} atleti)!`);
  }
}

/* ==========================================================================
   MODALITÀ OPERATIVA STAFF (#sec-staffGara) - SCANNER QR & FALLBACK MANUALE
   ========================================================================== */

function saveSessioneStaffGara_(staff, fromOrg) {
  try {
    if (!staff || !staff.id) return;
    sessionStorage.setItem(STAFF_GARA_SESSION_KEY_, JSON.stringify({
      staffId: staff.id,
      eventoId: staff.eventoId,
      codice: staff.codice,
      fromOrganizzatore: Boolean(fromOrg)
    }));
  } catch (e) {}
}

function clearSessioneStaffGara_() {
  try {
    sessionStorage.removeItem(STAFF_GARA_SESSION_KEY_);
  } catch (e) {}
}

function ripristinaSessioneStaffGara_() {
  try {
    const raw = sessionStorage.getItem(STAFF_GARA_SESSION_KEY_);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || (!saved.staffId && !saved.codice)) return;
    callServer('apiGetDatiStaffGara', {
      staffId: saved.staffId || '',
      eventoId: saved.eventoId || '',
      codice: saved.codice || ''
    })
      .then((res) => {
        if (res && res.staff && res.evento) {
          applicaStatoPostazioneStaff_(res, Boolean(saved.fromOrganizzatore), false);
        }
      })
      .catch(() => clearSessioneStaffGara_());
  } catch (e) {}
}

function apriVistaAccessoStaffGara_() {
  switchTab('sec-staffGara');
  if (APP_STATE.staffGara && APP_STATE.staffGara.active && APP_STATE.staffGara.staff) {
    mostraModalitaOperativaStaffUI_(true);
    ricaricaDatiPostazioneStaff_(true);
    return;
  }
  mostraModalitaOperativaStaffUI_(false);
  callServer('apiGetEventiPerAccessoStaff', {})
    .then((res) => {
      const sel = document.getElementById('staffLoginEventoSelect');
      if (!sel) return;
      const gare = hydrateEventiWithExtraMeta_((res && res.gareList) || APP_STATE.gareList || []);
      sel.innerHTML = '<option value="">Riconosci automaticamente dal codice</option>' +
        gare.map((g) => `<option value="${escHtml_(g.id)}">${escHtml_(g.titolo || 'Evento')} (${escHtml_(g.data || g.tipo || '')})</option>`).join('');
    })
    .catch(() => {});
  setTimeout(() => document.getElementById('staffLoginCodiceInput')?.focus(), 80);
}

function avviaPostazioneStaffDaOrg_(staffId) {
  const selEv = getSelectedOrgEvent_();
  if (!staffId || !selEv) return;

  callServer('apiAccessoStaffGara', {
    staffId,
    eventoId: selEv.id
  })
    .then((res) => {
      applicaStatoPostazioneStaff_(res, true, true);
      showToast(`Postazione ${STAFF_RUOLI_CONFIG_[res.staff.ruolo]?.label || res.staff.ruolo} attiva!`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Impossibile avviare la postazione staff.', 'warn'));
}

function eseguiLoginStaffGara_(event) {
  if (event) event.preventDefault();
  const eventoId = document.getElementById('staffLoginEventoSelect')?.value || '';
  const codice = (document.getElementById('staffLoginCodiceInput')?.value || '').trim().toUpperCase();
  if (!codice) {
    showGlobalMsg('Inserisci il Codice Operativo assegnato dall\'Organizzatore.', 'warn');
    document.getElementById('staffLoginCodiceInput')?.focus();
    return;
  }

  const btn = document.getElementById('btnStaffGaraLogin');
  setBtnBusy(btn, true, 'Verifica...');

  callServer('apiAccessoStaffGara', { eventoId, codice })
    .then((res) => {
      const inp = document.getElementById('staffLoginCodiceInput');
      if (inp) inp.value = '';
      applicaStatoPostazioneStaff_(res, false, true);
      showToast(`Benvenuto ${res.staff.nome} · ${STAFF_RUOLI_CONFIG_[res.staff.ruolo]?.label || res.staff.ruolo}`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Codice operativo non valido o postazione disattivata.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function applicaStatoPostazioneStaff_(res, fromOrganizzatore, navigateNow) {
  if (!res || !res.staff || !res.evento) return;
  const prevRole = APP_STATE.staffGara && APP_STATE.staffGara.staff ? APP_STATE.staffGara.staff.ruolo : '';
  const prevSelId = APP_STATE.staffGara ? APP_STATE.staffGara.selectedIscrizioneId : '';
  const roleChanged = prevRole !== res.staff.ruolo;

  const defaultFilterByRole = {
    ACCREDITI: 'DA_ACCREDITARE',
    PESO: 'DA_PESARE',
    TATAMI: 'TUTTI',
    ARBITRI: 'TUTTI'
  };

  APP_STATE.staffGara = {
    active: true,
    fromOrganizzatore: Boolean(fromOrganizzatore),
    staff: res.staff,
    evento: res.evento,
    iscrizioni: Array.isArray(res.iscrizioni) ? res.iscrizioni : [],
    riepilogo: res.riepilogo || calcolaRiepilogoLocaleOrg_(res.iscrizioni || []),
    selectedIscrizioneId: roleChanged ? '' : prevSelId,
    listFilter: roleChanged
      ? (defaultFilterByRole[res.staff.ruolo] || 'TUTTI')
      : (APP_STATE.staffGara?.listFilter || defaultFilterByRole[res.staff.ruolo] || 'TUTTI')
  };

  saveSessioneStaffGara_(res.staff, fromOrganizzatore);

  if (typeof RaceDayStore !== 'undefined' && res.evento && res.evento.id) {
    RaceDayStore.syncFromIscrizioni(res.evento.id, APP_STATE.staffGara.iscrizioni);
  }

  if (navigateNow) {
    switchTab('sec-staffGara');
  }
  mostraModalitaOperativaStaffUI_(true);
  renderPostazioneOperativaStaff_();
}

function ricaricaDatiPostazioneStaff_(silent) {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff) return Promise.resolve();

  return callServer('apiGetDatiStaffGara', {
    staffId: sg.staff.id,
    eventoId: sg.staff.eventoId,
    codice: sg.staff.codice
  })
    .then((res) => {
      applicaStatoPostazioneStaff_(res, sg.fromOrganizzatore, false);
    })
    .catch((err) => {
      if (!silent) showGlobalMsg(err.message || 'Sessione postazione terminata.', 'warn');
      esciPostazioneStaffGara_();
    });
}

function mostraModalitaOperativaStaffUI_(isOperational) {
  document.getElementById('staffGaraAuthCard')?.classList.toggle('hidden', Boolean(isOperational));
  document.getElementById('staffGaraOperativaView')?.classList.toggle('hidden', !isOperational);
  const camHelp = document.getElementById('staffQrCamHelpBox');
  if (camHelp && !isOperational) camHelp.classList.add('hidden');
}

function esciPostazioneStaffGara_() {
  fermaFotocameraQrStaff_();
  const returnToOrg = Boolean(APP_STATE.staffGara && APP_STATE.staffGara.fromOrganizzatore && APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn);
  clearSessioneStaffGara_();
  _staffLastUnregisteredScan = null;
  _staffPesoManualEsitoOverride = '';
  APP_STATE.staffGara = {
    active: false,
    fromOrganizzatore: false,
    staff: null,
    evento: null,
    iscrizioni: [],
    riepilogo: null,
    selectedIscrizioneId: '',
    listFilter: 'TUTTI'
  };
  mostraModalitaOperativaStaffUI_(false);
  if (returnToOrg) {
    switchTab('sec-organizzatore');
  } else {
    switchTab('home');
  }
}

/* --- Fotocamera QR con controllo esplicito e gestione permessi/errori --- */

function fermaFotocameraQrStaff_() {
  _staffQrScanningActive = false;
  if (_staffQrScanTimer) {
    clearTimeout(_staffQrScanTimer);
    _staffQrScanTimer = null;
  }
  if (_staffQrStream) {
    try {
      _staffQrStream.getTracks().forEach((t) => t.stop());
    } catch (e) {}
    _staffQrStream = null;
  }
  const video = document.getElementById('staffQrVideo');
  if (video) {
    try {
      video.pause();
      video.srcObject = null;
    } catch (e) {}
  }
  document.getElementById('staffQrScannerWrap')?.classList.add('hidden');
  document.getElementById('btnStaffStopQrCam')?.classList.add('hidden');
  document.getElementById('btnStaffStartQrCam')?.classList.remove('hidden');
}

function mostraIstruzioniSbloccoFotocameraStaff_(titolo, descrizione) {
  const box = document.getElementById('staffQrCamHelpBox');
  const titleEl = document.getElementById('staffQrCamHelpTitle');
  const descEl = document.getElementById('staffQrCamHelpDesc');
  if (titleEl) titleEl.textContent = titolo || 'Permesso fotocamera negato o non disponibile';
  if (descEl) {
    descEl.textContent = descrizione || 'Sblocca il permesso fotocamera dal browser seguendo i passaggi rapidi, oppure usa subito la ricerca manuale qui sotto.';
  }
  if (box) box.classList.remove('hidden');
  document.getElementById('staffManualSearchInput')?.focus();
}

async function avviaFotocameraQrStaff_() {
  fermaFotocameraQrStaff_();
  document.getElementById('staffQrCamHelpBox')?.classList.add('hidden');

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    mostraIstruzioniSbloccoFotocameraStaff_(
      'Fotocamera non supportata su questo browser/connessione',
      'L\'accesso fotocamera richiede HTTPS o localhost su un browser compatibile. Usa subito la ricerca manuale rapida qui sotto per nome, tessera o codice.'
    );
    return;
  }

  const btnStart = document.getElementById('btnStaffStartQrCam');
  setBtnBusy(btnStart, true, 'Richiesta permesso...');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });

    _staffQrStream = stream;
    const video = document.getElementById('staffQrVideo');
    const wrap = document.getElementById('staffQrScannerWrap');
    const statusEl = document.getElementById('staffQrScanStatus');

    if (video) {
      video.srcObject = stream;
      await video.play().catch(() => {});
    }
    if (wrap) wrap.classList.remove('hidden');
    document.getElementById('btnStaffStartQrCam')?.classList.add('hidden');
    document.getElementById('btnStaffStopQrCam')?.classList.remove('hidden');

    if (typeof window.BarcodeDetector !== 'function') {
      if (statusEl) {
        statusEl.textContent = 'Fotocamera attiva. Questo browser non supporta la lettura QR automatica: usa la ricerca rapida qui sotto.';
      }
      return;
    }

    let detector = null;
    try {
      detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    } catch (e) {
      detector = new window.BarcodeDetector();
    }

    if (statusEl) statusEl.textContent = 'Inquadra il QR code del Passaporto Atleta...';
    _staffQrScanningActive = true;

    const scanTick = async () => {
      if (!_staffQrScanningActive || !_staffQrStream) return;
      try {
        if (video && video.readyState >= 2) {
          const codes = await detector.detect(video);
          if (Array.isArray(codes) && codes.length > 0 && codes[0].rawValue) {
            const rawVal = String(codes[0].rawValue).trim();
            if (rawVal) {
              try {
                if (navigator.vibrate) navigator.vibrate(60);
              } catch (e) {}
              fermaFotocameraQrStaff_();
              gestisciScansioneOCodiceAtletaStaff_(rawVal, true);
              return;
            }
          }
        }
      } catch (e) {}
      if (_staffQrScanningActive) {
        _staffQrScanTimer = setTimeout(scanTick, 220);
      }
    };
    _staffQrScanTimer = setTimeout(scanTick, 220);
  } catch (err) {
    fermaFotocameraQrStaff_();
    const errName = String((err && err.name) || '');
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'SecurityError') {
      mostraIstruzioniSbloccoFotocameraStaff_(
        'Permesso fotocamera negato',
        'Hai negato o bloccato l\'accesso alla fotocamera. Sbloccalo dalle impostazioni del browser o cerca subito l\'atleta manualmente qui sotto.'
      );
    } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      mostraIstruzioniSbloccoFotocameraStaff_(
        'Nessuna fotocamera rilevata sul dispositivo',
        'Non è stata trovata una fotocamera disponibile. Usa subito la ricerca rapida qui sotto per nome, tessera o codice.'
      );
    } else {
      mostraIstruzioniSbloccoFotocameraStaff_(
        'Impossibile avviare la fotocamera',
        'La fotocamera potrebbe essere occupata da un\'altra applicazione. Puoi riprovare o usare subito la ricerca manuale qui sotto.'
      );
    }
  } finally {
    setBtnBusy(btnStart, false);
  }
}

/* --- Parsing QR Passaporto SportPass e Ricerca Rapida Atleta --- */

function parsePayloadQrSportPass_(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) return null;

  const parsed = {
    isSportPassQr: /SPORTPASS\s+JUDO/i.test(txt),
    id: '',
    nomeCompleto: '',
    tessera: '',
    societa: '',
    fascia: '',
    peso: '',
    cintura: '',
    raw: txt
  };

  if (txt.includes('\n') || parsed.isSportPassQr) {
    txt.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^([A-Za-zÀ-ÿ\s]+):\s*(.+)$/);
      if (!m) return;
      const k = m[1].trim().toLowerCase();
      const v = m[2].trim();
      if (k === 'id') parsed.id = v;
      else if (k === 'nome') parsed.nomeCompleto = v;
      else if (k === 'tessera') parsed.tessera = v;
      else if (k === 'societa' || k === 'società') parsed.societa = v;
      else if (k === 'classe') parsed.fascia = v;
      else if (k === 'peso') parsed.peso = v;
      else if (k === 'cintura') parsed.cintura = v;
    });
    return parsed;
  }

  parsed.id = txt;
  parsed.tessera = txt;
  parsed.nomeCompleto = txt;
  return parsed;
}

function gestisciScansioneOCodiceAtletaStaff_(rawText, fromQr) {
  const info = parsePayloadQrSportPass_(rawText);
  if (!info) return;
  const list = (APP_STATE.staffGara && APP_STATE.staffGara.iscrizioni) || [];
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const qId = norm(info.id);
  const qTess = norm(info.tessera);
  const qName = norm(info.nomeCompleto);

  let found = null;
  if (qId) {
    found = list.find((i) => i && (norm(i.atletaId) === qId || norm(i.id) === qId)) || null;
  }
  if (!found && qTess) {
    found = list.find((i) => i && (norm(i.tessera) === qTess || norm(i.idFederale) === qTess || norm(i.cf) === qTess)) || null;
  }
  if (!found && qName) {
    found = list.find((i) => {
      if (!i) return false;
      const cn = norm(`${i.cognome || ''} ${i.nome || ''}`);
      const nc = norm(`${i.nome || ''} ${i.cognome || ''}`);
      return cn === qName || nc === qName;
    }) || null;
  }

  if (found) {
    _staffLastUnregisteredScan = null;
    selezionaAtletaOperativoStaff_(found.id, true);
    showToast(fromQr ? `QR letto: ${found.cognome} ${found.nome}` : `Atleta selezionato: ${found.cognome} ${found.nome}`);
    return;
  }

  if (info.isSportPassQr) {
    _staffLastUnregisteredScan = info;
    APP_STATE.staffGara.selectedIscrizioneId = '__UNREGISTERED__';
    renderSchedaOperativaAtletaStaff_();
    document.getElementById('staffAtletaCardWrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showGlobalMsg(`Atleta "${info.nomeCompleto || info.tessera || info.id}" non risulta iscritto a questo evento.`, 'warn');
    return;
  }

  const searchInp = document.getElementById('staffManualSearchInput');
  if (searchInp) {
    searchInp.value = info.raw;
    renderRisultatiRicercaManualeStaff_();
  }
  showGlobalMsg('Nessun iscritto trovato con questo codice.', 'warn');
}

function selezionaAtletaOperativoStaff_(iscrizioneId, scrollCard) {
  if (!APP_STATE.staffGara) return;
  _staffLastUnregisteredScan = null;
  _staffPesoManualEsitoOverride = '';
  APP_STATE.staffGara.selectedIscrizioneId = String(iscrizioneId || '');
  renderRisultatiRicercaManualeStaff_();
  renderSchedaOperativaAtletaStaff_();
  if (scrollCard) {
    setTimeout(() => {
      document.getElementById('staffAtletaCardWrap')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  }
}

function getQuickFiltersPerRuoloStaff_(ruolo) {
  if (ruolo === 'ACCREDITI') {
    return [
      { key: 'DA_ACCREDITARE', label: 'Da accreditare' },
      { key: 'ACCREDITATI', label: 'Accreditati' },
      { key: 'TUTTI', label: 'Tutti' }
    ];
  }
  if (ruolo === 'PESO') {
    return [
      { key: 'DA_PESARE', label: 'Da pesare' },
      { key: 'IN_PESO', label: 'In peso' },
      { key: 'FUORI_PESO', label: 'Fuori peso' },
      { key: 'TUTTI', label: 'Tutti' }
    ];
  }
  return [
    { key: 'TUTTI', label: 'Tutti gli iscritti' },
    { key: 'IDONEI', label: 'Idonei gara' },
    { key: 'ATTENZIONE', label: 'Incompleti / Fuori peso' }
  ];
}

function renderPostazioneOperativaStaff_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff || !sg.evento) return;

  const roleCfg = STAFF_RUOLI_CONFIG_[sg.staff.ruolo] || STAFF_RUOLI_CONFIG_.ACCREDITI;
  const roleBadge = document.getElementById('staffStationRoleBadge');
  const evTitle = document.getElementById('staffStationEventTitle');
  const opMeta = document.getElementById('staffStationOperatorMeta');
  const exitBtn = document.getElementById('btnStaffGaraExit');
  const countersEl = document.getElementById('staffStationCounters');
  const quickFiltersEl = document.getElementById('staffStationQuickFilters');

  if (roleBadge) {
    roleBadge.className = `staff-role-pill role-${sg.staff.ruolo}`;
    roleBadge.textContent = roleCfg.badge;
  }
  if (evTitle) evTitle.textContent = sg.evento.titolo || 'Evento';
  if (opMeta) {
    const parts = [`Operatore: ${sg.staff.nome}`, sg.staff.postazione || '', `Codice ${sg.staff.codice}`].filter(Boolean);
    opMeta.textContent = parts.join(' · ');
  }
  if (exitBtn) {
    exitBtn.textContent = (sg.fromOrganizzatore && APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn)
      ? '← Torna a Organizzatore'
      : 'Esci Postazione';
  }

  const riep = sg.riepilogo || calcolaRiepilogoLocaleOrg_(sg.iscrizioni);
  if (countersEl) {
    countersEl.innerHTML = `
      <span class="staff-counter-chip">Iscritti: <strong>${riep.totaleIscritti}</strong></span>
      <span class="staff-counter-chip is-ok">Accreditati: <strong>${riep.accreditati}/${riep.totaleIscritti}</strong></span>
      <span class="staff-counter-chip is-blue">Pesati: <strong>${riep.pesati}/${riep.totaleIscritti}</strong></span>
      ${riep.fuoriPeso > 0 ? `<span class="staff-counter-chip is-over">Fuori peso: <strong>${riep.fuoriPeso}</strong></span>` : ''}
    `;
  }

  if (quickFiltersEl) {
    const chips = getQuickFiltersPerRuoloStaff_(sg.staff.ruolo);
    if (!chips.some((c) => c.key === sg.listFilter)) {
      sg.listFilter = chips[0].key;
    }
    quickFiltersEl.innerHTML = chips.map((c) =>
      `<button type="button" class="gg-filter-chip ${sg.listFilter === c.key ? 'active' : ''}" data-staff-filter="${c.key}">${escHtml_(c.label)}</button>`
    ).join('');
  }

  renderRisultatiRicercaManualeStaff_();
  renderSchedaOperativaAtletaStaff_();
}

function getFilteredStaffAthleteList_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !Array.isArray(sg.iscrizioni)) return [];
  const rawQ = (document.getElementById('staffManualSearchInput')?.value || '').trim();
  const q = rawQ.toLowerCase();
  const clearBtn = document.getElementById('btnStaffClearSearch');
  if (clearBtn) clearBtn.classList.toggle('hidden', !rawQ);

  const flt = sg.listFilter || 'TUTTI';
  const tipoEv = sg.evento ? sg.evento.tipo : 'GARA';

  return sg.iscrizioni.filter((item) => {
    if (!item) return false;
    // Se l'operatore digita una ricerca diretta, cerca su tutti gli iscritti dell'evento senza nascondere nessuno
    if (!q) {
      const att = item.stato !== 'Ritirato';
      if (flt === 'DA_ACCREDITARE' && (!att || item.accreditato)) return false;
      if (flt === 'ACCREDITATI' && (!att || !item.accreditato)) return false;
      if (flt === 'DA_PESARE' && (!att || hasPesoRilevatoGara_(item))) return false;
      if (flt === 'IN_PESO' && (!att || !hasPesoRilevatoGara_(item) || item.pesoEsito === 'FUORI_PESO')) return false;
      if (flt === 'FUORI_PESO' && (!att || !hasPesoRilevatoGara_(item) || item.pesoEsito !== 'FUORI_PESO')) return false;
      if (flt === 'IDONEI' && getStatoTatamiAtleta_(item, tipoEv).code !== 'IDONEO') return false;
      if (flt === 'ATTENZIONE' && getStatoTatamiAtleta_(item, tipoEv).code === 'IDONEO') return false;
    } else {
      const hay = [
        item.cognome,
        item.nome,
        `${item.cognome || ''} ${item.nome || ''}`,
        `${item.nome || ''} ${item.cognome || ''}`,
        item.tessera,
        item.atletaId,
        item.id,
        item.idFederale,
        item.societa,
        item.fascia,
        item.peso
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderRisultatiRicercaManualeStaff_() {
  const box = document.getElementById('staffManualResultsList');
  const sg = APP_STATE.staffGara;
  if (!box || !sg) return;

  const list = getFilteredStaffAthleteList_();
  if (!list.length) {
    box.innerHTML = '<div class="staff-manual-empty">Nessun atleta trovato con questo criterio.</div>';
    return;
  }

  const selId = sg.selectedIscrizioneId || '';
  box.innerHTML = list.slice(0, 30).map((item) => {
    const isSel = item.id === selId;
    const isRit = item.stato === 'Ritirato';
    const hasP = hasPesoRilevatoGara_(item);
    const rightBadges = [];
    if (isRit) {
      rightBadges.push('<span class="gg-mini-pill is-over">Ritirato</span>');
    } else {
      if (item.accreditato) rightBadges.push('<span class="gg-mini-pill is-ok">✓ Acc.</span>');
      if (hasP) {
        rightBadges.push(`<span class="gg-mini-pill ${item.pesoEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok'}">${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg</span>`);
      }
    }

    return `
      <button type="button" class="staff-athlete-pick-btn ${isSel ? 'is-selected' : ''}" role="option" aria-selected="${isSel ? 'true' : 'false'}" data-iscr-id="${escHtml_(item.id)}">
        <div class="staff-pick-main">
          <span class="staff-pick-name">${escHtml_(item.cognome)} ${escHtml_(item.nome)}</span>
          <span class="staff-pick-meta">${escHtml_(item.societa || '')} · ${escHtml_(item.fascia || '')} · <strong>${escHtml_(item.peso || 'N/D')}</strong>${item.tessera ? ` · Tess. ${escHtml_(item.tessera)}` : ''}</span>
        </div>
        <div class="staff-pick-badges">${rightBadges.join('')}</div>
      </button>
    `;
  }).join('');
}

function renderSchedaOperativaAtletaStaff_() {
  const wrap = document.getElementById('staffAtletaCardWrap');
  const sg = APP_STATE.staffGara;
  if (!wrap || !sg || !sg.staff) return;

  if (sg.selectedIscrizioneId === '__UNREGISTERED__' && _staffLastUnregisteredScan) {
    const u = _staffLastUnregisteredScan;
    wrap.classList.remove('hidden');
    wrap.innerHTML = `
      <div class="staff-op-alert is-over">
        <strong>✕ ATLETA NON ISCRITTO A QUESTO EVENTO</strong>
        <p>Il QR letto è valido su SportPass ma l'atleta non risulta nell'elenco iscritti di <strong>${escHtml_(sg.evento?.titolo || 'questa gara')}</strong>.</p>
      </div>
      <div class="staff-essential-grid">
        <div class="staff-ess-item"><span class="staff-ess-lbl">Nominativo QR</span><span class="staff-ess-val">${escHtml_(u.nomeCompleto || 'N/D')}</span></div>
        <div class="staff-ess-item"><span class="staff-ess-lbl">Tessera / ID</span><span class="staff-ess-val">${escHtml_(u.tessera || u.id || 'N/D')}</span></div>
        <div class="staff-ess-item"><span class="staff-ess-lbl">Società</span><span class="staff-ess-val">${escHtml_(u.societa || 'N/D')}</span></div>
        <div class="staff-ess-item"><span class="staff-ess-lbl">Classe / Categoria</span><span class="staff-ess-val">${escHtml_([u.fascia, u.peso].filter(Boolean).join(' · ') || 'N/D')}</span></div>
      </div>
      <button type="button" class="btn btn-secondary staff-big-btn" id="btnStaffNextAtleta" style="margin-top: 12px;">Nuova Scansione / Cerca Altro Atleta</button>
    `;
    return;
  }

  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId) || null;
  if (!item) {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }

  wrap.classList.remove('hidden');
  const ruolo = sg.staff.ruolo;
  const tipoEv = sg.evento ? sg.evento.tipo : 'GARA';
  const isRitirato = item.stato === 'Ritirato';
  const hasPeso = hasPesoRilevatoGara_(item);
  const beltCls = 'belt-' + escHtml_(item.cintura || 'Bianca');
  const tatamiSt = getStatoTatamiAtleta_(item, tipoEv);
  const todayIso = new Date().toISOString().slice(0, 10);
  const certScaduto = Boolean(item.scadCert && item.scadCert < todayIso);

  const accBadgeHtml = item.accreditato
    ? `<span class="gg-mini-pill is-ok">✓ Accreditato${item.accreditoDataOra ? ' ore ' + escHtml_(formatOraBreveOrg_(item.accreditoDataOra)) : ''}</span>`
    : '<span class="gg-mini-pill is-warn">⏳ Non ancora accreditato</span>';

  const pesoBadgeHtml = hasPeso
    ? `<span class="gg-mini-pill ${item.pesoEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok'}">⚖️ ${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg · ${item.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO'}</span>`
    : (tipoEv === 'STAGE' ? '' : '<span class="gg-mini-pill is-neutral">⚖️ Peso non registrato</span>');

  let roleBodyHtml = '';

  if (isRitirato) {
    roleBodyHtml = `
      <div class="staff-op-alert is-over">
        <strong>✕ ATLETA RITIRATO DALLA GARA</strong>
        <p>Questa iscrizione risulta ritirata. Non sono abilitate conferme di accredito o peso.</p>
      </div>
    `;
  } else if (ruolo === 'ACCREDITI') {
    const pagChecked = item.accreditato ? Boolean(item.accreditoPagamentoOk) : Boolean(item.quotaSocietaOk || !sg.evento?.quota);
    const docChecked = item.accreditato ? (item.accreditoDocOk !== false) : true;
    const quotaInfo = sg.evento?.quota ? `Quota evento: ${sg.evento.quota}` : ' Evento gratuito / Quota gestita da società';

    roleBodyHtml = `
      <div class="staff-role-action-box">
        <div class="staff-role-box-title">Operazioni Postazione Accrediti</div>
        <div class="staff-doc-hints">
          <span>Iscrizione: <strong>${escHtml_(item.stato || 'Confermato')}</strong></span>
          <span>· ${escHtml_(quotaInfo)}</span>
          ${item.scadCert ? `<span>· Cert. medico: <strong class="${certScaduto ? 'text-danger' : ''}">${escHtml_(formatDataItOrg_(item.scadCert))}${certScaduto ? ' (SCADUTO)' : ''}</strong></span>` : ''}
        </div>

        <label class="staff-big-check-row" for="staffAccCheckDoc">
          <input type="checkbox" id="staffAccCheckDoc" ${docChecked ? 'checked' : ''}>
          <span>Dati anagrafici, iscrizione e tessera/documenti verificati</span>
        </label>

        <label class="staff-big-check-row" for="staffAccCheckPag">
          <input type="checkbox" id="staffAccCheckPag" ${pagChecked ? 'checked' : ''}>
          <span>Pagamento / quota iscrizione verificata${item.quotaSocietaOk ? ' (già segnata OK dalla società)' : ''}</span>
        </label>

        <div class="field" style="margin-top: 8px; margin-bottom: 10px;">
          <label for="staffAccNotaInput">Nota accredito (opzionale)</label>
          <input type="text" id="staffAccNotaInput" value="${escHtml_(item.accreditoNota || '')}" placeholder="Es. Saldo quota al tavolo / Doc verificato">
        </div>

        <button type="button" class="btn btn-success staff-big-btn" id="btnStaffConfermaAccredito">
          ${item.accreditato ? '✓ Aggiorna Accredito Confermato' : '✓ CONFERMA ACCREDITO ATLETA'}
        </button>
        ${item.accreditato ? `
          <button type="button" class="btn btn-secondary btn-sm" id="btnStaffAnnullaAccredito" style="width: 100%; margin-top: 8px;">
            Annulla accredito (riporta in attesa)
          </button>
        ` : ''}
      </div>
    `;
  } else if (ruolo === 'PESO') {
    const curPesoVal = hasPeso ? formatKgValueOrg_(item.pesoUfficialeKg) : '';
    const initEval = hasPeso && typeof valutaPesoUfficialeGara_ === 'function'
      ? valutaPesoUfficialeGara_(item.pesoUfficialeKg, item.peso)
      : null;
    const activeEsito = hasPeso
      ? (item.pesoEsito === 'FUORI_PESO' ? 'FUORI_PESO' : 'IN_PESO')
      : (initEval ? initEval.esito : '');

    roleBodyHtml = `
      <div class="staff-role-action-box">
        <div class="staff-role-box-title">Operazioni Controllo Peso Ufficiale</div>
        ${!item.accreditato ? `
          <div class="staff-op-alert is-warn" style="margin-bottom: 10px;">
            <strong>⚠️ Nota:</strong> l'atleta non risulta ancora passato al tavolo Accrediti.
          </div>
        ` : ''}

        <div class="staff-peso-cat-banner">
          <span>Categoria iscritta:</span>
          <strong>${escHtml_(item.peso || 'Non specificata')}</strong>
        </div>

        <div class="field" style="margin-bottom: 8px;">
          <label for="staffPesoInputKg" class="staff-peso-input-lbl">Peso ufficiale rilevato sulla bilancia (kg)</label>
          <input type="text" id="staffPesoInputKg" class="staff-peso-giant-input" inputmode="decimal" autocomplete="off" value="${escHtml_(curPesoVal)}" placeholder="Es. 65.4">
        </div>

        <div id="staffPesoLiveCompareBox" class="staff-peso-compare-box ${initEval ? (activeEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok') : 'is-neutral'}">
          ${initEval
            ? `<strong>${activeEsito === 'FUORI_PESO' ? '✕ FUORI PESO' : '✓ IN PESO'}</strong><span>${escHtml_(initEval.detail)}</span>`
            : `<span>Inserisci il peso in kg per il confronto immediato con la categoria <strong>${escHtml_(item.peso || 'N/D')}</strong>.</span>`
          }
        </div>

        <div class="staff-esito-toggle-grid" role="group" aria-label="Esito controllo peso">
          <button type="button" class="staff-esito-btn is-in ${activeEsito === 'IN_PESO' ? 'active' : ''}" id="btnStaffEsitoInPeso" data-esito="IN_PESO">
            ✓ IN PESO
          </button>
          <button type="button" class="staff-esito-btn is-out ${activeEsito === 'FUORI_PESO' ? 'active' : ''}" id="btnStaffEsitoFuoriPeso" data-esito="FUORI_PESO">
            ✕ FUORI PESO
          </button>
        </div>

        <div class="field" style="margin-top: 8px; margin-bottom: 10px;">
          <label for="staffPesoNotaInput">Nota controllo peso (opzionale)</label>
          <input type="text" id="staffPesoNotaInput" value="${escHtml_(item.pesoNota || '')}" placeholder="Es. Tolleranza regolamento / 2ª prova">
        </div>

        <button type="button" class="btn btn-primary staff-big-btn" id="btnStaffSalvaPeso">
          ⚖️ SALVA PESO ED ESITO UFFICIALE
        </button>
      </div>
    `;
  } else {
    // AREA GARA / TATAMI e ARBITRI: sola consultazione essenziale pulita, zero azioni amministrative
    roleBodyHtml = `
      <div class="staff-tatami-semaphore ${tatamiSt.cls}">
        <div class="staff-tatami-sem-kicker">${ruolo === 'ARBITRI' ? 'Verifica Tavolo Arbitrale' : 'Chiamata & Verifica Area Tatami'}</div>
        <div class="staff-tatami-sem-label">${escHtml_(tatamiSt.label)}</div>
      </div>
    `;
  }

  wrap.innerHTML = `
    <div class="staff-op-athlete-head">
      <div>
        <span class="staff-op-kicker">Scheda Essenziale Atleta</span>
        <h3 class="staff-op-athlete-name">${escHtml_(item.cognome)} ${escHtml_(item.nome)}</h3>
      </div>
      <span class="${beltCls}">${escHtml_(item.cintura || 'Bianca')}</span>
    </div>

    <div class="gg-inline-pills-row" style="margin-bottom: 10px;">
      ${accBadgeHtml}
      ${pesoBadgeHtml}
    </div>

    <div class="staff-essential-grid">
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Società</span>
        <span class="staff-ess-val">${escHtml_(item.societa || '—')}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Classe &amp; Sesso</span>
        <span class="staff-ess-val">${escHtml_(item.fascia || '—')} (${escHtml_(item.sesso || 'M')})${item.anno ? ' · ' + escHtml_(item.anno) : ''}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Categoria Peso</span>
        <span class="staff-ess-val is-accent">${escHtml_(item.peso || '—')}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Peso Rilevato</span>
        <span class="staff-ess-val">${hasPeso ? `${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg (${item.pesoEsito === 'FUORI_PESO' ? 'Fuori peso' : 'In peso'})` : 'Non rilevato'}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Tessera / ID Fed.</span>
        <span class="staff-ess-val">${escHtml_([item.tessera, item.idFederale].filter(Boolean).join(' · ') || '—')}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Turno / Stato</span>
        <span class="staff-ess-val">${escHtml_([item.turno, item.stato || 'Confermato'].filter(Boolean).join(' · '))}</span>
      </div>
    </div>

    ${roleBodyHtml}

    <button type="button" class="btn btn-secondary staff-big-btn" id="btnStaffNextAtleta" style="margin-top: 10px;">
      Prossimo Atleta / Nuova Ricerca
    </button>
  `;
}

function aggiornaPreviewConfrontoPesoLiveStaff_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.selectedIscrizioneId) return;
  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId);
  if (!item) return;

  const inp = document.getElementById('staffPesoInputKg');
  const box = document.getElementById('staffPesoLiveCompareBox');
  const btnIn = document.getElementById('btnStaffEsitoInPeso');
  const btnOut = document.getElementById('btnStaffEsitoFuoriPeso');
  if (!inp || !box) return;

  const raw = String(inp.value || '').trim().replace(',', '.');
  const num = parseFloat(raw);
  if (!raw || !/^[+-]?\d+(?:\.\d+)?$/.test(raw) || !isFinite(num) || num < 10 || num > 250) {
    box.className = 'staff-peso-compare-box is-neutral';
    box.innerHTML = `<span>Inserisci un peso valido in kg (es. 65.4) per confrontarlo con <strong>${escHtml_(item.peso || 'N/D')}</strong>.</span>`;
    return;
  }

  const cmp = typeof valutaPesoUfficialeGara_ === 'function'
    ? valutaPesoUfficialeGara_(num, item.peso)
    : { ok: true, esito: 'IN_PESO', detail: '' };

  const effectiveEsito = _staffPesoManualEsitoOverride || cmp.esito || 'IN_PESO';
  const isOut = effectiveEsito === 'FUORI_PESO';
  box.className = `staff-peso-compare-box ${isOut ? 'is-over' : 'is-ok'}`;
  box.innerHTML = `
    <strong>${isOut ? '✕ FUORI PESO' : '✓ IN PESO'}</strong>
    <span>${escHtml_(cmp.detail)}</span>
  `;

  if (btnIn) btnIn.classList.toggle('active', !isOut);
  if (btnOut) btnOut.classList.toggle('active', isOut);
}

function salvaAccreditoDaPostazioneStaff_(conferma) {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff || !sg.evento) return;
  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId);
  if (!item) return;

  const docOk = Boolean(document.getElementById('staffAccCheckDoc')?.checked);
  const pagamentoOk = Boolean(document.getElementById('staffAccCheckPag')?.checked);
  const nota = (document.getElementById('staffAccNotaInput')?.value || '').trim();

  if (conferma && !docOk) {
    showGlobalMsg('Spunta la verifica di dati/iscrizione/documenti prima di confermare l\'accredito.', 'warn');
    return;
  }

  const btn = document.getElementById(conferma ? 'btnStaffConfermaAccredito' : 'btnStaffAnnullaAccredito');
  setBtnBusy(btn, true, 'Salvataggio...');

  callServer('apiAggiornaAccreditoGara', {
    eventoId: sg.evento.id,
    staffId: sg.staff.id,
    iscrizioneId: item.id,
    atletaId: item.atletaId || item.id,
    accreditato: Boolean(conferma),
    pagamentoOk,
    docOk,
    nota
  })
    .then((res) => {
      applicaStatoPostazioneStaff_(res, sg.fromOrganizzatore, false);
      sincronizzaVisteDopoOperazioneGara_();
      showToast(conferma ? `Accredito confermato per ${item.cognome} ${item.nome}!` : 'Accredito annullato.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio accredito.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function salvaPesoUfficialeDaPostazioneStaff_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff || !sg.evento) return;
  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId);
  if (!item) return;

  const rawPeso = (document.getElementById('staffPesoInputKg')?.value || '').trim().replace(',', '.');
  const pesoNum = parseFloat(rawPeso);
  if (!rawPeso || !/^[+-]?\d+(?:\.\d+)?$/.test(rawPeso) || !isFinite(pesoNum) || pesoNum < 10 || pesoNum > 250) {
    showGlobalMsg('Inserisci un peso ufficiale valido in kg (tra 10 e 250 kg).', 'warn');
    document.getElementById('staffPesoInputKg')?.focus();
    return;
  }

  const cmp = typeof valutaPesoUfficialeGara_ === 'function'
    ? valutaPesoUfficialeGara_(pesoNum, item.peso)
    : { esito: 'IN_PESO' };
  const btnOutActive = document.getElementById('btnStaffEsitoFuoriPeso')?.classList.contains('active');
  const btnInActive = document.getElementById('btnStaffEsitoInPeso')?.classList.contains('active');
  const esito = btnOutActive ? 'FUORI_PESO' : (btnInActive ? 'IN_PESO' : (cmp.esito || 'IN_PESO'));
  const nota = (document.getElementById('staffPesoNotaInput')?.value || '').trim();

  const btn = document.getElementById('btnStaffSalvaPeso');
  setBtnBusy(btn, true, 'Salvataggio...');

  callServer('apiRegistraPesoUfficialeGara', {
    eventoId: sg.evento.id,
    staffId: sg.staff.id,
    iscrizioneId: item.id,
    atletaId: item.atletaId || item.id,
    pesoKg: Math.round(pesoNum * 100) / 100,
    esito,
    nota
  })
    .then((res) => {
      _staffPesoManualEsitoOverride = '';
      applicaStatoPostazioneStaff_(res, sg.fromOrganizzatore, false);
      sincronizzaVisteDopoOperazioneGara_();
      showToast(`Peso salvato: ${formatKgValueOrg_(pesoNum)} kg · ${esito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO'}`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio peso ufficiale.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function sincronizzaVisteDopoOperazioneGara_() {
  if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn) {
    ricaricaDatiOrganizzatore();
  }
  if (APP_STATE.atleta && APP_STATE.atleta.loggedIn && typeof aggiornaServiziGiornoGaraAtleta_ === 'function') {
    aggiornaServiziGiornoGaraAtleta_();
  }
  if (APP_STATE.maestro && APP_STATE.maestro.loggedIn && typeof renderTecRaceDayBox_ === 'function') {
    renderTecRaceDayBox_();
  }
  if (typeof renderStoricoPesateAtleta_ === 'function') renderStoricoPesateAtleta_();
  if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
}

function initGiornoGaraEStaffListeners_() {
  // Subtabs Organizzatore
  document.getElementById('orgDashboardSubtabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.subtab-btn');
    if (btn && btn.dataset.orgSubtab) {
      switchOrgSubtab_(btn.dataset.orgSubtab);
    }
  });

  // Form aggiunta Staff Evento
  document.getElementById('orgStaffEventoForm')?.addEventListener('submit', aggiungiStaffEventoOrganizzatore_);

  // Azioni Lista Staff Evento
  const staffListEl = document.getElementById('orgListaStaffEvento');
  if (staffListEl) {
    staffListEl.addEventListener('change', (e) => {
      const roleSel = e.target.closest('.js-org-staff-role-change');
      if (roleSel) {
        aggiornaStatoORuoloStaffOrg_(roleSel.dataset.staffId, { ruolo: roleSel.value });
      }
    });
    staffListEl.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('.js-org-copy-staff-code');
      if (copyBtn) {
        const code = copyBtn.dataset.code || '';
        if (code && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => showToast(`Codice ${code} copiato!`)).catch(() => showToast(`Codice: ${code}`));
        } else {
          showToast(`Codice operativo: ${code}`);
        }
        return;
      }
      const launchBtn = e.target.closest('.js-org-launch-staff');
      if (launchBtn) {
        avviaPostazioneStaffDaOrg_(launchBtn.dataset.staffId);
        return;
      }
      const toggleBtn = e.target.closest('.js-org-toggle-staff');
      if (toggleBtn) {
        aggiornaStatoORuoloStaffOrg_(toggleBtn.dataset.staffId, {});
        return;
      }
      const remBtn = e.target.closest('.js-org-remove-staff');
      if (remBtn) {
        rimuoviStaffEventoOrg_(remBtn.dataset.staffId);
      }
    });
  }

  // Vista Giorno di Gara Organizzatore
  document.getElementById('btnOrgRefreshGiornoGara')?.addEventListener('click', () => {
    ricaricaDatiOrganizzatore().then(() => showToast('Riepilogo Giorno di Gara aggiornato.'));
  });
  document.getElementById('orgGgQuickStationsBar')?.addEventListener('click', (e) => {
    const launchBtn = e.target.closest('.js-org-launch-staff');
    if (launchBtn) avviaPostazioneStaffDaOrg_(launchBtn.dataset.staffId);
  });
  document.getElementById('orgGgFilterChips')?.addEventListener('click', (e) => {
    const chip = e.target.closest('.gg-filter-chip');
    if (chip && chip.dataset.ggFilter) {
      APP_STATE.organizzatore.giornoGaraFilter = chip.dataset.ggFilter;
      renderGiornoGaraOrganizzatore_();
    }
  });
  document.getElementById('orgGgSearchInput')?.addEventListener('input', renderGiornoGaraOrganizzatore_);

  // Export Elenchi Operativi Giorno di Gara
  document.getElementById('btnExpGgAccreditatiXlsx')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('accreditati', 'xlsx'));
  document.getElementById('btnExpGgAccreditatiCsv')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('accreditati', 'csv'));
  document.getElementById('btnExpGgPesatiXlsx')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('pesati', 'xlsx'));
  document.getElementById('btnExpGgPesatiCsv')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('pesati', 'csv'));
  document.getElementById('btnExpGgGeneraleXlsx')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('generale', 'xlsx'));
  document.getElementById('btnExpGgGeneraleCsv')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('generale', 'csv'));

  // Modalità Operativa Staff (#sec-staffGara)
  document.getElementById('staffGaraLoginForm')?.addEventListener('submit', eseguiLoginStaffGara_);
  document.getElementById('btnStaffGaraBackHome')?.addEventListener('click', () => switchTab('home'));
  document.getElementById('btnStaffGaraExit')?.addEventListener('click', esciPostazioneStaffGara_);

  document.getElementById('btnStaffStartQrCam')?.addEventListener('click', avviaFotocameraQrStaff_);
  document.getElementById('btnStaffRetryQrCam')?.addEventListener('click', avviaFotocameraQrStaff_);
  document.getElementById('btnStaffStopQrCam')?.addEventListener('click', fermaFotocameraQrStaff_);

  const staffSearchInp = document.getElementById('staffManualSearchInput');
  if (staffSearchInp) {
    staffSearchInp.addEventListener('input', renderRisultatiRicercaManualeStaff_);
    staffSearchInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const raw = staffSearchInp.value.trim();
        if (!raw) return;
        const matches = getFilteredStaffAthleteList_();
        if (matches.length === 1) {
          selezionaAtletaOperativoStaff_(matches[0].id, true);
          showToast(`Selezionato: ${matches[0].cognome} ${matches[0].nome}`);
        } else {
          gestisciScansioneOCodiceAtletaStaff_(raw, false);
        }
      }
    });
  }
  document.getElementById('btnStaffClearSearch')?.addEventListener('click', () => {
    if (staffSearchInp) {
      staffSearchInp.value = '';
      renderRisultatiRicercaManualeStaff_();
      staffSearchInp.focus();
    }
  });

  document.getElementById('staffStationQuickFilters')?.addEventListener('click', (e) => {
    const chip = e.target.closest('.gg-filter-chip');
    if (chip && chip.dataset.staffFilter && APP_STATE.staffGara) {
      APP_STATE.staffGara.listFilter = chip.dataset.staffFilter;
      renderPostazioneOperativaStaff_();
    }
  });

  document.getElementById('staffManualResultsList')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.staff-athlete-pick-btn');
    if (btn && btn.dataset.iscrId) {
      selezionaAtletaOperativoStaff_(btn.dataset.iscrId, true);
    }
  });

  const opCardWrap = document.getElementById('staffAtletaCardWrap');
  if (opCardWrap) {
    opCardWrap.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'staffPesoInputKg') {
        _staffPesoManualEsitoOverride = '';
        aggiornaPreviewConfrontoPesoLiveStaff_();
      }
    });
    opCardWrap.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'staffPesoInputKg' && e.key === 'Enter') {
        e.preventDefault();
        salvaPesoUfficialeDaPostazioneStaff_();
      }
    });
    opCardWrap.addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (!target) return;
      if (target.id === 'btnStaffConfermaAccredito') {
        salvaAccreditoDaPostazioneStaff_(true);
      } else if (target.id === 'btnStaffAnnullaAccredito') {
        salvaAccreditoDaPostazioneStaff_(false);
      } else if (target.id === 'btnStaffEsitoInPeso' || target.id === 'btnStaffEsitoFuoriPeso') {
        _staffPesoManualEsitoOverride = target.dataset.esito || '';
        document.getElementById('btnStaffEsitoInPeso')?.classList.toggle('active', _staffPesoManualEsitoOverride === 'IN_PESO');
        document.getElementById('btnStaffEsitoFuoriPeso')?.classList.toggle('active', _staffPesoManualEsitoOverride === 'FUORI_PESO');
        aggiornaPreviewConfrontoPesoLiveStaff_();
      } else if (target.id === 'btnStaffSalvaPeso') {
        salvaPesoUfficialeDaPostazioneStaff_();
      } else if (target.id === 'btnStaffNextAtleta') {
        if (APP_STATE.staffGara) APP_STATE.staffGara.selectedIscrizioneId = '';
        _staffLastUnregisteredScan = null;
        _staffPesoManualEsitoOverride = '';
        renderRisultatiRicercaManualeStaff_();
        renderSchedaOperativaAtletaStaff_();
        document.querySelector('.staff-scanner-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
}
