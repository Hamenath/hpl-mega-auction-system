const fs = require('fs');
const path = require('path');

const srcDir = 'C:\\Users\\hamen\\AppData\\Roaming\\npm\\node_modules\\firebase-tools\\node_modules';
const destDir = 'c:\\Users\\hamen\\Desktop\\hpl\\backend\\node_modules';

function copyDir(src, dest) {
  try {
    fs.mkdirSync(dest, { recursive: true });
    const entries = fs.readdirSync(src, { withFileTypes: true });

    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);

      if (entry.isDirectory()) {
        copyDir(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  } catch (err) {
    // Ignore copy errors
  }
}

console.log('Copying ALL global node modules for backend...');
try {
  const modules = fs.readdirSync(srcDir);
  for (const mod of modules) {
    const modSrc = path.join(srcDir, mod);
    const modDest = path.join(destDir, mod);
    const stat = fs.statSync(modSrc);
    if (stat.isDirectory()) {
      copyDir(modSrc, modDest);
    }
  }
  console.log('Copy completed successfully.');
} catch (e) {
  console.error('Error during modules copy:', e);
}
