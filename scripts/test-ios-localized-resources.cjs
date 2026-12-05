const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const hook = require('./hooks/faceclaw-ios-permissions.after-prepare.js');

// Use the same CLI and Xcode project writer as `ns build`, without invoking Xcode.
// Install with `npm install --global nativescript@9` or set NATIVESCRIPT_CLI_DIR.
const cli = process.env.NATIVESCRIPT_CLI_DIR ??
  path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'nativescript');
const requireCli = createRequire(path.join(cli, 'package.json'));
const { FileSystem } = requireCli('./lib/common/file-system');
const { IOSProjectService } = requireCli('./lib/services/ios-project-service');
const xcode = requireCli('nativescript-dev-xcode');
const runtime = path.dirname(require.resolve('@nativescript/ios/package.json'));
const sourceResources = path.resolve(__dirname, '../App_Resources/iOS');
const nativeTable = 'FaceclawNative.strings';

for (const englishNativeTable of [false, true]) {
  test(`iOS prepare bundles localized resources with${englishNativeTable ? '' : 'out'} an English native table`, async (t) => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'faceclaw-ios-resources-'));
    t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
    const appResources = path.join(temp, 'App_Resources');
    const ios = path.join(appResources, 'iOS');
    fs.mkdirSync(ios, { recursive: true });
    for (const locale of ['en', 'ko']) {
      const lproj = `${locale}.lproj`;
      fs.cpSync(path.join(sourceResources, lproj), path.join(ios, lproj), { recursive: true });
    }
    if (englishNativeTable) {
      fs.writeFileSync(path.join(ios, 'en.lproj', nativeTable), '"Scan app QR code" = "Scan app QR code";');
    }
    const extraFile = 'Welcome.json';
    const extraFolder = 'Help';
    fs.writeFileSync(path.join(ios, 'ko.lproj', extraFile), '{}');
    fs.mkdirSync(path.join(ios, 'ko.lproj', extraFolder));
    fs.writeFileSync(path.join(ios, 'ko.lproj', extraFolder, 'intro.txt'), '시작');
    const ordinaryFile = 'shared.txt';
    fs.writeFileSync(path.join(ios, ordinaryFile), 'shared');

    const projectName = 'faceclaw';
    const projectRoot = path.join(temp, 'platforms/ios');
    const pbxproj = path.join(projectRoot, `${projectName}.xcodeproj`, 'project.pbxproj');
    fs.mkdirSync(path.dirname(pbxproj), { recursive: true });
    const template = path.join(runtime, 'framework/__PROJECT_NAME__.xcodeproj/project.pbxproj');
    fs.writeFileSync(pbxproj, fs.readFileSync(template, 'utf8').replaceAll('__PROJECT_NAME__', projectName));

    const projectData = { projectName, getAppResourcesDirectoryPath: () => appResources };
    projectData.platformsDir = path.dirname(projectRoot);
    const prepareData = { platform: 'ios' };
    const service = Object.assign(Object.create(IOSProjectService.prototype), {
      $fs: new FileSystem(),
      $xcode: xcode,
      $options: {},
      $mobileHelper: { normalizePlatformName: name => name },
      $projectDataService: { getRuntimePackage: () => ({ name: '@nativescript/ios' }) },
      $logger: { trace() {} },
      $devicePlatformsConstants: { iOS: 'iOS' },
      $iOSExtensionsService: { removeExtensions() {} },
      $iOSWatchAppService: { addWatchAppFromPath() {} },
      $projectConfigService: { getValue: () => [] },
      getPbxProjPath: () => pbxproj,
      getAllProductionPlugins: () => [],
      addExtensions() {},
      prepareNativeSourceCode() {},
    });
    const prepared = service.getAppResourcesDestinationDirectoryPath(projectData);
    const relativeResources = path.relative(projectRoot, prepared);
    const expected = new Map([
      ['InfoPlist.strings', ['en', 'ko']],
      [nativeTable, englishNativeTable ? ['en', 'ko'] : ['ko']],
      [extraFile, ['ko']],
      [extraFolder, ['ko']],
    ]);
    const unquote = value => value.replace(/^"(.*)"$/, '$1');

    // A second prepare re-registers the directories, but must keep exactly one
    // build entry per table and must not choke on our new variant groups.
    for (let run = 0; run < 2; run++) {
      service.prepareAppResources(projectData);
      await service.prepareProject(projectData, prepareData);
      const initialProject = service.createPbxProj(projectData);
      for (const locale of ['en', 'ko']) {
        assert.ok(initialProject.hasFile(path.join(relativeResources, `${locale}.lproj`)));
      }
      hook(service, { prepareData, projectData });
      const project = service.createPbxProj(projectData);
      const references = project.pbxFileReferenceSection();
      const buildFiles = project.pbxBuildFileSection();
      const phaseReferences = project.pbxResourcesBuildPhaseObj(project.getFirstTarget().uuid).files
        .map(({ value }) => buildFiles[value].fileRef);
      for (const [name, locales] of expected) {
        const key = project.findPBXVariantGroupKey({ name });
        assert.ok(key, `${name} variant group`);
        assert.equal(phaseReferences.filter(ref => ref === key).length, 1, `${name} Copy Bundle Resources entry`);
        const children = project.getPBXVariantGroupByKey(key).children;
        assert.deepEqual(children.map(({ comment }) => comment).sort(), locales);
        for (const { value, comment } of children) {
          const reference = references[value];
          assert.equal(unquote(reference.sourceTree), 'SOURCE_ROOT');
          const localizedPath = path.join(`${comment}.lproj`, name);
          assert.equal(unquote(reference.path), path.join(relativeResources, localizedPath));
          assert.ok(project.hasKnownRegion(comment));
          assert.ok(!phaseReferences.includes(value), `no duplicate copy of ${localizedPath}`);
          if (name === extraFolder) {
            assert.equal(unquote(reference.lastKnownFileType), 'folder');
            assert.equal(fs.readFileSync(path.join(prepared, localizedPath, 'intro.txt'), 'utf8'), '시작');
          } else {
            assert.deepEqual(fs.readFileSync(path.join(prepared, localizedPath)), fs.readFileSync(path.join(ios, localizedPath)));
          }
        }
      }
      for (const locale of ['en', 'ko']) {
        assert.ok(!project.hasFile(path.join(relativeResources, `${locale}.lproj`)));
      }
      assert.ok(phaseReferences.includes(project.hasFile(path.join(relativeResources, ordinaryFile)).fileRef));
    }
  });
}
