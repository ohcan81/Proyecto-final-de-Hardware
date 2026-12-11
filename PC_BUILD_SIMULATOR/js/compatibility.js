/* Validaciones educativas según los componentes seleccionados. */
window.analyzeCompatibility = function () {
  const get = window.getSelectedComponent;
  const mb = get('motherboard');
  const cpu = get('processor');
  const ram = get('ram');
  const gpu = get('gpu');
  const storage = get('storage');
  const psu = get('psu');
  const computerCase = get('case');
  const cooler = get('cooler');
  const monitor = get('monitor');
  const stabilizer = get('stabilizer');
  const checks = [];
  const advisories = [];

  function add(title, ok, detail, pending = false) {
    checks.push({ title, ok: Boolean(ok), detail, pending });
  }

  if (mb && cpu) {
    const socketOk = mb.specs.socket === cpu.specs.socket;
    const familyOk = !Array.isArray(mb.specs.supportedCpuFamilies) || mb.specs.supportedCpuFamilies.includes(cpu.specs.family);
    add('Socket AM4', socketOk,
      socketOk ? `${cpu.name} utiliza socket ${cpu.specs.socket}, coincidente con ${mb.name}.` : `El procesador utiliza ${cpu.specs.socket} y la placa ${mb.specs.socket}.`);
    add('Chipset y familia del procesador', familyOk,
      familyOk ? `El chipset ${mb.specs.chipset} corresponde a la plataforma AMD AM4 y la familia ${cpu.specs.family}.` : `La familia ${cpu.specs.family} no figura como compatible con la placa seleccionada.`);
  } else {
    add('Socket AM4', false, 'Selecciona la placa madre y el procesador.', true);
    add('Chipset y familia del procesador', false, 'Selecciona la placa madre y el procesador.', true);
  }

  if (mb && ram && cpu) {
    const typeOk = mb.specs.memoryType === ram.specs.memoryType && cpu.specs.memoryType === ram.specs.memoryType;
    add('Tipo de memoria RAM', typeOk,
      typeOk ? `La placa, el procesador y los módulos utilizan ${ram.specs.memoryType}.` : 'El tipo de memoria de la placa, el procesador y la RAM no coincide.');
    const capacityOk = Number(ram.specs.capacity) <= Number(mb.specs.maxRam);
    add('Capacidad máxima de RAM', capacityOk,
      capacityOk ? `${ram.specs.capacity} GB no supera el máximo de ${mb.specs.maxRam} GB de la placa.` : `${ram.specs.capacity} GB supera el máximo de ${mb.specs.maxRam} GB.`);
    const slotsOk = Number(ram.specs.moduleCount) <= Number(mb.specs.dimmSlots);
    add('Cantidad de módulos y ranuras DIMM', slotsOk,
      slotsOk ? `Los ${ram.specs.moduleCount} módulos ocupan ${ram.specs.moduleCount} de las ${mb.specs.dimmSlots} ranuras DIMM disponibles.` : `Se requieren ${ram.specs.moduleCount} ranuras y la placa dispone de ${mb.specs.dimmSlots}.`);
    const maxSpeed = Math.min(Number(mb.specs.maxMemorySpeed || Infinity), Number(cpu.specs.maxMemorySpeed || Infinity));
    const speedOk = Number(ram.specs.speedMHz) <= maxSpeed;
    add('Frecuencia de memoria', speedOk,
      speedOk ? `${ram.specs.memoryType}-${ram.specs.speedMHz} coincide con la velocidad contemplada para esta configuración.` : `La frecuencia de la RAM supera el límite registrado de ${maxSpeed} MHz.`);
  } else {
    ['Tipo de memoria RAM', 'Capacidad máxima de RAM', 'Cantidad de módulos y ranuras DIMM', 'Frecuencia de memoria'].forEach(title => add(title, false, 'Selecciona placa madre, procesador y memoria RAM.', true));
  }

  if (mb && computerCase) {
    const supported = Array.isArray(computerCase.specs.supportedFormFactors) ? computerCase.specs.supportedFormFactors : [];
    const ok = supported.includes(mb.specs.formFactor);
    add('Formato de placa madre y gabinete', ok,
      ok ? `La placa ${mb.specs.formFactor} es compatible con ${computerCase.name}.` : `El gabinete no registra soporte para el formato ${mb.specs.formFactor}.`);
  } else add('Formato de placa madre y gabinete', false, 'Selecciona placa madre y gabinete.', true);

  if (cpu && gpu && mb) {
    const graphicsOk = Boolean(gpu.specs.integrated && cpu.specs.integratedGraphics && mb.specs.videoOutputs.length);
    add('Gráficos integrados y salidas de video', graphicsOk,
      graphicsOk ? `${cpu.name} incorpora ${gpu.specs.model} (${gpu.specs.cores} núcleos, ${gpu.specs.frequency}); la placa ofrece ${mb.specs.videoOutputs.join(', ')}. No se necesita GPU dedicada.` : 'No se confirmó la presencia de gráficos integrados y salidas de video.');
  } else add('Gráficos integrados y salidas de video', false, 'Selecciona procesador, gráficos y placa madre.', true);

  if (cpu && psu) {
    // Estimación didáctica: 65 W de TDP del CPU + margen para placa, RAM, SSD y ventiladores.
    const estimated = Number(cpu.specs.tdp || 0) + 150;
    const ok = Number(psu.specs.wattage) >= estimated;
    add('Potencia de la fuente', ok,
      ok ? `Consumo de referencia estimado: ${estimated} W. ${psu.name} entrega ${psu.specs.wattage} W.` : `La estimación es ${estimated} W y la fuente entrega ${psu.specs.wattage} W.`);
  } else add('Potencia de la fuente', false, 'Selecciona procesador y fuente.', true);

  if (mb && storage) {
    const isM2 = String(storage.specs.interface || '').startsWith('M.2');
    const protocolOk = Array.isArray(mb.specs.m2Interfaces) && mb.specs.m2Interfaces.includes(storage.specs.protocol);
    const ok = Number(mb.specs.m2Slots) > 0 && isM2 && protocolOk;
    add('Interfaz de almacenamiento M.2', ok,
      ok ? `${mb.name} dispone de M.2 y admite ${storage.specs.protocol}; unidad seleccionada: ${storage.name}.` : 'No se ha confirmado una interfaz M.2 compatible con la placa.');
  } else add('Interfaz de almacenamiento M.2', false, 'Selecciona placa madre y SSD.', true);

  if (cpu && cooler) {
    const sockets = Array.isArray(cooler.specs.sockets) ? cooler.specs.sockets : [];
    const ok = sockets.includes(cpu.specs.socket);
    add('Refrigeración y socket', ok,
      ok ? `${cooler.name} es compatible con el socket ${cpu.specs.socket}; confirma la presentación BOX.` : `El disipador no registra soporte para ${cpu.specs.socket}.`);
  } else add('Refrigeración y socket', false, 'Selecciona procesador y disipador.', true);

  if (psu && computerCase) {
    const supported = Array.isArray(computerCase.specs.supportedPsuFormFactors) ? computerCase.specs.supportedPsuFormFactors : [];
    const ok = !psu.specs.formFactor || supported.includes(psu.specs.formFactor);
    add('Formato de fuente y gabinete', ok,
      ok ? `La fuente ${psu.specs.formFactor} es del formato admitido por ${computerCase.name}.` : 'La fuente no coincide con el formato admitido por el gabinete.');
  } else add('Formato de fuente y gabinete', false, 'Selecciona fuente y gabinete.', true);

  if (computerCase) {
    add('Ventilación del gabinete', Number(String(computerCase.specs.preinstalledFans).match(/\d+/)?.[0] || 0) >= 4,
      `${computerCase.name} incluye ${computerCase.specs.preinstalledFans}.`);
  }

  if (monitor && mb) {
    const inputs = Array.isArray(monitor.specs.videoInputs) ? monitor.specs.videoInputs : [];
    const shared = inputs.filter(input => mb.specs.videoOutputs.includes(input));
    add('Conexión del monitor', shared.length > 0,
      shared.length ? `${monitor.name} registra entradas ${inputs.join(' / ')} y la placa ofrece ${shared.join(' / ')}.` : 'No se encontró una conexión de video coincidente entre monitor y placa.');
  } else add('Conexión del monitor', false, 'Selecciona monitor y placa madre.', true);

  if (stabilizer) {
    add('Capacidad del estabilizador', Number(stabilizer.specs.capacityVA) >= 1200,
      `${stabilizer.name}: capacidad nominal registrada para el equipo y el monitor.`);
  } else add('Capacidad del estabilizador', false, 'Selecciona el estabilizador.', true);

  // Advertencias técnicas previas a un montaje físico.
  if (mb && cpu) advisories.push(`Verificar la versión de BIOS/UEFI de ${mb.name} para asegurar soporte de ${cpu.name}.`);
  if (storage && storage.specs.interfaceConfirmation) advisories.push(storage.specs.interfaceConfirmation);
  if (cpu && cooler) advisories.push(`Confirmar que ${cpu.name} sea versión BOX e incluya ${cooler.name}.`);
  if (monitor) advisories.push('Confirmar el modelo exacto y la entrada del monitor TEROS. Comprobar la frecuencia efectiva de la salida de video si se desea utilizar 120 Hz.');

  const pending = checks.filter(check => check.pending).length;
  const failures = checks.filter(check => !check.ok && !check.pending).length;
  const passed = checks.filter(check => check.ok).length;
  return { checks, advisories, pending, failures, passed, total: checks.length, compatible: pending === 0 && failures === 0 };
};
