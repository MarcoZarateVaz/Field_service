(function () {
  const date = (offset) => {
    const local = new Date();
    local.setDate(local.getDate() + offset);
    const year = local.getFullYear();
    const month = String(local.getMonth() + 1).padStart(2, '0');
    const day = String(local.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  };
  const timestamp = date(-1) + 'T16:00:00.000Z';
  const section = (data = {}, submitted = false) => ({
    data, submitted, updatedAt: submitted ? timestamp : null,
  });

  function sidel(address, intervention, day) {
    return {
      intervention, address, ipmName: 'Daniel Vega', ipmCompany: 'Sidel',
      ipmPhone: '+1 202 555 0106', siteLeadName: 'Lucía Mendoza',
      siteLeadCompany: 'Sidel', siteLeadPhone: '+1 202 555 0107',
      clientContact: 'Alejandro Ríos', clientPhone: '+1 202 555 0108',
      sidelTeam: 'Lucía Mendoza · Líder en sitio\nDaniel Vega · IPM remoto',
      ppeGlasses: true, ppeVest: true, ppeShoes: true, ppeHelmet: true,
      trainingDate: date(day), trainingTime: '08:00',
      siteNotes: 'Presentarse en recepción de mantenimiento con identificación y registro de visita.',
      confirmedBy: 'Lucía Mendoza', confirmedEmail: 'sidel@example.com',
    };
  }

  function arol(lineNumber, machineSerial, workScope) {
    return {
      lineNumber, machineSerial, leadFse: 'Adrián Solís',
      assignedTeam: 'Adrián Solís · FSE líder\nAndrea Ramos · Soporte remoto',
      workScope, symptoms: 'Se observan cierres irregulares durante el cambio de formato.',
      partsAndTools: 'Torquímetro calibrado y kit de cambio de formato. Planta tiene muestras de tapas y botellas.',
      arolNotes: 'Revisar el procedimiento de cambio de formato antes de la visita.',
      confirmedBy: 'Andrea Ramos', confirmedEmail: 'arol@example.com',
    };
  }

  function visit(record, sidelStatus, arolStatus, report = section()) {
    return {
      ...record, timeZone: 'Hora local de la planta',
      createdAt: timestamp, updatedAt: timestamp,
      sections: { sidel: sidelStatus, arol: arolStatus, technician: report },
    };
  }

  window.FIELD_SERVICE_DEMO = [
    visit({
      id: 'FS-1048', title: 'Diagnóstico de taponadora', client: 'Bebidas del Norte',
      plant: 'Planta Monterrey', city: 'Monterrey, NL', date: date(3), time: '09:00',
      address: 'Acceso de mantenimiento, Planta Monterrey',
      scope: 'Identificar el origen de los cierres irregulares en la línea PET y validar una muestra antes de liberar la línea.',
      technician: 'Alex Morales',
    }, section(sidel('Acceso de mantenimiento, Planta Monterrey', 'Diagnóstico', 3), true), section()),
    visit({
      id: 'FS-1047', title: 'Mantenimiento preventivo', client: 'Embotelladora Pacífico',
      plant: 'Planta Guadalajara', city: 'Guadalajara, Jal.', date: date(7), time: '08:30',
      address: 'Caseta de proveedores, Planta Guadalajara',
      scope: 'Ejecutar el mantenimiento programado de la taponadora y validar el arranque en producción.',
      technician: 'Alex Morales',
    }, section(sidel('Caseta de proveedores, Planta Guadalajara', 'Mantenimiento preventivo', 7), true),
    section(arol('PET-02', 'AR-EX-20432', 'Inspeccionar cabezales, cambiar consumibles programados y documentar torque.'), true)),
    visit({
      id: 'FS-1046', title: 'Puesta en marcha · Línea PET 3', client: 'Agua Sierra',
      plant: 'Planta Querétaro', city: 'Querétaro, Qro.', date: date(11), time: '10:00',
      scope: 'Preparar y ejecutar las pruebas de aceptación de la línea PET 3.',
      technician: 'Alex Morales',
    }, section(), section(arol('PET-03', 'AR-EX-20615', 'Validar formato de tapa y preparar prueba de aceptación.'), true)),
    visit({
      id: 'FS-1045', title: 'Ajuste de torque de cierre', client: 'Refrescos del Bajío',
      plant: 'Planta León', city: 'León, Gto.', date: date(-5), time: '09:00',
      address: 'Entrada de contratistas, Planta León',
      scope: 'Estabilizar el torque de cierre después de un cambio de presentación.',
      technician: 'Alex Morales',
    }, section(sidel('Entrada de contratistas, Planta León', 'Mantenimiento correctivo', -5), true),
    section(arol('PET-01', 'AR-EX-20038', 'Revisar los cabezales y estabilizar el torque de cierre.'), true), section({
      checkBriefing: true, checkContacts: true, checkAccess: true, checkPpe: true, checkTools: true,
      outcome: 'Resuelto', summary: 'Se ajustaron los cabezales y se comprobó el torque en el muestreo acordado.',
      followUp: 'Operación verificará el torque durante el siguiente cambio de formato.',
    }, true)),
  ];
})();
