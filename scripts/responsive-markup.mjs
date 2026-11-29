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

export function applyResponsiveMarkup(relativePath, html) {
  switch (relativePath) {
    case 'index.html': return desktopHero(html, 'd398bddf2d6fecb7', 'wood-privacy-1600.avif');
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
