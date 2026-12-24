/**
 * Pokopia 實質行為級自動化模擬測試套件：v4.101.35 Google 登入彈窗根治與錯誤引導
 *
 * 驗收涵蓋範圍：
 * 1. firebase.js 語法與結構檢驗：並行預載 (Promise.all)、模組快取 (_authMod)、點擊內零動態 import
 * 2. 實質 VM 行為級模擬：
 *    - 初始化前點擊攔截（不補做非同步 import、提示連線中）
 *    - 初始化失敗 / 離線點擊提示與背景自動重試
 *    - initFirebase() 並行載入 3 模組並快取 _authMod
 *    - 點擊 signInWithGoogle() 在「同一同步呼叫堆疊」立刻呼叫 signInWithPopup（0 次前置 await）
 *    - 登入進行中連點防重入鎖（_isSigningIn）與結束後自動釋放
 *    - 錯誤碼分流：auth/popup-blocked、auth/network-request-failed、auth/popup-closed-by-user、auth/cancelled-popup-request、其他未知錯誤
 *    - 登出 signOut() 直接復用已快取 _authMod.signOut
 * 3. 版本對齊 (v4.101.35)、ASSET_CACHE_NAME 保留 (v4.101.34) 與 STATIC_ASSETS 實體完整性
 * 4. 排除範圍零污染守衛（嚴禁動到離線包、app.js、index.css、assets/、3D 體素資料）
 */

const fs = require('fs');
const vm = require('vm');
const cp = require('child_process');
const assert = require('assert');

console.log('========================================================================');
console.log('  Pokopia v4.101.35 Google 登入同步開窗與邊界防護 — 行為級自動化驗收');
console.log('========================================================================');

const firebaseJs = fs.readFileSync('firebase.js', 'utf8');
const indexHtml = fs.readFileSync('index.html', 'utf8');
const swJs = fs.readFileSync('sw.js', 'utf8');

// ─────────────────────────────────────────────────────────────
// 測試組 1：firebase.js 結構與雲端架構完整性
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 1：firebase.js 並行預載、零點擊動態 import 與雲端儲存零破壞】');

