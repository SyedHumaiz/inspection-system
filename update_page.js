const fs = require('fs');
const path = require('path');

const targetPath = 'c:\\Users\\Family builders\\Desktop\\inspection-system\\Frontend\\app\\dashboard\\admin\\projects\\[projectId]\\page.tsx';
let content = fs.readFileSync(targetPath, 'utf8');

const targetStr = `        {/* Reports Section (Future) */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Project Reports</h2>
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">Reports functionality coming soon</p>
            <p className="text-gray-500 text-sm mt-2">Track inspection reports and analytics for this project</p>
          </div>
        </div>`;

const replacementStr = `        {/* Reports Section */}
        <ProjectReportsTable projectId={projectId} />`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replacementStr);
  fs.writeFileSync(targetPath, content, 'utf8');
  console.log('Successfully replaced report section.');
} else {
  console.log('Target string not found. Trying simpler replace.');
  const targetStr2 = '{/* Reports Section (Future) */}';
  if (content.includes(targetStr2)) {
     const idx = content.indexOf(targetStr2);
     const endIdx = content.indexOf('</div>', content.indexOf('</div>', idx) + 6);
     // basically replace that whole block
     console.log('Target found with alternative method.');
     const section = content.substring(idx - 8, endIdx + 14);
     content = content.replace(section, replacementStr);
     fs.writeFileSync(targetPath, content, 'utf8');
     console.log('Successfully replaced report section via fallback.');
  } else {
     console.log('Could not find Reports Section at all.');
  }
}
