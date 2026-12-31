// The public pages are the recovered source. Apply the photo sizes and the
// initial ballpark layout while building the customer-facing HTML in dist.
const photoFolder = '/assets/img/performance-v12/';
const responsiveFolder = '/assets/img/responsive/';
const pairedPhotoSizes = 'auto, (max-width: 820px) calc(50vw - 40px), (max-width: 1180px) 26vw, 290px';

function desktopHero(html, photoKey, filename) {
  const wide = responsiveFolder + filename;
  const sources = `/assets/img/speed-round-2/${photoKey}-840.avif 840w, ${wide} 1600w`;
  const preload = `<link rel="preload" as="image" type="image/avif" media="(width > 800px)" href="${wide}" imagesrcset="${sources}" imagesizes="100vw" fetchpriority="high">`;
  const desktopSource = `<source type="image/avif" srcset="${sources}" sizes="100vw">`;
  return html
    .replace(/<link rel="preload" as="image" media="\(width > 800px\)"[^>]*>/, preload)
    .replace(/(<source type="image\/avif" media="\(max-width: 800px\)"[^>]*>)(?=<img\b)/, '$1' + desktopSource);
}

// Gallery and Book already have a phone WebP pair. Keep both the preload
// and the fallback img intact on phones, and use one wide file above 800px.
function widePageHero(html, photoKey) {
  const wide = responsiveFolder + photoKey + '-1600.avif';
  const media = 'type="image/avif" media="(width > 800px)"';
  const preload = `<link rel="preload" as="image" ${media} href="${wide}" imagesrcset="${wide} 1600w" imagesizes="100vw" fetchpriority="high">`;
  const source = `<source ${media} srcset="${wide} 1600w" sizes="100vw">`;
  const original = photoFolder + photoKey;
  return html
    .replace(/<link rel="preload" as="image"[^>]*>/, tag => tag.includes(original)
      ? tag.replace('as="image"', 'as="image" media="(max-width: 800px)"') + preload : tag)
    .replace(/(<div class="ph__bg"[^>]*>)(<img [^>]*>)/, (tag, container, img) =>
      img.includes(original) ? container + '<picture>' + source + img + '</picture>' : tag);
}

function intermediateHeroWidth(html, photoKey, filename) {
  // The preload and the image must describe exactly the same candidates.
  const medium = `${photoFolder}${photoKey}-960.webp 960w`;
  const wide = `${photoFolder}${photoKey}-1600.webp 1600w`;
  return html.replaceAll(`${medium}, ${wide}`, `${medium}, ${responsiveFolder}${filename} 1200w, ${wide}`);
}

function pairedStylePhotos(html) {
  return html.replace(/<div class="gfs-style__media">[\s\S]*?<\/div>/g, group => {
    if ((group.match(/<figure\b/g) || []).length !== 2) return group;
    return group.replace(/<img\b[^>]*>/g, image => {
      if (!image.includes('srcset=') || !image.includes('loading="lazy"')) return image;
      return image.replace(/ sizes="[^"]*"/, ` sizes="${pairedPhotoSizes}"`);
    });
  });
}

function reviewPhotos(html) {
  const logo = photoFolder + 'ghareeb-logo-396.webp';
  const smallLogo = '/assets/img/performance-t09/ghareeb-logo-';
  const hero = photoFolder + '05d76a7b22cddd6d';
  return html
    .replace(/<img class="brand-mark(?: brand-mark--footer)?" src="\/assets\/img\/brand\/ghareeb-black-sept26\.png"[^>]*>/g, image => {
      const sized = image.replace('/assets/img/brand/ghareeb-black-sept26.png', logo)
        .replace('width="1536" height="1024"', 'width="396" height="264"');
      if (image.includes('brand-mark--footer')) return sized;
      return sized.replace(`src="${logo}"`, `src="${logo}" srcset="${smallLogo}156.webp 156w, ${smallLogo}300.webp 300w, ${logo} 396w" sizes="(max-width: 600px) 78px, (max-width: 768px) 110px, 165px"`);
    })
    .replace('src="../assets/img/work/cedar-picket-corner.jpg"', `src="${hero}-1400.webp" srcset="${hero}-480.webp 480w, ${hero}-960.webp 960w, ${hero}-1400.webp 1400w" sizes="100vw" width="1400" height="1050" fetchpriority="high"`);
}

function ballparkLayout(html) {
  // Reserve the real navigation bar before the interactive pricing module loads.
  const steps = ['Length', 'Style', 'Gates &amp; details', 'Your price'];
  const buttons = steps.map((label, i) => {
    const current = i === 0 ? ' class="is-now" aria-current="step"' : '';
    return `          <button type="button" data-step="bp-step-${i + 1}"${current}><span class="bp-rail__n">${i + 1}</span>${label}</button>`;
  });
  const nav = [
    '        <nav id="bp-rail" aria-label="Estimate steps" data-gfs-protected>',
    ...buttons,
    '        </nav>',
    '',
    '        <!-- STEP 1 -->',
  ].join(html.includes('\r\n') ? '\r\n' : '\n');
  const page = html.includes('id="bp-rail"') ? html : html.replace('        <!-- STEP 1 -->', nav);
  return page
    .replace('<section class="section" style="padding: 40px 0 80px;">', '<section class="section bpm-stage" style="padding: 40px 0 80px;">')
    .replace('ballpark.js?v=20261126-touch', 'ballpark.js?v=20261129-rail');
}

