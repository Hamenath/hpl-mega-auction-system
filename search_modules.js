const fs = require('fs');
const path = require('path');

const searchDir = 'C:\\Users\\hamen\\Desktop\\Work';
const targets = ['express', 'socket.io', 'dotenv', 'cors'];

function search(dir) {
  try {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      let stat;
      try {
        stat = fs.lstatSync(fullPath);
      } catch (e) {
        continue;
      }
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        if (targets.includes(file)) {
          console.log(`FOUND: ${fullPath}`);
        }
        if (file !== 'node_modules' || dir === searchDir) {
          search(fullPath);
        } else {
          try {
            const subfolders = fs.readdirSync(fullPath);
            for (const sub of subfolders) {
              if (targets.includes(sub)) {
                console.log(`FOUND in node_modules: ${path.join(fullPath, sub)}`);
              }
            }
          } catch (e) {}
        }
      }
    }
  } catch (err) {}
}

search(searchDir);
console.log('Search complete.');
