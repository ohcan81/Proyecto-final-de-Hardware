/* Catálogo de hardware y configuración inicial. */

window.PC_BUILD_INFO = {
  project: 'BUILDSIM · MOD-603',
  operatingSystem: 'Ubuntu Desktop 26.04 LTS',
  provider: 'Galería Universal Center, Local B-2',
  quotationDate: '10/12/2026',
  usdToBs: 12,
  currencyNote: 'Los precios en dólares se convierten a bolivianos con el tipo de cambio de 12 Bs/USD utilizado en el catálogo.'
};

window.PC_CATEGORIES = [
  { key: 'motherboard', label: 'Placa madre', icon: '▦', description: 'Socket, chipset y conexiones.' },
  { key: 'processor', label: 'Procesador', icon: '▣', description: 'CPU y arquitectura del equipo.' },
  { key: 'ram', label: 'Memoria RAM', icon: '▥', description: 'Capacidad, tipo y velocidad.' },
  { key: 'gpu', label: 'Gráficos integrados', icon: '▰', description: 'Gráficos incluidos en el procesador.' },
  { key: 'storage', label: 'Almacenamiento', icon: '▤', description: 'Capacidad e interfaz del SSD.' },
  { key: 'psu', label: 'Fuente de alimentación', icon: 'ϟ', description: 'Potencia y certificación.' },
  { key: 'case', label: 'Gabinete', icon: '▯', description: 'Formato y ventilación.' },
  { key: 'cooler', label: 'Refrigeración CPU', icon: '❄', description: 'Disipación térmica del procesador.' },
  { key: 'monitor', label: 'Monitor', icon: '▣', description: 'Pantalla y conexiones de video.' },
  { key: 'stabilizer', label: 'Estabilizador', icon: 'ϟ', description: 'Protección eléctrica y capacidad.' }
];

