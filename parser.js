// @todo: напишите здесь код парсера

const errors = [];
const addError = (what, reason, input) => {
  const formattedErrorInput = typeof input === 'object' ? JSON.stringify(input) : String(input);
  errors.push({ what, reason, input: `Пришло: ${formattedErrorInput}` });
};

const CURRENCY_MAP = { '₽': 'RUB', $: 'USD', '€': 'EUR' };
const TAG_MAP = { green: 'category', blue: 'label', red: 'discount' };

//  Обрезаем title по дефису
const sliceStringDash = (str) => {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/^(.*?)\s+—\s+.*$/, '$1');
};

//  Вытаскиваем валюту и цену ------------------------------------////////////// ПЕРЕПИСАТЬ нормально (если цены нет) и вывод
const isCurrency = (str) => {
  const safeCurrency = 'RUB';
  if (typeof str !== 'string') {
    addError('isCurrency', `Валюта. Пришла не строка. Установили ${safeCurrency}`, str);
    return safeCurrency;
  }
  const keyCurrency = str?.match(/([₽$€])/)?.[0] || ''; //  Валюта
  const valCurrency = str?.match(/(\d+.+)/)?.[0] || ''; //  Цена
  if (!keyCurrency) return addError('isCurrency', `Валюта. Пришло без валюты. Установили ${safeCurrency}`, str);
  if (!valCurrency) return addError('isCurrency', `Валюта. Пришло без валюты. Установили ""`, str);

  const currency = CURRENCY_MAP[keyCurrency] || safeCurrency;

  const valPriceNum = parseFloat(valCurrency.replace(',', '.')) || 0;

  return [currency, valPriceNum];
};

//  Строку в массив (по ключам) + удаляем пробелы
const splitTrimKey = (str = '') => {
  if (typeof str !== 'string') return [];
  return str
    .split(',')
    .map((el) => el.trim())
    .filter(Boolean);
};

//  Сбор META
function getMeta() {
  const tagNodeCollection = [...document.querySelector('head').children];

  const resObjMeta = {
    language: document.documentElement.lang || 'en',
  };

  tagNodeCollection.forEach((el) => {
    if (el.nodeName === 'TITLE') return (resObjMeta.title = sliceStringDash(el.textContent)) ?? '';
    if (el.name === 'description') return (resObjMeta.description = el.content) ?? '';
    if (el.name === 'keywords') return (resObjMeta.keywords = splitTrimKey(el.content) ?? '');
    if (el.hasAttribute('property')) {
      const raw = el.getAttribute('property');
      const key = raw.replace('og:', '');

      resObjMeta.opengraph ??= {};
      resObjMeta.opengraph[key] = key === 'title' ? sliceStringDash(el.content) : el.content;
    }
  });

  return resObjMeta;
}

function getCardProduct() {
  const products = document.querySelectorAll('section.product');
  const resProduct = {};

  for (const el of products) {
    const id = el.dataset.id;
    if (!id) return null;

    const title = el.querySelector('h1').textContent.trim() || '';
    const isLiked = el.querySelector('.like').matches('.active');

    //  Цены товара
    const priceNode = el?.querySelector('.price');
    const rawOldPrice = priceNode?.querySelector('span').textContent.trim() || '';
    const rawPrice = priceNode?.textContent.replace(rawOldPrice, '').trim() || '';

    if (!rawOldPrice) return addError('Цена', 'Текущая цена не пришла', rawOldPrice);
    if (!rawPrice) return addError('Цена', 'Текущая цена не пришла', rawPrice);

    // Цены товара разбираем на валюту и цену
    const [currency, price] = isCurrency(rawPrice);
    const [, oldPrice] = isCurrency(rawOldPrice);

    // Скидка , скидка в %
    const diffDiscount = price < oldPrice;
    const discount = diffDiscount ? oldPrice - price : 0;
    const discountPercent = diffDiscount ? ((discount / oldPrice) * 100).toFixed(2) + '%' : '0%';

    // Вытаскиваем теги TAG_MAP   Массивы бирок, категорий и скидок
    const rawTag = [...(el.querySelector('.tags').children || [])];
    const resTag = {};
    for (const tag of rawTag) {
      const key = tag.className;
      resTag[TAG_MAP[key]] ??= [];
      resTag[TAG_MAP[key]].push(tag.textContent);
    }

    // Свойства товара
    const properties = {};
    const rawProperties = [...(el.querySelector('.properties').children || [])];

    for (const li of rawProperties) {
      const [key, key2] = li.children;
      properties[key.textContent] = key2?.textContent;
    }

    // Полное описание description
    let description = '';
    const rawDescription = el.querySelector('.description');

    if (rawDescription) {
      const cloneDescr = rawDescription.cloneNode(true);

      cloneDescr.querySelectorAll('*').forEach((el) => {
        [...el.attributes].forEach((atr) => el.removeAttribute(atr.nodeName));
        description = cloneDescr.innerHTML.trim();
      });
    }

    // Массив фотографий
    const images = [];
    const rawImages = el.querySelectorAll('nav button img');
    for (const el of rawImages) {
      images.push({
        preview: el?.src,
        full: el?.dataset?.src,
        alt: el?.alt,
      });
    }

    // Добавляем в объект
    resProduct.id = id;
    resProduct.name = title;
    resProduct.isLiked = isLiked;
    resProduct.currency = currency;
    resProduct.price = price;
    resProduct.oldPrice = oldPrice;
    resProduct.discount = discount;
    resProduct.discountPercent = discountPercent;
    resProduct.tags = resTag;
    resProduct.properties = properties;
    resProduct.description = description;
    resProduct.images = images;
  }

  return resProduct;
}

function getSuggested() {
  const suggested = document.querySelectorAll('.suggested .items article');
  const resSuggested = [];

  for (const el of suggested) {
    const item = {
      name: '',
      description: '',
      image: '',
      price: '',
      currency: '',
    };

    for (const tag of [...el.children]) {
      if (tag.nodeName === 'H3') {
        item.name = tag.textContent.trim();
      } else if (tag.nodeName === 'P') {
        item.description = tag.textContent.trim();
      } else if (tag.nodeName === 'IMG') {
        item.image = tag.getAttribute('src');
      } else if (tag.nodeName === 'B') {
        const [currency, price] = isCurrency(tag.textContent);
        item.price = String(price) ?? '';
        item.currency = currency ?? '';
      }
    }
    resSuggested.push(item);
  }
  return resSuggested;
}

function getReviews() {
  return [...document.querySelectorAll('.reviews article')].map((art) => {
    return {
      rating: art.querySelectorAll('.rating .filled').length,
      author: {
        avatar: art.querySelector('.author img')?.getAttribute('src') || '',
        name: art.querySelector('.author span').textContent.trim() || '',
      },
      title: art.querySelector('.title').textContent.trim() || '',
      description: art.querySelector('.title + p').textContent.trim() || '',
      date: art.querySelector('.author i ').textContent.trim().replaceAll('/', '.') || '',
    };
  });
}

function parsePage() {
  return {
    meta: getMeta(),
    product: getCardProduct(),
    suggested: getSuggested(),
    reviews: getReviews(),
  };
}

window.parsePage = parsePage;
