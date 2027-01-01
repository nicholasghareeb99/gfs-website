/* Ghareeb intake: validated browser requests go to Netlify Forms.
 * Deploy with _netlify-forms.html and the submission-created function together.
 * Netlify retains the receipt and emails the office; the verified event writes
 * the existing Firestore collections. Browser success means receipt accepted,
 * not appointment confirmed or customer email delivered.
 */

(function() {
  'use strict';

  const CFG = {
    // Legacy runtime settings are accepted for compatibility; intake now uses Netlify.
    // Existing backup keys are retained to recover unsent requests.
    localBackupKey: 'gfs_leads_backup',
  };

  // Allow runtime override
  if (window.GFS_LEADS_CONFIG) Object.assign(CFG, window.GFS_LEADS_CONFIG);

  // ---- UTM & SOURCE TRACKING -----------------------------------
  const clickKeys = ['gclid','gbraid','wbraid','fbclid'];
  const campaignKeys = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'];
  const reportingKeys = ['gfs_campaign_id','gfs_adgroup_id','gfs_ad_id','gfs_geo_physical','gfs_geo_interest'];
  const advertisingKeys = [...clickKeys,...reportingKeys];
  const attributionKeys = [...advertisingKeys, ...campaignKeys];
  let attributionMemory = {}, attributionStorageFailed = false;
  function cleanAttribution(value) {
    const out = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    for (const key of [...attributionKeys,'landing_page','landing_at','touch_page','touch_at']) {
      const text = value[key], limit = clickKeys.includes(key) ? 2048 : campaignKeys.includes(key) ? 200 : 300;
      if (typeof text !== 'string' || !text || text.length > limit || /[\u0000-\u001f\u007f]/.test(text)) continue;
      if (clickKeys.includes(key) && /\s/.test(text)) continue;
      if (reportingKeys.includes(key) && window.GFSTrackingPolicy?.validAttributionId(key,text)!==true) continue;
      if (key.endsWith('_page')) { if (text.startsWith('/') && !text.startsWith('//') && !text.includes('\\')) out[key] = text.split(/[?#]/)[0]; }
      else if (key.endsWith('_at')) { if (/^\d{4}-\d{2}-\d{2}T.*Z$/.test(text) && Number.isFinite(Date.parse(text))) out[key] = text; }
      else out[key] = text;
    }
    return out;
  }
  function attributionAllowed(){return window.GFSTrackingPolicy?.anyAllowed()===true;}
  function adsAllowed(){return window.GFSTrackingPolicy?.allowed('advertising')===true;}
  function scrubAdvertising(value){const out={...value};if(!adsAllowed())for(const key of advertisingKeys)delete out[key];return out;}
  function captureAttribution() {
    if(!attributionAllowed()){attributionMemory={};try{sessionStorage.removeItem('gfs_attribution');}catch{}return;}
    let existing = {};
    try { existing = scrubAdvertising(cleanAttribution(JSON.parse(sessionStorage.getItem('gfs_attribution') || '{}'))); }
    catch { attributionStorageFailed = true; }
    const params = new URLSearchParams(window.location.search), incoming = {};
    const newTouch = attributionKeys.some(key => params.has(key));
    for (const key of attributionKeys) {
      const values = params.getAll(key);
      if (values.length === 1 && (!advertisingKeys.includes(key)||adsAllowed())) incoming[key] = values[0];
    }
    const now = new Date().toISOString(), page = window.location.pathname.slice(0,300);
    // First observed page and the latest explicit campaign touch are distinct.
    // A new touch replaces the entire campaign bundle, never only its new keys.
    attributionMemory = newTouch ? {
      ...cleanAttribution(incoming), touch_page: page, touch_at: now,
      landing_page: existing.landing_page || page, landing_at: existing.landing_at || now
    } : { ...existing, landing_page: existing.landing_page || page, landing_at: existing.landing_at || now };
    try { sessionStorage.setItem('gfs_attribution', JSON.stringify(attributionMemory)); }
    catch { attributionStorageFailed = true; }
  }
  captureAttribution();

  function getAttribution() {
    if(!attributionAllowed())return {};
    if (!attributionStorageFailed) {
      try { attributionMemory = cleanAttribution(JSON.parse(sessionStorage.getItem('gfs_attribution') || JSON.stringify(attributionMemory))); }
      catch { attributionStorageFailed = true; }
    }
    return scrubAdvertising(attributionMemory);
  }

  // ---- BUILD LEAD PAYLOAD --------------------------------------
  // Strict compliance with deployed Firestore rules for the
  // `websiteLeads` collection:
  //   - Required: name (str ≤200), phone (str ≤200), status='new', source (str ≤100)
  //   - Optional: email (str ≤200), address (str ≤500), notes (str ≤2000),
  //               fenceType (str ≤200)
  //   - HARD LIMIT: ≤20 total fields per document (docUnder(20))
  //
  // Staff convert these intake records into jobs in the Executive app.
  // Compose a full name from whatever the form actually provides.
  // The contact, quote and booking forms collect firstName + lastName in
  // separate visible inputs alongside an EMPTY hidden `name` field. Nothing
  // ever combined them, so `name` arrived blank, validation rejected it, and
  // every one of those forms failed for real visitors.
  function resolveName(input) {
    const direct = (input.name || '').trim();
    if (direct) return direct;
    const first = (input.firstName || '').trim();
    const last = (input.lastName || '').trim();
    return (first + ' ' + last).trim();
  }

  // ---- HOW THE CUSTOMER WANTS TO BE REACHED --------------------
  // Every quote, ballpark and visit request has to say call, text or email.
  // The answer leads the notes, so it is the first thing shown in the
  // Executive app, and it gets its own line in the office notification email.
  const REACH = { call: 'Call', text: 'Text', email: 'Email' };
  const REACH_KEY = 'gfs_reach';
  function reachOf(input) { return REACH[String((input && input.contactMethod) || '').trim().toLowerCase()] || ''; }
  function oneLine(value, max) { return String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  function reachErrors(input) {
    const reach = reachOf(input);
    if (!reach) return ['Tell us the best way to reach you: call, text or email'];
    if (reach === 'Email' && !String(input.email || '').trim()) return ['Add your email address so we can email you'];
    return [];
  }
  function niceDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return oneLine(value, 30);
    try { return new Date(value + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); } catch { return value; }
  }
  // One readable line for the top of the office email and its subject.
  function gateCount(value) {
    return /^\d+\+$/.test(String(value)) ? Number(String(value).slice(0, -1)) : Number(value || 0);
  }
  function officeSummary(input, sections, priceRange) {
    const bits = [];
    if (input.date) bits.push(niceDate(input.date) + (input.time ? ', ' + oneLine(input.time, 40) : ''));
    if (input.projectType) bits.push(oneLine(input.projectType, 60));
    if (sections.length > 1) bits.push(sections.length + ' fence styles');
    else if (input.fenceStyle || input.fenceType) bits.push(oneLine(window.gfsDisplayStyle?.(input.fenceStyle) || input.fenceStyle || input.fenceType, 80));
    if (Number(input.linearFeet) > 0) bits.push(Number(input.linearFeet) + ' ft');
    if (input.height && sections.length <= 1) bits.push(oneLine(input.height, 10) + ' ft tall');
    const gates = [];
    if (gateCount(input.singleGates) > 0) gates.push(input.singleGates + ' walk');
    if (gateCount(input.doubleGates) > 0) gates.push(input.doubleGates + ' drive');
    if (gates.length) bits.push(gates.join(' + ') + (gates.length === 1 && /^1 /.test(gates[0]) ? ' gate' : ' gates'));
    if (input.removeOldFence) bits.push('remove old fence');
    if (input.timeline) bits.push(oneLine(input.timeline, 60));
    if (priceRange) bits.push('shown ' + priceRange);
    return bits.join(' \u00b7 ').slice(0, 300);
  }
  function drawingLine(geometry) {
    if (!geometry) return '';
    try {
      const drawing = JSON.parse(geometry), runs = Array.isArray(drawing.lines) ? drawing.lines.length : 0, gates = Array.isArray(drawing.gates) ? drawing.gates.length : 0;
      if (!runs) return '';
      return 'Customer drew ' + runs + ' fence run' + (runs === 1 ? '' : 's') + (gates ? ' and ' + gates + ' gate' + (gates === 1 ? '' : 's') : '') + ' on the map. Open the lead in the Executive app to see the sketch.';
    } catch { return ''; }
  }

  function buildLead(input) {
    const fullName = resolveName(input);
    const email = (input.email || '').trim().toLowerCase();
    const phone = normalizePhone(input.phone || '');
    const address = (input.address || '').trim();
    const rawNotes = (input.notes || '').trim();

    // Compile structured project info into a readable notes string.
    // The Executive app's lead inbox displays this as the project summary.
    const detail = [];
    const reach = reachOf(input), bestTime = oneLine(input.bestTime, 40);
    // A project with more than one fence style lists each part on its own line.
    const sections = String(input.sections || '').split('\n').map(line => oneLine(line, 200)).filter(Boolean).slice(0, 6);
    const multi = sections.length > 1;
    const siteNotes = (Array.isArray(input.siteNotes) ? input.siteNotes : String(input.siteNotes || '').split(/[;\n]/)).map(note => oneLine(note, 80)).filter(Boolean).slice(0, 12).join('; ');
    const priceRange = oneLine(input.priceRange, 60);
    const parentReceipt = input.source === 'ballpark-email-estimate' && typeof input.parentReceipt === 'string' && /^web_[a-zA-Z0-9_-]{16,80}$/.test(input.parentReceipt) ? input.parentReceipt : '';
    if (parentReceipt) detail.push(`Email follow-up to request: ${parentReceipt}`);
    if (reach)                 detail.push('Best way to reach: ' + reach + (bestTime ? ' (' + bestTime + ')' : ''));
    if (input.projectType)     detail.push(`Project: ${input.projectType}`);
    if (input.fenceType && !multi)  detail.push(`Fence: ${input.fenceType}`);
    if (input.fenceStyle && !multi) detail.push(`Style: ${window.gfsDisplayStyle?.(input.fenceStyle) || input.fenceStyle}`);
    if (input.linearFeet)      detail.push(`Length: ${input.linearFeet} ft` + (multi ? ' total' : ''));
    if (input.height && !multi)     detail.push(`Height: ${input.height} ft`);
    if (multi)                 detail.push('Fence sections: ' + sections.map((line, i) => '(' + (i + 1) + ') ' + line).join('; '));
    const gateBits = [];
    if (gateCount(input.singleGates) > 0) gateBits.push(`${input.singleGates} walk`);
    if (gateCount(input.doubleGates) > 0) gateBits.push(`${input.doubleGates} drive`);
    if (gateBits.length) detail.push(`Gates: ${gateBits.join(' + ')}`);
    if (input.removeOldFence) detail.push('Remove existing fence');
    if (input.timeline)        detail.push(`Timeline: ${input.timeline}`);
    if (siteNotes)             detail.push('Site notes: ' + siteNotes);
    if (input.heardFrom)       detail.push(`Source: ${input.heardFrom}`);
    const interest = window.GFSProjectContext?.get();
    if (interest) detail.push(`Project interest: ${interest.label}`);
    const projectDetail = detail.join(' · ');
    const compiledNotes = [projectDetail, rawNotes]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 1990);  // safe under the 2000-char rule cap

    // Attribution + page metadata as a single compact string.
    // Lives inside the notes-style fields to keep total field count low.
    // Put the link first so the server's existing metadata length cap cannot
    // trim it away. It is a reference, never authority to change that record.
    const meta = [input.source === 'ballpark-email-estimate' ? 'request_action=email_estimate' : '', parentReceipt ? 'parent_receipt=' + encodeURIComponent(parentReceipt) : '', attributionMeta()].filter(Boolean).join(' | ');

    // FINAL DOCUMENT — exactly the shape your rules validate.
    // Field count: name, phone, status, source, email, address,
    // notes, fenceType, fenceStyle, linearFeet, height, singleGates,
    // doubleGates, timeline, geometry, meta, createdAt, createdAtMs plus optional photo = 19 fields
    return {
      // Required (rules enforce these)
      name: fullName.slice(0, 200),
      phone: phone.slice(0, 50),
      status: 'new',                     // MUST be 'new' (rule literal)
      source: (input.source || 'website').slice(0, 100),
      // Optional but rule-validated
      email,
      address: address.slice(0, 500),
      notes: compiledNotes,
      fenceType: (input.fenceType || '').slice(0, 200),
      // Structured project data (no rule restrictions, helps owner triage)
      fenceStyle: input.fenceStyle || '',
      linearFeet: input.linearFeet ? Number(input.linearFeet) : null,
      height: input.height || '',
      singleGates: gateCount(input.singleGates),
      doubleGates: gateCount(input.doubleGates),
      timeline: input.timeline || '',
      // Drawn fence geometry from the ballpark map (JSON string of
      // {lat,lng} lines + gates) — the Exec app rebuilds the sketch
      // from this. Empty string when the customer typed a length
      // instead of drawing. Field 18 of 20 allowed.
      photo: typeof input.photo === 'string' ? input.photo : '',
      geometry: typeof input.geometry === 'string' ? input.geometry : '',
      // Attribution + page (single field to stay under 20)
      meta: meta,
      // Timestamps
      createdAt: new Date().toISOString(),
      createdAtMs: Date.now(),
      // Office-email fields. Netlify lists these in the notification email.
      // The intake function copies only the fields above into Firestore, so
      // the Executive app record keeps its existing shape; everything staff
      // need there is already written into `notes`.
      best_way_to_reach: reach,
      best_time_to_reach: bestTime,
      summary: officeSummary(input, sections, priceRange),
      price_range_shown: priceRange,
      ...(input.pricingProject ? { pricing_project: input.pricingProject } : {}),
      ...(input.source === 'ballpark-email-estimate' && input.estimateEmailOptIn === true ? { estimate_email_opt_in: 'yes' } : {}),
      fence_sections: sections.join('\n'),
      site_notes: siteNotes,
      heard_from: oneLine(input.heardFrom, 80),
      // No links are added to the submission: a web address in a form post
      // can count against it in spam filtering, and a lost lead costs more
      // than a shortcut. Phone mail apps already make the street address
      // above tappable.
      map_drawing: drawingLine(typeof input.geometry === 'string' ? input.geometry : ''),
    };
  }

  // Fields worked out at send time for the office email only: a subject that
  // says who and what at a glance, where the visitor came from in plain
  // words, the page the form was on and the local time it was sent.
  function officeEmailFields(record, kind) {
    try {
      const values = {};
      for (const part of String(record.meta || '').split(' | ')) {
        const at = part.indexOf('='); if (at < 1) continue;
        try { values[part.slice(0, at)] = decodeURIComponent(part.slice(at + 1)); } catch {}
      }
      const page = oneLine(values.page || location.pathname, 120);
      const label = values.request_action === 'email_estimate' ? 'Emailed estimate request'
        : values.request_action === 'project_update' ? 'Project update'
        : kind === 'booking' ? 'Visit request'
        : kind === 'ballpark' ? 'Ballpark lead'
        : /^\/contact\//.test(page) ? 'Website message' : 'Quote request';
      const wants = ({ Call: 'wants a call', Text: 'wants a text', Email: 'wants an email' })[record.best_way_to_reach] || '';
      // Who, how to reach them, and the first two facts. The rest is in the email body.
      const gist = oneLine(record.summary, 300).split(' \u00b7 ').slice(0, 2).join(' \u00b7 ');
      let subject = [label + ': ' + oneLine(record.name, 60), wants, gist].filter(Boolean).join(' \u00b7 ');
      if (subject.length > 140) subject = subject.slice(0, 139).replace(/[\s\u00b7]+$/, '') + '\u2026';
      let from = values.gclid || values.gbraid || values.wbraid ? 'Google Ads' : values.fbclid ? 'Facebook' : values.utm_source ? values.utm_source + (values.utm_medium ? ' / ' + values.utm_medium : '') : '';
      if (!from && values.ref) { try { const host = new URL(values.ref).hostname.replace(/^www\./, ''); if (host !== location.hostname.replace(/^www\./, '')) from = host; } catch {} }
      if (!from) from = 'Direct visit, or not recorded';
      if (values.utm_campaign) from += ' \u00b7 campaign ' + values.utm_campaign;
      if (values.landing_page) from += ' \u00b7 first page ' + values.landing_page;
      let submitted = '';
      try { submitted = new Date(record.createdAtMs || Date.now()).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET'; } catch {}
      return { subject, came_from: oneLine(from, 240), page, submitted };
    } catch { return {}; }
  }

  function attributionMeta(){
    const attr=getAttribution()||{},parts=[];
    // Keep complete click IDs before descriptive campaign data. One bounded
    // metadata field preserves compatibility with the existing intake schema.
    for(const key of ['gclid','gbraid','wbraid','fbclid']){const value=String(attr[key]||'');if(value&&value.length<=2048)parts.push(key+'='+encodeURIComponent(value));}
    for(const key of reportingKeys)if(attr[key])parts.push(key+'='+attr[key]);
    for(const key of ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'])if(attr[key])parts.push(key+'='+encodeURIComponent(String(attr[key]).slice(0,200)));
    parts.push('page='+encodeURIComponent(location.pathname.slice(0,300)));
    if(attr.landing_page)parts.push('landing_page='+encodeURIComponent(String(attr.landing_page).slice(0,300)));
    if(attr.landing_at)parts.push('landing_at='+encodeURIComponent(String(attr.landing_at).slice(0,40)));
    if(attr.touch_page)parts.push('touch_page='+encodeURIComponent(String(attr.touch_page).slice(0,300)));
    if(attr.touch_at)parts.push('touch_at='+encodeURIComponent(String(attr.touch_at).slice(0,40)));
    const interest=window.GFSProjectContext?.get();
    if(interest)parts.push('project_intent='+encodeURIComponent(interest.intent));
    if(document.referrer)try{const ref=new URL(document.referrer);parts.push('ref='+encodeURIComponent((ref.origin+ref.pathname).slice(0,300)));}catch{}
    const privacy=window.GFSConsent?.snapshot();
    parts.push('privacy_context='+ (window.GFSTrackingPolicy?.contextAllowed()?'public':'excluded'));
    parts.push('privacy_state='+ (privacy?.choiceId?'browser_choice_unverified':'not_recorded'));
    // Never describe an opt-out default as explicit consent. Old requests
    // without this marker (including GPC requests) stay unmeasured.
    if(privacy?.authority==='not_recorded' && privacy.analytics && privacy.advertising)
      parts.push('privacy_default_on='+encodeURIComponent(privacy.noticeVersion));
    if(privacy?.choiceId){parts.push('privacy_choice_id='+encodeURIComponent(privacy.choiceId),'privacy_notice='+encodeURIComponent(privacy.noticeVersion),'privacy_recorded_at_client='+privacy.recordedAtClient,'privacy_analytics='+ (privacy.analytics?'granted':'denied'),'privacy_ads_measurement='+ (privacy.advertising?'granted':'denied'),'privacy_ad_personalization=denied');}
    return parts.join(' | ');
  }

  function normalizePhone(p) {
    const input = p.trim();
    if (!/^\+?[\d().\s-]+$/.test(input)) return '';
    const phone = input.replace(/[^\d+]/g, '');
    return /^(?:\d{10}|\+?1\d{10}|\+[2-9]\d{9,14})$/.test(phone) ? phone : '';
  }

  // ---- VALIDATION ----------------------------------------------
  // These MUST match the field names buildLead() produces (name/phone/email).
  // They previously read customerName/customerPhone/customerEmail, which
  // buildLead never sets — so every submission failed validation and no lead
  // could ever be captured from the website.
  function validate(lead) {
    const errors = [];
    if (!lead.name || lead.name.length < 2) errors.push('Name is required');
    if (!normalizePhone(lead.phone || '')) errors.push('Valid phone number is required');
    if (lead.email && (lead.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email))) errors.push('Email is invalid');
    if (lead.photo && (lead.photo.length > 380000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(lead.photo))) errors.push('Choose a smaller JPG, PNG, or WebP photo');
    if (lead.geometry) {
      try {
        if (lead.geometry.length > 45000) throw Error('size');
        const drawing = JSON.parse(lead.geometry);
        const validPoint = p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
        if (!drawing || !Array.isArray(drawing.lines) || drawing.lines.length > 100 || drawing.lines.some(line => !Array.isArray(line) || line.length < 2 || !line.every(validPoint)) || drawing.lines.flat().length > 3000 || (drawing.gates !== undefined && (!Array.isArray(drawing.gates) || drawing.gates.length > 200 || drawing.gates.some(gate => !validPoint(gate) || (gate.type !== undefined && !['walk','drive'].includes(gate.type)))))) throw Error('drawing');
      } catch { errors.push('Please simplify or redraw the fence layout before sending. Your drawing has not been submitted.'); }
    }
    return errors;
  }

  // ---- SUBMIT LEAD ---------------------------------------------

  // Netlify retains the submission and emails the office. Its verified event
  // creates the matching Firestore intake independently of the visitor's browser.
  const inflight=new Map();
  // Requests not yet confirmed, kept in this tab's memory too: when this browser cannot save (storage blocked or
  // full), a retry of the same request must still send the same receipt id, or a request whose reply
  // was lost would reach the office twice. Cleared when confirmed; never outlives the tab.
  const memoryPending=new Map();
  function readPending(key){try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows:[];}catch{return[];}}
  function intakeFingerprint(kind, record, legacy = false) {
    const fields = [kind,record.name,record.phone,record.email,record.address,record.notes,record.geometry,record.photo,record.date,record.time];
    if (!legacy && (record.pricing_project || record.price_range_shown)) fields.push(record.pricing_project || '', record.price_range_shown || '');
    if (record.estimate_email_opt_in) fields.push(record.estimate_email_opt_in);
    return JSON.stringify(fields);
  }
  // The first paragraph is generated from the project answers. What the
  // visitor types after it can change while the original is still pending.
  function retryFingerprint(kind, record) {
    const notes = (record.notes || '').split('\n\n')[0];
    return intakeFingerprint(kind, {...record, notes});
  }

  const checkingKey = 'gfs-checking-v1:' + location.pathname;
  function activeCheck() {
    try { return JSON.parse(sessionStorage.getItem(checkingKey)); } catch { return null; }
  }
  function finishCheck(id) {
    try { if (activeCheck()?.id === id) sessionStorage.removeItem(checkingKey); } catch {}
  }
  async function confirmedIntake(row, poll) {
    const receipt = 'web_' + row.id;
    const confirm = row.kind === 'booking' ? 'booking' : 'estimate';
    // After a POST the office may still be writing. Before a POST, only a
    // matching "waiting" reply authorizes another attempt at delivery.
    for (const delay of poll ? [0, 600, 1500, 3000, 4000, 5000] : [0]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      let response, result;
      try {
        response = await fetch('/.netlify/functions/ballpark-price', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({confirm, receipt}), signal: AbortSignal.timeout(6000)
        });
        if (poll && (response.status === 408 || response.status === 429 || response.status >= 500)) continue;
        result = await response.json();
      } catch (error) {
        // A fetch rejection or interrupted body read is transient. A
        // completed reply with invalid JSON is not an office receipt.
        if (poll && (!response || ['TypeError', 'TimeoutError', 'AbortError', 'NetworkError'].includes(error?.name))) continue;
        throw error;
      }
      if (response.ok && result?.received === receipt) return true;
      if (response.status !== 409 || result?.waiting !== receipt) throw Error('Confirmation unavailable');
    }
    return false;
  }
  function waitingMessage(sent, durable) {
    const state = sent
      ? 'We sent your request but could not confirm it yet. You can check again or call (419) 214-2107.'
      : 'Please retry with the same reference or call (419) 214-2107.';
    return 'Waiting for confirmation. ' + state + (durable
      ? ' Your details are saved in this browser.'
      : ' Your details are kept only in this open tab. Closing or reloading it loses them.');
  }
  async function reuseReceipt(result, kind) {
    if (result.sync === 'confirmed') return result;
    // Older tabs saved a reference on transport success alone. Check it
    // without ever making another submission for that reference.
    try {
      if (await confirmedIntake({id:result.id.slice(4), kind}, false)) {
        window.GFSRequestFlow?.confirmSaved?.(result.flowId, result.id);
        return {...result, sync:'confirmed'};
      }
    } catch { /* Keep the same reference for the next check. */ }
    return {ok:false, errors:['Waiting for confirmation. Please retry or call (419) 214-2107.']};
  }
  function acceptedIntake(row, noteChanged = false) {
    if (row.kind === 'booking') {
      // Only the accepted record knows the day and hour that reached the office.
      try {
        document.dispatchEvent(new CustomEvent('gfs-visit-requested', {
          detail: {date:row.record.date, time:row.record.time}
        }));
      } catch {}
    }
    memoryPending.delete(row.id);
    try {
      const current = pendingRows();
      if (current.some(item => item?.id === row.id)) {
        localStorage.setItem(pendingKey, JSON.stringify(current.filter(item => item?.id !== row.id)));
      }
    } catch {}
    return {ok:true, id:'web_'+row.id, receipt:'netlify', sync:'confirmed', acceptedRecord:row.record, acceptedKey:row.flowKey, noteChanged};
  }
  async function routeIntake(record,kind,requestScope={}){
    const baseFingerprint=intakeFingerprint(kind,record);
    const scopeSuffix=requestScope.scope?'|flow='+requestScope.scope:'';
    const fingerprint=baseFingerprint+scopeSuffix;
    const legacyFingerprint=intakeFingerprint(kind,record,true)+scopeSuffix;
    const matchesPricing=row=>(row.record.pricing_project||'')===(record.pricing_project||'')&&(row.record.price_range_shown||'')===(record.price_range_shown||'');
    const project = retryFingerprint(kind, record);
    const retryKey = project + scopeSuffix;
    if(inflight.has(retryKey))return inflight.get(retryKey);
    const run=(async()=>{
      const storageKey='gfs-intake-pending-v1';const pending=readPending(storageKey),remembered=[...memoryPending.values()];
      const find=test=>pending.find(test)||remembered.find(test);
      const matches=x=>x.fingerprint===fingerprint||(x.record&&x.fingerprint===legacyFingerprint&&matchesPricing(x));
      let row=requestScope.retryId?find(x=>x.id===requestScope.retryId&&matches(x)):find(matches);
      if(requestScope.retryId&&!row)return{ok:false,errors:['This saved request changed or is no longer pending. Review the form before sending.']};
      if(!row&&requestScope.scope&&requestScope.legacyRecoveryAllowed)row=find(x=>x.fingerprint===baseFingerprint);
      // Keep the exact original submission and attribution. Never collapse
      // different projects, visit times, drawings or displayed ranges.
      if (!row) row = find(x => x?.kind === kind && recoveryScope(x) === (requestScope.scope || '') &&
        x.record.source === record.source && retryFingerprint(kind, x.record) === project);
      // The form's current project owns its outstanding receipt, even when
      // contact or project answers change. Never infer that from contact
      // details alone or apply it to an explicit new project or email request.
      if (!row && requestScope.flowId && requestScope.scope === requestScope.flowId &&
          record.source !== 'ballpark-email-estimate') {
        row = find(x => x?.kind === kind && x.record?.source === record.source &&
          recoveryScope(x) === requestScope.flowId);
      }
      const changesUnsent = Boolean(row && row.flowKey && requestScope.key &&
        row.flowKey !== requestScope.key && retryFingerprint(kind,row.record) !== project);
      const retrying = Boolean(row);
      if(!row){row={id:crypto.randomUUID(),kind,record,fingerprint,at:Date.now(),origin:location.origin};if(requestScope.flowId&&/^[a-f0-9]{64}$/.test(requestScope.key||''))row.flowKey=requestScope.key;}
      memoryPending.delete(row.id);memoryPending.set(row.id,row);while(memoryPending.size>25)memoryPending.delete(memoryPending.keys().next().value);
      if(!pending.some(x=>x.id===row.id))pending.push(row);
      // Durable only when the row was written AND reads back; otherwise it lives in this tab's memory alone.
      let durable=false;
      try{localStorage.setItem(storageKey,JSON.stringify(pending.slice(-25)));durable=readPending(storageKey).some(x=>x&&x.id===row.id);}catch{durable=false;}
      // An ambiguous prior acknowledgement must retry the same receipt payload,
      // including its original acquisition, rather than attach a later visit.
      const submittedRecord=row.record;
      if(submittedRecord&&!adsAllowed()&&window.GFSConsent)submittedRecord.meta=window.GFSConsent.redactMeta(submittedRecord.meta);
      if(!submittedRecord||validate(submittedRecord).length)return{ok:false,errors:['This saved request needs review. Re-enter your details before retrying.']};
      const fields={'form-name':'gfs-'+kind,gfs_contract:'gfs-intake-v1',intake_kind:kind,submission_id:row.id,'bot-field':'',...officeEmailFields(submittedRecord,kind),...submittedRecord};
      delete fields.photo;
      delete fields.status; // The intake function sets the office status.
      let body=new URLSearchParams(fields).toString(),headers={'Content-Type':'application/x-www-form-urlencoded'};
      if(submittedRecord.photo){
        const [prefix,encoded]=submittedRecord.photo.split(','),binary=atob(encoded),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
        body=new FormData();for(const [key,value] of Object.entries(fields))body.append(key,String(value??''));
        body.append('photo',new Blob([bytes],{type:prefix.slice(5,prefix.indexOf(';'))}),'customer-property.'+(prefix.includes('jpeg')?'jpg':prefix.includes('png')?'png':'webp'));headers={};
      }
      const noteChanged = submittedRecord.notes !== record.notes;
      let sent = false;
      try{
        // A lost reply may follow a successful write. Check before resending.
        if (!retrying || !await confirmedIntake(row, false)) {
          const response=await fetch('/_netlify-forms.html',{method:'POST',headers,body,signal:AbortSignal.timeout(18000)});
          if (!response.ok) throw Error('Delivery unavailable');
          sent = true;
          if (durable && requestScope.flowId) {
            try { sessionStorage.setItem(checkingKey, JSON.stringify({id:row.id, at:Date.now()})); } catch {}
          }
          if (!await confirmedIntake(row, true)) throw Error('Still waiting');
        }
        return {...acceptedIntake(row, noteChanged), changesUnsent};
      }catch{
        // The reply may have been lost after the office received it: a retry from here sends the same receipt id.
        return {ok:false,pendingRetention:durable?'browser':'tab',errors:[waitingMessage(sent, durable)]};
      } finally {
        finishCheck(row.id);
      }
    })();inflight.set(retryKey,run);try{return await run;}finally{inflight.delete(retryKey);}
  }
  async function submitRecordWithFlow(record,kind,options={}){
    let prepared={record,kind,track:record.source!=='ballpark-email-estimate'&&!/(?:request_action=)(?:email_estimate|appointment_request|project_update)(?:\s*\||$)/.test(record.meta||'')};
    try{if(window.GFSRequestFlow)prepared=await window.GFSRequestFlow.prepare(record,kind,options);}catch{return{ok:false,errors:['We could not prepare this project request. Please retry or call our office.']};}
    if(prepared.decision)return{ok:false,requiresDecision:prepared.decision,errors:prepared.errors};
    if(prepared.reuse)return reuseReceipt(prepared.reuse,kind);
    let delivered;
    try{delivered=await routeIntake(prepared.record,kind,prepared);}catch{window.GFSRequestFlow?.cancel(prepared);return{ok:false,errors:['This request could not be confirmed. Please retry or call our office.']};}
    return finishSubmission(prepared, delivered);
  }
  function finishSubmission(prepared, delivered) {
    const {acceptedRecord,acceptedKey,...receipt}=delivered;
    // Commit the original answers, never the edited note that stayed here.
    if (acceptedKey && /^[a-f0-9]{64}$/.test(acceptedKey)) prepared.key = acceptedKey;
    const result=window.GFSRequestFlow?window.GFSRequestFlow.commit(prepared,receipt,acceptedRecord):receipt;
    measureAccepted(result,prepared,acceptedRecord,prepared.kind);
    return result;
  }
  const filledHoneypot = input => String(input?.['bot-field'] ?? '').trim().length > 0;
  const honeypotFailure = () => ({ ok: false, errors: ['We could not send this request. Please try again or call (419) 214-2107.'] });
  async function submit(input,options={}){
    if (filledHoneypot(input)) return honeypotFailure();
    // An emailed-estimate follow-up is itself a request to be emailed.
    const emailFollowup = input?.source === 'ballpark-email-estimate';
    if (emailFollowup) input = { ...input, contactMethod: 'Email' };
    const reachIssue=reachErrors(input||{});if(reachIssue.length)return{ok:false,errors:reachIssue,field:'contactMethod'};
    const lead=buildLead(input),errors=validate(lead);if(errors.length)return{ok:false,errors};
    if (!emailFollowup) rememberReach(input);
    return submitRecordWithFlow(lead,/ballpark/i.test(lead.source)?'ballpark':'estimate',options);
  }

  // ---- ANALYTICS -----------------------------------------------
  const receiptPattern = /^web_[a-zA-Z0-9_-]{16,80}$/;
  const conversionKey = 'gfs-conversion-invocations-v2', conversionTTL = 30*60*1000;
  let conversionTimer = null, conversionPolls = 0;
  function ownerTraffic(){try{return localStorage.getItem('gfs_owner')==='1';}catch{return false;}}
  function publicTrackingHost(){return ['ghareebfencingsolutions.com','www.ghareebfencingsolutions.com','ghareebfence.com','www.ghareebfence.com'].includes(location.hostname)&&window.GFSTrackingPolicy?.contextAllowed()===true;}
  // A cached policy without the default-on check can only verify saved choices.
  function matchesReceipt(permissions){
    if(window.GFSTrackingPolicy.matchesReceipt)return window.GFSTrackingPolicy.matchesReceipt(permissions);
    const choice=window.GFSConsent?.snapshot();
    return choice?.choiceId && choice.choiceId===permissions.choiceId && choice.noticeVersion===permissions.noticeVersion;
  }
  let conversions = [], legacyReceipts = [];
  function eventCampaign(values){
    return window.GFSTrackingPolicy?.eventCampaign?.(values)||{};
  }
  function restoreConversion(row){
    // A previous page or release may have queued unscreened campaign text.
    const attr=row.event.attribution;
    row.event.attribution={...eventCampaign(attr),googlePaid:!!attr?.googlePaid,facebook:!!attr?.facebook};
    const campaign=eventCampaign(row.data);
    for(const key of campaignKeys)delete row.data[key];
    Object.assign(row.data,campaign);
    return row;
  }
  function refreshConversions(){
    // Back/forward cache restores the old heap, while sessionStorage reflects
    // what later pages already attempted. Merge before sending OR persisting.
    if(!window.GFSTrackingPolicy?.anyAllowed())return;
    try{
      const legacy=JSON.parse(sessionStorage.getItem('gfs_conversion_receipts')||'[]');
      if(Array.isArray(legacy))legacyReceipts=legacy.filter(id=>receiptPattern.test(id));
      const saved=JSON.parse(sessionStorage.getItem(conversionKey)||'[]');
      if(!Array.isArray(saved))return;
      const byId=new Map(conversions.map(row=>[row.receipt,row]));
      for(const row of saved.slice(-100)){
        if(row?.version!==2 || !receiptPattern.test(row.receipt||'') || row.host!==location.hostname ||
          !Number.isFinite(row.at) || row.at>Date.now() || Date.now()-row.at>=conversionTTL ||
          row.event?.receipt!==row.receipt || row.data?.transaction_id!==row.receipt ||
          typeof row.permissions?.analytics!=='boolean' || typeof row.permissions?.advertising!=='boolean' ||
          !matchesReceipt(row.permissions))continue;
        const prior=byId.get(row.receipt);
        if(!prior)byId.set(row.receipt,restoreConversion(row));
        else {
          prior.invocations={...prior.invocations,...row.invocations};
          if(row.ads)prior.ads=row.ads;
        }
      }
      conversions=[...byId.values()].filter(row=>!legacyReceipts.includes(row.receipt) &&
        row.at<=Date.now() && Date.now()-row.at<conversionTTL && matchesReceipt(row.permissions)).slice(-100);
    }catch{} // Storage may be unavailable. Keep this page's in-memory flags.
  }
  refreshConversions();
  // Restore captured receipt context for first-party analytics after navigation.
  const restoredReceipts=window.GFS_ACCEPTED_RECEIPTS=window.GFS_ACCEPTED_RECEIPTS||[];
  for(const row of conversions)if(!restoredReceipts.some(event=>event.receipt===row.receipt))restoredReceipts.push(JSON.parse(JSON.stringify(row.event)));
  if(restoredReceipts.length>100)restoredReceipts.splice(0,restoredReceipts.length-100);
  function persistConversions(){try{sessionStorage.setItem(conversionKey,JSON.stringify(conversions));}catch{}}
  function receiptContext(lead,receipt,kind){
    const values={};
    for(const part of String(lead.meta||'').split(' | ')){
      const at=part.indexOf('='),key=part.slice(0,at);
      if(![...attributionKeys,'page','ref'].includes(key))continue;
      try{values[key]=decodeURIComponent(part.slice(at+1));}catch{}
    }
    const clean=cleanAttribution(values),attribution=eventCampaign(clean);
    attribution.googlePaid=Boolean(clean.gclid||clean.gbraid||clean.wbraid);
    attribution.facebook=Boolean(clean.fbclid);
    let ref='';try{ref=new URL(values.ref).hostname.slice(0,80);}catch{}
    const submittedPath=typeof values.page==='string'&&values.page.startsWith('/')&&!values.page.startsWith('//')&&!values.page.includes('\\')?values.page.split(/[?#]/)[0]:location.pathname;
    return {receipt,type:kind,label:String(lead.source||'website').slice(0,100),path:submittedPath.slice(0,300),attribution,ref,at:Date.now(),trackingAllowed:!window.GFSTrackingPolicy||(window.GFSTrackingPolicy.safeUrl(values.page||submittedPath)&&(!values.ref||window.GFSTrackingPolicy.safeUrl(values.ref)))};
  }
  function attemptConversion(row,platform,send){
    row.invocations=row.invocations||{};
    if(row.invocations[platform])return;
    // Record before invocation: a throwing tag may already have queued its event.
    // Never equate invocation with platform acceptance or blindly resend it.
    row.invocations[platform]='attempted';persistConversions();
    try{send();row.invocations[platform]='invoked';}catch{row.invocations[platform]='uncertain';}
    persistConversions();
  }
  function flushConversionEvents(){
    if(!publicTrackingHost()||ownerTraffic())return;
    refreshConversions();
    for(const row of conversions){
      if(!matchesReceipt(row.permissions))continue;
      if(legacyReceipts.includes(row.receipt))continue; // Legacy markers cannot identify which platforms ran.
      if(window.GFSTrackingPolicy&&(!window.GFSTrackingPolicy.safeUrl(row.event.path)||!window.GFSTrackingPolicy.safeFields(row.data)))continue;
      if(row.permissions.analytics&&window.GFSTrackingPolicy.allowed('analytics')){
        if(typeof window.GFS_ANALYTICS?.logEvent==='function')attemptConversion(row,'ga',()=>window.GFS_ANALYTICS.logEvent('generate_lead',{...row.data}));
        // A global gtag may belong only to Ads. Keep GA pending until the
        // Firebase Analytics instance can route this receipt to its GA4 stream.
      }
      if(!row.permissions.advertising||!adsAllowed())continue;
      if(!window.GFSAdsTag?.ready())continue;
      const config=window.GFSAdsTag.config();
      if(!row.ads && config){
        row.ads={send_to:config.conversionId+'/'+config.label,transaction_id:row.receipt};
        if(Number.isFinite(config.value)&&config.value>=0){row.ads.value=config.value;row.ads.currency='USD';}
        persistConversions();
      }
      if(row.ads && typeof window.gtag==='function')attemptConversion(row,'ads',()=>window.gtag('event','conversion',{...row.ads}));
      // Meta measurement remains off pending its account and data-use review.
    }
    // Bounded readiness polling. Integrations may also dispatch gfs-tracking-ready
    // or call retryConversionEvents when a tag/configuration becomes available.
    const pending=conversions.some(row=>!legacyReceipts.includes(row.receipt)&&((row.permissions.analytics&&window.GFSTrackingPolicy.allowed('analytics')&&!row.invocations?.ga)||(row.permissions.advertising&&adsAllowed()&&!row.invocations?.ads)));
    if(pending && conversionTimer===null && conversionPolls<12 && typeof setTimeout==='function'){
      conversionPolls++;
      conversionTimer=setTimeout(()=>{conversionTimer=null;flushConversionEvents();},5000);
    }
  }
  function retryConversionEvents(){conversionPolls=0;flushConversionEvents();}
  for(const name of ['load','pageshow','online','gfs-firebase-ready','gfs-tracking-ready'])window.addEventListener?.(name,retryConversionEvents);
  document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='visible')retryConversionEvents();});

  function recordPermissions(record){
    const fields={},duplicates=new Set();
    for(const part of String(record.meta||'').split(' | ')){const at=part.indexOf('='),key=part.slice(0,at);if(!key.startsWith('privacy_'))continue;if(Object.hasOwn(fields,key))duplicates.add(key);try{fields[key]=decodeURIComponent(part.slice(at+1));}catch{duplicates.add(key);}}
    const choice=window.GFSConsent?.snapshot();
    if(fields.privacy_state==='not_recorded'){
      const permissions={choiceId:null,noticeVersion:fields.privacy_default_on,defaultOn:true};
      const eligible=duplicates.size===0 && fields.privacy_context==='public' &&
        Object.keys(fields).length===3 && matchesReceipt(permissions);
      return {...permissions,analytics:eligible&&window.GFSTrackingPolicy.allowed('analytics'),advertising:eligible&&adsAllowed()};
    }
    const sameChoice=duplicates.size===0&&fields.privacy_state==='browser_choice_unverified'&&fields.privacy_context==='public'&&choice?.choiceId&&fields.privacy_choice_id===choice.choiceId&&fields.privacy_notice===choice.noticeVersion;
    return {choiceId:choice?.choiceId||null,noticeVersion:choice?.noticeVersion||null,analytics:Boolean(sameChoice&&fields.privacy_analytics==='granted'&&window.GFSTrackingPolicy.allowed('analytics')),advertising:Boolean(sameChoice&&fields.privacy_ads_measurement==='granted'&&adsAllowed())};
  }
  function measureAccepted(result,prepared,record,kind){
    if(!result.ok || record?.source==='ballpark-email-estimate')return;
    // A visit linked to an earlier request is a visit, never a second acquisition.
    const linkedVisit=kind==='booking' && prepared.action==='appointment_request';
    if(!prepared.track && !linkedVisit)return;
    try{fireAnalytics(record,result.id,kind==='booking'?'booking':'lead',linkedVisit);}catch{}
  }
  function fireAnalytics(lead, receipt, kind, linkedVisit) {
    if(!window.GFSTrackingPolicy?.anyAllowed())return;
    if(!receiptPattern.test(receipt||'')||ownerTraffic()||/^SYSTEM[ _-]*TEST\b/i.test(lead.name||'')||/system[ _-]*test/i.test(lead.source||''))return;
    refreshConversions();
    const prior=conversions.find(row=>row.receipt===receipt);
    const event=prior?.event||receiptContext(lead,receipt,kind);
    const permissions=prior?.permissions||recordPermissions(lead);
    if(linkedVisit && !permissions.analytics)return;
    if(!permissions.analytics&&!permissions.advertising)return;
    event.permissions={...permissions};
    if(event.trackingAllowed===false)return;
    if(window.GFSTrackingPolicy&&(!window.GFSTrackingPolicy.safeUrl(event.path)||!window.GFSTrackingPolicy.safeFields({...event.attribution,label:event.label,fence_type:lead.fenceType})))return;
    const queue=window.GFS_ACCEPTED_RECEIPTS=window.GFS_ACCEPTED_RECEIPTS||[];
    if(!queue.some(row=>row.receipt===receipt))queue.push(event);
    if(queue.length>100)queue.shift();
    try{window.dispatchEvent(new CustomEvent('gfs-intake-accepted',{detail:event}));}catch{}
    if(linkedVisit||!publicTrackingHost()||legacyReceipts.includes(receipt))return;
    if(!prior){
      conversions.push({version:2,receipt,permissions,host:location.hostname,at:event.at,event:JSON.parse(JSON.stringify(event)),data:{fence_type:String(lead.fenceType||'').slice(0,200),source:event.label,source_page:event.path,transaction_id:receipt,...eventCampaign(event.attribution)},invocations:{}});
      conversions=conversions.slice(-100);persistConversions();
    }
    retryConversionEvents();
  }

  window.addEventListener?.('gfs-consent-cleared',()=>{
    conversions=[];legacyReceipts=[];
    try{const ids=JSON.parse(sessionStorage.getItem('gfs_conversion_receipts')||'[]');if(Array.isArray(ids))legacyReceipts=ids.filter(id=>receiptPattern.test(id));}catch{}
    window.GFS_ACCEPTED_RECEIPTS=[];attributionMemory={};
    if(conversionTimer!==null&&typeof clearTimeout==='function')clearTimeout(conversionTimer);conversionTimer=null;conversionPolls=0;
    // A later opt-in starts a fresh observed touch. It never revives a queued lead.
    captureAttribution();
  });

  // ---- EXPLICIT RECOVERY OF UNCONFIRMED REQUESTS -------------------
  // Local storage is not a new instruction to transmit an abandoned form.
  // Offer review on intake pages; neither current nor legacy queues auto-send.
  const pendingKey='gfs-intake-pending-v1';
  function recoveryAllowed(){return window.GFSTrackingPolicy?.contextAllowed()===true;}
  function pendingRows(){try{const rows=JSON.parse(localStorage.getItem(pendingKey)||'[]');return Array.isArray(rows)?rows:[];}catch{return[];}}
  function recoveryScope(row){
    try{
    if(!row||!['estimate','ballpark','booking'].includes(row.kind)||!receiptPattern.test('web_'+row.id)||!row.record||typeof row.record!=='object'||validate(row.record).length||(row.origin&&row.origin!==location.origin)||['form-name','gfs_contract','intake_kind','submission_id','bot-field'].some(key=>Object.hasOwn(row.record,key)))return null;
    if(row.kind==='booking'){const date=row.record.date;if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date||!row.record.time)return null;}
    const r=row.record,base=intakeFingerprint(row.kind,r);
    const legacy=intakeFingerprint(row.kind,r,true);
    const fingerprint=String(row.fingerprint||'');
    if(fingerprint===base || fingerprint===legacy)return '';
    for (const prefix of [base,legacy]) {
      const suffix=fingerprint.slice(prefix.length);
      if(fingerprint.startsWith(prefix)&&/^\|flow=[a-zA-Z0-9_-]{16,80}$/.test(suffix))return suffix.slice(6);
    }
    return null;
    }catch{return null;}
  }
  function retryPendingRequest(id) { return recoverRequest(id, false); }
  async function recoverRequest(id, checkOnly){
    if(!checkOnly && !recoveryAllowed())return{ok:false,errors:['Saved requests can only be reviewed on the public website.']};
    const matches=pendingRows().filter(row=>row?.id===id),row=matches.length===1?matches[0]:null,scope=recoveryScope(row);
    if(scope===null||scope&&!window.GFSRequestFlow)return{ok:false,errors:['This saved request needs manual review. Please call (419) 214-2107 with its reference before sending another request.']};
    // Use the original flow, not whichever project happens to be open now.
    // Missing/expired flows are rejected by prepare; never silently merge them.
    const followup=row.record.source==='ballpark-email-estimate'||/(?:request_action=)(?:email_estimate|appointment_request|project_update)(?:\s*\||$)/.test(row.record.meta||'');
    if(scope&&followup&&!/^[a-f0-9]{64}$/.test(row.flowKey||''))return{ok:false,errors:['This older follow-up needs office review before retrying. Please call (419) 214-2107 with its reference.']};
    let prepared={record:row.record,kind:row.kind,track:!followup};
    try{if(window.GFSRequestFlow)prepared=await window.GFSRequestFlow.prepare(row.record,row.kind,{flowId:scope||undefined,mode:followup?'update':'initial'});}catch{return{ok:false,errors:['We could not prepare this saved request. Please retry or call (419) 214-2107 with its reference.']};}
    if(prepared.decision)return{ok:false,requiresDecision:prepared.decision,errors:prepared.errors};
    if(prepared.reuse)return prepared.reuse.id==='web_'+id?reuseReceipt(prepared.reuse,row.kind):{ok:false,errors:['This project already has a different received request. Please call our office before retrying.']};
    if(Boolean(prepared.action)!==followup&&scope){window.GFSRequestFlow?.cancel(prepared);return{ok:false,errors:['This project context changed. Please call our office with the saved reference.']};}
    // prepare reserves the original flow; its decorated follow-up record must
    // not replace the exact payload already sent under this request UUID.
    prepared={...prepared,record:row.record,key:row.flowKey||prepared.key,track:!followup&&prepared.track};
    let delivered;
    if (checkOnly) {
      // This path cannot send a form, even when the lookup says "waiting".
      try {
        if (await confirmedIntake(row, true)) delivered = acceptedIntake(row);
      } catch { /* Still unconfirmed. Leave the saved form for manual review. */ }
      if (!delivered) delivered = {ok:false, errors:[waitingMessage(true, true)]};
    } else {
      try { delivered = await routeIntake(row.record, row.kind, {...prepared, retryId:id}); }
      catch {
        window.GFSRequestFlow?.cancel(prepared);
        return {ok:false,errors:['This saved request could not be confirmed. Please retry or call our office.']};
      }
    }
    return finishSubmission(prepared, delivered);
  }
  // A reload interrupts the receipt lookup. Resume only a recent lookup
  // from this tab, path and project. Never post saved form data on load.
  async function resumeCheck() {
    const active = activeCheck();
    if (!active || !Number.isFinite(active.at)) return;
    const age = Date.now() - active.at;
    if (age < 0 || age >= 120000) return;
    const row = pendingRows().find(item => item?.id === active.id);
    const scope = recoveryScope(row);
    if (!scope) return;
    const form = document.querySelector('[data-lead-form], #bp-form');
    const flow = window.GFSRequestFlow;
    if (!form || flow?.optionsFor(form).flowId !== scope) return;
    const button = form.querySelector('[type="submit"]');
    if (!button) return;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Checking your request…';
    flow.setBusy(form, true);
    try {
      const result = await recoverRequest(active.id, true);
      flow.showResult(form, result);
      const message = form.querySelector(result.ok ? '.form-success' : '.form-error');
      if (message) {
        message.textContent = result.ok ? 'We received your request. We will contact you about the next step.' : result.errors.join(' ');
        message.classList.add('show');
      }
    } finally {
      finishCheck(active.id);
      flow.setBusy(form, false);
      button.disabled = false;
      button.textContent = label;
    }
  }
  function showPendingRecovery(){
    if(!recoveryAllowed()||!document.createElement||!document.querySelector||document.getElementById?.('gfs-pending-recovery'))return;
    const form=document.querySelector('[data-lead-form], #bp-form');if(!form?.parentElement)return;
    const rows=pendingRows();let legacy=[];try{legacy=JSON.parse(localStorage.getItem(CFG.localBackupKey)||'[]');}catch{}
    const legacyCount=Array.isArray(legacy)?legacy.filter(row=>row&&!row.savedToCloud).length:0;
    if(!rows.length&&!legacyCount)return;
    const panel=document.createElement('section');panel.id='gfs-pending-recovery';panel.setAttribute('data-gfs-protected','');panel.setAttribute('aria-label','Saved requests on this device');panel.style.cssText='margin:16px 0;padding:16px;border:1px solid #d6dce1;border-radius:8px;background:#f8fafb;color:#173344;overflow-wrap:anywhere';
    const heading=document.createElement('h2');heading.textContent='Your saved requests';panel.appendChild(heading);
    const note=document.createElement('p');note.textContent='Check each request below for its delivery status. Review the saved details before retrying; nothing will be sent automatically.';panel.appendChild(note);
    for(const row of rows.slice(-25)){
      const scope=recoveryScope(row);if(scope===null)continue;
      const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Review '+(row.kind==='booking'?'visit':'project')+' request · '+new Date(row.at).toLocaleDateString();details.appendChild(summary);
      const labels={name:'Name',phone:'Phone',email:'Email',address:'Address',fenceType:'Fence',notes:'Project details',date:'Requested date',time:'Requested time'};
      const review=document.createElement('p');review.style.whiteSpace='pre-wrap';review.textContent=['Reference: web_'+row.id,...Object.keys(labels).map(key=>row.record[key]?labels[key]+': '+row.record[key]:'').filter(Boolean),row.record.geometry?'Saved drawing included.':'',row.record.photo?'Saved photo included.':''].filter(Boolean).join('\n');details.appendChild(review);
      const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Delivery not confirmed. Review these details before retrying.';
      const retry=document.createElement('button');retry.type='button';retry.className='btn btn-outline';retry.textContent='Retry this saved request';retry.addEventListener('click',async()=>{
        if(retry.disabled)return;retry.disabled=true;status.textContent='Sending this saved request…';
        let result;try{result=await retryPendingRequest(row.id);}catch{result={ok:false,errors:['This request could not be confirmed. Please call (419) 214-2107.']};}
        status.textContent=result.ok?'Request received. Reference: '+result.id+'. We will contact you about the next step.':(result.requiresDecision?'The original project context needs review. Return to its form and continue the project, or call (419) 214-2107 with the reference before sending another request.':(result.errors||['Please call our office.']).join(' '));
        retry.disabled=Boolean(result.ok);
        if(result.ok){summary.textContent='Received '+(row.kind==='booking'?'visit':'project')+' request · '+new Date(row.at).toLocaleDateString();retry.textContent='Request received';}
      });details.appendChild(retry);details.appendChild(status);panel.appendChild(details);
    }
    if(legacyCount){const legacyNote=document.createElement('p');legacyNote.textContent='An older saved request also needs review. Please call (419) 214-2107 before sending it again; its original delivery reference cannot be verified here.';panel.appendChild(legacyNote);}
    form.parentElement.insertBefore(panel,form);
  }

  // ---- FORM HELPER ---------------------------------------------
  // Hooks up any element with [data-lead-form] to use this system.
  // The form's inputs need name="" matching the lead fields above.
  // Reads a form into a plain object. A radio group gives its checked value
  // (not whichever button happens to be last), and the siteNotes checkboxes
  // give the list of ticked values.
  function collectForm(form) {
    const data = {};
    Array.from(form.elements).forEach(el => {
      if (!el.name) return;
      if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; else if (!(el.name in data)) data[el.name] = ''; }
      else if (el.type === 'checkbox' && el.name === 'siteNotes') { data.siteNotes = data.siteNotes || []; if (el.checked) data.siteNotes.push(el.value); }
      else if (el.type === 'checkbox') data[el.name] = el.checked;
      else data[el.name] = el.value;
    });
    return data;
  }

  // ---- "BEST WAY TO REACH YOU" CONTROL ---------------------------
  // The control is written into each form's HTML. If a form ever ships
  // without it, the same control is added here so the question is never
  // skipped. Choosing Email makes the email box required.
  function rememberReach(input) { try { const reach = reachOf(input); if (reach) sessionStorage.setItem(REACH_KEY, reach); } catch {} }
  function wireReach(form) {
    if (!form || form.dataset.reachBound === 'yes') return;
    form.dataset.reachBound = 'yes';
    bindFieldErrors(form);
    if (!form.querySelector('[name="contactMethod"]')) {
      const box = document.createElement('fieldset');
      box.className = 'gfs-reach'; box.setAttribute('data-gfs-protected', '');
      box.innerHTML = '<legend class="form-label">Best way to reach you *</legend><div class="gfs-reach__opts">' +
        ['Call', 'Text', 'Email'].map((label, i) => '<label class="gfs-reach__opt"><input type="radio" name="contactMethod" value="' + label + '"' + (i ? '' : ' required') + '><span>' + label + ' me</span></label>').join('') + '</div>';
      const submit = form.querySelector('[type="submit"]');
      const anchor = submit && submit.parentElement !== form ? submit.parentElement : submit;
      if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(box, anchor); else form.appendChild(box);
    }
    const radios = Array.from(form.querySelectorAll('[name="contactMethod"]'));
    const email = form.querySelector('[name="email"]');
    const emailLabel = email && email.id ? form.querySelector('label[for="' + email.id + '"]') : null;
    const emailLabelText = emailLabel ? emailLabel.innerHTML : '';
    const emailWasRequired = !!(email && email.required);
    function sync() {
      const chosen = radios.find(radio => radio.checked);
      const box = radios[0] && radios[0].closest('.gfs-reach');
      if (box && chosen) box.classList.remove('is-missing');
      if (email) {
        email.required = emailWasRequired || (!!chosen && chosen.value === 'Email');
        if (emailLabel && !emailWasRequired) emailLabel.innerHTML = email.required ? 'Email * <span class="gfs-reach__hint">so we can email you</span>' : emailLabelText;
      }
    }
    radios.forEach(radio => radio.addEventListener('change', () => { sync(); rememberReach({ contactMethod: radio.value }); }));
    // Carry the choice made earlier in this visit (for example from the
    // ballpark tool to the visit request) so nobody is asked twice.
    try {
      const saved = sessionStorage.getItem(REACH_KEY);
      if (saved && !radios.some(radio => radio.checked)) { const match = radios.find(radio => radio.value === saved); if (match) match.checked = true; }
    } catch {}
    sync();
  }
  function bindFieldErrors(form) {
    const errors = new Map();
    const phone = form.querySelector('[name="phone"]');
    const checkPhone = () => {
      if (!phone?.setCustomValidity) return;
      const value = phone.value.trim();
      phone.setCustomValidity(value && !normalizePhone(value) ? 'Enter a valid phone number, including the area code.' : '');
    };
    function show(field) {
      if (!field.validationMessage) return;
      const target = field.type === 'radio' ? field.closest('fieldset') : field;
      if (!target) return;
      if (!errors.has(target)) {
        const note = document.createElement('p');
        note.className = 'gfs-field-error';
        note.id = (field.id || (form.id || 'gfs-form') + '-' + field.name) + '-field-error';
        note.setAttribute('aria-live', 'polite');
        target.after(note);
        const related = target.getAttribute('aria-describedby');
        target.setAttribute('aria-describedby', [related, note.id].filter(Boolean).join(' '));
        errors.set(target, note);
      }
      target.setAttribute('aria-invalid', 'true');
      const note = errors.get(target);
      note.hidden = false;
      note.textContent = field.type === 'radio' ? 'Choose how we should reach you.' : field.validationMessage;
    }
    function update(event) {
      const field = event.target;
      if (field === phone) checkPhone();
      const target = field.type === 'radio' ? field.closest('fieldset') : field;
      if (!errors.has(target)) return;
      if (field.validity.valid) {
        errors.get(target).hidden = true;
        target.removeAttribute('aria-invalid');
      } else show(field);
    }
    form.addEventListener('invalid', event => show(event.target), true);
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    phone?.addEventListener?.('blur', () => {
      checkPhone();
      if (phone.value && !phone.validity?.valid) show(phone);
    });
  }
  function flagReach(form) {
    const first = form.querySelector('[name="contactMethod"]'); if (!first) return;
    const box = first.closest('.gfs-reach'); if (box) box.classList.add('is-missing');
    try { first.focus({ preventScroll: true }); (box || first).scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch {}
  }

  function bindForm(form) {
    if (form.dataset.bound === 'yes') return;
    form.dataset.bound = 'yes';
    window.GFSRequestFlow?.bindForm(form,form.hasAttribute('data-booking-form')?'booking':'estimate');
    wireReach(form);
    const fenceType = form.querySelector('[name="fenceType"]'), height = form.querySelector('[name="height"]');
    if (fenceType && height) {
      const syncHeight = () => {
        const chain = fenceType.value === 'Chain Link';
        for (const option of height.options) option.disabled = chain && Number(option.value) > 6;
        if (chain && Number(height.value) > 6) height.value = '';
      };
      fenceType.addEventListener('change', syncHeight);
      syncHeight();
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = collectForm(form);

      const submitBtn = form.querySelector('[type="submit"]');
      if(submitBtn?.disabled)return;
      const successEl = form.querySelector('.form-success');
      const errorEl = form.querySelector('.form-error');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.label ||= submitBtn.textContent; submitBtn.textContent = 'Sending and checking…'; }
      if (successEl) successEl.classList.remove('show');
      if (errorEl) errorEl.classList.remove('show');
      window.GFSRequestFlow?.setBusy(form,true);

      // Forms marked data-booking-form create an appointment request in
      // /bookings, which the Executive app live-listens to and renders on
      // its booking calendar. Everything else becomes a website lead.
      const isBooking = form.hasAttribute('data-booking-form');
      let result;
      try {
        const options=window.GFSRequestFlow?.optionsFor(form)||{};
        result = isBooking ? await submitBooking(data,options) : await submit(data,options);
      } catch (err) {
        console.error('Submission failed:', err);
        result = { ok: false, errors: ['Something went wrong. Please call (419) 214-2107.'] };
      }

      window.GFSRequestFlow?.setBusy(form,false);
      window.GFSRequestFlow?.showResult(form,result);
      if (result.ok) {
        // A preferred time is a request; only staff confirms or reserves it.
        if (successEl) {
          const how = ({ Call: 'call you', Text: 'text you', Email: 'email you' })[reachOf(data)] || 'contact you';
          successEl.textContent = isBooking
            ? '\u2713 We received your preferred date and time. We will ' + how + ' to confirm the visit.'
            : '\u2713 Thanks! Your request has been received. We will review your project and ' + how + ' about the next step.';
          if (result.changesUnsent) {
            successEl.textContent = 'We received your original request. Your changes were not sent. Call (419) 214-2107 to update it.';
          } else if (result.noteChanged) successEl.textContent += ' Your new note was not sent. Call (419) 214-2107 to add it.';
          successEl.classList.add('show');
        }
        if(!window.GFSRequestFlow)form.reset();
        if (form.dataset.redirect && !window.GFSRequestFlow) {
          setTimeout(() => { window.location.href = form.dataset.redirect; }, 1500);
        }
      } else {
        if (errorEl) {
          errorEl.textContent = (result.errors || ['Something went wrong']).join('. ');
          errorEl.classList.add('show');
        }
        if (result.field === 'contactMethod') flagReach(form);
      }

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = result.pendingRetention ? 'Retry with the same reference' : submitBtn.dataset.label || 'Submit';
      }
    });
    const button = form.querySelector('[type="submit"]');
    if (button) {
      button.setAttribute('aria-live', 'polite');
      button.disabled = false;
    }
    form.querySelector('[data-form-fallback]')?.setAttribute('hidden', '');
  }

  const otherStates = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MN MS MO MT NE NV NH NJ NM NY NC ND OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
  const otherNames = /(?:^|[\s,])(?:Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming)$/i;
  function addressHint(input) {
    if (!input?.parentElement) return;
    const end = input.value.trim().replace(/,?\s+(?:USA|United States)$/i,'').replace(/,?\s+\d{5}(?:-\d{4})?$/,'').trim();
    const code = end.match(/(?:^|[\s,])([a-z]{2})$/i)?.[1];
    const outside = otherStates.has(code?.toUpperCase()) || otherNames.test(end);
    let note = input.parentElement.querySelector('[data-coverage-note]');
    if (outside && !note) {
      note = document.createElement('small');
      note.dataset.coverageNote = '';
      note.id = input.id + '-coverage';
      note.setAttribute('role','status');
      note.style.cssText = 'display:block;margin-top:6px;line-height:1.5';
      input.after(note);
      input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' '));
    }
    if (note) note.textContent = outside ? "We work in Northwest Ohio and Southeast Michigan. We'll check your address before we confirm a visit." : '';
  }

  function init() {
    document.querySelectorAll('input[name="address"]').forEach(input => {
      input.addEventListener('input', () => addressHint(input));
      input.addEventListener('change', () => addressHint(input));
    });
    document.querySelectorAll('[data-lead-form]').forEach(bindForm);
    document.querySelectorAll('input[name="address"]').forEach(addressHint);
    // Allow the calculator to bind its form before resolving its project.
    if (activeCheck() && document.querySelector('#bp-form')) {
      setTimeout(() => resumeCheck().finally(showPendingRecovery), 0);
    } else resumeCheck().finally(showPendingRecovery);
    retryConversionEvents();
  }

  // ---- BOOKING SUBMISSION ---------------------------------------
  // Writes to the `bookings` collection for consultation requests.
  // Rules require: name, phone, date, time (all strings).
  // Optional: email, address, notes (rule-validated max lengths).
  async function submitBooking(input,options={}) {
    if (filledHoneypot(input)) return honeypotFailure();
    const reachIssue = reachErrors(input || {});
    if (reachIssue.length) return { ok: false, errors: reachIssue, field: 'contactMethod' };
    const details = buildLead(input);
    const booking = {
      name: resolveName(input).slice(0, 200),
      phone: normalizePhone(input.phone || '').slice(0, 50),
      date: (input.date || '').trim().slice(0, 30),
      time: (input.time || '').trim(),
      email: (input.email || '').trim().toLowerCase(),
      address: (input.address || '').trim().slice(0, 500),
      notes: details.notes,
      meta: attributionMeta(),
      createdAt: new Date().toISOString(),
      createdAtMs: Date.now(),
      source: input.source || 'website-booking',
      // Office-email fields (see buildLead). Not written to Firestore.
      best_way_to_reach: details.best_way_to_reach,
      best_time_to_reach: details.best_time_to_reach,
      summary: details.summary,
      heard_from: details.heard_from,
    };

    // Validate required fields
    const errors = validate(booking);
    const requestedDate = /^\d{4}-\d{2}-\d{2}$/.test(booking.date) ? new Date(booking.date + 'T12:00:00Z') : null;
    if (!requestedDate || !Number.isFinite(requestedDate.getTime()) || requestedDate.toISOString().slice(0,10) !== booking.date) errors.push('Pick a valid date');
    if (!booking.address) errors.push('Property address is required');
    if (!booking.time || booking.time.length > 100) errors.push('Pick a valid time');
    if (errors.length) return { ok: false, errors };
    rememberReach(input);

    // Always back up locally first (last 50 retained)
    try {
      const key = 'gfs_bookings';
      const backup = JSON.parse(localStorage.getItem(key) || '[]');
      backup.push(booking);
      while (backup.length > 50) backup.shift();
      localStorage.setItem(key, JSON.stringify(backup));
    } catch (e) {}

    return submitRecordWithFlow(booking,'booking',options);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Public API
  window.GFSLeads = { addressHint, submit, submitBooking, buildLead, validate, bindForm, getAttribution, retryConversionEvents, retryPendingRequest, wireReach, flagReach, reachOf, collectForm };
})();
