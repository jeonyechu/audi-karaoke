(function () {
  'use strict';

  var cfg = Object.assign(
    {
      phone: '010-4873-5070',
      phoneRaw: '01048735070',
      ga4Id: 'REPLACE_WITH_GA4_ID',
      language: 'ko',
      languageUrls: {}
    },
    window.AUDI_CONFIG || {}
  );

  function normalizeLanguage(value) {
    var v = String(value || 'ko').toLowerCase();
    if (v.indexOf('zh') === 0) return 'zh';
    if (v.indexOf('ja') === 0) return 'ja';
    if (v.indexOf('en') === 0) return 'en';
    return 'ko';
  }

  var langKey = normalizeLanguage(cfg.language || document.documentElement.lang || 'ko');

  var I18N = {
    ko: {
      copied: '전화번호를 복사했어요: ',
      copyFallbackHint: '번호를 길게 눌러 선택한 뒤 복사해 주세요.',
      close: '닫기',
    },
    en: {
      copied: 'Phone number copied: ',
      copyFallbackHint: 'Press and hold to select the number, then copy it.',
      close: 'Close',
    },
    ja: {
      copied: '電話番号をコピーしました: ',
      copyFallbackHint: '番号を長押しして選択し、コピーしてください。',
      close: '閉じる',
    },
    zh: {
      copied: '已复制电话号码：',
      copyFallbackHint: '请长按选择号码后复制。',
      close: '关闭',
    }
  };

  var text = I18N[langKey] || I18N.ko;

  /* Live review data (data/reviews.json). Static HTML in each page stays as the fallback. */
  var REVIEWS_FALLBACK_PATH = {
    ko: 'data/reviews.json',
    en: '../data/reviews.json',
    ja: '../data/reviews.json',
    zh: '../data/reviews.json'
  };

  var REVIEW_I18N = {
    ko: {
      sourceGoogle: 'Google 지도',
      badgeNote: function (count) { return 'Google 지도 확인 별점 · 리뷰 ' + count + '건'; },
      metaNoText: '텍스트 리뷰 없음',
      scoreRating: function (rating) { return '별점 ' + rating + ' / 5'; },
      scoreCount: function (count) { return '리뷰 ' + count + '건'; },
      scoreNoText: '텍스트 없음',
      scoreDetail: function (name, score) { return name + ' ' + score + ' / 5'; }
    },
    en: {
      sourceGoogle: 'Google Maps',
      badgeNote: function (count) { return 'Verified on Google Maps · ' + count + (count === 1 ? ' review' : ' reviews'); },
      metaNoText: 'No text review',
      scoreRating: function (rating) { return 'Rating ' + rating + ' / 5'; },
      scoreCount: function (count) { return count + (count === 1 ? ' review' : ' reviews'); },
      scoreNoText: 'No text',
      scoreDetail: function (name, score) { return name + ' ' + score + ' / 5'; }
    },
    ja: {
      sourceGoogle: 'Googleマップ',
      badgeNote: function (count) { return 'Googleマップ確認の評価 · 口コミ' + count + '件'; },
      metaNoText: 'テキストなし',
      scoreRating: function (rating) { return '評価 ' + rating + ' / 5'; },
      scoreCount: function (count) { return '口コミ' + count + '件'; },
      scoreNoText: 'テキストなし',
      scoreDetail: function (name, score) { return name + ' ' + score + ' / 5'; }
    },
    zh: {
      sourceGoogle: 'Google 地图',
      badgeNote: function (count) { return 'Google 地图已验证评分 · ' + count + '条评价'; },
      metaNoText: '无文字评价',
      scoreRating: function (rating) { return '评分 ' + rating + ' / 5'; },
      scoreCount: function (count) { return count + '条评价'; },
      scoreNoText: '无文字',
      scoreDetail: function (name, score) { return name + ' ' + score + ' / 5'; }
    }
  };

  var DETAIL_NAMES = {
    ko: { '음식': '음식', '서비스': '서비스', '분위기': '분위기' },
    en: { '음식': 'Food', '서비스': 'Service', '분위기': 'Atmosphere' },
    ja: { '음식': '料理', '서비스': 'サービス', '분위기': '雰囲気' },
    zh: { '음식': '食物', '서비스': '服务', '분위기': '氛围' }
  };

  var reviewText = REVIEW_I18N[langKey] || REVIEW_I18N.ko;
  var detailNames = DETAIL_NAMES[langKey] || DETAIL_NAMES.ko;

  /* Regular-guest minimal review cards (data/reviews.json -> regularReviews). Guest text stays in Korean. */
  var REGULAR_I18N = {
    ko: {
      heading: '단골 고객들이 전하는 아우디 이야기',
      starsAria: function (rating) { return '별점 ' + rating + ' / 5'; }
    },
    en: {
      heading: 'Stories from regular guests',
      starsAria: function (rating) { return 'Rated ' + rating + ' out of 5'; }
    },
    ja: {
      heading: '常連のお客様の声',
      starsAria: function (rating) { return '評価 ' + rating + ' / 5'; }
    },
    zh: {
      heading: '老顾客真实分享',
      starsAria: function (rating) { return '评分 ' + rating + ' / 5'; }
    }
  };

  /* Local event buffer. No external request is made here. */
  window.dataLayer = window.dataLayer || [];

  function isValidGa4Id(id) {
    return typeof id === 'string' && /^G-[A-Z0-9]{4,20}$/.test(id.trim());
  }

  function trackEvent(name, params) {
    if (!name) return;
    var payload = Object.assign({ page_language: langKey }, params || {});
    if (isValidGa4Id(cfg.ga4Id) && typeof window.gtag === 'function') {
      window.gtag('event', name, payload);
    } else {
      window.dataLayer.push(Object.assign({ event: name }, payload));
    }
  }

  /* GA4 is injected only when a real, valid G-... ID is configured. */
  function setupGa4() {
    if (!isValidGa4Id(cfg.ga4Id) || window.__audiGa4Loaded) return;
    window.__audiGa4Loaded = true;
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', cfg.ga4Id.trim(), { send_page_view: true });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4Id.trim());
    document.head.appendChild(script);
  }

  function showToast(message) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(window.__audiToastTimer);
    window.__audiToastTimer = window.setTimeout(function () {
      toast.classList.remove('show');
    }, 2400);
  }

  function legacyCopy(value) {
    try {
      var area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '0';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.focus();
      area.select();
      area.setSelectionRange(0, value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function showCopyFallback(value) {
    var dialog = document.getElementById('copyFallback');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'copyFallback';
      dialog.className = 'copy-dialog';
      var hint = document.createElement('p');
      hint.textContent = text.copyFallbackHint;
      var input = document.createElement('input');
      input.type = 'text';
      input.readOnly = true;
      input.className = 'copy-fallback-input';
      input.setAttribute('aria-label', value);
      input.addEventListener('focus', function () { input.select(); });
      var close = document.createElement('button');
      close.type = 'button';
      close.className = 'btn';
      close.textContent = text.close;
      close.addEventListener('click', function () { dialog.close(); });
      dialog.appendChild(hint);
      dialog.appendChild(input);
      dialog.appendChild(close);
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) dialog.close();
      });
      document.body.appendChild(dialog);
    }
    var field = dialog.querySelector('input');
    if (field) field.value = value;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
      if (field) {
        field.focus();
        field.select();
      }
    } else if (typeof window.prompt === 'function') {
      window.prompt(text.copyFallbackHint, value);
    }
  }

  function copyPhone() {
    var value = cfg.phone || '010-4873-5070';
    function done() {
      showToast(text.copied + value);
    }
    function fallback() {
      if (legacyCopy(value)) done();
      else showCopyFallback(value);
    }
    if (navigator.clipboard && window.isSecureContext) {
      try {
        var pending = navigator.clipboard.writeText(value);
        if (pending && typeof pending.then === 'function') {
          pending.then(done).catch(fallback);
        } else {
          fallback();
        }
      } catch (err) {
        fallback();
      }
      return;
    }
    fallback();
  }

  function setupSmsLinks() {
    // Apple Messages uses &body while Android uses ?body.
    var appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!appleMobile) return;
    document.querySelectorAll('a[href^="sms:"]').forEach(function (link) {
      link.href = link.getAttribute('href').replace('?body=', '&body=');
    });
  }

  function setupLanguageSwitch() {
    var select = document.getElementById('lang');
    if (!select) return;
    select.value = langKey;
    select.addEventListener('change', function () {
      var next = normalizeLanguage(select.value);
      trackEvent('lang_switch', { from_language: langKey, to_language: next });
      var target = cfg.languageUrls && cfg.languageUrls[next];
      if (target) window.location.href = target;
    });
  }

  function setupTrackedClicks() {
    document.addEventListener('click', function (event) {
      var el = event.target.closest('a[data-track], button[data-track]');
      if (!el) return;
      var params = {};
      if (el.dataset.trackLocation) params.link_location = el.dataset.trackLocation;
      if (el.dataset.trackProvider) params.provider = el.dataset.trackProvider;
      trackEvent(el.dataset.track, params);
    });
  }

  function setupLightbox() {
    var light = document.getElementById('light');
    var large = document.getElementById('large');
    if (!light || !large) return;

    function openLight(img) {
      large.src = img.currentSrc || img.src;
      large.alt = img.alt || '';
      if (!light.open) {
        if (typeof light.showModal === 'function') light.showModal();
        else light.setAttribute('open', '');
      }
    }

    document.addEventListener('click', function (event) {
      var img = event.target.closest('img[data-zoom]');
      if (img) openLight(img);
      var closer = event.target.closest('[data-close-dialog]');
      if (closer) {
        var dialog = document.getElementById(closer.dataset.closeDialog);
        if (dialog && dialog.close) dialog.close();
      }
    });

    document.addEventListener('keydown', function (event) {
      var img = event.target.closest && event.target.closest('img[data-zoom]');
      if (img && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        openLight(img);
      }
      if (event.key === 'Escape' && light.open) light.close();
    });

    light.addEventListener('click', function (event) {
      if (event.target === light) light.close();
    });
  }

  function setupCopyButton() {
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn) copyBtn.addEventListener('click', copyPhone);
  }

  // Set by the review Worker setup after verifying the assigned public hostname.
  var reviewOrigin = 'https://audi-manager.younhee123451.workers.dev';

  function setupReviewSubmission() {
    var form = document.getElementById('reviewForm');
    if (!form || !reviewOrigin) return;
    var admin = document.getElementById('reviewAdmin');
    admin.href = reviewOrigin + '/admin/';
    admin.hidden = false;
    var status = document.getElementById('reviewStatus');
    var submit = form.querySelector('button');
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      status.textContent = '';
      var fields = new FormData(form);
      try {
        var response = await fetch(reviewOrigin + '/api/reviews', {
          method: 'POST',
          credentials: 'omit',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            author: fields.get('nickname'), rating: Number(fields.get('rating')),
            text: fields.get('body'), website: fields.get('website'), consent: fields.has('consent')
          })
        });
        if (response.ok && (await response.json()).state === 'pending') {
          form.reset();
          status.textContent = cfg.reviewMessages[0];
        } else {
          status.textContent = cfg.reviewMessages[response.status === 409 ? 2 : response.status === 429 ? 3 : 1];
        }
      } catch (err) {
        status.textContent = cfg.reviewMessages[1];
      } finally {
        submit.disabled = false;
      }
    });
    document.getElementById('guestEntry').hidden = false;
  }

  function setupLiveReviews() {
    var badge = document.getElementById('reviewBadge');
    var list = document.getElementById('realReviewList');
    if (!badge || !list || typeof window.fetch !== 'function') return;

    var body = document.body;
    var path = (body && body.dataset && body.dataset.reviewsPath) ||
      REVIEWS_FALLBACK_PATH[langKey] || 'data/reviews.json';

    function formatStars(value) {
      var n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
      return '★'.repeat(n);
    }

    function addChip(parent, label) {
      var chip = document.createElement('span');
      chip.className = 'score-chip';
      chip.textContent = label;
      parent.appendChild(chip);
    }

    function renderReviews(data) {
      if (!data || !Array.isArray(data.reviews)) return;
      var rating = Number(data.rating);
      var hasRating = isFinite(rating);
      var count = typeof data.reviewCount === 'number' ? data.reviewCount : data.reviews.length;

      var ratingEl = badge.querySelector('[data-review-rating]');
      var countEl = badge.querySelector('[data-review-count]');
      var starsEl = badge.querySelector('.stars');
      if (ratingEl && hasRating) ratingEl.textContent = rating.toFixed(1);
      if (countEl) countEl.textContent = reviewText.badgeNote(count);
      if (starsEl && hasRating) starsEl.textContent = formatStars(rating);

      while (list.firstChild) list.removeChild(list.firstChild);

      data.reviews.forEach(function (review) {
        if (!review) return;
        var author = String(review.author || '');
        var reviewBody = String(review.text || '').trim();
        var reviewRating = Math.max(0, Math.min(5, Math.round(Number(review.rating) || 0)));
        var source = String(review.source || '');
        var sourceLabel = /google/i.test(source) ? reviewText.sourceGoogle : source;

        var card = document.createElement('div');
        card.className = 'real-review';

        var head = document.createElement('div');
        head.className = 'real-review-head';
        var avatar = document.createElement('span');
        avatar.className = 'avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = author ? author.charAt(0) : '★';
        var info = document.createElement('div');
        var name = document.createElement('strong');
        name.style.color = 'var(--gold-soft)';
        name.textContent = author;
        var meta = document.createElement('div');
        meta.className = 'real-review-meta';
        var metaParts = [formatStars(reviewRating) || '★'];
        if (sourceLabel) metaParts.push(sourceLabel);
        if (reviewBody) {
          if (review.dateLabel) metaParts.push(String(review.dateLabel));
        } else if (review.dateLabel) {
          metaParts.push(reviewText.metaNoText);
        }
        meta.textContent = metaParts.join(' · ');
        info.appendChild(name);
        info.appendChild(meta);
        head.appendChild(avatar);
        head.appendChild(info);
        card.appendChild(head);

        var scores = document.createElement('div');
        scores.className = 'real-review-scores';
        if (hasRating) addChip(scores, reviewText.scoreRating(rating.toFixed(1)));
        addChip(scores, reviewText.scoreCount(count));
        if (!reviewBody) addChip(scores, reviewText.scoreNoText);
        if (review.detail) {
          String(review.detail).split('·').forEach(function (token) {
            var part = token.trim();
            if (!part) return;
            var match = part.match(/^(\S+)\s+(\d+(?:\.\d+)?)$/);
            if (match) {
              addChip(scores, reviewText.scoreDetail(detailNames[match[1]] || match[1], match[2]));
            } else {
              addChip(scores, part);
            }
          });
        }
        card.appendChild(scores);

        if (reviewBody) {
          var paragraph = document.createElement('p');
          paragraph.textContent = reviewBody;
          card.appendChild(paragraph);
        }
        list.appendChild(card);
      });

      if (!reviewOrigin) renderRegularReviews(data);
    }

    function renderRegularReviews(data) {
      var list = document.getElementById('regularReviewList');
      var section = document.getElementById('regularReviews');
      if (!section || !list || !data || !Array.isArray(data.regularReviews)) return;
      var regular = REGULAR_I18N[langKey] || REGULAR_I18N.ko;
      var title = document.getElementById('regularReviewsTitle');
      if (title) title.textContent = regular.heading;

      while (list.firstChild) list.removeChild(list.firstChild);

      data.regularReviews.forEach(function (item) {
        if (!item || typeof item.author !== 'string' || !item.author.trim() ||
            typeof item.text !== 'string' || !item.text.trim() ||
            !Number.isInteger(item.rating) || item.rating < 1 || item.rating > 5) return;
        var author = String(item.author || '');
        var guestText = String(item.text || '').trim();
        var rating = Math.max(0, Math.min(5, Math.round(Number(item.rating) || 0)));

        var card = document.createElement('article');
        card.className = 'regular-review';

        var head = document.createElement('div');
        head.className = 'regular-review-head';
        var name = document.createElement('strong');
        name.className = 'regular-review-name';
        name.textContent = author;
        head.appendChild(name);
        head.appendChild(document.createTextNode(' · '));
        var stars = document.createElement('span');
        stars.className = 'regular-review-stars';
        stars.textContent = '★'.repeat(rating);
        stars.setAttribute('role', 'img');
        stars.setAttribute('aria-label', regular.starsAria(rating));
        head.appendChild(stars);
        card.appendChild(head);

        if (guestText) {
          var textEl = document.createElement('p');
          textEl.className = 'regular-review-text';
          textEl.textContent = guestText;
          card.appendChild(textEl);
        }
        list.appendChild(card);
      });
      section.hidden = !list.childElementCount;
    }

    if (reviewOrigin) {
      var regularList = document.getElementById('regularReviewList');
      var regularSection = document.getElementById('regularReviews');
      var moreLabels = {
        ko: ['후기 더 보기', '다시 시도'],
        en: ['More stories', 'Try again'],
        ja: ['口コミをもっと見る', '再試行'],
        zh: ['查看更多评价', '重试']
      };
      var labels = moreLabels[langKey] || moreLabels.ko;
      var cursor = null, loading = false;
      if (regularList && regularSection) {
        var more = document.createElement('button');
        more.type = 'button';
        more.className = 'btn btn-ghost regular-reviews-more';
        more.textContent = labels[0];
        more.hidden = true;
        regularSection.appendChild(more);
        async function loadRegular(first) {
          if (loading) return;
          loading = true;
          more.disabled = true;
          try {
            var url = reviewOrigin + '/api/reviews?limit=20';
            if (cursor) url += '&cursor=' + encodeURIComponent(cursor);
            var response = await window.fetch(url, {cache:'no-store', credentials:'omit'});
            if (!response.ok) throw new Error('reviews unavailable');
            var page = await response.json();
            if (!page || !Array.isArray(page.reviews)) throw new Error('invalid reviews');
            if (first) renderRegularReviews({regularReviews: page.reviews});
            else {
              var oldCards = Array.from(regularList.children);
              renderRegularReviews({regularReviews: page.reviews});
              var newCards = Array.from(regularList.children);
              regularList.replaceChildren.apply(regularList, oldCards.concat(newCards));
              regularSection.hidden = !regularList.childElementCount;
            }
            cursor = page.nextCursor || null;
            more.textContent = labels[0];
            more.hidden = !cursor;
          } catch (_) {
            if (!first) { more.textContent = labels[1]; more.hidden = false; }
          } finally { loading = false; more.disabled = false; }
        }
        more.addEventListener('click', function () { loadRegular(false); });
        loadRegular(true);
      }
    }

    window.fetch(path, { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error('reviews fetch failed');
        return response.json();
      })
      .then(renderReviews)
      .catch(function () {
        /* Keep the Google fallback. Never revive deleted guest reviews. */
      });
  }

  function init() {
    setupGa4();
    setupLanguageSwitch();
    setupSmsLinks();
    setupTrackedClicks();
    setupLightbox();
    setupCopyButton();
    setupReviewSubmission();
    setupLiveReviews();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
