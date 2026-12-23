/* Resolve old bookmarks before any subsystem reads the query string. */
G.ExpeditionEntry = (() => {
  const {location, history} = window;
  const loopback = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const pages = location.protocol === 'https:' && location.hostname === 'deteco.github.io' &&
    location.pathname.startsWith('/SCPSurvivor/');
  const params = new URLSearchParams(location.search);
  // Account/emulator paths remain isolated. Test fixtures are only available on loopback.
  if (params.has('cuentas')) return {standard:false};
  if (pages) {
    const quality = params.get('graficos');
    const search = ['16','32'].includes(quality) ? '?graficos='+quality : '';
    if (location.search !== search || location.pathname !== '/SCPSurvivor/') {
      history.replaceState(history.state, '', '/SCPSurvivor/'+search+(location.hash||''));
    }
  }
  const standard = pages || (loopback && !params.has('prueba') &&
    !params.has('inventario') && !params.has('grietas'));
  return Object.freeze({standard});
})();
