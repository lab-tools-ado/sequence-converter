/**
 * app.js
 * 画面操作・タブ切り替え・日英言語切り替え・安全なアクセス/利用回数計測（GoatCounter）制御コード
 * ※ 塩基配列の変換処理自体はすべて converter.js（window.SequenceConverter）を呼び出します。
 */

(function () {
  'use strict';

  // =========================================================================
  // 【アクセス解析（GoatCounter）設定欄】
  // GoatCounter（https://www.goatcounter.com/）で無料登録したご自身の「サイトコード」を
  // 下の '' の中に入力してください（例: const GOATCOUNTER_SITE_CODE = 'my-lab-seq';）。
  // ※ 未設定（''）のまま、または手元のPC（file://）で開いている間は外部通信は一切発生しません。
  // =========================================================================
  const GOATCOUNTER_SITE_CODE = 'lab-tools-ado';

  const Converter = window.SequenceConverter;
  const I18N = window.AppI18n;

  // 表示言語の記憶用キー（保存値は 'en' または 'ja' の2文字のみ）
  const LANG_STORAGE_KEY = 'seq_converter_lang';

  // ファイル誤読込によるフリーズを防ぐ安全上限（20MB）
  const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

  // モードごとの固定スタイルおよびアクセス解析用の分かりやすい表示ラベル定義
  const MODE_STYLE = {
    reverse_complement: {
      badgeClass: 'badge-standard',
      bannerClass: '',
      analyticsSlug: '1-reverse_complement',
      analyticsLabel: '1. 逆相補鎖 (Reverse Complement)'
    },
    reverse: {
      badgeClass: 'badge-standard',
      bannerClass: '',
      analyticsSlug: '2-reverse',
      analyticsLabel: '2. 逆向き (Reverse)'
    },
    complement: {
      badgeClass: 'badge-caution',
      bannerClass: 'banner-caution',
      analyticsSlug: '3-complement',
      analyticsLabel: '3. 相補鎖 (Complement)'
    },
    tu_swap: {
      badgeClass: 'badge-swap',
      bannerClass: 'banner-swap',
      analyticsSlug: '4-tu_swap',
      analyticsLabel: '4. T⇔U変換 (T/U Swap)'
    }
  };

  // =========================================================================
  // 1. GoatCounter の安全な初期化と利用回数（匿名イベント）カウント
  //    ※ 入力された塩基配列やファイル名には一切アクセスしない設計
  // =========================================================================

  // count.js の非同期読み込み完了前に発生した操作イベントを取りこぼさないための軽量キュー（最大10件）
  const pendingAnalyticsEvents = [];
  // 1回の配列入力中に同じタブが文字入力のたびに重複カウントされるのを防ぐ記録セット
  const countedTabsForCurrentInput = new Set();

  function flushPendingAnalyticsEvents() {
    if (!window.goatcounter || typeof window.goatcounter.count !== 'function') return;
    while (pendingAnalyticsEvents.length > 0) {
      const ev = pendingAnalyticsEvents.shift();
      try {
        window.goatcounter.count({
          path: ev.path,
          title: ev.title,
          event: true
        });
      } catch (_) {
        // ブロッカー等で通信できない場合もアプリの動作には一切影響させない
      }
    }
  }

  function initGoatCounterIfConfigured() {
    const code = GOATCOUNTER_SITE_CODE.trim();
    // サイトコードが空欄、またはローカルファイル（file://）実行時は一切スクリプトを読み込まない
    if (!code) return;
    if (window.location.protocol !== 'https:' && window.location.protocol !== 'http:') return;
    // サブドメインとして正当な英数字・ハイフンのみ許可（不正URL注入を完全防止）
    if (!/^[a-z0-9][a-z0-9-]{0,62}$/i.test(code)) return;

    const script = document.createElement('script');
    script.async = true;
    script.dataset.goatcounter = `https://${code.toLowerCase()}.goatcounter.com/count`;
    script.src = 'https://gc.zgo.at/count.js';
    script.addEventListener('load', flushPendingAnalyticsEvents);
    document.head.appendChild(script);
  }

  /**
   * 機能の利用回数（タブ表示・コピー・ファイル保存・ファイル読込）のみを匿名カウントします。
   * 塩基配列やファイル名は引数にも送信内容にも一切含めません。
   */
  function trackAnonymousUsageEvent(eventKey, eventTitle) {
    if (window.goatcounter && typeof window.goatcounter.count === 'function') {
      try {
        window.goatcounter.count({
          path: eventKey,
          title: eventTitle,
          event: true
        });
      } catch (_) {
        // ブロッカー等で通信できない場合もアプリの動作には一切影響させない
      }
      return;
    }
    // Web公開環境かつ count.js ロード中の場合のみキューに保持（ローカル file:// では保持しない）
    if (
      GOATCOUNTER_SITE_CODE.trim() !== '' &&
      (window.location.protocol === 'https:' || window.location.protocol === 'http:') &&
      pendingAnalyticsEvents.length < 10
    ) {
      pendingAnalyticsEvents.push({ path: eventKey, title: eventTitle });
    }
  }

  /**
   * 有効な塩基配列が変換・表示されている状態で、使用されたタブ（4種類）を1入力につき1回ずつ公平に記録します。
   * これにより、初期タブ（逆相補鎖）も切り替え後のタブも同じ基準で人気度を比較できます。
   */
  function trackActiveTabUsageOncePerInput(mode) {
    if (countedTabsForCurrentInput.has(mode)) return;
    countedTabsForCurrentInput.add(mode);
    const info = MODE_STYLE[mode];
    if (!info) return;
    trackAnonymousUsageEvent(`tab-${info.analyticsSlug}`, `タブ利用: ${info.analyticsLabel}`);
  }

  // =========================================================================
  // 2. 表示言語の初期判定（デフォルトは英語 'en'、前回選択があれば復元）
  // =========================================================================

  function loadSavedLanguage() {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ja' || saved === 'en') {
        return saved;
      }
    } catch (_) {
      // プライベートブラウジングや厳格設定時はデフォルト英語を使用
    }
    return 'en';
  }

  function saveLanguagePreference(lang) {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch (_) {
      // 保存不可環境でもエラーを出さずそのまま動作
    }
  }

  // アプリの状態ステート
  const state = {
    lang: loadSavedLanguage(),  // 'en' (default) | 'ja'
    mode: 'reverse_complement', // 'reverse_complement' | 'reverse' | 'complement' | 'tu_swap'
    allowIupac: false,          // false: ATGCUのみ | true: IUPAC縮重塩基対応
    outputFormat: 'fasta',      // 'fasta' | 'plain'
    lineWidth: 60,              // FASTA折り返し文字数（0は改行なし1行）
    targetNucleicAcid: 'DNA',   // 'DNA' | 'RNA'
    caseMode: 'preserve',       // 'preserve' | 'upper' | 'lower'
    appendHeaderSuffix: true,   // FASTAヘッダーに変換名を追記するか
    fileStatusState: { type: 'default', name: '', bytes: 0 },
    isCopiedActive: false
  };

  // DOM要素の参照取得
  const el = {
    appTitleText: document.getElementById('appTitleText'),
    securityBadgeText: document.getElementById('securityBadgeText'),
    langEnBtn: document.getElementById('langEnBtn'),
    langJaBtn: document.getElementById('langJaBtn'),

    inputHeading: document.getElementById('inputHeading'),
    inputDescText: document.getElementById('inputDescText'),
    loadSingleSampleBtn: document.getElementById('loadSingleSampleBtn'),
    loadMultiSampleBtn: document.getElementById('loadMultiSampleBtn'),
    clearInputBtn: document.getElementById('clearInputBtn'),
    chooseFileLabel: document.getElementById('chooseFileLabel'),
    fileInput: document.getElementById('fileInput'),
    dropZone: document.getElementById('dropZone'),
    loadedFileName: document.getElementById('loadedFileName'),
    sequenceInput: document.getElementById('sequenceInput'),
    allowedCharsLabel: document.getElementById('allowedCharsLabel'),
    iupacOffBtn: document.getElementById('iupacOffBtn'),
    iupacOnBtn: document.getElementById('iupacOnBtn'),
    inputStats: document.getElementById('inputStats'),

    errorBanner: document.getElementById('errorBanner'),
    errorBannerTitle: document.getElementById('errorBannerTitle'),
    errorMessage: document.getElementById('errorMessage'),

    tabRevCompMain: document.getElementById('tabRevCompMain'),
    tabRevCompSub: document.getElementById('tabRevCompSub'),
    tabRevCompPill: document.getElementById('tabRevCompPill'),
    tabRevMain: document.getElementById('tabRevMain'),
    tabRevSub: document.getElementById('tabRevSub'),
    tabRevPill: document.getElementById('tabRevPill'),
    tabCompMain: document.getElementById('tabCompMain'),
    tabCompSub: document.getElementById('tabCompSub'),
    tabCompPill: document.getElementById('tabCompPill'),
    tabSwapMain: document.getElementById('tabSwapMain'),
    tabSwapSub: document.getElementById('tabSwapSub'),
    tabSwapPill: document.getElementById('tabSwapPill'),
    scrollToInputBtn: document.getElementById('scrollToInputBtn'),

    outputModeBanner: document.getElementById('outputModeBanner'),
    activeOutputTitle: document.getElementById('activeOutputTitle'),
    activeDirectionBadge: document.getElementById('activeDirectionBadge'),
    activeModeDescription: document.getElementById('activeModeDescription'),
    copyOutputBtn: document.getElementById('copyOutputBtn'),
    downloadOutputBtn: document.getElementById('downloadOutputBtn'),

    formatLabel: document.getElementById('formatLabel'),
    formatFastaBtn: document.getElementById('formatFastaBtn'),
    formatPlainBtn: document.getElementById('formatPlainBtn'),
    wrapControlBox: document.getElementById('wrapControlBox'),
    wrapLabel: document.getElementById('wrapLabel'),
    lineWidthInput: document.getElementById('lineWidthInput'),
    wrapUnitText: document.getElementById('wrapUnitText'),
    wrapNoBreakBtn: document.getElementById('wrapNoBreakBtn'),
    nucleicTypeControlBox: document.getElementById('nucleicTypeControlBox'),
    naLabel: document.getElementById('naLabel'),
    naDnaBtn: document.getElementById('naDnaBtn'),
    naRnaBtn: document.getElementById('naRnaBtn'),
    tuSwapNotice: document.getElementById('tuSwapNotice'),
    caseLabel: document.getElementById('caseLabel'),
    casePreserveBtn: document.getElementById('casePreserveBtn'),
    caseUpperBtn: document.getElementById('caseUpperBtn'),
    caseLowerBtn: document.getElementById('caseLowerBtn'),
    headerSuffixControlBox: document.getElementById('headerSuffixControlBox'),
    headerSuffixLabel: document.getElementById('headerSuffixLabel'),
    suffixOnBtn: document.getElementById('suffixOnBtn'),
    suffixOffBtn: document.getElementById('suffixOffBtn'),

    outputMetaInfo: document.getElementById('outputMetaInfo'),
    copyFeedbackText: document.getElementById('copyFeedbackText'),
    sequenceOutput: document.getElementById('sequenceOutput'),

    verifyTitle: document.getElementById('verifyTitle'),
    verifyDesc: document.getElementById('verifyDesc'),
    runSelfTestBtn: document.getElementById('runSelfTestBtn'),
    selfTestResultBox: document.getElementById('selfTestResultBox'),

    guideHeading: document.getElementById('guideHeading'),
    guideIntro: document.getElementById('guideIntro'),
    guideCard1Title: document.getElementById('guideCard1Title'),
    guideCard1Body: document.getElementById('guideCard1Body'),
    guideCard2Title: document.getElementById('guideCard2Title'),
    guideCard2Body: document.getElementById('guideCard2Body'),
    guideCard3Title: document.getElementById('guideCard3Title'),
    guideCard3Body: document.getElementById('guideCard3Body'),
    guideCard4Title: document.getElementById('guideCard4Title'),
    guideCard4Body: document.getElementById('guideCard4Body'),

    footerPrivacyTitle: document.getElementById('footerPrivacyTitle'),
    footerPrivacyBody: document.getElementById('footerPrivacyBody'),
    footerAnalyticsTitle: document.getElementById('footerAnalyticsTitle'),
    footerAnalyticsBody: document.getElementById('footerAnalyticsBody'),
    footerDisclaimerTitle: document.getElementById('footerDisclaimerTitle'),
    footerDisclaimerBody: document.getElementById('footerDisclaimerBody'),

    modeTabs: document.querySelectorAll('.mode-tab'),
    langBtns: document.querySelectorAll('[data-lang]'),
    iupacBtns: document.querySelectorAll('[data-iupac]'),
    formatBtns: document.querySelectorAll('[data-format]'),
    widthPresetBtns: document.querySelectorAll('[data-width-preset]'),
    naBtns: document.querySelectorAll('[data-na]'),
    caseBtns: document.querySelectorAll('[data-case]'),
    suffixBtns: document.querySelectorAll('[data-suffix]')
  };

  let copyFeedbackTimer = null;

  function t() {
    return I18N[state.lang] || I18N.en;
  }

  // =========================================================================
  // 3. 言語テキストおよび出力タブUIの同期
  // =========================================================================

  function renderFileStatusText() {
    const dict = t();
    const st = state.fileStatusState;
    if (st.type === 'file') {
      el.loadedFileName.textContent = dict.formatFileLoaded(st.name, st.bytes);
    } else if (st.type === 'sample_single') {
      el.loadedFileName.textContent = dict.formatSingleSampleLoaded();
    } else if (st.type === 'sample_multi') {
      el.loadedFileName.textContent = dict.formatMultiSampleLoaded();
    } else {
      el.loadedFileName.textContent = dict.dropDefaultText;
    }
  }

  function applyLanguageTexts() {
    const dict = t();
    document.documentElement.lang = state.lang;
    document.title = dict.pageTitle;

    el.langEnBtn.classList.toggle('active', state.lang === 'en');
    el.langJaBtn.classList.toggle('active', state.lang === 'ja');

    el.appTitleText.textContent = dict.appTitle;
    el.securityBadgeText.textContent = dict.securityBadge;
    el.securityBadgeText.title = dict.securityBadgeTitle;

    el.inputHeading.textContent = dict.inputHeading;
    el.inputDescText.textContent = dict.inputDesc;
    el.loadSingleSampleBtn.textContent = dict.sampleSingleBtn;
    el.loadMultiSampleBtn.textContent = dict.sampleMultiBtn;
    el.clearInputBtn.textContent = dict.clearBtn;
    el.chooseFileLabel.textContent = dict.chooseFileBtn;
    renderFileStatusText();
    el.sequenceInput.placeholder = dict.inputPlaceholder;
    el.allowedCharsLabel.textContent = dict.allowedCharsLabel;
    el.iupacOffBtn.textContent = dict.iupacOffBtn;
    el.iupacOnBtn.textContent = dict.iupacOnBtn;

    el.errorBannerTitle.textContent = dict.errorBannerTitle;

    el.tabRevCompMain.textContent = dict.tabRevCompMain;
    el.tabRevCompSub.textContent = dict.tabRevCompSub;
    el.tabRevCompPill.textContent = dict.tabRevCompPill;
    el.tabRevMain.textContent = dict.tabRevMain;
    el.tabRevSub.textContent = dict.tabRevSub;
    el.tabRevPill.textContent = dict.tabRevPill;
    el.tabCompMain.textContent = dict.tabCompMain;
    el.tabCompSub.textContent = dict.tabCompSub;
    el.tabCompPill.textContent = dict.tabCompPill;
    el.tabSwapMain.textContent = dict.tabSwapMain;
    el.tabSwapSub.textContent = dict.tabSwapSub;
    el.tabSwapPill.textContent = dict.tabSwapPill;
    el.scrollToInputBtn.textContent = dict.scrollToInputBtn;

    el.copyOutputBtn.textContent = state.isCopiedActive ? dict.copiedBtn : dict.copyBtn;
    if (state.isCopiedActive) {
      el.copyFeedbackText.textContent = dict.copySuccessMsg;
    }
    el.downloadOutputBtn.textContent = dict.downloadBtn;

    el.formatLabel.textContent = dict.formatLabel;
    el.formatFastaBtn.textContent = dict.formatFastaBtn;
    el.formatPlainBtn.textContent = dict.formatPlainBtn;
    el.wrapLabel.textContent = dict.wrapLabel;
    el.lineWidthInput.title = dict.wrapInputTitle;
    el.wrapUnitText.textContent = dict.wrapUnit;
    el.wrapNoBreakBtn.textContent = dict.wrapNoBreakBtn;
    el.naLabel.textContent = dict.naLabel;
    el.naDnaBtn.textContent = dict.naDnaBtn;
    el.naRnaBtn.textContent = dict.naRnaBtn;
    el.tuSwapNotice.textContent = dict.tuSwapNotice;
    el.caseLabel.textContent = dict.caseLabel;
    el.casePreserveBtn.textContent = dict.casePreserveBtn;
    el.caseUpperBtn.textContent = dict.caseUpperBtn;
    el.caseLowerBtn.textContent = dict.caseLowerBtn;
    el.headerSuffixLabel.textContent = dict.headerSuffixLabel;
    el.suffixOnBtn.textContent = dict.suffixOnBtn;
    el.suffixOffBtn.textContent = dict.suffixOffBtn;

    el.sequenceOutput.placeholder = dict.outputPlaceholder;

    el.verifyTitle.textContent = dict.verifyTitle;
    el.verifyDesc.textContent = dict.verifyDesc;
    el.runSelfTestBtn.textContent = dict.runTestBtn;

    el.guideHeading.textContent = dict.guideHeading;
    el.guideIntro.textContent = dict.guideIntro;
    el.guideCard1Title.textContent = dict.guideCard1Title;
    el.guideCard1Body.textContent = dict.guideCard1Body;
    el.guideCard2Title.textContent = dict.guideCard2Title;
    el.guideCard2Body.textContent = dict.guideCard2Body;
    el.guideCard3Title.textContent = dict.guideCard3Title;
    el.guideCard3Body.textContent = dict.guideCard3Body;
    el.guideCard4Title.textContent = dict.guideCard4Title;
    el.guideCard4Body.textContent = dict.guideCard4Body;

    el.footerPrivacyTitle.textContent = dict.footerPrivacyTitle;
    el.footerPrivacyBody.textContent = dict.footerPrivacyBody;
    el.footerAnalyticsTitle.textContent = dict.footerAnalyticsTitle;
    el.footerAnalyticsBody.textContent = dict.footerAnalyticsBody;
    el.footerDisclaimerTitle.textContent = dict.footerDisclaimerTitle;
    el.footerDisclaimerBody.textContent = dict.footerDisclaimerBody;
  }

  function syncModeUI() {
    const dict = t();
    const modeInfo = dict.modes[state.mode];
    const styleInfo = MODE_STYLE[state.mode];

    el.activeOutputTitle.textContent = modeInfo.title;
    el.activeDirectionBadge.textContent = modeInfo.badge;
    el.activeDirectionBadge.className = `direction-badge ${styleInfo.badgeClass}`;
    el.outputModeBanner.className = `output-mode-banner ${styleInfo.bannerClass}`.trim();
    el.activeModeDescription.textContent = modeInfo.description;

    el.modeTabs.forEach((tab) => {
      const isSelected = tab.dataset.mode === state.mode;
      tab.classList.toggle('active', isSelected);
      tab.setAttribute('aria-selected', String(isSelected));
    });

    const isTuSwap = state.mode === 'tu_swap';
    el.naDnaBtn.disabled = isTuSwap;
    el.naRnaBtn.disabled = isTuSwap;
    el.nucleicTypeControlBox.classList.toggle('disabled-box', isTuSwap);
    el.tuSwapNotice.classList.toggle('hidden', !isTuSwap);

    const isPlain = state.outputFormat === 'plain';
    el.lineWidthInput.disabled = isPlain;
    el.widthPresetBtns.forEach((btn) => { btn.disabled = isPlain; });
    el.suffixBtns.forEach((btn) => { btn.disabled = isPlain; });
    el.wrapControlBox.classList.toggle('disabled-box', isPlain);
    el.headerSuffixControlBox.classList.toggle('disabled-box', isPlain);
  }

  // =========================================================================
  // 4. メイン変換実行と画面反映（XSS防止のためすべて textContent / value を使用）
  // =========================================================================

  function showErrorAndClearOutput(message) {
    const dict = t();
    el.errorMessage.textContent = message;
    el.errorBanner.classList.remove('hidden');
    el.sequenceOutput.value = '';
    el.inputStats.textContent = dict.statsError;
    el.outputMetaInfo.textContent = dict.outputErrorMeta;
    el.copyOutputBtn.disabled = true;
    el.downloadOutputBtn.disabled = true;
  }

  function updateConversion() {
    const dict = t();
    syncModeUI();
    const rawText = el.sequenceInput.value;

    if (rawText.trim() === '') {
      countedTabsForCurrentInput.clear();
      el.errorBanner.classList.add('hidden');
      el.sequenceOutput.value = '';
      el.inputStats.textContent = dict.statsIdle;
      el.outputMetaInfo.textContent = dict.outputIdleMeta;
      el.copyOutputBtn.disabled = true;
      el.downloadOutputBtn.disabled = true;
      return;
    }

    const parsed = Converter.parseAndValidateInput(rawText, state.allowIupac, state.lang);
    if (!parsed.ok) {
      showErrorAndClearOutput(parsed.error);
      return;
    }

    el.errorBanner.classList.add('hidden');

    // 有効な配列に対して現在表示されている出力タブの利用を記録（同一入力中は1タブ1回）
    trackActiveTabUsageOncePerInput(state.mode);

    const totalBases = parsed.records.reduce((sum, r) => sum + r.sequence.length, 0);
    const hasBothTandU = parsed.records.some(
      (r) => /[Tt]/.test(r.sequence) && /[Uu]/.test(r.sequence)
    );
    el.inputStats.textContent = dict.formatInputStats(parsed.records.length, totalBases, hasBothTandU);

    const converted = Converter.convertRecords(parsed.records, {
      mode: state.mode,
      targetNucleicAcid: state.targetNucleicAcid,
      caseMode: state.caseMode,
      outputFormat: state.outputFormat,
      lineWidth: state.lineWidth,
      appendHeaderSuffix: state.appendHeaderSuffix
    });

    el.sequenceOutput.value = converted.combinedText;
    el.copyOutputBtn.disabled = false;
    el.downloadOutputBtn.disabled = false;

    el.outputMetaInfo.textContent = dict.formatOutputMeta(
      converted.items.length,
      totalBases,
      state.outputFormat,
      state.lineWidth
    );
  }

  // =========================================================================
  // 5. ワンクリックコピー ＆ ファイル保存（利用回数の匿名カウント付き）
  // =========================================================================

  async function copyOutputToClipboard() {
    const text = el.sequenceOutput.value;
    if (!text) return;
    const dict = t();

    let succeeded = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        succeeded = true;
      } catch (_) {
        succeeded = false;
      }
    }

    if (!succeeded) {
      el.sequenceOutput.focus();
      el.sequenceOutput.select();
      try {
        succeeded = document.execCommand('copy');
      } catch (_) {
        succeeded = false;
      }
      if (succeeded) {
        window.getSelection()?.removeAllRanges();
      }
    }

    if (succeeded) {
      const modeMeta = MODE_STYLE[state.mode];
      trackAnonymousUsageEvent(
        `copy-${modeMeta.analyticsSlug}`,
        `コピー実行: ${modeMeta.analyticsLabel}`
      );
      state.isCopiedActive = true;
      el.copyOutputBtn.textContent = dict.copiedBtn;
      el.copyOutputBtn.classList.add('copied');
      el.copyFeedbackText.textContent = dict.copySuccessMsg;
      if (copyFeedbackTimer) clearTimeout(copyFeedbackTimer);
      copyFeedbackTimer = setTimeout(() => {
        state.isCopiedActive = false;
        el.copyOutputBtn.textContent = t().copyBtn;
        el.copyOutputBtn.classList.remove('copied');
        el.copyFeedbackText.textContent = '';
      }, 2200);
    } else {
      el.copyFeedbackText.textContent = dict.copyManualFallbackMsg;
    }
  }

  function downloadOutputAsFile() {
    const text = el.sequenceOutput.value;
    if (!text) return;

    const modeMeta = MODE_STYLE[state.mode];
    trackAnonymousUsageEvent(
      `download-${modeMeta.analyticsSlug}`,
      `ファイル保存: ${modeMeta.analyticsLabel}`
    );

    const ext = state.outputFormat === 'fasta' ? 'fasta' : 'txt';
    const fileName = `converted_${state.mode}.${ext}`;
    const blob = new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // =========================================================================
  // 6. ファイル読み込み（サイズ制限・バイナリ誤読込防止チェック付き）
  // =========================================================================

  function resetInputOnFileError(errorMsg) {
    countedTabsForCurrentInput.clear();
    el.sequenceInput.value = '';
    state.fileStatusState = { type: 'default', name: '', bytes: 0 };
    renderFileStatusText();
    showErrorAndClearOutput(errorMsg);
  }

  function handleSelectedFile(file) {
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      resetInputOnFileError(
        t().formatFileSizeError((file.size / (1024 * 1024)).toFixed(1))
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = function (event) {
      const content = event.target?.result;
      if (typeof content !== 'string') return;

      if (content.includes('\u0000')) {
        resetInputOnFileError(t().formatBinaryFileError(file.name));
        return;
      }

      countedTabsForCurrentInput.clear();
      trackAnonymousUsageEvent('file-upload', 'ファイル一括読込 (File Upload)');
      el.sequenceInput.value = content;
      state.fileStatusState = { type: 'file', name: file.name, bytes: file.size };
      renderFileStatusText();
      updateConversion();
    };

    reader.onerror = function () {
      resetInputOnFileError(t().formatFileReadError(file.name));
    };

    reader.readAsText(file, 'UTF-8');
  }

  // =========================================================================
  // 7. イベントリスナー登録
  // =========================================================================

  function setActiveSegment(buttons, activeButton) {
    buttons.forEach((b) => b.classList.toggle('active', b === activeButton));
  }

  // 言語切り替えボタン（English ⇔ 日本語）
  el.langBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.dataset.lang === 'ja' ? 'ja' : 'en';
      if (state.lang === nextLang) return;
      state.lang = nextLang;
      saveLanguagePreference(nextLang);
      applyLanguageTexts();
      updateConversion();
      // 自己診断テスト結果が開いている場合は見出し言語も同期更新
      if (!el.selfTestResultBox.classList.contains('hidden')) {
        runSelfDiagnosticTests();
      }
    });
  });

  // 出力種類タブ切り替え
  el.modeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.mode = tab.dataset.mode;
      updateConversion();
    });
  });

  // テキスト入力時のリアルタイム変換
  el.sequenceInput.addEventListener('input', updateConversion);

  // 許可文字モード切り替え
  el.iupacBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.allowIupac = btn.dataset.iupac === 'true';
      setActiveSegment(el.iupacBtns, btn);
      updateConversion();
    });
  });

  // 出力形式切り替え
  el.formatBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.outputFormat = btn.dataset.format;
      setActiveSegment(el.formatBtns, btn);
      updateConversion();
    });
  });

  // FASTA折り返し文字数の直接数値変更
  el.lineWidthInput.addEventListener('input', () => {
    const trimmed = el.lineWidthInput.value.trim();
    if (trimmed === '') return;
    const rawVal = Number(trimmed);
    const safeVal = Number.isFinite(rawVal) && rawVal >= 0 ? Math.min(Math.floor(rawVal), 10000) : 60;
    state.lineWidth = safeVal;
    el.widthPresetBtns.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.widthPreset) === safeVal);
    });
    updateConversion();
  });

  el.lineWidthInput.addEventListener('blur', () => {
    el.lineWidthInput.value = String(state.lineWidth);
  });

  // FASTA折り返し文字数のプリセットボタン
  el.widthPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const width = Number(btn.dataset.widthPreset);
      state.lineWidth = width;
      el.lineWidthInput.value = String(width);
      setActiveSegment(el.widthPresetBtns, btn);
      updateConversion();
    });
  });

  // DNA出力 / RNA出力の切り替え
  el.naBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.targetNucleicAcid = btn.dataset.na;
      setActiveSegment(el.naBtns, btn);
      updateConversion();
    });
  });

  // 大文字・小文字の切り替え
  el.caseBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.caseMode = btn.dataset.case;
      setActiveSegment(el.caseBtns, btn);
      updateConversion();
    });
  });

  // FASTAヘッダー追記の切り替え
  el.suffixBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.appendHeaderSuffix = btn.dataset.suffix === 'true';
      setActiveSegment(el.suffixBtns, btn);
      updateConversion();
    });
  });

  // コピー・ダウンロード
  el.copyOutputBtn.addEventListener('click', copyOutputToClipboard);
  el.downloadOutputBtn.addEventListener('click', downloadOutputAsFile);

  // ファイル選択・ドラッグ＆ドロップ
  el.fileInput.addEventListener('change', () => {
    if (el.fileInput.files && el.fileInput.files[0]) {
      handleSelectedFile(el.fileInput.files[0]);
      el.fileInput.value = '';
    }
  });

  el.dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.dropZone.classList.add('drag-over');
  });

  el.dropZone.addEventListener('dragleave', () => {
    el.dropZone.classList.remove('drag-over');
  });

  el.dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    el.dropZone.classList.remove('drag-over');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleSelectedFile(e.dataTransfer.files[0]);
    }
  });

  // サンプル配列読み込み・クリア・スクロール補助
  el.loadSingleSampleBtn.addEventListener('click', () => {
    countedTabsForCurrentInput.clear();
    el.sequenceInput.value =
      '>Sample_Primer_Target\n' +
      'atgcGTACGTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAG\n' +
      'CTAGCTAGCTAGCTAGcgta';
    state.fileStatusState = { type: 'sample_single', name: '', bytes: 0 };
    renderFileStatusText();
    updateConversion();
  });

  el.loadMultiSampleBtn.addEventListener('click', () => {
    countedTabsForCurrentInput.clear();
    el.sequenceInput.value =
      '>Gene_Alpha_DNA\n' +
      'ATGCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATC\n' +
      'GATCGATCGTAA\n\n' +
      '>Transcript_Beta_RNA\n' +
      'augcccuuagcuagcuagcuagcuagcuagcuagcuagcuagcuagcuagcuagcuagcu\n' +
      'agcuagcuagUGA';
    state.fileStatusState = { type: 'sample_multi', name: '', bytes: 0 };
    renderFileStatusText();
    updateConversion();
  });

  el.clearInputBtn.addEventListener('click', () => {
    el.sequenceInput.value = '';
    state.fileStatusState = { type: 'default', name: '', bytes: 0 };
    renderFileStatusText();
    updateConversion();
    el.sequenceInput.focus();
  });

  el.scrollToInputBtn.addEventListener('click', () => {
    document.getElementById('inputSection')?.scrollIntoView({ behavior: 'smooth' });
  });

  // 自己診断テストの実行
  function runSelfDiagnosticTests() {
    if (!window.ConverterTestSuite) return;
    const summary = window.ConverterTestSuite.runAllConverterTests();
    const lines = [
      t().formatTestSummaryHeader(summary.total, summary.passedCount, summary.failedCount),
      '------------------------------------------------------------'
    ];
    summary.results.forEach((r, idx) => {
      const statusText = r.passed ? '[PASS]' : `[FAIL] expected=${r.expected} / actual=${r.actual}`;
      lines.push(`${String(idx + 1).padStart(2, '0')}. ${statusText} ${r.name}`);
    });
    el.selfTestResultBox.textContent = lines.join('\n');
    el.selfTestResultBox.classList.remove('hidden');
    el.selfTestResultBox.classList.toggle('test-pass', summary.allPassed);
  }

  el.runSelfTestBtn.addEventListener('click', runSelfDiagnosticTests);

  // 初期化実行
  initGoatCounterIfConfigured();
  applyLanguageTexts();
  updateConversion();
})();
