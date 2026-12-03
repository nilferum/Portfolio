import profileData from '../data/profile.json?v=37' with { type: 'json' };
import work1 from '../data/work1.json?v=37' with { type: 'json' };
import work2 from '../data/work2.json?v=37' with { type: 'json' };
import work3 from '../data/work3.json?v=37' with { type: 'json' };
import work4 from '../data/work4.json?v=37' with { type: 'json' };
import work5 from '../data/work5.json?v=37' with { type: 'json' };
import work6 from '../data/work6.json?v=37' with { type: 'json' };
import work7 from '../data/work7.json?v=37' with { type: 'json' };
import { renderDetail } from './render.js?v=37';

const worksData         = [work1, work2, work3, work4, work5, work6, work7];
const mail              = document.querySelector('.mail');
const profile           = document.querySelector('.profile');
const workpanelTitle    = document.querySelector('.workpanel__title');
const workpanelLabels   = document.querySelector('.workpanel__scopelabels');
const workpanelDesc     = document.querySelector('.workpanel__description');
const workpanelButton   = document.querySelector('.workpanel__button');
const list              = document.querySelector('.splide__list');
const detail            = document.querySelector('.detail');
const detailButton      = document.querySelector('.detail__button');
const detailTitle       = document.querySelector('.detail__title');
const detailContents    = document.querySelector('.detail__contents');
const leftkeyTooltip    = document.querySelector('.leftkey');
const rightkeyTooltip   = document.querySelector('.rightkey');
const scrim             = document.querySelector('.scrim');

const mailAddress       = ['mail', 'adachigeorge.com'].join('@');

const prevKeys          = ['a', 'q', 'k', 'ArrowLeft'];
const nextKeys          = ['d', 'e', 'j', 'ArrowRight'];
const toggleKeys        = ['w', 's', 'o', 'f'];

const events = [
//  targets             events          handlers                    options
    [document,          'keydown',      handleKeydown],
    [document,          'touchstart',   handleTouchStart,          { passive: true }],
    [document,          'touchend',     handleSwipe],
    [mail,              'click',        handleCopyMail],
    [profile,           'click',        handleOpenProfile],
    [list,              'click',        handleOpenOverlay],
    [workpanelButton,   'click',        handleOpenOverlay],
    [detailButton,      'click',        handleCloseOverlay],
    [leftkeyTooltip,    'click',        goPrev],
    [rightkeyTooltip,   'click',        goNext],
    [scrim,             'click',        handleCloseOverlay],
];

const swipeThreshold    = window.innerWidth * 0.25;     // スワイプと判定する閾値。右辺以上の動きをスワイプと判定する
let touchStartX         = 0;

let isSwitching         = false;                        // falseのときだけswitchContent()を実行可能
let isProfile           = false;                        // trueのときだけモーダルとSplideの連携を止める
let shownIndex          = 0;                            // 自作したJSとSplideのindexのズレを検出するため
let splide              = null;                         // initialize()でSplideのインスタンスを入れる
let switchController    = null;                         // ブラウザのAbortControllerを入れるための変数。CSS Animation中にEscしたときに生き残ったイベントリスナーを殺すため

function updateContent(index) {
    const data = worksData[index];
    shownIndex = index;

    detailContents.scrollTop    = 0;
    workpanelTitle.textContent  = data.title;
    workpanelDesc.textContent   = data.description;
    detailTitle.textContent     = data.title;
    workpanelLabels.innerHTML   = '';

    detailContents.replaceChildren(...renderDetail(data));

    data.category.forEach(cat => {
        const li = document.createElement('li');
        li.textContent = cat;
        workpanelLabels.appendChild(li);
    });
}

function switchContent() {
    if (isProfile || isSwitching) return;
    isSwitching = true;
    switchController = new AbortController();
    const options = { once: true, signal: switchController.signal };

    detail.classList.add('is-switching-out');

    detail.addEventListener('animationend', () => {
        updateContent(splide.index);
        detail.classList.replace('is-switching-out', 'is-switching-in');

        detail.addEventListener('animationend', () => {
            detail.classList.remove('is-switching-in');
            isSwitching = false;
            if (shownIndex !== splide.index) {
                requestAnimationFrame(() => switchContent());
                return;
            }
            delete detail.dataset.direction;
        }, options);
    }, options);
}

