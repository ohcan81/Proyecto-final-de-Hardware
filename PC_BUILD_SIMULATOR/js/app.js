/* Interfaz, navegación y operaciones del simulador. */
(function () {
  const content = document.getElementById('appContent');
  const pageTitle = document.getElementById('pageTitle');
  const sidebar = document.getElementById('sidebar');
  const titles = {
    home: 'Panel principal',
    components: 'Catálogo de componentes',
    compatibility: 'Validación de compatibilidad',
    assembly: 'Proceso de ensamblaje 3D',
    result: 'Resultado del ensamblaje'
  };
  let toastTimer = null;

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function notify(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  // El desmontaje del visor 3D nunca debe bloquear la navegación.
  function safelyDestroy3D() {
    if (typeof window.destroyPC3D !== 'function') return;
    try {
      window.destroyPC3D();
    } catch (error) {
      console.warn('No se pudo liberar completamente el visor 3D; la navegación continuará.', error);
    }
  }

  function go(view) {
    if (!titles[view]) return;

    // render() libera el visor de forma protegida y luego cambia el contenido.
    window.PC_STATE.activeView = view;

    try {
      render();
    } catch (error) {
      console.error('Error al abrir el módulo ' + view + ':', error);
      pageTitle.textContent = titles[view] || 'Módulo';
      content.innerHTML = `
        <section class="panel" style="padding:28px;margin-top:20px">
          <h2>No se pudo mostrar este módulo</h2>
          <p>El error del visor 3D no debería impedir la navegación. Recarga la página y vuelve a intentarlo.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-action="retry-view">Reintentar</button>
            <button class="btn btn-secondary" data-view="home">Volver al inicio</button>
          </div>
        </section>`;
    }

    sidebar.classList.remove('open');
  }

  function selectedCount() {
    return Object.keys(window.PC_COMPONENTS).filter(key => window.getSelectedComponent(key)).length;
  }

  function currentStepIndex() {
    return window.PC_ASSEMBLY_STEPS.findIndex(step => !window.PC_STATE.installed.includes(step.key));
  }

  function renderHome() {
    const analysis = window.analyzeCompatibility();
    const installed = window.PC_STATE.installed.length;
    const totalSteps = window.PC_ASSEMBLY_STEPS.length;
    return `
      <section class="hero">
        <div class="hero-copy">
          <span class="pill">● SIMULADOR INTERACTIVO</span>
          <h2>CONSTRUYE<br>TU <span>PC IDEAL.</span></h2>
          <p>Selecciona los componentes, comprueba su compatibilidad y ensambla tu equipo de escritorio paso a paso. Presupuesto actual: ${formatBs(getBuildTotal())}.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-view="components">Comenzar armado <span>→</span></button>
            <button class="btn btn-secondary" data-view="assembly">Explorar ensamblaje 3D</button>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true"><div class="tower"><i class="fan one"></i><i class="fan two"></i><i class="fan three"></i></div></div>
      </section>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon">▦</div><div><div class="stat-number">${selectedCount().toString().padStart(2, '0')}</div><div class="stat-label">Componentes seleccionados</div></div></div>
        <div class="stat-card"><div class="stat-icon">✓</div><div><div class="stat-number">${analysis.passed.toString().padStart(2, '0')}</div><div class="stat-label">Verificaciones superadas</div></div></div>
        <div class="stat-card"><div class="stat-icon">⚙</div><div><div class="stat-number">${installed.toString().padStart(2, '0')} / ${totalSteps}</div><div class="stat-label">Pasos de ensamblaje completados</div></div></div>
      </div>
      <div class="section-heading"><div><h2>Explora el simulador</h2><p>Herramientas disponibles para desarrollar tu equipo.</p></div></div>
      <div class="quick-grid">
        <article class="quick-card"><div class="quick-icon">▦</div><h3>Catálogo de hardware</h3><p>Explora diez categorías de hardware y elige entre los modelos disponibles.</p></article>
        <article class="quick-card"><div class="quick-icon">✓</div><h3>Compatibilidad automática</h3><p>Comprueba socket, tipo de memoria, almacenamiento, alimentación y conexiones externas.</p></article>
        <article class="quick-card"><div class="quick-icon">◈</div><h3>Ensamblaje tridimensional</h3><p>El montaje 3D representa los componentes elegidos y muestra el avance de cada etapa.</p></article>
      </div>
      ${renderRequiredBuildSummary()}`;
  }

  function componentSpecs(item, category) {
    const s = item.specs || {};
    let specs = [];
    switch (category) {
      case 'motherboard':
        specs = [`Socket ${s.socket}`, s.chipset, s.memoryType, s.formFactor, `Hasta ${s.maxRam} GB`, `${s.dimmSlots} ranuras DIMM`, `${s.m2Slots} ranura M.2`, `${s.sataPorts} SATA3`, s.lan, s.audio, `Video: ${(s.videoOutputs || []).join(' / ')}`];
        break;
      case 'processor':
        specs = [s.architecture, `${s.cores} núcleos / ${s.threads} hilos`, `${s.baseClock} base`, `Turbo ${s.boostClock}`, `${s.cacheL3} caché L3`, `${s.tdp} W TDP`, `${s.graphicsModel} integrada`];
        break;
      case 'ram':
        specs = [s.memoryType, `${s.capacity} GB`, s.modules, s.speed, s.heatsink ? 'Con disipador' : ''];
        break;
      case 'gpu':
        specs = ['Gráficos integrados', `${s.cores} núcleos`, s.frequency, 'Sin tarjeta dedicada'];
        break;
      case 'storage':
        specs = [s.capacity, s.interface, s.protocol, s.formFactor && s.formFactor !== 'Por confirmar' ? `Formato ${s.formFactor}` : 'Formato por confirmar'];
        break;
      case 'psu':
        specs = [`${s.wattage} W`, s.certification, s.formFactor];
        break;
      case 'case':
        specs = [s.color, s.formFactor, s.preinstalledFans, `Cooler hasta ${s.maxCoolerHeight} mm`];
        break;
      case 'cooler':
        specs = [s.coolingType, `Socket ${s.sockets.join('/')}`, 'Incluido con CPU (confirmar BOX)'];
        break;
      case 'monitor':
        specs = [s.size, s.panel, s.refreshRate, `Entradas ${(s.videoInputs || []).join(' / ')}`];
        break;
      case 'stabilizer':
        specs = [s.capacity, 'Para equipo y monitor'];
        break;
      default:
        specs = [];
    }
    return specs
      .filter(value => value !== undefined && value !== null && value !== '')
      .map(value => `<span class="spec-chip">${esc(value)}</span>`)
      .join('');
  }

  function componentPriceLabel(item, categoryKey) {
    if (!item) return 'Componente pendiente';
    if (Number(item.price) === 0 && categoryKey === 'gpu') return 'Bs 0 · Gráficos integrados en el procesador';
    if (Number(item.price) === 0 && categoryKey === 'cooler') return 'Bs 0 · Incluido con el procesador (confirmar versión BOX)';
    return formatBs(item.price);
  }

  function renderComponents() {
    const cards = window.PC_CATEGORIES.map(category => {
      const selected = window.getSelectedComponent(category.key);
      const options = window.PC_COMPONENTS[category.key] || [];
      const picker = options.length > 1
        ? `<select data-category="${category.key}" aria-label="Seleccionar ${esc(category.label)}">${options.map(item => `<option value="${esc(item.id)}" ${selected && selected.id === item.id ? 'selected' : ''}>${esc(item.name)}${item.id === window.PC_DEFAULT_SELECTION[category.key] ? ' · Inicial' : ''}</option>`).join('')}</select>`
        : `<div class="fixed-model"><strong>${selected ? esc(selected.name) : 'No seleccionado'}</strong><span>MODELO DISPONIBLE</span></div>`;
      const quantity = selected && selected.quantity ? `<small>Cantidad: ${selected.quantity} módulos · ${formatBs(selected.unitPrice)} por módulo</small>` : '';
      const priceNote = selected && selected.priceNote ? `<small>${esc(selected.priceNote)}</small>` : '';
      return `<article class="component-card" data-component-card="${category.key}">
        <div class="component-card-head"><div class="component-icon">${category.icon}</div><div><h3>${esc(category.label)}</h3><div class="component-type">${esc(category.description)}</div></div></div>
        ${picker}
        <div class="component-specs">${selected ? componentSpecs(selected, category.key) : ''}</div>
        <div class="component-price">${componentPriceLabel(selected, category.key)}${quantity}${priceNote}</div>
      </article>`;
    }).join('');
    const allLoaded = window.PC_CATEGORIES.every(category => Boolean(window.getSelectedComponent(category.key)));
    const total = window.getBuildTotal();
    return `<div class="page-intro"><h2>Catálogo de componentes</h2><p>Consulta los modelos, sus especificaciones y precios para configurar tu equipo.</p></div>
      <div class="build-banner"><div><span>CONFIGURACIÓN DEL EQUIPO</span><strong>Equipo de escritorio · Ubuntu 26.04</strong><small>Precios en bolivianos · Alternativas con precios referenciales</small></div><div class="build-banner-total"><strong>${formatBs(total)}</strong><small>${allLoaded ? '10 de 10 componentes cargados' : 'Configuración incompleta'}</small></div></div>
      <div class="component-grid">${cards}</div>
      <div class="catalog-actions"><span class="muted-note">${selectedCount()} de ${window.PC_CATEGORIES.length} componentes seleccionados · Presupuesto actual: ${formatBs(total)}.</span><div class="hero-actions"><button class="btn btn-secondary" data-action="reset-build">Restaurar configuración inicial</button><button class="btn btn-primary" data-view="compatibility">Comprobar compatibilidad →</button></div></div>`;
  }

  function renderRequiredBuildSummary() {
    return `<section class="required-build-summary"><div class="required-build-heading"><div><span>CONFIGURACIÓN DEL EQUIPO</span><h3>Componentes del armado</h3></div><strong>${formatBs(window.getBuildTotal())}</strong></div><div class="required-build-grid">${window.PC_CATEGORIES.map(category => {
      const item = window.getSelectedComponent(category.key);
      return `<div class="required-build-item"><span>${esc(category.label)}</span><strong>${item ? esc(item.name) : 'No seleccionado'}</strong></div>`;
    }).join('')}</div></section>`;
  }

  function renderCompatibility() {
    const result = window.analyzeCompatibility();
    const stateClass = result.failures ? 'bad' : (result.pending ? '' : 'good');
    const mainLabel = result.failures ? 'INCOMPATIBLE' : (result.pending ? 'REVISIÓN PENDIENTE' : 'COMPATIBLE');
    const noticeClass = result.failures ? 'error' : (result.pending ? 'warning' : '');
    const noticeText = result.failures
      ? 'Se detectaron incompatibilidades. Regresa al catálogo y cambia los componentes indicados antes de ensamblar.'
      : result.pending ? 'Faltan componentes por seleccionar para completar todas las verificaciones.'
      : 'Todas las verificaciones del simulador han sido superadas. La configuración cumple los criterios técnicos registrados.';
    const checks = result.checks.map(check => {
      const status = check.pending ? 'pending' : (check.ok ? 'ok' : 'fail');
      const icon = check.pending ? '!' : (check.ok ? '✓' : '×');
      const label = check.pending ? 'PENDIENTE' : (check.ok ? 'COMPATIBLE' : 'INCOMPATIBLE');
      return `<article class="check-card"><div class="check-icon ${status}">${icon}</div><div><h3>${esc(check.title)}</h3><p>${esc(check.detail)}</p><span class="check-status ${status}">${label}</span></div></article>`;
    }).join('');
    return `<div class="page-intro"><h2>Validación de compatibilidad</h2><p>Analiza los componentes seleccionados y comprueba que cumplan con los requisitos técnicos para funcionar correctamente en conjunto.</p></div>
      <section class="compat-summary ${stateClass}"><div class="compat-main"><div class="compat-symbol">${result.failures ? '!' : '✓'}</div><div><small>RESULTADO DEL ANÁLISIS</small><strong>${mainLabel}</strong><p>Diagnóstico automático de la configuración actual.</p></div></div>
      <div class="compat-metric"><strong>${result.passed}</strong><span>Compatibles</span></div><div class="compat-metric"><strong>${result.failures}</strong><span>Incompatibles</span></div><div class="compat-metric"><strong>${result.total}</strong><span>Verificaciones</span></div></section>
      <div class="notice ${noticeClass}">${result.failures ? '✕' : '✓'} ${noticeText}</div>
      <div class="section-heading"><div><h2>Resultados de las verificaciones</h2><p>El sistema evalúa cada característica técnica registrada.</p></div><span class="pill">ANÁLISIS TÉCNICO</span></div>
      <div class="check-grid">${checks}</div>
      ${result.advisories && result.advisories.length ? `<section class="notice warning"><strong>Observaciones antes de la compra o montaje físico</strong><ul>${result.advisories.map(item => `<li>${esc(item)}</li>`).join('')}</ul></section>` : ''}
      <div class="catalog-actions"><button class="btn btn-secondary" data-view="components">← Volver al catálogo</button><button class="btn btn-primary" data-view="assembly" ${!result.compatible ? 'disabled title="Corrige las incompatibilidades antes de ensamblar"' : ''}>Continuar al ensamblaje →</button></div>`;
  }

  function renderAssembly() {
    const result = window.analyzeCompatibility();
    const index = currentStepIndex();
    const completed = index === -1;
    const step = completed ? null : window.PC_ASSEMBLY_STEPS[index];
    const count = window.PC_STATE.installed.length;
    const percent = Math.round(count / window.PC_ASSEMBLY_STEPS.length * 100);
    const stepList = window.PC_ASSEMBLY_STEPS.map((item, i) => {
      const done = window.PC_STATE.installed.includes(item.key);
      const current = !completed && item.key === step.key;
      return `<div class="step-item ${done ? 'done' : ''} ${current ? 'current' : ''}"><div class="step-number">${done ? '✓' : i + 1}</div><div class="step-text"><strong>${esc(item.title)}</strong><span>${esc(window.getSelectedComponent(item.key)?.name || item.short || item.title)}</span></div></div>`;
    }).join('');
    const instruction = completed
      ? `<div class="current-instruction"><div class="instruction-kicker">ENSAMBLAJE COMPLETADO</div><h3>¡Equipo ensamblado!</h3><p>Se completaron todos los pasos del proceso. Puedes revisar el resultado final y descargar la configuración.</p></div>`
      : `<div class="current-instruction"><div class="instruction-kicker">PASO ${index + 1} DE ${window.PC_ASSEMBLY_STEPS.length}</div><h3>${esc(step.title)}</h3><p>${window.getSelectedComponent(step.key) ? `<strong>${esc(window.getSelectedComponent(step.key).name)}</strong><br>` : ''}${esc(step.detail)}</p></div>`;
    const canInstall = result.compatible && !completed;
    return `<div class="page-intro"><h2>Ensamblaje virtual paso a paso</h2><p>Instala los componentes en orden. El modelo tridimensional se actualizará a medida que completes cada etapa del montaje.</p></div>
      ${!result.compatible ? `<div class="notice error">Hay incompatibilidades en la configuración. Corrígelas en el catálogo antes de continuar con el ensamblaje.</div>` : ''}
      ${renderRequiredBuildSummary()}
      <div class="assembly-layout">
        <section class="assembly-panel"><h3 class="panel-title">Progreso del ensamblaje</h3><p class="panel-subtitle">Sigue las etapas para completar el equipo.</p>
          <div class="progress-meta"><span>Progreso general</span><strong>${percent}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
          <div class="step-list">${stepList}</div>
          ${instruction}
          <div class="hero-actions"><button class="btn btn-primary" data-action="install-step" ${!canInstall ? 'disabled' : ''}>${completed ? 'Ensamblaje terminado ✓' : 'Instalar siguiente componente →'}</button><button class="btn btn-secondary" data-action="reset-assembly">Reiniciar montaje</button></div>
          ${completed ? `<div style="margin-top:13px"><button class="btn btn-success" data-view="result">Ver resultado final →</button></div>` : ''}
        </section>
        <section class="viewer-panel"><div class="viewer-header"><strong>VISTA TRIDIMENSIONAL DEL EQUIPO</strong><span>● MODELO INTERACTIVO</span></div><div class="viewer-stage" id="assembly3d"><div class="viewer-controls"><button id="pc3dReset" title="Restablecer cámara">↺</button><button id="pc3dRotate" title="Rotación automática">⟳</button></div><div class="viewer-overlay">Arrastra para girar · Rueda para zoom<br>Modelo esquemático de los componentes seleccionados.</div></div></section>
      </div>`;
  }

  function renderResult() {
    const result = window.analyzeCompatibility();
    const completed = window.PC_ASSEMBLY_STEPS.every(step => window.PC_STATE.installed.includes(step.key));
    const rows = window.PC_CATEGORIES.map(category => {
      const item = window.getSelectedComponent(category.key);
      return `<div class="result-row"><span>${esc(category.label)}</span><strong>${item ? esc(item.name) : 'No seleccionado'}</strong></div>`;
    }).join('');
    const status = completed && result.compatible;
    return `<div class="page-intro"><h2>Resultado del ensamblaje</h2><p>Resumen técnico del equipo, compatibilidad y costo.</p></div>
      <div class="result-layout">
        <section class="result-viewer"><div class="viewer-header"><strong>MODELO 3D DEL EQUIPO</strong><span>${status ? '● ENSAMBLAJE COMPLETO' : '● VISTA PREVIA'}</span></div><div class="viewer-stage" id="result3d"><div class="viewer-controls"><button id="pc3dReset" title="Restablecer cámara">↺</button><button id="pc3dRotate" title="Rotación automática">⟳</button></div><div class="viewer-overlay">Modelo tridimensional · Vista interactiva</div></div></section>
        <div class="result-side">
          <section class="result-status"><strong>${status ? '✓ EQUIPO ENSAMBLADO' : '◷ CONFIGURACIÓN EN PROCESO'}</strong><p>${status ? 'La configuración superó las verificaciones y se completaron todos los pasos de montaje.' : 'Este es el resumen de la configuración actual. Completa las verificaciones y el proceso de ensamblaje para finalizar.'}</p></section>
          <section class="panel"><h3 class="panel-title">Ficha técnica del equipo</h3><p class="panel-subtitle">Componentes y modelos seleccionados.</p><div class="result-list">${rows}</div><div class="result-total"><span>Costo total del equipo (hardware + monitor + estabilizador)</span><strong>${formatBs(getBuildTotal())}</strong></div></section>
          <section class="panel"><h3 class="panel-title">Estado de validación</h3><div class="result-row"><span>Verificaciones superadas</span><strong>${result.passed}/${result.total}</strong></div><div class="result-row"><span>Incompatibilidades</span><strong>${result.failures}</strong></div><div class="result-row"><span>Pasos completados</span><strong>${window.PC_STATE.installed.length}/${window.PC_ASSEMBLY_STEPS.length}</strong></div><div class="result-actions"><button class="btn btn-primary" data-action="export-json">Descargar configuración</button><button class="btn btn-secondary" data-action="print-report">Imprimir proforma / PDF</button></div></section>
        </div>
      </div>`;
  }

  // Proforma independiente: no imprime la interfaz ni el canvas WebGL directamente.
  const quote = document.getElementById('printQuote');
  const referenceImage = new Image();
  referenceImage.src = 'assets/modelo-referencia.jpg';
  let quotePrepared = false;

  function prepareQuote() {
    const analysis = window.analyzeCompatibility();
    const steps = window.PC_ASSEMBLY_STEPS.length;
    const done = window.PC_STATE.installed.length;
    let snapshot = null;
    try { snapshot = window.capturePC3D?.(); } catch (error) { console.warn('Captura 3D:', error); }
    const live = Boolean(snapshot);
    const hasDemo = window.PC_CATEGORIES.some(c => window.getSelectedComponent(c.key)?.demo);
    const sameBuild = window.PC_CATEGORIES.every(c => window.PC_STATE.selected[c.key] === window.PC_DEFAULT_SELECTION[c.key]);
    if (!snapshot && sameBuild) snapshot = referenceImage.src;
    const date = new Date().toLocaleDateString('es-BO', {day:'2-digit',month:'2-digit',year:'numeric'});
    const rows = window.PC_CATEGORIES.map(category => {
      const item = window.getSelectedComponent(category.key);
      const qty = item ? Number(item.quantity || 1) : 0;
      const subtotal = Number(item?.price || 0);
      const unit = Number(item?.unitPrice ?? (qty ? subtotal / qty : 0));
      const name = item ? item.name : 'No seleccionado';
      return `<tr><td>${esc(category.label)}</td><td>${esc(name)}</td><td class="q-center">${qty}</td><td class="q-num">${subtotal ? esc(formatBs(unit)) : (item ? 'Incluido' : '—')}</td><td class="q-num">${esc(formatBs(subtotal))}</td></tr>`;
    }).join('');
    quote.innerHTML = `<header class="q-head"><div class="q-brand"><span class="q-logo">PC</span><div><strong>BUILD<span>SIM</span></strong><small>ARMADO DE EQUIPOS</small></div></div><div class="q-heading"><h1>PROFORMA</h1><span>Fecha: ${esc(date)}</span></div></header>
      <div class="q-meta"><span><b>Proveedor de referencia:</b> ${esc(hasDemo ? 'Precios referenciales de simulación' : window.PC_BUILD_INFO.provider)}</span><span><b>Sistema:</b> ${esc(window.PC_BUILD_INFO.operatingSystem)}</span></div>
      <div class="q-model"><div class="q-section">MODELO 3D DEL EQUIPO</div>${snapshot ? `<img alt="Modelo tridimensional del equipo" src="${esc(snapshot)}">` : '<p>Vista 3D no disponible.</p>'}<small>${live ? 'Vista del simulador' : snapshot ? 'Vista de referencia del simulador' : 'Sin captura disponible'} · ${done === steps && analysis.compatible ? 'Montaje simulado completo' : 'Configuración en vista previa'}</small></div>
      <table class="q-table"><thead><tr><th>Componente</th><th>Marca / modelo</th><th>Cant.</th><th>Precio unit.</th><th>Subtotal</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="q-total"><span>TOTAL ESTIMADO</span><strong>${esc(formatBs(window.getBuildTotal()))}</strong></div>
      <div class="q-validation"><span>Compatibilidad <b>${analysis.passed}/${analysis.total}</b></span><span>Incompatibilidades <b>${analysis.failures}</b></span><span>Montaje <b>${done}/${steps}</b></span></div>
      <footer class="q-foot">Precios en bolivianos. Cotización estimada; no constituye factura. Validación mediante simulación.${hasDemo ? ' Incluye alternativas con precios referenciales.' : ''}</footer>`;
    document.body.classList.add('printing-quote');
    quotePrepared = true;
  }

  async function printQuote() {
    prepareQuote();
    const img = quote.querySelector('img');
    if (img) { try { await img.decode(); } catch (_) { img.remove(); } }
    window.print();
  }

  window.addEventListener('beforeprint', () => {
    if (window.PC_STATE.activeView === 'result' && !quotePrepared) prepareQuote();
  });
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-quote');
    quote.replaceChildren();
    quotePrepared = false;
  });

  function render() {
    // Liberar recursos del módulo anterior sin dejar que un fallo WebGL
    // interrumpa el cambio de contenido.
    safelyDestroy3D();

    const view = window.PC_STATE.activeView;
    pageTitle.textContent = titles[view] || titles.home;
    document.querySelectorAll('.nav-link').forEach(button => {
      button.classList.toggle('active', button.dataset.view === view);
    });

    const renderers = {
      home: renderHome,
      components: renderComponents,
      compatibility: renderCompatibility,
      assembly: renderAssembly,
      result: renderResult
    };

    content.innerHTML = (renderers[view] || renderHome)();

    // El visor 3D es opcional: si WebGL falla, los demás módulos siguen operativos.
    if (view === 'assembly' && typeof window.initPC3D === 'function') {
      window.initPC3D('assembly3d', window.PC_STATE.selected, window.PC_STATE.installed, false);
    }
    if (view === 'result' && typeof window.initPC3D === 'function') {
      window.initPC3D('result3d', window.PC_STATE.selected, window.PC_STATE.installed, window.analyzeCompatibility().compatible);
    }
  }

  function resetAssembly() {
    window.PC_STATE.installed = [];
    window.savePCState();
    notify('Se reinició el proceso de ensamblaje.');
    render();
  }

  function exportConfiguration() {
    const selected = {};
    window.PC_CATEGORIES.forEach(category => {
      const item = window.getSelectedComponent(category.key);
      selected[category.key] = item ? item : null;
    });
    const analysis = window.analyzeCompatibility();
    const report = {
      project: 'PC BUILD SIMULATOR - MOD-603',
      budget: { provider: window.PC_CATEGORIES.some(c => window.getSelectedComponent(c.key)?.demo) ? 'Precios referenciales de simulación' : window.PC_BUILD_INFO.provider, operatingSystem: window.PC_BUILD_INFO.operatingSystem, usdToBs: window.PC_BUILD_INFO.usdToBs },
      generatedAt: new Date().toISOString(),
      components: selected,
      estimatedTotalBs: getBuildTotal(),
      compatibility: analysis,
      assembly: { installedSteps: window.PC_STATE.installed, totalSteps: window.PC_ASSEMBLY_STEPS.length, completed: window.PC_ASSEMBLY_STEPS.every(step => window.PC_STATE.installed.includes(step.key)) }
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'BUILDSIM_configuracion.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify('Se descargó la configuración en formato JSON.');
  }

  content.addEventListener('change', event => {
    const select = event.target.closest('select[data-category]');
    if (!select) return;
    const category = select.dataset.category;
    window.PC_STATE.selected[category] = select.value;
    window.PC_STATE.installed = [];
    window.savePCState();
    notify('Componente actualizado. Se reinició el montaje para validar la nueva configuración.');
    render();
  });

  content.addEventListener('click', event => {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton && !viewButton.disabled) {
      go(viewButton.dataset.view);
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    const action = actionButton.dataset.action;
    if (action === 'install-step') {
      const analysis = window.analyzeCompatibility();
      if (!analysis.compatible) { notify('Corrige las incompatibilidades antes de ensamblar.'); return; }
      const next = window.PC_ASSEMBLY_STEPS.find(step => !window.PC_STATE.installed.includes(step.key));
      if (next) {
        window.PC_STATE.installed.push(next.key);
        window.savePCState();
        notify(`Paso completado: ${next.title}.`);
        render();
      }
    }
    if (action === 'retry-view') { render(); return; }
    if (action === 'reset-assembly') resetAssembly();
    if (action === 'reset-build') {
      window.PC_STATE.selected = { ...window.PC_DEFAULT_SELECTION };
      window.PC_STATE.installed = [];
      window.savePCState();
      notify('Se restauró la configuración inicial del equipo.');
      render();
    }
    if (action === 'export-json') exportConfiguration();
    if (action === 'print-report') printQuote();
  });

  // Delegación de eventos: mantiene el menú operativo aunque falle WebGL.
  const mainNav = document.querySelector('.main-nav');
  if (mainNav) {
    mainNav.addEventListener('click', event => {
      const button = event.target.closest('.nav-link');
      if (!button) return;
      event.preventDefault();
      go(button.dataset.view);
    });
  }

  document.getElementById('mobileMenu').addEventListener('click', () => sidebar.classList.toggle('open'));

  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') sidebar.classList.remove('open');
  });

  render();
})();
