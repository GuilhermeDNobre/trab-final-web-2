const storeDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Fortaleza' });

// Calendar day (YYYY-MM-DD) at the store
export const toStoreDate = (date: Date) => storeDate.format(date);