window.PC_COMPONENTS = {
  motherboard: [
    {
      id: 'mb-asrock-b550m-hdv', name: 'ASRock B550M-HDV DDR4', brand: 'ASRock', price: 980,
      specs: {
        socket: 'AM4', chipset: 'AMD B550', memoryType: 'DDR4', formFactor: 'micro-ATX',
        maxRam: 64, dimmSlots: 2, maxMemorySpeed: 3200,
        m2Slots: 1, m2Interfaces: ['PCIe 3.0 x4', 'SATA 6 Gb/s'], sataPorts: 4,
        supportedFormFactors: ['micro-ATX', 'Mini-ITX'],
        supportedCpuFamilies: ['Ryzen 5000 G-Series'],
        videoOutputs: ['HDMI', 'DVI-D', 'D-Sub'],
        lan: 'Realtek RTL8111H Gigabit', audio: 'Realtek ALC887/897',
        biosNote: 'Actualizar BIOS/UEFI para asegurar soporte del Ryzen 5 5600GT.'
      }
    }
  ],
  processor: [
    {
      id: 'cpu-amd-ryzen-5-5600gt', name: 'AMD Ryzen 5 5600GT', brand: 'AMD', price: 2100,
      specs: {
        socket: 'AM4', family: 'Ryzen 5000 G-Series', architecture: 'Zen 3', tdp: 65,
        cores: 6, threads: 12, baseClock: '3.6 GHz', boostClock: '4.6 GHz', cacheL3: '16 MB',
        memoryType: 'DDR4', maxMemorySpeed: 3200,
        integratedGraphics: true, graphicsModel: 'AMD Radeon Graphics', graphicsCores: 7,
        graphicsFrequency: '1900 MHz', coolerIncluded: 'AMD Wraith Stealth (confirmar versión BOX)'
      }
    }
  ],
  ram: [
    {
      id: 'ram-hiksemi-2x8-ddr4-3200', name: 'HIKSEMI DDR4 8 GB 3200 MHz (2 módulos)', brand: 'HIKSEMI',
      price: 1700, unitPrice: 850, quantity: 2,
      specs: { memoryType: 'DDR4', capacity: 16, modules: '2 × 8 GB', moduleCount: 2, speed: '3200 MHz', speedMHz: 3200, heatsink: true }
    }
  ],
  gpu: [
    {
      id: 'gpu-integrated-radeon-5600gt', name: 'AMD Radeon Graphics integrada (Ryzen 5 5600GT)', brand: 'AMD', price: 0,
      priceNote: 'Integrada en el procesador; no se compra tarjeta dedicada.',
      specs: {
        integrated: true, model: 'AMD Radeon Graphics', cores: 7, frequency: '1900 MHz',
        videoOutputs: ['HDMI', 'DVI-D', 'D-Sub'], note: 'No requiere tarjeta PCI Express dedicada.'
      }
    }
  ],
  storage: [
    {
      id: 'ssd-apacer-m2-1tb', name: 'SSD APACER M.2 1 TB', brand: 'APACER', price: 1600,
      specs: {
        capacity: '1 TB', capacityGB: 1000, interface: 'M.2 NVMe', protocol: 'PCIe 3.0 x4',
        interfaceConfirmation: 'Confirmar con el proveedor que la unidad M.2 sea NVMe.',
        formFactor: 'Por confirmar'
      }
    }
  ],
  psu: [
    {
      id: 'psu-seasonic-500w-gold', name: 'Seasonic 500 W 80 PLUS Gold', brand: 'Seasonic', price: 750,
      specs: { wattage: 500, certification: '80 PLUS Gold', formFactor: 'ATX' }
    }
  ],
  case: [
    {
      id: 'case-deepcool-cc560-white', name: 'DeepCool CC560 Blanco', brand: 'DeepCool', price: 750,
      specs: {
        color: 'Blanco', formFactor: 'Mid-Tower ATX', supportedFormFactors: ['ATX', 'micro-ATX', 'Mini-ITX'],
        maxCoolerHeight: 163, preinstalledFans: '4 ventiladores de 120 mm',
        supportedPsuFormFactors: ['ATX']
      }
    }
  ],
  cooler: [
    {
      id: 'cooler-amd-wraith-stealth', name: 'AMD Wraith Stealth (incluido con CPU)', brand: 'AMD', price: 0,
      priceNote: 'Confirmar que el procesador sea versión BOX e incluya el disipador.',
      specs: { sockets: ['AM4'], coolingType: 'Aire de fábrica · AMD Wraith Stealth', bundled: true, bundledWith: 'Ryzen 5 5600GT', condition: 'Confirmar versión BOX con el proveedor.' }
    }
  ],
  monitor: [
    {
      id: 'monitor-teros-24-ips-120hz', name: 'Monitor TEROS 24 pulgadas IPS 120 Hz', brand: 'TEROS', price: 1150,
      specs: {
        size: '24 pulgadas', panel: 'IPS', refreshRate: '120 Hz', videoInputs: ['HDMI', 'DVI-D'],
        note: 'Confirmar el modelo y la entrada exacta; la especificación de la placa señala HDMI hasta 4K a 60 Hz o DVI-D desde la placa.'
      }
    }
  ],
  stabilizer: [
    {
      id: 'stabilizer-forza-1200va', name: 'Estabilizador FORZA 1200 VA', brand: 'FORZA', price: 240,
      originalPrice: 20, originalCurrency: 'USD', exchangeRate: 12,
      priceNote: '20 USD × 12 Bs/USD = Bs 240.',
      specs: { capacity: '1200 VA', capacityVA: 1200, currencyConversion: '20 USD × 12 Bs/USD = 240 Bs' }
    }
  ]
};

