const params = new URLSearchParams(location.search)
if (params.has('classic') || params.has('forceFallback') || location.hash === '#compare') {
  void import('./classic')
} else {
  void import('./tour')
}
