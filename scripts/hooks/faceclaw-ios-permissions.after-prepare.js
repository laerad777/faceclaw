const fs = require('node:fs');
const path = require('node:path');

module.exports = function ($iOSProjectService, hookArgs) {
  if (hookArgs.prepareData.platform !== 'ios') return;

  const { projectData } = hookArgs;
  const { projectRoot } = $iOSProjectService.getPlatformData(projectData);
  const resources = $iOSProjectService.getAppResourcesDestinationDirectoryPath(projectData);
  const project = $iOSProjectService.createPbxProj(projectData);
  const references = project.pbxFileReferenceSection();
  const groups = new Map();
  let changed = false;

  for (const locale of ['en', 'ko']) {
    // NativeScript's prepareAppResources copies App_Resources/iOS recursively
    // into <project>/Resources, but prepareProject registers only top-level entries.
    const directory = path.join(resources, `${locale}.lproj`);
    const relativeDirectory = path.relative(projectRoot, directory);
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const { name } = entry;
      let groupKey = groups.get(name);
      if (!groupKey) {
        groupKey = project.findPBXVariantGroupKey({ name });
        if (!groupKey) {
          // This adds the whole variant group to Copy Bundle Resources. Keep it
          // out of the Resources PBXGroup: NativeScript assumes those children
          // are PBXFileReferences when it prepares the project again.
          groupKey = project.addLocalizationVariantGroup(name, { skipAddToResourcesGroup: true }).fileRef;
          project.addToPbxGroup(groupKey, project.getFirstProject().firstProject.mainGroup);
          changed = true;
        }
        groups.set(name, groupKey);
      }

      const resourcePath = path.join(relativeDirectory, name);
      const child = project.getPBXVariantGroupByKey(groupKey).children.find(({ comment }) => comment === locale);
      if (!child) {
        project.addResourceFile(resourcePath, {
          basename: locale,
          sourceTree: 'SOURCE_ROOT',
          variantGroup: true,
          lastKnownFileType: entry.isDirectory() ? 'folder' : undefined,
        }, groupKey);
        changed = true;
      } else {
        // The template's English InfoPlist.strings starts outside Resources.
        const ref = references[child.value];
        if ((ref.path !== resourcePath && ref.path !== `"${resourcePath}"`) || ref.sourceTree !== 'SOURCE_ROOT') {
          ref.path = `"${resourcePath}"`;
          ref.sourceTree = 'SOURCE_ROOT';
          changed = true;
        }
      }
    }
    // Remove the generic directory entry only after registering every child.
    if (project.hasFile(relativeDirectory)) {
      project.removeResourceFile(relativeDirectory);
      changed = true;
    }
    if (!project.hasKnownRegion(locale)) {
      project.addKnownRegion(locale);
      changed = true;
    }
  }
  if (changed) $iOSProjectService.savePbxProj(project, projectData, true);
};