// Alternativas de demostración. Sus importes son estimaciones, no cotizaciones del proveedor.
(function () {
  const c = window.PC_COMPONENTS;
  const add = (key, item) => c[key].push({ ...item, demo: true, priceNote: 'Precio referencial para simulación.' });
  add('motherboard', { ...c.motherboard[0], id: 'mb-msi-a520m-a-pro', name: 'MSI A520M-A PRO', brand: 'MSI', price: 800,
    specs: { ...c.motherboard[0].specs, chipset: 'AMD A520', videoOutputs: ['HDMI', 'DVI-D'], lan: 'Realtek RTL8111H Gigabit', audio: 'Realtek ALC892/897', biosNote: 'Verificar soporte y versión de BIOS para el CPU elegido.' } });
  add('processor', { ...c.processor[0], id: 'cpu-amd-ryzen-5-5600g', name: 'AMD Ryzen 5 5600G', price: 1440,
    specs: { ...c.processor[0].specs, baseClock: '3.9 GHz', boostClock: '4.4 GHz' } });
  add('ram', { ...c.ram[0], id: 'ram-hiksemi-1x8-ddr4-3200', name: 'HIKSEMI DDR4 8 GB 3200 MHz (1 módulo)', price: 850, quantity: 1, unitPrice: 850,
    specs: { ...c.ram[0].specs, capacity: 8, modules: '1 × 8 GB', moduleCount: 1 } });
  add('ram', { id: 'ram-demo-ddr5-8gb', name: 'DDR5 8 GB 4800 MHz (1 módulo)', brand: 'Genérica', price: 900, quantity: 1, unitPrice: 900,
    specs: { memoryType: 'DDR5', capacity: 8, modules: '1 × 8 GB', moduleCount: 1, speed: '4800 MHz', speedMHz: 4800, heatsink: false } });
  add('storage', { id: 'ssd-demo-nvme-500gb', name: 'SSD M.2 NVMe 500 GB (Gen3)', brand: 'Genérico', price: 900,
    specs: { capacity: '500 GB', capacityGB: 500, interface: 'M.2 NVMe', protocol: 'PCIe 3.0 x4', formFactor: '2280' } });
})();

window.PC_DEFAULT_SELECTION = {
  motherboard: 'mb-asrock-b550m-hdv',
  processor: 'cpu-amd-ryzen-5-5600gt',
  ram: 'ram-hiksemi-2x8-ddr4-3200',
  gpu: 'gpu-integrated-radeon-5600gt',
  storage: 'ssd-apacer-m2-1tb',
  psu: 'psu-seasonic-500w-gold',
  case: 'case-deepcool-cc560-white',
  cooler: 'cooler-amd-wraith-stealth',
  monitor: 'monitor-teros-24-ips-120hz',
  stabilizer: 'stabilizer-forza-1200va'
};

window.PC_ASSEMBLY_STEPS = [
  { key: 'motherboard', title: 'Preparar e instalar la placa madre', detail: 'Comprueba los separadores del gabinete y fija la placa sin forzarla. Trabaja con el equipo desconectado y descarga la electricidad estática.' },
  { key: 'processor', title: 'Instalar el procesador', detail: 'Alinea la marca de orientación con el socket AM4, coloca el CPU sin ejercer fuerza y asegura la palanca. Verifica la BIOS/UEFI antes de un montaje físico.' },
  { key: 'cooler', title: 'Instalar la refrigeración', detail: 'Confirma que el procesador sea versión BOX con disipador. Coloca la pasta térmica si corresponde, fija el disipador y conecta el ventilador a CPU_FAN.' },
  { key: 'ram', title: 'Instalar la memoria RAM', detail: 'Abre las pestañas DIMM, alinea la muesca y presiona hasta asegurar cada módulo. Usa las ranuras recomendadas por el fabricante.' },
  { key: 'storage', title: 'Instalar el almacenamiento', detail: 'Introduce el SSD en la ranura M.2, bájalo con cuidado y fija el tornillo. Comprueba la interfaz y el formato antes de instalarlo físicamente.' },
  { key: 'psu', title: 'Instalar la fuente de alimentación', detail: 'Ubica la fuente en el compartimento inferior y comprueba los conectores ATX de 24 pines y alimentación del CPU.' },
  { key: 'gpu', title: 'Identificar los gráficos integrados', detail: 'Los gráficos Radeon están dentro del procesador. No se instala una tarjeta dedicada; el monitor se conecta a una salida de la placa madre.' },
  { key: 'cables', title: 'Conectar el cableado interno', short: 'ATX, CPU y ventiladores', detail: 'Conecta ATX de 24 pines, alimentación de CPU, ventiladores y panel frontal. El SSD M.2 no requiere cable SATA externo.' },
  { key: 'monitor', title: 'Conectar el monitor', detail: 'Conecta el monitor a una salida de video compatible de la placa. Verifica el cable y la frecuencia de actualización disponible.' },
  { key: 'stabilizer', title: 'Conectar el estabilizador', detail: 'Conecta el equipo y monitor al estabilizador. Revisa tensión, tomas y capacidad real antes de energizar.' },
  { key: 'test', title: 'Prueba final de encendido', short: 'Verificar la configuración completa', detail: 'Revisa compatibilidad, cableado, ventilación y salida de video. Esta prueba didáctica no sustituye un POST físico.' }
];
