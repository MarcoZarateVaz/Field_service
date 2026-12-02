(function () {
  const serviceTypes = {
    diagnosis: 'Diagnóstico',
    preventive: 'Mantenimiento preventivo',
    corrective: 'Mantenimiento correctivo',
    commissioning: 'Instalación o puesta en marcha',
    training: 'Capacitación',
    planning: 'Otro',
  };
  const outcomes = { resolved: 'Resuelto', followUp: 'Atendido con seguimiento', rescheduled: 'Visita reprogramada' };

  const scenarios = [
    {
      id: 'FS-1048', title: 'Capper troubleshooting · Variable torque', day: 2, time: '09:00', type: 'diagnosis',
      parts: [{ name: 'TC-28 · Chuck insert', quantity: 3, shipped: 3, received: 2 },
        { name: 'QR-6 · Chuck retaining ring', quantity: 3, shipped: 3, received: 3 }],
      rescheduled: { fromDay: 1, reason: 'The third chuck insert is arriving one day later. Sidel moved the intervention to the next production window.' },
      client: 'North Mesa Beverages', plant: 'Santa Catarina Plant', city: 'Monterrey, Nuevo León', address: 'Maintenance Gate 2, 180 Sierra Industrial Drive', zone: 'Central Mexico time',
      technician: 'Alex Morales', scope: 'Find the source of inconsistent cap torque on the 600 mL PET line. Compare results at reduced and normal line speed before releasing production.',
      site: { ipm: 'Daniel Vega', lead: 'Lucía Mendoza', contact: 'Paola Reyes', time: '08:15', hardHat: true, notes: 'Park in the visitor lot and register at Gate 2. The line is available from 09:00 to 12:30. Wear hearing protection in the filler hall.' },
      equipment: { line: 'PET-02', serial: 'AR-EX-20432', engineer: 'Adrián Solís', support: 'Andrea Ramos', work: 'Correlate torque readings with head positions. Inspect the chucks and review recent format changes with the operator.', symptoms: 'Low removal torque appears intermittently after the first changeover of the shift.', tools: 'Bring a calibrated torque tester and spare chuck inserts. The plant has two lots of caps and retained samples.', notes: 'Request the last two quality reports and keep each test sample linked to its head number.' },
      customer: {
        status: 'review',
        access: 'Park in the visitor lot at Maintenance Gate 2. Check in with photo ID and ask for Paola Reyes.',
        window: 'PET-02 is reserved from 09:00 to 12:30. The line operator will be present for both speed trials.',
        requirements: 'Hearing protection is required in the filler hall. Hand the trial samples to plant QA before restarting.',
      },
      confirmations: ['confirmed', 'confirmed'],
    },
    {
      id: 'FS-1047', title: 'Scheduled capper maintenance', day: 3, time: '08:30', type: 'preventive',
      parts: [{ name: 'PM-2000 · Capper service kit', quantity: 1, shipped: 1, received: 1 },
        { name: 'BL-04 · Drive belt', quantity: 2, shipped: 0, received: 2 }],
      previousSiteLead: 'Adriana Ramos',
      client: 'Pacific Crest Bottling', plant: 'El Salto Plant', city: 'Guadalajara, Jalisco', address: 'Supplier Gate, 410 Cedar Logistics Avenue', zone: 'Central Mexico time',
      technician: 'Maya Patel', scope: 'Carry out scheduled maintenance during a six-hour shutdown and verify a stable restart on the 500 mL water format.',
      site: { ipm: 'Mariana Cruz', lead: 'Emilio Nava', contact: 'Isabel Ríos', time: '07:45', hardHat: false, notes: 'Bring the visitor registration and tool inventory to the supplier gate. Plant maintenance will isolate and release the equipment. No cameras in production.' },
      equipment: { line: 'WATER-01', serial: 'AR-EX-21746', engineer: 'Jordan Wells', support: 'Elena Rossi', work: 'Inspect the capping heads and feeder, replace scheduled wear items, and verify application torque after restart.', symptoms: 'The capper has reached its 2,000-hour maintenance interval. No active quality complaints are open.', tools: 'Bring the service kit, torque tester, and metric hand tools. Food-grade grease and replacement belts are in the maintenance cage.', notes: 'Use the approved maintenance checklist and record parts consumed against the plant work order.' },
      customer: {
        status: 'confirmed',
        access: 'Check in at the supplier gate with the visitor registration and a tool inventory. Isabel Ríos will escort you.',
        window: 'WATER-01 is stopped from 08:30 to 14:30. Production will be available for the restart check at 14:00.',
        requirements: 'Plant maintenance handles isolation and release. Photography is prohibited in production.',
      },
      confirmations: ['confirmed', 'confirmed'], checklist: 'packed',
    },
    {
      id: 'FS-1046', title: 'Commissioning · PET Line 3', day: 4, duration: 2, time: '10:00', type: 'commissioning',
      parts: [{ name: 'CK-03 · Commissioning kit', quantity: 1, shipped: 0, received: 0 }],
      client: 'Juniper Springs Water', plant: 'Bajío Campus', city: 'Querétaro, Querétaro', address: 'Construction Gate C, 255 Juniper Park Road', zone: 'Central Mexico time',
      technician: 'Alex Morales', scope: 'Prepare a capper for site acceptance on a new PET line. Align responsibilities for dry checks, a test run, and operator handover.',
      site: { ipm: 'Rosa Benítez', lead: 'Omar Salgado', contact: 'Javier Álvarez', time: '09:00', hardHat: true, notes: 'Use the construction gate. The plant is finalizing contractor access and the time for the utilities handoff. Safety shoes with toe protection are required.' },
      equipment: { line: 'PET-03', serial: 'AR-EX-21905', engineer: 'Adrián Solís', support: 'Lorenzo Neri', work: 'Verify equipment configuration and cap formats. Run the agreed acceptance sequence after the site hands over the line.', symptoms: 'The machine passed factory acceptance. This is the first check with the plant’s air and utilities.', tools: 'Bring the commissioning kit and calibrated torque tester. The customer will stage 2,000 bottles and matching caps.', notes: 'Use acceptance plan ATP-P03. Record any deviations before moving to the next trial.' },
      customer: {
        status: 'draft',
        access: 'Use Construction Gate C and check in at the temporary project trailer. Contractor access is awaiting approval.',
        window: 'The first dry test is planned for 10:00. Utilities handover and the trial schedule are still being finalized.',
        requirements: 'Bring toe-protection safety shoes. The project lead will confirm the permit for the construction area.',
      },
      confirmations: ['draft', 'confirmed'],
    },
    {
      id: 'FS-1064', title: 'Replace worn cap chute guides', day: 5, time: '07:30', type: 'corrective',
      parts: [{ name: 'CG-04 · Chute guide rail', quantity: 2, shipped: 2, received: 2 }],
      client: 'Granite Orchard Drinks', plant: 'Lineworks Facility', city: 'Fresno, California', address: 'Maintenance Entrance 4, 96 Orchard Works Way', zone: 'Pacific time',
      technician: 'Nora Kim', scope: 'Replace worn chute guide rails causing cap misfeeds. Confirm both closure formats run reliably after the repair.',
      site: { ipm: 'Grace Miller', lead: 'Owen Brooks', contact: 'Mila Howard', time: '06:45', hardHat: false, notes: 'Arrive before the day shift handoff. Meet the maintenance supervisor at Entrance 4. The line is reserved until 11:00.' },
      equipment: { line: 'JUICE-04', serial: 'AR-EX-18357', engineer: 'Samir Desai', support: 'Marta Bellini', work: 'Compare the existing guides to the replacement set, install the approved rails, and test the cap release on both formats.', symptoms: 'The narrow closure intermittently hangs at the lower chute. Changeover checks found visible guide wear.', tools: 'Bring guide kit CG-04, a metric gauge set, and spare mounting hardware. The plant has the line tooling and closure samples.', notes: 'Photograph the rail wear if the site lead approves. Mark the spare set by line and format.' },
      customer: {
        status: 'confirmed',
        access: 'Report to Maintenance Entrance 4 before the day shift handoff. Call Mila Howard from the gate for an escort.',
        window: 'JUICE-04 is available from 07:30 to 11:00. Both closure formats are staged for the restart check.',
        requirements: 'Ask the maintenance supervisor before photographing the removed guides.',
      },
      confirmations: ['confirmed', 'confirmed'], checklist: 'packed',
    },
    {
      id: 'FS-1063', title: 'Plan a capper relocation', day: 6, time: '13:00', type: 'planning',
      parts: [{ name: 'RL-7 · Capper mounting template', quantity: 1, shipped: 0, received: 0 }],
      client: 'Blue Linden Sparkling', plant: 'Distribution Annex', city: 'Aguascalientes, Aguascalientes', address: 'Contractor Reception, 740 Linden Commerce Park', zone: 'Central Mexico time',
      technician: 'Diego Romero', scope: 'Survey the current and proposed capper locations and document utility, access, and lifting requirements for a later move.',
      site: { ipm: 'Daniel Vega', lead: 'Sofía Villarreal', contact: 'Mateo Peña', time: '12:30', hardHat: true, notes: 'The proposed location is in an active construction zone. The escorted survey route and permit are awaiting facilities approval.' },
      equipment: { line: 'CSD-07', serial: 'AR-EX-17182', engineer: 'Marco Vitale', support: 'Andrea Ramos', work: 'Measure footprint and access clearances. Record utility drop locations and check which change parts move with the capper.', symptoms: 'The customer is redesigning the packaging area. No production fault has been reported.', tools: 'Bring a laser measure and an approved survey checklist. The customer will supply the latest layout drawing.', notes: 'Survey only. Record open points for the written relocation plan before any work is scheduled.' },
      customer: {
        status: 'draft',
        access: 'Sign in at contractor reception. Facilities is still approving the route and construction-area escort.',
        window: 'A survey from 13:00 to 14:30 is proposed. The active line will remain in production.',
        requirements: 'Hard hats and a construction escort are required at the proposed location. Survey access only.',
      },
      cancellation: { role: 'customer', signedBy: 'Mateo Peña', reason: 'Facilities could not approve the construction-area permit. The relocation survey will be scheduled after the new route is approved.' },
      confirmations: ['draft', 'draft'],
    },
    {
      id: 'FS-1062', title: 'Operator changeover training', day: 7, time: '11:00', type: 'training',
      parts: [{ name: 'TF-75 · Training change parts set', quantity: 2, shipped: 0, received: 2 }],
      client: 'Red Stone Tea Works', plant: 'South Packaging Center', city: 'Toluca, State of Mexico', address: 'Training Lobby, 332 Red Stone Industrial Avenue', zone: 'Central Mexico time',
      technician: 'Maya Patel', scope: 'Train day and swing shift operators to switch between 350 mL and 750 mL tea bottles and document their first verification samples.',
      site: { ipm: 'Mariana Cruz', lead: 'Mónica Silva', contact: 'Héctor Ruiz', time: '10:15', hardHat: false, notes: 'Gather at the training lobby and bring hair and beard covers. Plant QA will witness the last practical exercise. Classroom capacity is eight.' },
      equipment: { line: 'TEA-05', serial: 'AR-EX-19788', engineer: 'Jordan Wells', support: 'Nadia Conti', work: 'Demonstrate the approved changeover checklist and coach each operator through tool selection and first-piece checks.', symptoms: 'New operators need consistent settings and a shared handoff between shifts.', tools: 'Bring laminated format cards and a torque tester. The plant has both sets of change parts and empty training bottles.', notes: 'Complete the attendance log and record the two sample checks for each shift lead.' },
      customer: {
        status: 'confirmed',
        access: 'Check in at the training lobby and ask for Héctor Ruiz. The class list is at reception.',
        window: 'Classroom training runs from 11:00 to 12:30. Both shifts will join the supervised TEA-05 exercise from 13:30 to 15:00.',
        requirements: 'The classroom seats eight. Hair and beard covers are required on the line, and QA will witness the last exercise.',
      },
      confirmations: ['confirmed', 'confirmed'],
    },
    {
      id: 'FS-1061', title: 'Investigate feeder interruptions', day: 8, time: '09:30', type: 'diagnosis',
      parts: [{ name: 'CL-1L · Reference closures', quantity: 40, shipped: 20, received: 0 }],
      client: 'Pine Canal Sports Drinks', plant: 'Lakefront Packaging Plant', city: 'Toledo, Ohio', address: 'Visitor Desk, 515 Canal Fabrication Way', zone: 'Eastern time',
      technician: 'Nora Kim', scope: 'Identify why the cap feeder repeatedly stops during the 1 L sports drink run and define the spare parts required for repair.',
      site: { ipm: 'Grace Miller', lead: 'Chloe Reed', contact: 'Theo Mercer', time: '08:45', hardHat: false, notes: 'Meet the line supervisor at the visitor desk. Phones and loose personal items stay in the visitor locker outside the packaging area.' },
      equipment: { line: 'SPORT-02', serial: 'AR-EX-20219', engineer: 'Samir Desai', support: 'Marta Bellini', work: 'Review event timestamps and compare interruptions with closure lot and feeder speed. Check visible wear during the approved stop.', symptoms: 'Three or four cap-starvation stops occur in the first hour after startup.', tools: 'Bring an inspection light and the feeder test checklist. The plant will provide line event history and two lots of closures.', notes: 'Retain an unprocessed sample from each closure lot for the supplier discussion.' },
      customer: {
        status: 'confirmed',
        access: 'Meet Theo Mercer at the visitor desk. Leave phones and loose personal items in the provided locker.',
        window: 'Observe SPORT-02 from 09:30 to 10:30. Operations has reserved a 30-minute inspection stop at 10:45.',
        requirements: 'Obtain QA approval before removing cap samples from the site.',
      },
      confirmations: ['confirmed', 'draft'],
    },
    {
      id: 'FS-1060', title: 'Glass line acceptance testing', day: 9, duration: 3, time: '08:00', type: 'commissioning',
      parts: [{ name: 'CR-26 · Crown gauge', quantity: 2, shipped: 2, received: 2 }],
      client: 'Silver Fig Tonic', plant: 'Coastal Glass Plant', city: 'Tampa, Florida', address: 'Project Gate 1, 246 Coastal Assembly Road', zone: 'Eastern time',
      technician: 'Alex Morales', scope: 'Run site acceptance for a new capper on the glass tonic line and prepare the operator and maintenance handover.',
      site: { ipm: 'Marcus Hale', lead: 'Amelia Stone', contact: 'Riley Foster', time: '07:00', hardHat: true, notes: 'Project security will issue badges at Gate 1. Wear cut-resistant gloves for handling glass samples. Test windows are booked through the second shift.' },
      equipment: { line: 'GLASS-01', serial: 'AR-EX-22601', engineer: 'Marco Vitale', support: 'Elena Rossi', work: 'Verify both crown formats, record changeover time, and complete the agreed low-speed and production-speed acceptance runs.', symptoms: 'This is the first production trial after installation. No open issues from factory testing remain.', tools: 'Bring the acceptance pack and inspection gauges. Customer QA will bring glass bottles, closures, and a sample cart.', notes: 'Track test holds and disposition in the acceptance report. Agree on ownership of any remaining items at handover.' },
      customer: {
        status: 'confirmed',
        access: 'Pick up a three-day project badge at Gate 1. Riley Foster will meet the service team for the first entry.',
        window: 'Acceptance runs are booked from 08:00 to 16:00 for the first two days, with handover on the final morning.',
        requirements: 'Wear cut-resistant gloves for glass handling. Plant QA will provide the sample cart at the line.',
      },
      confirmations: ['confirmed', 'confirmed'], checklist: 'started',
    },
    {
      id: 'FS-1059', title: 'Audit change parts inventory', day: 10, time: '10:30', type: 'planning',
      parts: [{ name: 'FP-750 · Format reference sleeve', quantity: 2, shipped: 1, received: 1 }],
      client: 'Sun Poppy Hydration', plant: 'Central Fulfillment Plant', city: 'Puebla, Puebla', address: 'Stores Reception, 901 Poppy Trade Campus', zone: 'Central Mexico time',
      technician: 'Diego Romero', scope: 'Reconcile inventory for two existing bottle formats and identify what is missing before the new 750 mL launch.',
      site: { ipm: 'Rosa Benítez', lead: 'Rafael Ortiz', contact: 'Camila Soto', time: '09:45', hardHat: false, notes: 'The storeroom visit is requested but a cage escort is still being assigned. Bring the purchase-order references to speed up the parts search.' },
      equipment: { line: 'HYD-03', serial: 'AR-EX-20995', engineer: 'Adrián Solís', support: 'Lorenzo Neri', work: 'Identify parts by format and reconcile the physical stock against the change-part list. Flag damaged or unmarked components.', symptoms: 'Two storage bins lack labels and the parts list mixes older and current revisions.', tools: 'Bring a tablet with the approved parts list and a label sheet. The plant will provide access to spare-bins and the storeroom inventory report.', notes: 'Keep any part-number alternatives in a separate list for engineering review.' },
      customer: {
        status: 'draft',
        access: 'Report to stores reception with the purchase-order references. The parts-cage escort has yet to be assigned.',
        window: 'The storeroom walk is requested for 10:30 to 12:00. Packaging equipment will remain in production.',
        requirements: 'The storeroom coordinator must escort all visitors in the parts cage.',
      },
      confirmations: ['draft', 'draft'],
    },
    {
      id: 'FS-1058', title: 'Capper inspection after a washdown', day: 11, time: '14:00', type: 'preventive',
      parts: [{ name: 'SG-02 · Replacement seal', quantity: 4, shipped: 0, received: 4 }],
      client: 'Meadow Fern Dairy', plant: 'Cultured Drinks Plant', city: 'Madison, Wisconsin', address: 'Hygiene Entrance, 680 Meadow Line Parkway', zone: 'Central time',
      technician: 'Nora Kim', scope: 'Inspect the capper after the sanitation cycle and record any wear or moisture ingress before the next cultured drink run.',
      site: { ipm: 'Grace Miller', lead: 'Owen Brooks', contact: 'Sadie Pike', time: '13:15', hardHat: false, notes: 'Sign in at the hygiene entrance and allow time to change into site-provided footwear. Loose high-visibility garments are not permitted inside the hygiene zone.' },
      equipment: { line: 'DAIRY-02', serial: 'AR-EX-21284', engineer: 'Samir Desai', support: 'Nadia Conti', work: 'Review inspection points with sanitation, inspect seals and surfaces, and record any deterioration for follow-up.', symptoms: 'Operators noticed a small pool of water near the cap chute after the previous washdown.', tools: 'Bring an inspection mirror, flashlight, and the service checklist. The site has the approved cleaning supplies and replacement seals.', notes: 'Ask QA to sign off on re-entry to production after the inspection.' },
      customer: {
        status: 'confirmed',
        access: 'Sign in at the hygiene entrance. Sadie Pike will provide clean footwear and disposable garments.',
        window: 'The sanitation team will release DAIRY-02 for inspection from 14:00 to 15:30 before the next run.',
        requirements: 'Loose high-visibility garments are prohibited in the hygiene zone. QA must clear the line for production.',
      },
      cancellation: { role: 'technician', signedBy: 'Nora Kim', reason: 'The assigned field technician was redirected to an urgent breakdown. Arol could not cover the approved inspection window.' },
      confirmations: ['confirmed', 'confirmed'], vest: false,
    },
    {
      id: 'FS-1057', title: 'New closure format trial', day: 12, time: '12:30', type: 'commissioning',
      parts: [{ name: 'LW-28 · Trial closure lot', quantity: 2, shipped: 0, received: 0, counted: true }],
      client: 'Copper Dune Refreshments', plant: 'Desert Edge Bottling', city: 'Phoenix, Arizona', address: 'Pilot Bay Entrance, 305 Copper Dune Commerce Road', zone: 'Arizona time',
      technician: 'Maya Patel', scope: 'Evaluate the proposed lightweight 28 mm closure on the existing line and document results for the customer’s packaging review.',
      site: { ipm: 'Marcus Hale', lead: 'Amelia Stone', contact: 'Ivy Bennett', time: '11:45', hardHat: false, notes: 'Check in at the pilot bay. QA still needs to confirm who can release bottles and caps for the trial. Keep test materials in marked bins.' },
      equipment: { line: 'PET-07', serial: 'AR-EX-22136', engineer: 'Jordan Wells', support: 'Elena Rossi', work: 'Check format compatibility and compare torque and visual defects against the current closure at agreed line speeds.', symptoms: 'A closure supplier change is planned. Sample bottles showed no visible damage in bench tests.', tools: 'Bring the format trial kit, cap gauges, and torque tester. The customer will stage two closure lots and approved bottles.', notes: 'Keep lot samples separate and mark each record with the line speed and closure batch.' },
      customer: {
        status: 'draft',
        access: 'Use the pilot bay entrance and ask for Ivy Bennett. Release of trial materials is awaiting QA approval.',
        window: 'The trial is provisionally scheduled from 12:30 to 15:00, pending both closure lots being released.',
        requirements: 'Keep closure samples and trial bottles segregated and labeled for QA.',
      },
      cancellation: { role: 'arol', signedBy: 'Jordan Wells', reason: 'The lightweight closure samples did not pass the supplier’s release checks. The trial will be rebooked once both approved lots are available.' },
      confirmations: ['draft', 'confirmed'],
    },
    {
      id: 'FS-1056', title: 'Replace capping head assembly', day: 13, time: '06:30', type: 'corrective',
      parts: [{ name: 'CH-06 · Replacement head', quantity: 1, shipped: 1, received: 1 }],
      previousTechnician: 'Alex Morales',
      client: 'Harbor Reed Beverages', plant: 'Portside Bottling Plant', city: 'Veracruz, Veracruz', address: 'Maintenance Gate 5, 624 Harbor Reed Industrial Park', zone: 'Central Mexico time',
      technician: 'Diego Romero', scope: 'Replace a worn capping head assembly and verify torque consistency across the carousel during the planned morning outage.',
      site: { ipm: 'Mariana Cruz', lead: 'Mónica Silva', contact: 'Andrés Campos', time: '06:00', hardHat: true, notes: 'A plant escort will meet visitors at Gate 5. Check in with a photo ID. The maintenance team handles equipment isolation and permits.' },
      equipment: { line: 'CSD-02', serial: 'AR-EX-19572', engineer: 'Adrián Solís', support: 'Andrea Ramos', work: 'Replace the identified assembly using the approved service instructions. Verify application torque and compare the results by head.', symptoms: 'Head 6 intermittently produces crooked caps. The inspection found play in the head assembly.', tools: 'Bring the replacement head, approved lifting fixture, and calibrated torque tester. The site has spare chucks and test bottles.', notes: 'Log the old and new assembly numbers and tag the removed assembly for evaluation.' },
      customer: {
        status: 'confirmed',
        access: 'Bring photo ID to Maintenance Gate 5. Andrés Campos will meet you there and escort you to the line.',
        window: 'CSD-02 is reserved from 06:30 to 10:30. The plant plans to resume production at 11:00.',
        requirements: 'Plant maintenance issues the permit, isolates the equipment, and clears it for restart.',
      },
      confirmations: ['confirmed', 'confirmed'], checklist: 'packed',
    },
    {
      id: 'FS-1055', title: 'Review damaged tamper bands', day: 14, time: '09:00', type: 'diagnosis',
      parts: [{ name: 'TB-17 · Retained closure sample', quantity: 12, shipped: 0, received: 0 }],
      client: 'Maple Kite Seltzer', plant: 'East Ridge Packaging', city: 'Greenville, South Carolina', address: 'Quality Lobby, 742 Maple Kite Drive', zone: 'Eastern time',
      technician: 'Nora Kim', scope: 'Investigate a rise in torn tamper bands and determine whether defects are linked to the capper, bottles, or incoming closures.',
      site: { ipm: 'Grace Miller', lead: 'Chloe Reed', contact: 'Avery Shaw', time: '08:20', hardHat: false, notes: 'Meet at the quality lobby and sign the sample handling log. Line access is booked around the midday changeover.' },
      equipment: { line: 'SEL-06', serial: 'AR-EX-21810', engineer: 'Samir Desai', support: 'Marta Bellini', work: 'Check defect samples and correlate them with cap lots and head positions. Compare the line records with the latest process settings.', symptoms: 'Torn tamper bands increased from occasional defects to multiple head positions after a cap batch change.', tools: 'Bring a hand lens and torque instrument. The plant will provide defect samples, empty bottles, and retained caps.', notes: 'Document sample IDs and forward the findings through the customer’s quality representative.' },
      customer: {
        status: 'confirmed',
        access: 'Meet Avery Shaw at the quality lobby and sign the sample-handling log.',
        window: 'Review defect samples with QA at 09:00. The SEL-06 line walk is approved during the 11:30 to 12:30 changeover.',
        requirements: 'Leave all retained samples with QA and use their sample IDs in the service report.',
      },
      confirmations: ['confirmed', 'draft'],
    },
    {
      id: 'FS-1054', title: 'Maintenance team refresher', day: 15, time: '13:30', type: 'training',
      parts: [{ name: 'WI-02 · Wear inspection sample', quantity: 3, shipped: 3, received: 3 }],
      client: 'Windrow Fruit Company', plant: 'Orchard Processing Campus', city: 'Yakima, Washington', address: 'Workshop Entrance, 118 Windrow Process Way', zone: 'Pacific time',
      technician: 'Alex Morales', scope: 'Refresh the maintenance team on daily checks, wear indicators, and the escalation path for recurring capper faults.',
      site: { ipm: 'Marcus Hale', lead: 'Emilio Nava', contact: 'Morgan Moss', time: '12:45', hardHat: false, notes: 'Meet at the workshop entrance. Training combines a workshop session and a supervised line walk. The plant will supply hearing protection.' },
      equipment: { line: 'FRUIT-01', serial: 'AR-EX-18095', engineer: 'Marco Vitale', support: 'Nadia Conti', work: 'Demonstrate routine inspection points and review three recent maintenance tickets. Have each shift lead practice the inspection handoff.', symptoms: 'Repeat maintenance tickets lack consistent symptoms and service history, slowing troubleshooting.', tools: 'Bring worn sample parts, inspection checklists, and an example handoff log. The workshop has the regular hand tools.', notes: 'Email the attendance record and the agreed shift handoff template to plant maintenance after class.' },
      customer: {
        status: 'confirmed',
        access: 'Meet Morgan Moss at the workshop entrance. Sign the training roster before the session.',
        window: 'Workshop training runs from 13:30 to 14:45, followed by a supervised line walk until 15:30.',
        requirements: 'The plant will provide hearing protection. The packaging line will remain in production during the walk.',
      },
      confirmations: ['confirmed', 'confirmed'],
    },
    {
      id: 'FS-1053', title: 'Plan contractor access for a line stop', day: 18, time: '15:00', type: 'planning',
      parts: [{ name: 'ST-04 · Staging footprint template', quantity: 1, shipped: 0, received: 0 }],
      client: 'West Alder Botanical Drinks', plant: 'Gateway Production Hall', city: 'Saltillo, Coahuila', address: 'Facilities Office, 853 Alder Gateway Road', zone: 'Central Mexico time',
      technician: 'Maya Patel', scope: 'Walk the proposed staging area and align mechanical access, equipment isolation, and crew arrival times for a future shutdown.',
      site: { ipm: 'Rosa Benítez', lead: 'Sofía Villarreal', contact: 'Tomás Méndez', time: '14:20', hardHat: true, notes: 'Facilities is checking whether the alternate gate can accept the parts truck. Bring contractor ID and stop at the facilities office before the walk.' },
      equipment: { line: 'BOT-04', serial: 'AR-EX-20561', engineer: 'Jordan Wells', support: 'Lorenzo Neri', work: 'Check access to the existing capper and confirm the proposed staging footprint. Record any conflicts with production or maintenance.', symptoms: 'The plant has a limited outage window and another vendor wants the same staging aisle.', tools: 'Bring the outage planning sheet and layout markup. The customer will provide the latest staging sketch and contractor induction schedule.', notes: 'Confirm the scope and site responsibilities at the planning meeting before placing the parts order.' },
      customer: {
        status: 'draft',
        access: 'Sign in at the facilities office with contractor ID. The alternate truck gate remains under review.',
        window: 'The staging-area walk is proposed from 15:00 to 16:30. The future outage is awaiting production approval.',
        requirements: 'Wear a hard hat on the walk and stay with the facilities escort in the staging aisle.',
      },
      confirmations: ['draft', 'draft'],
    },
    {
      id: 'FS-1045', title: 'Capping torque adjustment', day: -2, time: '09:00', type: 'corrective',
      parts: [{ name: 'TC-50 · Spare chuck insert', quantity: 2, shipped: 0, received: 2 }],
      client: 'Bajío Ridge Sodas', plant: 'León Packaging Plant', city: 'León, Guanajuato', address: 'Contractor Gate, 156 Bajío Ridge Drive', zone: 'Central Mexico time',
      technician: 'Alex Morales', scope: 'Stabilize capping torque following a switch from a 400 mL bottle to a 500 mL bottle and confirm both shifts can reproduce the setup.',
      site: { ipm: 'Daniel Vega', lead: 'Lucía Mendoza', contact: 'Joaquín Mora', time: '08:10', hardHat: false, notes: 'Bring ID to the contractor gate and meet customer QA at the line start. Both shift leads will attend the restart check.' },
      equipment: { line: 'PET-01', serial: 'AR-EX-20038', engineer: 'Adrián Solís', support: 'Andrea Ramos', work: 'Review capper settings and tooling for the new format, correct the setup as needed, and record torque samples at agreed intervals.', symptoms: 'Removal torque dropped after the line switched to the 500 mL bottle and returned to normal when the previous format was restored.', tools: 'Bring the torque instrument and both format reference cards. The plant has retained sample bottles and spare chuck inserts.', notes: 'Use the customer quality limits for the signed release check.' },
      customer: {
        status: 'confirmed',
        access: 'Show photo ID at the contractor gate and meet Joaquín Mora from QA at the packaging hall entry.',
        window: 'PET-01 is reserved from 09:00 to 12:00. Both shift leads are scheduled to attend the restart check.',
        requirements: 'QA will record torque samples and release the line once the agreed limits are met.',
      },
      confirmations: ['confirmed', 'confirmed'], report: { outcome: 'resolved', summary: 'Corrected the format setup and ran three verified sample groups over the first production hour. All groups met the customer’s torque limits. Both shift leads reviewed the final settings.', followUp: 'Plant QA will verify the first samples at the next format changeover and retain the results with the run log.' },
    },
    {
      id: 'FS-1052', title: 'Intermittent cap feed fault', day: -4, time: '08:30', type: 'diagnosis',
      parts: [{ name: 'SP-05 · Sensor assembly', quantity: 1, shipped: 1, received: 1 }],
      client: 'Creekside Mineral Water', plant: 'North Springs Facility', city: 'San Luis Potosí, San Luis Potosí', address: 'Shipping Gate 3, 205 Creekside Plant Way', zone: 'Central Mexico time',
      technician: 'Diego Romero', scope: 'Isolate the cause of cap feed faults on the mineral water line and restore steady production where feasible.',
      site: { ipm: 'Mariana Cruz', lead: 'Rafael Ortiz', contact: 'Laura Flores', time: '07:45', hardHat: false, notes: 'Use Shipping Gate 3 and sign in with the plant maintenance planner. Runs above trial speed require approval from production.' },
      equipment: { line: 'WATER-05', serial: 'AR-EX-20373', engineer: 'Adrián Solís', support: 'Lorenzo Neri', work: 'Read the feeder fault timeline and examine the sensor and mounting condition. Run line trials after confirming the approved test plan.', symptoms: 'The machine shows intermittent cap-supply faults after startup, especially when the hopper is nearly empty.', tools: 'Bring a compatible spare sensor and basic electrical diagnostic tools. The plant will supply closure samples and historical fault logs.', notes: 'Collect the maintenance log and document any replacement needed in the next planned stop.' },
      customer: {
        status: 'confirmed',
        access: 'Use Shipping Gate 3 and ask for Laura Flores, the maintenance planner, at check-in.',
        window: 'WATER-05 is available from 08:30 to 11:30. Operations will observe the trial and authorize return to normal speed.',
        requirements: 'Close the maintenance work order with the shift lead before leaving the facility.',
      },
      confirmations: ['confirmed', 'confirmed'], report: { outcome: 'followUp', summary: 'Identified a loose sensor mount and restored stable sensing during a 45-minute run. Production restarted at normal speed. The worn bracket was retained as a reference for the replacement.', followUp: 'Arol will supply the bracket drawing. Plant maintenance will replace the bracket during next week’s scheduled stop.' },
    },
    {
      id: 'FS-1051', title: 'Rebuild cap sorter drive', day: -6, time: '07:00', type: 'corrective',
      parts: [{ name: 'BR-01 · Drive bearing kit', quantity: 1, shipped: 1, received: 1 },
        { name: 'BL-01 · Replacement belt', quantity: 1, shipped: 0, received: 1 }],
      client: 'White Cedar Juice Co.', plant: 'Riverside Bottling Facility', city: 'Louisville, Kentucky', address: 'Workshop Gate, 458 White Cedar Industrial Boulevard', zone: 'Eastern time',
      technician: 'Nora Kim', scope: 'Replace the worn cap sorter drive components during the planned shutdown and confirm restart performance on the juice line.',
      site: { ipm: 'Grace Miller', lead: 'Owen Brooks', contact: 'Casey Ford', time: '06:15', hardHat: true, notes: 'Maintenance will issue the work permit in the workshop. Park in the designated contractor lot and bring a list of tools.' },
      equipment: { line: 'JUICE-02', serial: 'AR-EX-19064', engineer: 'Samir Desai', support: 'Marta Bellini', work: 'Confirm compatibility of the supplied drive components, replace the worn parts, and measure vibration at restart.', symptoms: 'Noise and vibration increased at the sorter drive over two shifts. The old drive was inspected during a short stop.', tools: 'Bring the bearing kit, puller, and vibration meter. The plant has the replacement belt and authorized lifting equipment.', notes: 'Recheck vibration at the end of the scheduled run and record the part numbers consumed.' },
      customer: {
        status: 'confirmed',
        access: 'Park in the contractor lot at the workshop gate. Bring a tool inventory and collect the permit from Casey Ford.',
        window: 'The outage runs from 07:00 to 13:00. Operations will supervise the planned 90-minute restart run.',
        requirements: 'Plant maintenance will stage the approved lifting equipment and supervise its use.',
      },
      confirmations: ['confirmed', 'confirmed'], report: { outcome: 'resolved', summary: 'Replaced the worn drive bearings and belt. The sorter ran 90 minutes without a cap feed fault, and vibration returned to the plant baseline.', followUp: 'The maintenance planner updated the spares list. The shift technician will log one more vibration check tomorrow.' },
    },
    {
      id: 'FS-1050', title: 'Safety induction and controlled access', day: -8, time: '10:00', type: 'planning',
      parts: [{ name: 'OH-12 · Staged overhaul kit', quantity: 1, shipped: 1, received: 1 }],
      client: 'Driftwood Espresso Drinks', plant: 'Industrial Park Beverage Center', city: 'Reno, Nevada', address: 'Contractor Screening, 721 Driftwood Park Lane', zone: 'Pacific time',
      technician: 'Maya Patel', scope: 'Complete contractor induction and verify the approved access route for a later overhaul in the enclosed packaging hall.',
      site: { ipm: 'Marcus Hale', lead: 'Amelia Stone', contact: 'Blair Jensen', time: '09:30', hardHat: true, notes: 'Sign in at contractor screening with the induction registration. Site safety must escort all visitors in the packaging hall.' },
      equipment: { line: 'COFFEE-01', serial: 'AR-EX-19837', engineer: 'Jordan Wells', support: 'Elena Rossi', work: 'Walk the route from the loading dock to the capper and verify the permitted staging area, clearances, and standby support.', symptoms: 'The facility changed its access rules after a packaging hall retrofit.', tools: 'Bring the layout print and staged parts list. The plant will provide visitor badges, safety induction material, and radio contact.', notes: 'Follow the work permit limits. This visit is an escorted survey and does not include repair work.' },
      customer: {
        status: 'confirmed',
        access: 'Register for induction at contractor screening and contact Blair Jensen for the escort.',
        window: 'Induction begins at 09:30. The loading dock and approved access route are available from 10:00 to 11:30.',
        requirements: 'This permit covers the escorted route survey only. Site safety must accompany all visitors in the hall.',
      },
      confirmations: ['confirmed', 'confirmed'], report: { outcome: 'rescheduled', summary: 'Completed site induction and surveyed the approved access route. The overhaul was moved to the next available outage because the production window was shortened.', followUp: 'The site lead will communicate the revised date and update permits. Operations will hold the staged spare parts in the approved cage.' },
    },
    {
      id: 'FS-1049', title: 'Commission a second bottle size', day: -12, duration: 2, time: '09:30', type: 'commissioning',
      parts: [{ name: 'FG-900 · 900 mL format guides', quantity: 1, shipped: 1, received: 1 }],
      client: 'Golden Iris Fruit Drinks', plant: 'Valley Packaging Works', city: 'Mérida, Yucatán', address: 'Project Reception, 270 Golden Iris Industry Road', zone: 'Central Mexico time',
      technician: 'Diego Romero', scope: 'Commission tooling for the 900 mL bottle and hand over the verified format settings to production and quality.',
      site: { ipm: 'Rosa Benítez', lead: 'Sofía Villarreal', contact: 'Daniela Ponce', time: '08:45', hardHat: false, notes: 'Register at project reception. Customer QA will observe the first trial and the maintenance lead will join the handover.' },
      equipment: { line: 'FRUIT-03', serial: 'AR-EX-22544', engineer: 'Marco Vitale', support: 'Nadia Conti', work: 'Verify the new change parts and capper setup, run the acceptance sequence, and record torque and appearance samples.', symptoms: 'The 500 mL format is in production. The 900 mL format requires new guide parts and settings verification.', tools: 'Bring the format change kit and torque tester. The customer has two pallets of trial bottles and approved closures.', notes: 'Use test record FR-03-900. Verify the operator can retrieve the settings before the handover is signed.' },
      customer: {
        status: 'confirmed',
        access: 'Register at project reception. Daniela Ponce will escort visitors to the commissioning area on both days.',
        window: 'FRUIT-03 is reserved from 09:30 to 15:30 on day one. QA and maintenance will attend handover at 10:00 on day two.',
        requirements: 'Use only the staged trial bottles and closures. QA must approve the samples before commercial production.',
      },
      confirmations: ['confirmed', 'confirmed'], report: { outcome: 'resolved', summary: 'Installed the new format tooling and verified both speeds in the acceptance plan. The customer approved the 900 mL trial samples and signed the handover.', followUp: 'The quality lead will attach the acceptance record to the product launch file and monitor the first commercial run.' },
    },
  ];

  function date(offset) {
    const day = new Date();
    day.setDate(day.getDate() + offset);
    const year = day.getFullYear();
    const month = String(day.getMonth() + 1).padStart(2, '0');
    return year + '-' + month + '-' + String(day.getDate()).padStart(2, '0');
  }

  function timestamp(day, time) {
    return date(day) + 'T' + time + ':00.000Z';
  }

  function phone(index) {
    return '+1 202 555 ' + String(100 + index).padStart(4, '0');
  }

  function email(name, company) {
    const mailbox = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z]+/g, '.');
    return mailbox + '@' + company + '.example';
  }

  function section(data, submitted, updatedAt) {
    return { data, submitted, updatedAt };
  }

  function sidelSection(scenario, index, confirmed, updatedAt) {
    const { site } = scenario;
    const data = {
      intervention: serviceTypes[scenario.type],
      address: scenario.address,
      ipmName: site.ipm,
      ipmCompany: 'Sidel',
      ipmPhone: phone(index * 3),
      siteLeadName: site.lead,
      siteLeadCompany: 'Sidel',
      clientContact: site.contact,
      clientPhone: phone(index * 3 + 2),
      sidelTeam: site.lead + ' · Site lead\n' + site.ipm + ' · Remote IPM',
      ppeGlasses: true,
      ppeVest: scenario.vest !== false,
      ppeShoes: true,
      ppeHelmet: site.hardHat,
      trainingDate: date(scenario.day),
      trainingTime: site.time,
      siteNotes: site.notes,
    };
    if (confirmed) {
      data.siteLeadPhone = phone(index * 3 + 1);
      data.confirmedBy = site.lead;
      data.confirmedEmail = email(site.lead, 'sidel');
    }
    return section(data, confirmed, updatedAt);
  }

  function arolSection(scenario, confirmed, updatedAt) {
    const { equipment } = scenario;
    const data = {
      ...(confirmed ? { assignedTechnician: scenario.technician } : {}),
      lineNumber: equipment.line,
      machineSerial: equipment.serial,
      leadFse: equipment.engineer,
      assignedTeam: equipment.engineer + ' · Lead FSE\n' + equipment.support + ' · Remote support',
      workScope: equipment.work,
      symptoms: equipment.symptoms,
      partsAndTools: equipment.tools,
      arolNotes: equipment.notes,
    };
    if (confirmed) {
      data.confirmedBy = equipment.support;
      data.confirmedEmail = email(equipment.support, 'arol');
    }
    return section(data, confirmed, updatedAt);
  }

  function customerSection(scenario, index, updatedAt) {
    const { customer, site } = scenario;
    const data = {
      siteContact: site.contact,
      siteContactPhone: phone(index * 3 + 2),
      accessInstructions: customer.access,
      productionWindow: customer.window,
      siteRequirements: customer.requirements,
    };
    if (customer.status !== 'draft') {
      data.confirmedBy = site.contact;
      data.confirmedEmail = email(site.contact, 'customer');
    }
    return section(data, customer.status === 'confirmed', updatedAt);
  }

  function technicianSection(scenario) {
    const report = scenario.report;
    const checklistState = scenario.checklist;
    if (!report && !checklistState) return section({}, false, null);
    const data = {
      checkBriefing: true,
      checkContacts: true,
      checkAccess: Boolean(report) || checklistState === 'packed',
      checkPpe: Boolean(report) || checklistState === 'packed',
      checkTools: Boolean(report) || checklistState === 'packed',
    };
    if (report) {
      data.outcome = outcomes[report.outcome];
      data.summary = report.summary;
      data.followUp = report.followUp;
    }
    const day = report ? scenario.day + (scenario.duration || 1) - 1 : -1;
    return section(data, Boolean(report), timestamp(day, '18:00'));
  }

  function addSampleHistory(visit, scenario, firstConfirmationDay) {
    const entries = [];
    const change = (path, before, after) => ({ path, before, after });
    function entered(prefix, fields) {
      return Object.entries(fields).map(([field, value]) => change(prefix + '.' + field, null, value));
    }
    function record(at, type, role, signedBy, reason, changes) {
      entries.push({ id: visit.id + '-event-' + (entries.length + 1), at, type, role, signedBy, reason, changes });
    }
    const { site, equipment } = scenario;
    const originalDate = scenario.rescheduled ? date(scenario.rescheduled.fromDay) : visit.date;
    const general = { title: visit.title, scope: visit.scope, client: visit.client, plant: visit.plant, city: visit.city,
      address: visit.address, date: originalDate, time: visit.time, timeZone: visit.timeZone };
    if (visit.endDate) general.endDate = visit.endDate;
    record(visit.createdAt, 'created', 'sidel', site.ipm, '', [...entered('general', general), change('status', null, 'pending')]);

    visit.parts = (scenario.parts || []).map((item, index) => {
      const id = visit.id + '-part-' + (index + 1);
      const dispatchDay = firstConfirmationDay - 1;
      const receiptDay = firstConfirmationDay + 1;
      const dispatchAt = timestamp(dispatchDay, '10:' + String(index).padStart(2, '0'));
      const receiptAt = item.received || item.counted ? timestamp(receiptDay, '18:' + String(index).padStart(2, '0')) : null;
      const dispatch = { name: item.name, quantity: item.quantity, expectedOn: date(item.received ? receiptDay : scenario.day - 1),
        shipped: item.shipped > 0, shippedDate: item.shipped ? date(dispatchDay) : '', shippedQuantity: item.shipped };
      const receipt = { onsite: item.received > 0, onsiteDate: item.received ? date(receiptDay) : '', onsiteQuantity: item.received };
      const prefix = 'parts.' + id;
      record(dispatchAt, 'part-added', 'sidel', site.ipm, item.shipped ? 'Dispatch recorded from the packing slip.' : 'Item listed for the visit.', entered(prefix, dispatch));
      if (receiptAt) {
        const receiptReason = !item.received ? 'Plant stores checked the trial cage. Neither closure lot has arrived.' : !item.shipped ? 'Existing stock counted in the plant storeroom.' :
          item.received < item.quantity ? 'Receiving counted a partial delivery. The balance is outstanding.' : 'Receiving verified the delivery against the packing slip.';
        const changes = [change(prefix + '.receiptReported', false, true)];
        if (item.received) {
          changes.push(change(prefix + '.onsite', false, true), change(prefix + '.onsiteQuantity', 0, item.received),
            change(prefix + '.onsiteDate', null, receipt.onsiteDate));
        }
        record(receiptAt, 'part-received', 'customer', site.contact, receiptReason, changes);
      }
      return { id, ...dispatch, ...receipt, updatedAt: receiptAt || dispatchAt, receiptUpdatedAt: receiptAt };
    });

    const actors = { sidel: site.ipm, arol: equipment.support, customer: site.contact, technician: scenario.technician };
    let confirmationCount = 0;
    let status = 'pending';
    for (const [role, form] of Object.entries(visit.sections)) {
      if (!form.updatedAt) continue;
      const data = { ...form.data };
      if (role === 'sidel' && scenario.previousSiteLead) {
        data.siteLeadName = scenario.previousSiteLead;
        data.sidelTeam = data.sidelTeam.replace(site.lead, scenario.previousSiteLead);
      }
      if (role === 'arol' && scenario.previousTechnician) data.assignedTechnician = scenario.previousTechnician;
      const changes = entered(role, data);
      let type = 'draft-saved';
      if (form.submitted) {
        type = role === 'technician' ? 'closed' : 'confirmed';
        changes.push(change(role + '.submitted', false, true));
        if (role !== 'technician') confirmationCount++;
        const next = role === 'technician' ? 'closed' : confirmationCount === 3 ? 'ready' : 'pending';
        if (status !== next) changes.push(change('status', status, next));
        status = next;
      }
      record(form.updatedAt, type, role, actors[role], '', changes);
    }
    if (scenario.previousTechnician) {
      const at = timestamp(-2, '12:00');
      record(at, 'technician-replaced', 'arol', equipment.support, 'Diego will cover the morning outage while Alex completes another service.',
        [change('arol.assignedTechnician', scenario.previousTechnician, scenario.technician)]);
      visit.sections.arol.updatedAt = at;
    }
    if (scenario.previousSiteLead) {
      const form = visit.sections.sidel;
      const at = timestamp(-1, '11:00');
      record(at, 'personnel-changed', 'sidel', site.ipm, 'The maintenance window now falls on the incoming lead’s shift.', [
        change('sidel.siteLeadName', scenario.previousSiteLead, site.lead),
        change('sidel.sidelTeam', form.data.sidelTeam.replace(site.lead, scenario.previousSiteLead), form.data.sidelTeam),
      ]);
      form.updatedAt = at;
    }
    if (scenario.rescheduled) {
      const outstanding = visit.parts.find(part => part.onsiteQuantity < part.quantity);
      if (outstanding) {
        const at = timestamp(-1, '11:45');
        const arrival = date(scenario.day);
        record(at, 'part-updated', 'sidel', site.ipm, 'The carrier revised the delivery date for the remaining insert.',
          [change('parts.' + outstanding.id + '.expectedOn', outstanding.expectedOn, arrival)]);
        outstanding.expectedOn = arrival;
        outstanding.updatedAt = at;
      }
      record(timestamp(-1, '12:10'), 'rescheduled', 'sidel', site.ipm, scenario.rescheduled.reason,
        [change('general.date', originalDate, visit.date)]);
    }
    if (visit.cancellation) {
      const { at, role, signedBy, reason } = visit.cancellation;
      record(at, 'cancelled', role, signedBy, reason, [change('status', status, 'cancelled'), change('cancellation.reason', null, reason)]);
      status = 'cancelled';
    }
    visit.status = status;
    visit.audit = entries.sort((a, b) => a.at.localeCompare(b.at));
    visit.updatedAt = visit.audit[visit.audit.length - 1].at;
    return visit;
  }

  window.FIELD_SERVICE_DEMO = scenarios.map((scenario, index) => {
    const firstConfirmationDay = Math.min(-4, scenario.day - 2);
    const lastConfirmationDay = firstConfirmationDay + 1;
    const sidel = sidelSection(scenario, index, scenario.confirmations[0] === 'confirmed', timestamp(firstConfirmationDay, '15:00'));
    const arol = arolSection(scenario, scenario.confirmations[1] === 'confirmed', timestamp(lastConfirmationDay, '16:00'));
    const customer = customerSection(scenario, index, timestamp(lastConfirmationDay, '17:00'));
    const technician = technicianSection(scenario);
    const cancellation = scenario.cancellation
      ? { ...scenario.cancellation, at: timestamp(-1, '19:15') }
      : null;
    return addSampleHistory({
      id: scenario.id,
      title: scenario.title,
      client: scenario.client,
      plant: scenario.plant,
      city: scenario.city,
      address: scenario.address,
      date: date(scenario.day),
      ...(scenario.duration ? { endDate: date(scenario.day + scenario.duration - 1) } : {}),
      time: scenario.time,
      timeZone: scenario.zone,
      scope: scenario.scope,
      ...(cancellation ? { cancellation } : {}),
      createdAt: timestamp(firstConfirmationDay - 5, '13:00'),
      updatedAt: cancellation?.at || technician.updatedAt || customer.updatedAt,
      sections: { sidel, arol, customer, technician },
    }, scenario, firstConfirmationDay);
  });
})();
