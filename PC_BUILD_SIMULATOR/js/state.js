/* Estado global y persistencia local del simulador. */

(function () {
  const STORAGE_KEY = 'buildsim-mod603-v8';

  function readSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn('No se pudo leer el estado guardado:', error);
      return null;
    }
  }

  const saved = readSavedState() || {};
  const selected = { ...window.PC_DEFAULT_SELECTION, ...(saved.selected || {}) };

  // Evitar que un identificador antiguo o inexistente rompa el catálogo.
  Object.keys(window.PC_COMPONENTS).forEach(category => {
    const exists = window.PC_COMPONENTS[category].some(item => item.id === selected[category]);
    if (!exists) selected[category] = window.PC_DEFAULT_SELECTION[category] || '';
  });

  window.PC_STATE = {
    selected,
    installed: Array.isArray(saved.installed) ? saved.installed.filter(key => window.PC_ASSEMBLY_STEPS.some(step => step.key === key)) : [],
    activeView: 'home'
  };

  window.savePCState = function () {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        selected: window.PC_STATE.selected,
        installed: window.PC_STATE.installed
      }));
    } catch (error) {
      console.warn('No se pudo guardar el estado:', error);
    }
  };

  window.getSelectedComponent = function (category) {
    const id = window.PC_STATE.selected[category];
    const item = (window.PC_COMPONENTS[category] || []).find(item => item.id === id) || null;
    if (category === 'gpu' && item) {
      const cpu = window.getSelectedComponent('processor');
      return cpu ? { ...item, name: `AMD Radeon Graphics integrada (${cpu.name.replace('AMD ', '')})` } : item;
    }
    return item;
  };

  window.getBuildTotal = function () {
    return Object.keys(window.PC_COMPONENTS).reduce((total, category) => {
      const item = window.getSelectedComponent(category);
      return total + (item ? Number(item.price || 0) : 0);
    }, 0);
  };

  window.formatBs = function (amount) {
    return new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB', maximumFractionDigits: 0 }).format(amount).replace('BOB', 'Bs');
  };
})();
