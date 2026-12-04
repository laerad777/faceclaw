const path = require('node:path');

module.exports = function ($iOSProjectService, hookArgs) {
  if (hookArgs.prepareData.platform !== 'ios') return;

  const { projectData } = hookArgs;
  const { projectRoot } = $iOSProjectService.getPlatformData(projectData);
  const resources = $iOSProjectService.getAppResourcesDestinationDirectoryPath(projectData);
  const project = $iOSProjectService.createPbxProj(projectData);
  const name = 'InfoPlist.strings';
  // The runtime template already copies this variant group. Use it instead of
  // NativeScript's generic directory references, which don't register locales.
  const groupKey = project.findPBXVariantGroupKey({ name });
  const group = project.getPBXVariantGroupByKey(groupKey);
  const references = project.pbxFileReferenceSection();
  let changed = false;

  for (const locale of ['en', 'ko']) {
    const directory = path.relative(projectRoot, path.join(resources, `${locale}.lproj`));
    const stringsPath = path.join(directory, name);
    if (project.hasFile(directory)) {
      project.removeResourceFile(directory);
      changed = true;
    }

    const child = group.children.find(({ comment }) => comment === locale);
    if (!child) {
      project.addResourceFile(stringsPath, { basename: locale, sourceTree: 'SOURCE_ROOT', variantGroup: true }, groupKey);
      changed = true;
    } else {
      const ref = references[child.value];
      if ((ref.path !== stringsPath && ref.path !== `"${stringsPath}"`) || ref.sourceTree !== 'SOURCE_ROOT') {
        ref.path = stringsPath;
        ref.sourceTree = 'SOURCE_ROOT';
        changed = true;
      }
    }
    if (!project.hasKnownRegion(locale)) {
      project.addKnownRegion(locale);
      changed = true;
    }
  }
  if (changed) $iOSProjectService.savePbxProj(project, projectData, true);
};
