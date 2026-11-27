// État de navigation partagé en mémoire (le hash ne transporte qu'un nom simple).
export const state = {
  explore: { q: '', tab: 'tout', filters: {}, extra: null },
  promo: { q: '', filters: { wilaya: '', zone: '', nearby: true, radius: 6, types: [], budgetMax: '', surfaceMin: '', status: [], availableOnly: false }, compare: [] },
  stylePick: null,
};
