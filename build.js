'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const rootDir = __dirname;
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');

const baseManifest = JSON.parse(
  fs.readFileSync(path.join(srcDir, 'manifest.base.json'), 'utf8')
);
const version = baseManifest.version;

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'manifest.base.json') continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function writeManifest(destDir, manifestObj) {
  fs.writeFileSync(
    path.join(destDir, 'manifest.json'),
    JSON.stringify(manifestObj, null, 2) + '\n',
    'utf8'
  );
}

function zipDir(sourceDir, outFile) {
  const py = `
import os, zipfile
src = r'''${sourceDir}'''
out = r'''${outFile}'''
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for root, _, files in os.walk(src):
        for fn in sorted(files):
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, src).replace('\\\\', '/')
            zf.write(full, rel)
`;
  execFileSync('python', ['-c', py], { stdio: 'inherit' });
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

// 1. Build Chrome / Edge / Brave
const chromeDir = path.join(distDir, 'chrome');
copyDir(srcDir, chromeDir);
writeManifest(chromeDir, baseManifest);

// 2. Build Firefox (Desktop 140+ & Android 142+ with data_collection_permissions)
const firefoxDir = path.join(distDir, 'firefox');
copyDir(srcDir, firefoxDir);
const firefoxManifest = {
  ...baseManifest,
  browser_specific_settings: {
    gecko: {
      id: 'lazy-ceep@tmu-dental.org',
      strict_min_version: '140.0',
      data_collection_permissions: {
        required: ['none']
      }
    },
    gecko_android: {
      strict_min_version: '142.0'
    }
  }
};
writeManifest(firefoxDir, firefoxManifest);

// 3. Package distributable archives
const chromeZip = path.join(distDir, `LAZY-CEEP-chrome-v${version}.zip`);
const firefoxXpi = path.join(distDir, `LAZY-CEEP-firefox-v${version}.xpi`);
zipDir(chromeDir, chromeZip);
zipDir(firefoxDir, firefoxXpi);

// 4. Build single-file Tampermonkey / Userscripts bundle
const panelCss = fs.readFileSync(path.join(srcDir, 'panel.css'), 'utf8');
const parserJs = fs.readFileSync(path.join(srcDir, 'parser.js'), 'utf8');
const reflectionJs = fs.readFileSync(path.join(srcDir, 'reflection.js'), 'utf8');
const pageBridgeJs = fs.readFileSync(path.join(srcDir, 'page_bridge.js'), 'utf8');
const contentJs = fs.readFileSync(path.join(srcDir, 'content.js'), 'utf8');

const userscriptHeader = `// ==UserScript==
// @name         LAZY CEEP
// @namespace    https://ceep2.tmu.edu.tw/
// @version      ${version}
// @description  ${baseManifest.description}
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
`;

const styleInjector = `(function () {
  var css = ${JSON.stringify(panelCss)};
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(css);
  } else {
    var st = document.createElement('style');
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }
})();
`;

const userscriptPath = path.join(distDir, 'LAZY-CEEP.user.js');
fs.writeFileSync(
  userscriptPath,
  [userscriptHeader, styleInjector, parserJs, reflectionJs, pageBridgeJs, contentJs].join('\n'),
  'utf8'
);

console.log('Built Chrome:', chromeDir);
console.log('Built Firefox:', firefoxDir);
console.log('Packaged:', chromeZip);
console.log('Packaged:', firefoxXpi);
console.log('Built Userscript:', userscriptPath);
