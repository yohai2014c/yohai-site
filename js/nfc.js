/**
 * NFC Studio — Web NFC on supported phones, QR/link hand-off between devices.
 * The desktop browser never pretends to write to a remote phone or tag itself.
 */
import { navigateTo } from "./navigation.js";

const $ = (id) => document.getElementById(id);
let activeReader = null;
let cameraStream = null;
let cameraFrame = 0;
let activeMode = 'write';

function setStatus(id, message, state = '') {
  const node = $(id);
  if (!node) return;
  node.textContent = message;
  node.dataset.state = state;
}
function makeTransferUrl(key, value) {
  const url = new URL(window.location.href);
  url.hash = '';
  url.search = '';
  url.searchParams.set(key, value);
  return url.href;
}
function showQr(targetId, value) {
  const target = $(targetId);
  if (!target) return;
  target.replaceChildren();
  if (window.QRCode) {
    new window.QRCode(target, { text: value, width: 190, height: 190, correctLevel: window.QRCode.CorrectLevel.M });
  } else {
    const fallback = document.createElement('p');
    fallback.textContent = 'QR library did not load. Use the link below instead.';
    target.append(fallback);
  }
}
async function copyValue(value, statusId) {
  try {
    await navigator.clipboard.writeText(value);
    setStatus(statusId, 'Copied to clipboard.', 'success');
  } catch {
    setStatus(statusId, 'Clipboard access is unavailable. Select and copy the link manually.', 'error');
  }
}
function supportsWebNfc() {
  return 'NDEFReader' in window && window.isSecureContext;
}
function decodeRecord(record) {
  if (!record.data) return '[' + record.recordType + ' record]';
  const bytes = new Uint8Array(record.data.buffer, record.data.byteOffset, record.data.byteLength);
  if (record.recordType === 'text' && bytes.length) {
    const languageLength = bytes[0] & 0x3f;
    return new TextDecoder().decode(bytes.slice(1 + languageLength));
  }
  if (record.recordType === 'url' && bytes.length) {
    const prefixes = ['', 'http://www.', 'https://www.', 'http://', 'https://'];
    return (prefixes[bytes[0]] || '') + new TextDecoder().decode(bytes.slice(1));
  }
  return new TextDecoder().decode(bytes);
}
function setMode(mode) {
  activeMode = mode;
  document.querySelectorAll('[data-nfc-mode]').forEach((button) => {
    const active = button.dataset.nfcMode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('[data-nfc-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.nfcPanel !== mode;
  });
}
async function writeCurrentPayload(value, statusId = 'nfc-write-status') {
  const content = String(value || '').trim();
  if (!content) {
    setStatus(statusId, 'Enter some text or a web address first.', 'error');
    return;
  }
  if (!supportsWebNfc()) {
    setStatus(statusId, 'This browser cannot write NFC. Open this transfer on a supported Android phone using Chrome over HTTPS.', 'error');
    return;
  }
  try {
    const reader = new NDEFReader();
    const isUrl = /^https?:\/\//i.test(content);
    await reader.write({ records: [{ recordType: isUrl ? 'url' : 'text', data: content }] });
    setStatus(statusId, 'Written successfully. You can remove the phone from the tag.', 'success');
  } catch (error) {
    const message = error.name === 'NotAllowedError' ? 'NFC permission was denied. Allow NFC access and try again.' : error.name === 'NotSupportedError' ? 'This phone or tag does not support this NFC operation.' : (error.message || 'NFC write failed. Try again.');
    setStatus(statusId, message, 'error');
  }
}
function handleIncomingTransfer() {
  const params = new URLSearchParams(window.location.search);
  const writeValue = params.get('nfc-write');
  const readValue = params.get('nfc-read');
  if (writeValue !== null || readValue !== null) navigateTo('nfc');
  if (writeValue !== null) {
    $('nfc-write-data').value = writeValue;
    setMode('write');
    $('nfc-write-transfer').hidden = false;
    setStatus('nfc-write-status', 'Transfer received. On this phone, tap Write to NFC and hold it near the tag.', 'success');
    $('nfc-write-phone').focus({ preventScroll: true });
  }
  if (readValue !== null) {
    $('nfc-computer-data').value = readValue;
    $('nfc-computer-result').hidden = false;
    setMode('transfer');
    setStatus('nfc-transfer-status', 'Tag data received from the shared QR code or link.', 'success');
  }
}
function startNfcScan() {
  if (!supportsWebNfc()) {
    setStatus('nfc-read-status', 'Web NFC is not available here. Open this page on a supported Android phone in Chrome over HTTPS.', 'error');
    return;
  }
  try {
    activeReader = new NDEFReader();
    activeReader.addEventListener('reading', (event) => {
      const lines = event.message.records.map((record) => record.recordType + ': ' + decodeRecord(record));
      const content = lines.join('\n');
      $('nfc-read-data').value = content;
      $('nfc-read-result').hidden = false;
      setStatus('nfc-read-status', 'Tag read successfully. You can share the result with the computer.', 'success');
    });
    activeReader.addEventListener('readingerror', () => setStatus('nfc-read-status', 'Could not read this tag. Try holding the phone steady near it.', 'error'));
    activeReader.scan().then(() => setStatus('nfc-read-status', 'Ready — hold the phone near an NFC tag.', 'success')).catch((error) => setStatus('nfc-read-status', error.message || 'Could not start NFC scan.', 'error'));
  } catch (error) {
    setStatus('nfc-read-status', error.message || 'NFC scan could not start.', 'error');
  }
}
function shareReadResult() {
  const value = $('nfc-read-data').value.trim();
  if (!value) return setStatus('nfc-read-status', 'Read a tag before sharing.', 'error');
  const link = makeTransferUrl('nfc-read', value);
  $('nfc-read-link').value = link;
  $('nfc-read-transfer').hidden = false;
  showQr('nfc-read-qr', link);
  setStatus('nfc-read-status', 'Show this QR code to the computer camera, or copy the link and open it on the computer.', 'success');
}
async function startCamera() {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
    setStatus('nfc-transfer-status', 'QR camera scanning is not supported by this browser. Copy the phone link and open it on this computer instead.', 'error');
    return;
  }
  try {
    const detector = new BarcodeDetector({ formats: ['qr_code'] });
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    const video = $('nfc-camera');
    video.srcObject = cameraStream;
    video.hidden = false;
    await video.play();
    $('nfc-start-camera').disabled = true;
    $('nfc-stop-camera').disabled = false;
    const scan = async () => {
      if (!cameraStream) return;
      try {
        const codes = await detector.detect(video);
        if (codes.length) {
          const parsed = new URL(codes[0].rawValue);
          const value = parsed.searchParams.get('nfc-read');
          if (value !== null) {
            $('nfc-computer-data').value = value;
            $('nfc-computer-result').hidden = false;
            stopCamera();
            setStatus('nfc-transfer-status', 'Phone data received successfully.', 'success');
            return;
          }
        }
      } catch { /* Keep scanning while the camera is active. */ }
      cameraFrame = requestAnimationFrame(scan);
    };
    scan();
    setStatus('nfc-transfer-status', 'Camera is on. Point it at the QR code shown on your phone.');
  } catch (error) {
    stopCamera();
    setStatus('nfc-transfer-status', error.message || 'Camera permission was not granted.', 'error');
  }
}
function stopCamera() {
  if (cameraFrame) cancelAnimationFrame(cameraFrame);
  cameraFrame = 0;
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = null;
  const video = $('nfc-camera');
  if (video) { video.pause(); video.srcObject = null; video.hidden = true; }
  if ($('nfc-start-camera')) $('nfc-start-camera').disabled = false;
  if ($('nfc-stop-camera')) $('nfc-stop-camera').disabled = true;
}
export function initializeNFC() {
  document.querySelectorAll('[data-nfc-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.nfcMode)));
  $('nfc-create-transfer')?.addEventListener('click', () => {
    const value = $('nfc-write-data').value.trim();
    if (!value) return setStatus('nfc-write-status', 'Enter some text or a web address first.', 'error');
    const link = makeTransferUrl('nfc-write', value);
    $('nfc-write-link').value = link;
    $('nfc-write-transfer').hidden = false;
    showQr('nfc-write-qr', link);
    setStatus('nfc-write-status', 'Transfer ready. Scan the QR code or open the link on your phone.', 'success');
  });
  $('nfc-write-phone')?.addEventListener('click', () => writeCurrentPayload($('nfc-write-data').value));
  $('nfc-copy-write-link')?.addEventListener('click', () => copyValue($('nfc-write-link').value, 'nfc-write-status'));
  $('nfc-start-read')?.addEventListener('click', startNfcScan);
  $('nfc-share-read')?.addEventListener('click', shareReadResult);
  $('nfc-copy-read')?.addEventListener('click', () => copyValue($('nfc-read-data').value, 'nfc-read-status'));
  $('nfc-copy-read-link')?.addEventListener('click', () => copyValue($('nfc-read-link').value, 'nfc-read-status'));
  $('nfc-start-camera')?.addEventListener('click', startCamera);
  $('nfc-stop-camera')?.addEventListener('click', stopCamera);
  $('nfc-copy-computer')?.addEventListener('click', () => copyValue($('nfc-computer-data').value, 'nfc-transfer-status'));
  window.addEventListener('pagehide', stopCamera);
  handleIncomingTransfer();
  if (!supportsWebNfc()) {
    setStatus('nfc-read-status', 'This device/browser may not support Web NFC. The QR and link transfer tools still work.');
  }
}
