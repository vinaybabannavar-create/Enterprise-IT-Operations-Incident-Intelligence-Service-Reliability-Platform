let demoState = {
  broken: false,
  updatedAt: new Date()
};

/**
 * Returns the current demo target state.
 * @returns {{ broken: boolean, updatedAt: Date }}
 */
function getDemoStatus() {
  return { ...demoState };
}

/**
 * Switches the demo target endpoint between broken (503) and healthy (200).
 * @param {boolean} broken
 * @returns {{ broken: boolean, updatedAt: Date }}
 */
function setDemoBroken(broken) {
  demoState = {
    broken: Boolean(broken),
    updatedAt: new Date()
  };
  return { ...demoState };
}

module.exports = {
  getDemoStatus,
  setDemoBroken
};