// Only match these copies to their original photo IDs. A replacement in
// the editor can remove the source and keep using the original img element.
const phoneHeroes = {
  'quote/index.html': '0aad320032716ad0',
  'quote/form/index.html': 'f7521019d79b0186',
  'fences/index.html': '600812dfc9d1dcfd',
  'fences/aluminum/index.html': '5e3e27622d34167c',
  'fences/cedar/index.html': 'd398bddf2d6fecb7',
  'fences/chainlink/index.html': '02a91de7787f6ed8',
  'fences/no-dig/index.html': '6ef54f461b547881',
  'fences/pet-fencing/index.html': '6216b49c4d24f8b0',
  'fences/pool-fencing/index.html': '80848200310b54f8',
  'fences/replacement/index.html': '10ee7f73df70de9f',
  'fences/split-rail/index.html': 'af6c290321fd0f27',
  'fences/vinyl/index.html': '262a9366dc0192ec',
};
const phoneCards = {
  'index.html': ['7b29998db19a45dd'],
  'fences/index.html': ['7b29998db19a45dd', '80cbe7ffd7419d97'],
  'fences/compare/index.html': ['62e4b0b12485dd80', 'f5bfdb53643c6e47'],
};

function phoneMarkup(path, html) {
  const hero = phoneHeroes[path], cards = phoneCards[path] || [];
  if (!hero && !cards.length && path !== 'quote/book/index.html' && path !== 'fences/wood/index.html') return html;
  html = html.replace(/edit-mode\.js\?v=[\w-]+/, 'edit-mode.js?v=keep-photos-1');
  const phone = '(max-width: 520px)';
  for (const id of [hero, ...cards].filter(Boolean)) {
    const folder = id === 'd398bddf2d6fecb7' ? '/assets/img/speed-round-2/' : responsiveFolder;
    const url = folder + id + (id === hero ? '-840.avif' : '-740.avif');
    // Leave the WebP fallback and larger screens alone. A phone must not
    // preload the larger file before it encounters the picture.
    const image = new RegExp('<img[^>]* src="' + photoFolder + id + '-[^>]*>');
    if (!image.test(html)) continue;
    html = html.replace(image, img => '<picture><source type="image/avif" media="' + phone + '" srcset="' + url + '">' + img + '</picture>');
    if (id !== hero) continue;
    const hint = '<link rel="preload" as="image" type="image/avif" media="' + phone + '" href="' + url + '" fetchpriority="high">';
    const preload = /<link rel="preload" as="image"[^>]+>/;
    if (preload.test(html)) {
      html = html.replace(preload, tag => hint + tag.replace('as="image"', 'as="image" media="(width > 520px)"'));
    } else {
      html = html.replace(/<meta name="viewport"[^>]*>/, '$&' + hint);
    }
  }
  const mark = '<img class="brand-mark" src="' + photoFolder + 'ghareeb-logo-396.webp"';
  return html.replace(mark + ' alt=', mark + ' srcset="/assets/img/performance-t09/ghareeb-logo-156.webp 156w, /assets/img/performance-t09/ghareeb-logo-300.webp 300w, /assets/img/performance-v12/ghareeb-logo-396.webp 396w" sizes="(max-width: 600px) 78px, (max-width: 768px) 110px, 165px" alt=');
}

export function applyResponsiveMarkup(relativePath, html) {
  html = phoneMarkup(relativePath, html);
  switch (relativePath) {
    case 'index.html': return desktopHero(html, 'd398bddf2d6fecb7', 'wood-privacy-1600.avif');
    case 'gallery/index.html': return widePageHero(html, 'f84fae316e3c60bb');
    case 'quote/book/index.html': return widePageHero(html, '7048233f435867bf');
    case 'quote/index.html': return intermediateHeroWidth(html, '0aad320032716ad0', 'quote-fence-1200.webp');
    case 'brochure/index.html':
    case 'brochure/read/index.html': return intermediateHeroWidth(html, '2520da0b8b513b31', 'brochure-fence-1200.webp');
    case 'review/index.html': return reviewPhotos(html);
    case 'quote/ballpark/index.html': return ballparkLayout(html);
    case 'fences/wood/index.html': return pairedStylePhotos(desktopHero(html, '173f363a1b02c472', 'wood-fence-1600.avif'));
    case 'fences/aluminum/index.html':
    case 'fences/cedar/index.html':
    case 'fences/chainlink/index.html':
    case 'fences/split-rail/index.html':
    case 'fences/vinyl/index.html': return pairedStylePhotos(html);
    default: return html;
  }
}
