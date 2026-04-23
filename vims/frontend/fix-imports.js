const fs = require('fs');
const path = require('path');

// Function to recursively find all .jsx and .js files
function findFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      findFiles(filePath, fileList);
    } else if (file.endsWith('.jsx') || file.endsWith('.js')) {
      fileList.push(filePath);
    }
  });
  
  return fileList;
}

// Function to fix import paths in a file
function fixImports(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;
    
    // Fix common import patterns
    const fixes = [
      // Fix utils imports
      { from: /from ['"]\.\.\/\.\.\/utils/g, to: "from '../../shared/utils" },
      { from: /from ['"]\.\.\/\.\.\/\.\.\/utils/g, to: "from '../../shared/utils" },
      
      // Fix hooks imports  
      { from: /from ['"]\.\.\/\.\.\/hooks/g, to: "from '../../shared/hooks" },
      { from: /from ['"]\.\.\/\.\.\/\.\.\/hooks/g, to: "from '../../shared/hooks" },
      
      // Fix contexts imports
      { from: /from ['"]\.\.\/\.\.\/contexts/g, to: "from '../../shared/contexts" },
      { from: /from ['"]\.\.\/\.\.\/\.\.\/contexts/g, to: "from '../../shared/contexts" },
      
      // Fix api imports for features
      { from: /from ['"]\.\.\/\.\.\/api['"]$/g, to: "from '../../shared/api'" },
      { from: /from ['"]\.\.\/\.\.\/api\/auth['"]$/g, to: "from '../../shared/api/auth'" },
    ];
    
    fixes.forEach(fix => {
      if (fix.from.test(content)) {
        content = content.replace(fix.from, fix.to);
        changed = true;
      }
    });
    
    if (changed) {
      fs.writeFileSync(filePath, content);
      console.log(`Fixed imports in: ${filePath}`);
    }
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error.message);
  }
}

// Main execution
const srcDir = path.join(__dirname, 'src');
const files = findFiles(srcDir);

console.log(`Found ${files.length} files to process...`);
files.forEach(fixImports);
console.log('Import fixing complete!');