// 確認 signInWithGoogle 函式本體中完全沒有 dynamic import(
const signInStart = firebaseJs.indexOf('async function signInWithGoogle()');
const signInEnd = firebaseJs.indexOf('async function signOut()', signInStart);
assert.ok(signInStart > 0 && signInEnd > signInStart, '找不到 signInWithGoogle 函式定義');
const signInBody = firebaseJs.slice(signInStart, signInEnd);
assert.strictEqual(/\bimport\s*\(/.test(signInBody), false, 'signInWithGoogle() 內絕對不可再呼叫動態 import()，否則將破壞瀏覽器點擊手勢');
assert.ok(firebaseJs.includes('Promise.all(['), 'initFirebase() 應使用 Promise.all 並行預載 Firebase 模組');
assert.ok(firebaseJs.includes('voxelOverridesPack') && firebaseJs.includes('normalizeCloudData') && firebaseJs.includes('mergeProgressUnion'), '雲端原子封裝與進度合併核心函式不得遺失');
assert.ok(firebaseJs.includes('window.POKOPIA_OFFLINE'), '離線飛航降級區塊不得遺失');
console.log('✅ [1.1] PASS: 並行預載、點擊內零動態 import 與既有雲端／離線架構 100% 完整');

// ─────────────────────────────────────────────────────────────
// 測試組 2：Node VM 實質行為級模擬（同步開窗、未就緒、離線、連點鎖、錯誤分流）
// ─────────────────────────────────────────────────────────────
async function runBehaviorSimulation() {
  console.log('\n【測試組 2：signInWithGoogle() & initFirebase() 實質行為級沙盒模擬】');

  const instrumented = firebaseJs.replace(/\bimport\s*\(/g, '__mockImport(');

  const alerts = [];
  const importedUrls = [];
  let failInitOnce = true;
  let popupCalls = 0;
  let signOutCalls = 0;
  let syncInvokeFlag = false;
  let pendingPopupResolve = null;
  let nextPopupError = null;
  let lastProviderParams = null;

  class MockGoogleAuthProvider {
    setCustomParameters(params) {
      lastProviderParams = params;
    }
  }

  const sandbox = {
    window: {},
    navigator: { onLine: true },
    console: { log() {}, warn() {}, error() {} },
    alert(msg) { alerts.push(String(msg)); },
    setTimeout,
    clearTimeout,
    Promise,
    __mockImport(url) {
      importedUrls.push(url);
      if (failInitOnce) {
        return Promise.reject(new Error('Simulated CDN offline'));
      }
      if (url.endsWith('/firebase-app.js')) {
        return Promise.resolve({ initializeApp: (cfg) => ({ cfg }) });
      }
      if (url.endsWith('/firebase-auth.js')) {
        return Promise.resolve({
          getAuth: () => ({ _id: 'auth-instance' }),
          onAuthStateChanged: () => {},
          GoogleAuthProvider: MockGoogleAuthProvider,
          signInWithPopup: (auth, provider) => {
            popupCalls++;
            syncInvokeFlag = true;
            assert.strictEqual(auth._id, 'auth-instance', 'signInWithPopup 必須傳入已初始化的 _auth');
            assert.ok(provider instanceof MockGoogleAuthProvider, '必須傳入 GoogleAuthProvider 實例');
            if (nextPopupError) {
              const err = nextPopupError;
              nextPopupError = null;
              return Promise.reject(err);
            }
            return new Promise((resolve) => { pendingPopupResolve = resolve; });
          },
          signOut: (auth) => {
            signOutCalls++;
            assert.strictEqual(auth._id, 'auth-instance');
            return Promise.resolve();
          }
        });
      }
      if (url.endsWith('/firebase-firestore.js')) {
        return Promise.resolve({ getFirestore: () => ({ _id: 'db-instance' }) });
      }
      return Promise.reject(new Error('Unexpected import URL: ' + url));
    }
  };

  vm.runInNewContext(instrumented, sandbox);
  const fb = sandbox.window.PokopiaFirebase;
  assert.ok(fb && typeof fb.signInWithGoogle === 'function', 'PokopiaFirebase 介面必須掛載');

  // 2.1 初始化前點擊：不可補做 import、不可呼叫 signInWithPopup、顯示「連線中」中文提示
  await fb.signInWithGoogle();
  assert.strictEqual(importedUrls.length, 0, '尚未 init 時點擊不可補做動態 import');
  assert.strictEqual(popupCalls, 0, '尚未 init 時點擊不可呼叫 signInWithPopup');
  assert.ok(alerts.pop().includes('連線中'), '未就緒時應顯示連線中中文提示');
  console.log('✅ [2.1] PASS: 初始化完成前點擊安全攔截，不破壞手勢且提示連線中');

  // 2.2 初始化失敗（模擬離線）後點擊：顯示無法連線提示，並背景觸發自動重試讓下次恢復
  await fb.init(); // 本次因 failInitOnce=true 失敗
  failInitOnce = false; // 模擬網路隨後恢復
  await fb.signInWithGoogle();
  assert.ok(alerts.pop().includes('無法連線'), '初始化失敗後點擊應提示無法連線');
  // 等待背景自動重試的 initFirebase() 完成微任務
  await new Promise((r) => setTimeout(r, 20));
  const importsAfterRecovery = importedUrls.length;
  assert.ok(importsAfterRecovery >= 6, '初始化失敗後點擊應於背景自動重試 initFirebase()');
  console.log('✅ [2.2] PASS: 初始化失敗提示與網路恢復背景自動重試驗證通過');

  // 2.3 關鍵核心驗證：點擊 signInWithGoogle() 在「同一同步呼叫堆疊」立刻呼叫 signInWithPopup
  syncInvokeFlag = false;
  const pLogin1 = fb.signInWithGoogle();
  assert.strictEqual(syncInvokeFlag, true, 'signInWithPopup 必須在第一個 await 之前同步觸發以保留 User Gesture！');
  assert.strictEqual(popupCalls, 1, '應立刻呼叫 1 次 signInWithPopup');
  assert.strictEqual(importedUrls.length, importsAfterRecovery, '點擊登入時不應額外觸發任何 import()');
  assert.strictEqual(lastProviderParams && lastProviderParams.prompt, 'select_account', '應保留 select_account 參數');

  // 2.4 登入視窗開啟中連點防重入鎖
  const pLogin2 = fb.signInWithGoogle();
  assert.strictEqual(popupCalls, 1, '登入進行中連點必須被 _isSigningIn 鎖定，不可重複開窗');
  pendingPopupResolve({ user: { uid: 'u1' } });
  await Promise.all([pLogin1, pLogin2]);
  console.log('✅ [2.3] PASS: 同步呼叫堆疊開窗 (0 前置 await) 與連點防重入鎖驗證通過');

  // 2.5 錯誤分流測試（popup-blocked / network-request-failed / popup-closed-by-user / cancelled-popup-request / generic）
  nextPopupError = Object.assign(new Error('Firebase: Error (auth/popup-blocked).'), { code: 'auth/popup-blocked' });
  await fb.signInWithGoogle();
  const blockedMsg = alerts.pop() || '';
  assert.ok(blockedMsg.includes('已封鎖 Google 登入彈出式視窗') && blockedMsg.includes('一律允許'), 'auth/popup-blocked 必須顯示允許彈窗中文指引');

  nextPopupError = Object.assign(new Error('network error'), { code: 'auth/network-request-failed' });
  await fb.signInWithGoogle();
  assert.ok((alerts.pop() || '').includes('網路連線不穩'), 'auth/network-request-failed 必須顯示網路中文提示');

  nextPopupError = Object.assign(new Error('closed'), { code: 'auth/popup-closed-by-user' });
  await fb.signInWithGoogle();
  assert.strictEqual(alerts.length, 0, 'auth/popup-closed-by-user 必須維持靜默');

  nextPopupError = Object.assign(new Error('cancelled'), { code: 'auth/cancelled-popup-request' });
  await fb.signInWithGoogle();
  assert.strictEqual(alerts.length, 0, 'auth/cancelled-popup-request 必須維持靜默');

  nextPopupError = Object.assign(new Error('custom failure'), { code: 'auth/internal-error' });
  await fb.signInWithGoogle();
  const genericMsg = alerts.pop() || '';
  assert.ok(genericMsg.includes('Google 登入失敗') && genericMsg.includes('custom failure'), '其他未知錯誤應回退一般中文錯誤提示');

  // 2.6 登出直接復用快取的 _authMod.signOut（不再重複 import）
  const importsBeforeSignOut = importedUrls.length;
  await fb.signOut();
  assert.strictEqual(signOutCalls, 1, 'signOut 必須呼叫 Firebase signOut');
  assert.strictEqual(importedUrls.length, importsBeforeSignOut, 'signOut 應復用快取 _authMod 不重複 import');
  console.log('✅ [2.4] PASS: 5 種錯誤分流提示與登出復用快取驗證 100% 通過');

  // ─────────────────────────────────────────────────────────────
  // 測試組 3：版本號 v4.101.35、快取對齊與排除範圍零污染
  // ─────────────────────────────────────────────────────────────
  console.log('\n【測試組 3：版本號 v4.101.35 對齊、圖片快取池保留與排除範圍零污染】');

  assert.ok(indexHtml.includes('firebase.js?v=4.101.40') || indexHtml.includes('firebase.js?v=4.101.37') || indexHtml.includes('firebase.js?v=4.101.35'), 'index.html 必須載入最新 firebase.js');
  assert.ok(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.41';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.40';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.39';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.38';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.37';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.36';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.35';"), 'sw.js CACHE_NAME 必須推進至 pokopia-cache-v4.101.35 或更新版');
  assert.ok(swJs.includes("const ASSET_CACHE_NAME = 'pokopia-assets-v4.101.34';"), 'sw.js ASSET_CACHE_NAME 應保留 pokopia-assets-v4.101.34 避免重清圖片');
  assert.ok(swJs.includes("'./firebase.js?v=4.101.40',") || swJs.includes("'./firebase.js?v=4.101.37',") || swJs.includes("'./firebase.js?v=4.101.35',"), 'sw.js STATIC_ASSETS 必須同步最新 firebase.js');

  const m = swJs.match(/const STATIC_ASSETS = \[([\s\S]*?)\];/);
  const assets = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  const missing = assets.filter((a) => a !== './' && !fs.existsSync(a.split('?')[0].replace(/^\.\//, '')));
  assert.strictEqual(missing.length, 0, 'sw.js STATIC_ASSETS 缺檔: ' + missing.join(', '));
  console.log(`✅ [3.1] PASS: index.html 與 sw.js 同步升版至 v4.101.35，${assets.length} 個預快取資源全部完整`);

  const changedFiles = cp.execSync('git diff --name-only', { cwd: __dirname }).toString().trim().split('\n').filter(Boolean);
  const forbidden = ['dist_offline/', 'build_offline_pack.py', 'pokopia_offline', 'app.js', 'index.css', 'voxel_editor.js', 'assets/', 'vercel.json'];
  for (const f of changedFiles) {
    assert.ok(!forbidden.some((p) => f === p || f.startsWith(p) || f.includes('voxel_data.js')), `偵測到排除範圍檔案遭更動: ${f}`);
  }
  console.log(`✅ [3.2] PASS: 排除範圍零污染（已追蹤變更檔案: ${changedFiles.join(', ') || '(無)'}）`);

  console.log('\n🎉 verify_google_auth_popup_fix.js 全部 3 大測試組 100% 通過！');
}

runBehaviorSimulation().catch((err) => {
  console.error('❌ 驗證失敗:', err);
  process.exit(1);
});
