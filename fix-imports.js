const fs = require('fs');
const path = require('path');

const walk = (dir) => {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.ts') || file.endsWith('.tsx')) {
        results.push(file);
      }
    }
  });
  return results;
};

const srcFiles = walk('src');
const testFiles = walk('__tests__');

const allFiles = [...srcFiles, ...testFiles];

allFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // For files in src/features/* and src/three
  if (file.includes('src\\features\\') || file.includes('src/features/') || file.includes('src\\three\\') || file.includes('src/three/')) {
    // Math imports
    content = content.replace(/from '\.\.\/lib\/math/g, "from '../../lib/math");
    // Component imports
    content = content.replace(/from '\.\.\/components/g, "from '../../components");
    content = content.replace(/from '\.\.\/lib/g, "from '../../lib");
    // Cross-feature imports (was './X', now might be '../other_feature/X')
    content = content.replace(/from '\.\/FormulaBar'/g, "from '../interactions/FormulaBar'");
    content = content.replace(/from '\.\/MultiSelect'/g, "from '../interactions/MultiSelect'");
    content = content.replace(/from '\.\/SnapToMath'/g, "from '../interactions/SnapToMath'");
    content = content.replace(/from '\.\/TransformationPresets'/g, "from '../interactions/TransformationPresets'");
    content = content.replace(/from '\.\/MatrixSliders'/g, "from '../interactions/MatrixSliders'");

    content = content.replace(/from '\.\/ExportMedia'/g, "from '../persistence/ExportMedia'");
    content = content.replace(/from '\.\/ExportLatex'/g, "from '../persistence/ExportLatex'");
    content = content.replace(/from '\.\/ExportCode'/g, "from '../persistence/ExportCode'");
    content = content.replace(/from '\.\/LocalStorageSync'/g, "from '../persistence/LocalStorageSync'");
    content = content.replace(/from '\.\/ShareUrl'/g, "from '../persistence/ShareUrl'");

    content = content.replace(/from '\.\/ComplexPlane3D'/g, "from '../../three/ComplexPlane3D'");
    content = content.replace(/from '\.\/FourthDimension'/g, "from '../../three/FourthDimension'");
    
    // Any remaining cross imports might need careful tuning, but let's see what breaks.
  }

  // For tests
  if (file.includes('__tests__\\features\\') || file.includes('__tests__/features/') || file.includes('__tests__\\three\\') || file.includes('__tests__/three/')) {
    // Up one more level for absolute root imports
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers/g, "from '../../../src/features/visualizers'"); // This handles some, but we need specific mapping

    // Let's replace generic visualizers import
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/DeterminantGeometry'/g, "from '../../../src/features/visualizers/DeterminantGeometry'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/SVDExplorer'/g, "from '../../../src/features/visualizers/SVDExplorer'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/KernelImage'/g, "from '../../../src/features/visualizers/KernelImage'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/GramSchmidt'/g, "from '../../../src/features/visualizers/GramSchmidt'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/SpanShading'/g, "from '../../../src/features/visualizers/SpanShading'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/ProjectionSnapper'/g, "from '../../../src/features/visualizers/ProjectionSnapper'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/ComplexPlane'/g, "from '../../../src/features/visualizers/ComplexPlane'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/LeastSquaresViz'/g, "from '../../../src/features/visualizers/LeastSquaresViz'");

    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/FormulaBar'/g, "from '../../../src/features/interactions/FormulaBar'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/MatrixSliders'/g, "from '../../../src/features/interactions/MatrixSliders'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/TransformationPresets'/g, "from '../../../src/features/interactions/TransformationPresets'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/MultiSelect'/g, "from '../../../src/features/interactions/MultiSelect'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/SnapToMath'/g, "from '../../../src/features/interactions/SnapToMath'");

    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/LocalStorageSync'/g, "from '../../../src/features/persistence/LocalStorageSync'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/ShareUrl'/g, "from '../../../src/features/persistence/ShareUrl'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/ExportLatex'/g, "from '../../../src/features/persistence/ExportLatex'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/ExportCode'/g, "from '../../../src/features/persistence/ExportCode'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/ExportMedia'/g, "from '../../../src/features/persistence/ExportMedia'");

    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/ComplexPlane3D'/g, "from '../../../src/three/ComplexPlane3D'");
    content = content.replace(/from '\.\.\/\.\.\/src\/visualizers\/FourthDimension'/g, "from '../../../src/three/FourthDimension'");
    
    // Math and other lib imports from tests
    content = content.replace(/from '\.\.\/\.\.\/src\/lib/g, "from '../../../src/lib'");
    content = content.replace(/from '\.\.\/\.\.\/src\/components/g, "from '../../../src/components'");
  }

  // Also catch FourthDimension TS error `src/three/FourthDimension.ts(393,5): error TS2322: Type 'number' is not assignable to type 'string'.`
  if (file.includes('FourthDimension.ts')) {
     // I'll leave the type error for a targeted multi_replace later if the codemod is messy here,
     // or I can try to find and fix it now if I view the file.
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
  }
});

console.log('Codemod complete.');
