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
      sidelTeam: 'Lucía Mendoza · On-site lead\nDaniel Vega · Remote IPM',
      ppeGlasses: true, ppeVest: true, ppeShoes: true, ppeHelmet: true,
      trainingDate: date(day), trainingTime: '08:00',
      siteNotes: 'Bring your ID and visit registration to the maintenance reception desk.',
      confirmedBy: 'Lucía Mendoza', confirmedEmail: 'sidel@example.com',
    };
  }

  function arol(lineNumber, machineSerial, workScope) {
    return {
      lineNumber, machineSerial, leadFse: 'Adrián Solís',
      assignedTeam: 'Adrián Solís · Lead FSE\nAndrea Ramos · Remote support',
      workScope, symptoms: 'Caps are applied inconsistently during format changeovers.',
      partsAndTools: 'Calibrated torque wrench and format changeover kit. The plant has cap and bottle samples.',
      arolNotes: 'Review the format changeover procedure before the visit.',
      confirmedBy: 'Andrea Ramos', confirmedEmail: 'arol@example.com',
    };
  }

  function visit(record, sidelStatus, arolStatus, report = section()) {
    return {
      ...record, timeZone: 'Plant local time',
      createdAt: timestamp, updatedAt: timestamp,
      sections: { sidel: sidelStatus, arol: arolStatus, technician: report },
    };
  }

  window.FIELD_SERVICE_DEMO = [
    visit({
      id: 'FS-1048', title: 'Capper troubleshooting', client: 'Bebidas del Norte',
      plant: 'Monterrey Plant', city: 'Monterrey, NL', date: date(3), time: '09:00',
      address: 'Maintenance entrance, Monterrey Plant',
      scope: 'Identify the cause of inconsistent capping on the PET line and check a sample before returning the line to production.',
      technician: 'Alex Morales',
    }, section(sidel('Maintenance entrance, Monterrey Plant', 'Diagnóstico', 3), true), section()),
    visit({
      id: 'FS-1047', title: 'Preventive maintenance', client: 'Embotelladora Pacífico',
      plant: 'Guadalajara Plant', city: 'Guadalajara, Jal.', date: date(7), time: '08:30',
      address: 'Supplier gate, Guadalajara Plant',
      scope: 'Perform scheduled capper maintenance and verify production startup.',
      technician: 'Alex Morales',
    }, section(sidel('Supplier gate, Guadalajara Plant', 'Mantenimiento preventivo', 7), true),
    section(arol('PET-02', 'AR-EX-20432', 'Inspect the capping heads, replace consumables due for service, and record torque readings.'), true)),
    visit({
      id: 'FS-1046', title: 'Commissioning · PET Line 3', client: 'Agua Sierra',
      plant: 'Querétaro Plant', city: 'Querétaro, Qro.', date: date(11), time: '10:00',
      scope: 'Prepare and run acceptance tests for PET Line 3.',
      technician: 'Alex Morales',
    }, section(), section(arol('PET-03', 'AR-EX-20615', 'Verify the cap format and prepare the acceptance test.'), true)),
    visit({
      id: 'FS-1045', title: 'Capping torque adjustment', client: 'Refrescos del Bajío',
      plant: 'León Plant', city: 'León, Gto.', date: date(-5), time: '09:00',
      address: 'Contractor entrance, León Plant',
      scope: 'Stabilize capping torque after a packaging format change.',
      technician: 'Alex Morales',
    }, section(sidel('Contractor entrance, León Plant', 'Mantenimiento correctivo', -5), true),
    section(arol('PET-01', 'AR-EX-20038', 'Check the capping heads and stabilize capping torque.'), true), section({
      checkBriefing: true, checkContacts: true, checkAccess: true, checkPpe: true, checkTools: true,
      outcome: 'Resuelto', summary: 'Adjusted the capping heads and verified torque using the agreed sampling plan.',
      followUp: 'The operations team will check torque during the next format changeover.',
    }, true)),
  ];
})();
