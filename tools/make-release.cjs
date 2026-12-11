// Writes assets/release-v<VERSION>.json: sha256 of every deployable code/text file.
// build.php compares the live server against it. Run after a version bump:
//   node tools/make-release.cjs
const fs=require('fs'),path=require('path'),crypto=require('crypto'),root=path.resolve(__dirname,'..');
const release=fs.readFileSync(root+'/VERSION','utf8').trim().toUpperCase();
if (!/^V[1-9][0-9]*$/.test(release)) throw new Error('VERSION must have the form V123');
const version=Number(release.slice(1));
function stamp(file, replacements) {
    const pathname=path.join(root,file);
    const previous=fs.readFileSync(pathname,'utf8');
    let content=previous;
    for (const [pattern,value] of replacements) {
        if (!pattern.test(content)) throw new Error('Missing release marker in '+file+': '+pattern);
        content=content.replace(pattern,value);
    }
    if (content!==previous) fs.writeFileSync(pathname,content);
}
stamp('index.html',[
    [/(<title>next90sim · )v\d+(<\/title>)/i, '$1'+release+'$2'],
    [/(id="headerBuild"[^>]*>)v\d+(<\/a>)/i, '$1'+release+'$2'],
    [/(id="siteBuild"[^>]*>)v\d+(<\/a>)/i, '$1'+release+'$2'],
]);
stamp('tahmin.html',[[/(id="prReviewBuild">)v\d+(<\/small>)/i, '$1'+release+'$2']]);
stamp('index.php',[[/X-Next90sim-Build: \d+/, 'X-Next90sim-Build: '+version]]);
stamp('build.php',[
    [/release-v\d+\.json/,'release-v'+version+'.json'],
    [/'build'=>\d+/, "'build'=>"+version],
]);
const skip=/^(\.git|docs|tests|tools|data\/private)(\/|$)|^(AGENTS|CLAUDE|README)\.md$|^VERSION$|release-v\d+\.json$/,code=/\.(html|php|js|css|json|htaccess)$|^\.htaccess$/;
const files={};(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const abs=path.join(dir,e.name),rel=path.relative(root,abs).split(path.sep).join('/');if(skip.test(rel))continue;if(e.isDirectory())walk(abs);else if((code.test(e.name)||rel==='assets/next90sim-avatar.svg')&&fs.statSync(abs).size<12e6)files[rel]=crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');}})(root);
const sorted=Object.fromEntries(Object.entries(files).sort(([a],[b])=>a.localeCompare(b)));
fs.writeFileSync(root+`/assets/release-v${version}.json`,JSON.stringify({build:version,baseBuild:version-1,files:sorted},null,1));
console.log(`release-v${version}.json: ${Object.keys(sorted).length} files`);