function resetSwitch() {                                                                    // 切り替えAnimationの途中状態を取り消す
    switchController?.abort();                                                              // nullでなければabortする
    detail.classList.remove('is-switching-out', 'is-switching-in');
    delete detail.dataset.direction;
    isSwitching = false;
}

function goPrev() {
    if (isProfile) return;
    detail.dataset.direction = 'prev';
    splide.go('<');
}
function goNext() {
    if (isProfile) return;
    detail.dataset.direction = 'next';
    splide.go('>');
}

function handleOpenOverlay() {
    if (detail.classList.contains('is-profile')) {
        detail.classList.remove('is-profile');
        updateContent(splide.index);
    }
    showOverlay();
}

function handleOpenProfile() {
    resetSwitch();
    isProfile = true;

    detail.classList.add('is-profile');
    detailContents.scrollTop    = 0;
    detailTitle.textContent     = profileData.title;
    detailContents.replaceChildren(...renderDetail(profileData));

    splide.Components.Keyboard.disable(true);
    showOverlay();
}

function showOverlay() {
    scrim.classList.add('is-open');
    detail.classList.add('is-open');
    detail.setAttribute('aria-hidden', 'false');
    document.addEventListener('keydown', handleTrapFocus);
    detail.removeAttribute('inert');
}

function handleCloseOverlay() {
    scrim.classList.remove('is-open');
    detail.classList.remove('is-open');
    detail.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', handleTrapFocus);
    resetSwitch();
    if (shownIndex !== splide.index) updateContent(splide.index);
    (isProfile ? profile : workpanelButton).focus();                                        // detail内部にfocusが残るのを防ぐため
    detail.setAttribute('inert', '');
    if (isProfile) {
        isProfile = false;
        splide.Components.Keyboard.disable(false);
    }
}

function handleTrapFocus(e) {                                                               // Overlay内外でFocusを分離させるため
    if (e.key !== 'Tab') return;

    const focusable =   detail.querySelectorAll('a, button');
    const first     =   focusable[0];
    const last      =   focusable[focusable.length - 1];

    if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
    }
}

function handleKeydown(e) {
    if (e.key === 'Escape' && detail.classList.contains('is-open')) {
        handleCloseOverlay();
        return;
    }
    if (toggleKeys.includes(e.key)) {
        detail.classList.contains('is-open')
            ? handleCloseOverlay()
            : handleOpenOverlay();
        return;
    }
    if (prevKeys.includes(e.key)) goPrev();
    if (nextKeys.includes(e.key)) goNext();
}

function handleTouchStart(e) {
    touchStartX = e.changedTouches[0].clientX;
}

function handleSwipe(e) {
    const diff = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diff) < swipeThreshold) return;
    diff < 0 ? goNext() : goPrev();
}

function handleCopyMail() {
    navigator.clipboard.writeText(mailAddress);
    mail.dataset.label = 'Copied!';
    mail.classList.add('is-copied');
    setTimeout(() => {
        mail.classList.remove('is-copied');
        setTimeout(() => {
            mail.dataset.label = 'Click to copy';
        }, 200);
    }, 700);
}

function initialize() {
    worksData.forEach(work => {
        list.insertAdjacentHTML('beforeend',
        `<li class="splide__slide"><img src="${work.image}" alt="${work.title}" loading="lazy" decoding="async"></li>`);
    });

    updateContent(0);

    splide = new Splide('.splide', {
        type:       'fade',
        speed:      1500,
        arrows:     false,
        pagination: true,
        keyboard:   'global',
        drag:       false,
    }).mount();

    splide.on('move', () => { switchContent(); });

    events.forEach(([target, event, handler, option]) => target.addEventListener(event, handler, option));

    if (!CSS.supports('animation-timeline', 'scroll()')) {
        console.log('このサイトではArc/Chrome/EdgeなどBlinkブラウザ、もしくはWebKitブラウザからの閲覧を強くおすすめします。\nCan I use animation-timeline ?(https://caniuse.com/?search=animation-timeline)');
    }
}

initialize();
