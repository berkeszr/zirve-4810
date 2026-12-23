// Önce yayın yeri (SDK), sonra dil, sonra oyun
import { init, loading } from './platform.js';
init().catch(() => { }).then(() => { loading(true); return import('./main.js'); }).catch(e => { document.getElementById('lmsg').textContent ||= 'Error'; throw e; });
