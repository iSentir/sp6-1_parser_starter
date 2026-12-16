// @todo: напишите здесь код парсера

function regSliceString(str) {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/^(.*?)\s+—\s+.*$/, '$1');
}

function getMeta() {
  const tagNodeCollection = Array.from(document.querySelector('head').children);
  const splitTrimKey = (str = '') => {
    if (typeof str !== 'string') return [];
    return str
      .split(',')
      .map((el) => el.trim())
      .filter(Boolean);
  };
  const obj = {
    language: document.documentElement.lang || 'en',
  };

  tagNodeCollection.forEach((el) => {
    if (el.nodeName === 'TITLE') return (obj.title = regSliceString(el.textContent)) ?? '';
    if (el.name === 'description') return (obj.description = el.content) ?? '';
    if (el.name === 'keywords') return (obj.keywords = splitTrimKey(el.content) ?? '');
    if (el.hasAttribute('property')) {
      const raw = el.getAttribute('property');
      const key = raw.replace('og:', '');

      obj.opengraph ??= {};
      obj.opengraph[key] = key === 'title' ? regSliceString(el.content) : el.content;
    }
  });

  return obj;
}

console.log(getMeta());

function parsePage() {
  return {
    meta: getMeta(),
    product: {},
    suggested: [],
    reviews: [],
  };
}

window.parsePage = parsePage;
