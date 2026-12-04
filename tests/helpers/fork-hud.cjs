// The fork's compact HUD modules (app/ui/fork-hud/) with the compact layouts
// turned off, for tests of the upstream screens they would otherwise replace.
exports.forkHudOff = { forkHudEnabled: () => false, markNotificationRead() {} };
