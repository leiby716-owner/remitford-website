/**
 * Remitford Google Voice notification bridge.
 * Run from script.google.com while signed in as leiby716@gmail.com.
 * Configure Script Properties:
 * REMITFORD_WEBHOOK_URL = secure Remitford ingest endpoint
 * REMITFORD_WEBHOOK_TOKEN = shared secret issued by Remitford backend
 * This script does not send SMS or fetch Google Voice history.
 */
function remitfordVoiceSync() {
  const p = PropertiesService.getScriptProperties();
  const url = p.getProperty('REMITFORD_WEBHOOK_URL');
  const token = p.getProperty('REMITFORD_WEBHOOK_TOKEN');
  if (!url || !/^https:\/\//.test(url) || !token) throw new Error('Set REMITFORD_WEBHOOK_URL (HTTPS) and REMITFORD_WEBHOOK_TOKEN in Script Properties.');
  const props = p.getProperties();
  const since = Number(props.REMITFORD_VOICE_LAST_MS || (Date.now() - 7 * 86400000));
  const query = 'from:(voice-noreply@google.com) newer_than:30d';
  const threads = GmailApp.search(query, 0, 100);
  const messages = threads.flatMap(t => t.getMessages())
    .filter(m => m.getDate().getTime() > since)
    .sort((a,b) => a.getDate() - b.getDate());
  let watermark = since;
  for (const m of messages) {
    const payload = {
      source: 'google_voice_email',
      gmail_message_id: m.getId(),
      received_at: m.getDate().toISOString(),
      subject: m.getSubject(),
      from: m.getFrom(),
      body: m.getPlainBody().slice(0, 30000)
    };
    const response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'X-Remitford-Webhook-Token': token },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
    if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) {
      throw new Error('Remitford webhook rejected message (' + response.getResponseCode() + '): ' + response.getContentText().slice(0, 200));
    }
    watermark = Math.max(watermark, m.getDate().getTime());
    p.setProperty('REMITFORD_VOICE_LAST_MS', String(watermark));
  }
  console.log('Synced ' + messages.length + ' Google Voice notification(s).');
}
function remitfordInstallVoiceSync() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'remitfordVoiceSync')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('remitfordVoiceSync').timeBased().everyMinutes(5).create();
  remitfordVoiceSync();
}
