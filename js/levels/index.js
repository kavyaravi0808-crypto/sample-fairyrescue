/* ==========================================================================
   Fairy Rescue - Level Manager / Registry
   Provides a clean interface to access all three playable levels.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  function createLevelManager() {
    const levels = (FairyRescue.levelDefinitions || [])
      .slice()
      .sort((a, b) => a.id - b.id);

    return {
      getAll() {
        return levels.slice();
      },

      getCount() {
        return levels.length;
      },

      getById(id) {
        return levels.find((level) => level.id === Number(id)) || levels[0] || null;
      },

      getByIndex(index) {
        if (levels.length === 0) return null;
        const safeIndex = Math.max(0, Math.min(index, levels.length - 1));
        return levels[safeIndex];
      },

      getNext(currentId) {
        const currentIndex = levels.findIndex((level) => level.id === Number(currentId));
        if (currentIndex === -1 || currentIndex + 1 >= levels.length) return null;
        return levels[currentIndex + 1];
      }
    };
  }

  FairyRescue.LevelManager = createLevelManager();
})(window);
