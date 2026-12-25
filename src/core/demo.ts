import type { Repository } from './repository';

/** Demo data used for screenshots: a freelance web developer in Winnipeg. */
export function seedDemo(repo: Repository, today = '2026-12-15'): void {
  repo.saveBusiness({
    name: 'Maple Web Studio',
    address: '123 Portage Avenue\nWinnipeg MB  R3B 2B9',
    email: 'hello@studio.example',
    gstNumber: '123456789 RT0001',
    uiLocale: 'en',
  });
  const prairie = repo.saveClient({ name: 'Prairie Bakery', email: 'owner@prairie.example', address: '45 Main Street\nWinnipeg MB  R2W 3N1' });
  const riviere = repo.saveClient({ name: 'Café de la Rivière', email: 'bonjour@riviere.example', address: '210 boulevard Provencher\nWinnipeg MB  R2H 0G4' });
  const north = repo.saveClient({ name: 'Northgate Dental', email: 'admin@northgate.example', address: '880 McPhillips Street\nWinnipeg MB  R2X 2J9' });

  repo.saveInvoice({ number: '', clientId: prairie.id!, issueDate: '2026-10-02', dueDate: '2026-11-01', locale: 'en', chargeGst: true, chargePst: true, status: 'paid', notes: '',
    lines: [{ description: 'Online ordering website', quantity: 1, unitPrice: 240000 }, { description: 'Hosting setup', quantity: 1, unitPrice: 15000 }] });
  repo.saveInvoice({ number: '', clientId: north.id!, issueDate: '2026-11-04', dueDate: '2026-12-04', locale: 'en', chargeGst: true, chargePst: true, status: 'sent', notes: '',
    lines: [{ description: 'Appointment app, Android and iOS', quantity: 1, unitPrice: 380000 }] });
  repo.saveInvoice({ number: '', clientId: riviere.id!, issueDate: '2026-12-01', dueDate: '2026-12-31', locale: 'fr', chargeGst: true, chargePst: true, status: 'sent',
    notes: 'Paiement par virement Interac à hello@studio.example.',
    lines: [
      { description: 'Site web bilingue (5 pages)', quantity: 1, unitPrice: 180000 },
      { description: 'Menu en ligne et formulaire de réservation', quantity: 1, unitPrice: 65000 },
      { description: 'Formation de l’équipe (heures)', quantity: 2.5, unitPrice: 6000 },
    ] });
  repo.saveInvoice({ number: '', clientId: prairie.id!, issueDate: today, dueDate: '2027-01-14', locale: 'en', chargeGst: true, chargePst: false, status: 'draft', notes: '',
    lines: [{ description: 'Monthly maintenance', quantity: 1, unitPrice: 12000 }] });
}
