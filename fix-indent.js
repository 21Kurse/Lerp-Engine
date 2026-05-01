const fs = require('fs');
const content = fs.readFileSync('src/features/persistence/ExportCode.ts', 'utf8');

// The issue is that the vector loops have indentation but the rest of the file doesn't.
// We need to strip the leading spaces from the is3D-related lines.

const lines = content.split('\n');
let fixed = 0;
for (let i = 0; i < lines.length; i++) {
  // Fix lines that have leading spaces but shouldn't (inside the class body)
  // The class methods have no indentation in this file
  if (lines[i].match(/^      /) && !lines[i].match(/^      /g)?.[0]) {
    // Skip - this is fine
  }

  // Actually, let me just strip leading whitespace from lines that are part of
  // the is3D vector loops. The pattern is: lines between 'for (const vector'
  // and the closing '}' of that for loop.
}

// Simpler approach: just strip all leading whitespace from lines that contain
// is3D-related code, since the file uses no indentation
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('is3D') ||
      (lines[i].includes("as Vector3D") && lines[i].includes('.z)')) ||
      lines[i].match(/^\s+if \(is3D\)/) ||
      lines[i].match(/^\s+} else {/) ||
      lines[i].match(/^\s+const z = this/) ||
      lines[i].match(/^\s+lines\.push.*vec[23]/) ||
      lines[i].match(/^\s+}$/)) {
    // Only strip if it's inside a method (not at top level)
    if (i > 0 && lines[i].match(/^\s{2,}/)) {
      lines[i] = lines[i].replace(/^\s+/, '');
      fixed++;
    }
  }
}

fs.writeFileSync('src/features/persistence/ExportCode.ts', lines.join('\n'));
console.log('Fixed ' + fixed + ' lines');