/**
 * i18n.js
 * 英語（デフォルト）および日本語の画面表示テキスト辞書
 * ※ 塩基変換ロジック（converter.js）と分離し、コードの見通しを維持しています。
 */

(function (globalScope) {
  'use strict';

  const TRANSLATIONS = {
    en: {
      pageTitle: 'DNA / RNA Sequence Converter | シーケンスコンバーター・塩基配列変換 (Reverse Complement & FASTA)',
      appTitle: 'DNA / RNA Sequence Converter',
      securityBadge: 'Client-Side Processing (Sequences Never Sent)',
      securityBadgeTitle: 'Your sequences and files are processed strictly inside your browser memory and are never transmitted to any server.',

      // 入力セクション
      inputHeading: '1. Input Nucleotide Sequence (Single, Multi-FASTA, or File Upload)',
      inputDesc: 'Paste your DNA/RNA sequence(s) directly, or select / drag & drop a FASTA or plain text file (.fasta, .fa, .txt).',
      sampleSingleBtn: 'Sample (Single)',
      sampleMultiBtn: 'Sample (Multi-FASTA)',
      clearBtn: 'Clear',
      chooseFileBtn: 'Choose File',
      dropDefaultText: 'or drag & drop a FASTA / text file here (max 20 MB)',
      inputPlaceholder:
        'Example 1 (Raw sequence):\n' +
        'atgcGCTAGCTAGCTAGC\n\n' +
        'Example 2 (Single or Multi-FASTA):\n' +
        '>Sample_1\n' +
        'ATGCGATCGATCG\n' +
        '>Sample_2\n' +
        'AUGCCCUUAA',
      allowedCharsLabel: 'Allowed Characters:',
      iupacOffBtn: 'Standard 5 Bases (A, T, G, C, U)',
      iupacOnBtn: 'IUPAC Ambiguity Codes (N, R, Y, etc.)',
      statsIdle: 'Paste or load a sequence to validate and convert automatically',
      statsError: 'Input error detected (see alert box above)',

      // エラーバナー
      errorBannerTitle: 'Input Validation Error (Output halted to prevent misconversion)',

      // 4つの出力切り替えタブ（入力の下・出力の上、スクロール時上部固定）
      tabRevCompMain: 'Reverse Complement',
      tabRevCompSub: 'Standard antiparallel',
      tabRevCompPill: "5' → 3'",

      tabRevMain: 'Reverse',
      tabRevSub: 'Order reversed only',
      tabRevPill: 'Reversed',

      tabCompMain: 'Complement',
      tabCompSub: 'Paired bases in place',
      tabCompPill: "3' → 5' Caution",

      tabSwapMain: 'T ⇔ U Swap',
      tabSwapSub: 'Direct T ↔ U conversion',
      tabSwapPill: "5' → 3' (T↔U)",

      scrollToInputBtn: '↑ Input',

      // 出力モード詳細説明
      modes: {
        reverse_complement: {
          title: 'Reverse Complement',
          badge: "5' → 3' Standard",
          description: "Reverses the sequence and converts each base to its complementary partner. Standard 5' → 3' representation for PCR primers and sequence analysis."
        },
        reverse: {
          title: 'Reverse',
          badge: 'Order Reversed (No Complement)',
          description: 'Reverses the character order from end to start without pairing complementary bases.'
        },
        complement: {
          title: 'Complement',
          badge: "3' → 5' Direction Caution",
          description: "Converts each base to its complementary partner without reversing the order (3' → 5' orientation relative to a 5' → 3' input). Select \"Reverse Complement\" if you need a 5' → 3' sequence."
        },
        tu_swap: {
          title: 'T ⇔ U Swap',
          badge: "5' → 3' (Direct T↔U)",
          description: 'Directly replaces Thymine (T) with Uracil (U) and Uracil (U) with Thymine (T) while keeping sequence direction and all other bases unchanged.'
        }
      },

      // 出力操作ボタン＆設定ラベル
      copyBtn: 'Copy to Clipboard',
      copiedBtn: '✓ Copied!',
      copySuccessMsg: 'Copied to clipboard',
      copyManualFallbackMsg: 'Auto-copy unavailable; press Ctrl+C / Cmd+C to copy the selected output.',
      downloadBtn: 'Download File',

      formatLabel: 'Output Format',
      formatFastaBtn: 'FASTA Format',
      formatPlainBtn: 'Plain String (No Line Breaks)',

      wrapLabel: 'FASTA Line Wrap',
      wrapUnit: 'bp/line',
      wrapNoBreakBtn: 'Single Line',
      wrapInputTitle: 'Enter 0 for a single uninterrupted line below the FASTA header',

      naLabel: 'Output Nucleic Acid',
      naDnaBtn: 'Output as DNA (T)',
      naRnaBtn: 'Output as RNA (U)',
      tuSwapNotice: '* In "T ⇔ U Swap" tab, T→U and U→T are swapped directly.',

      caseLabel: 'Letter Case',
      casePreserveBtn: 'Original Case',
      caseUpperBtn: 'UPPERCASE',
      caseLowerBtn: 'lowercase',

      headerSuffixLabel: 'FASTA Header Style',
      suffixOnBtn: 'Append Mode Suffix',
      suffixOffBtn: 'Keep Original Header',

      outputIdleMeta: 'Converted sequence will appear here',
      outputErrorMeta: 'Resolve the input error above to view output',
      outputPlaceholder: 'Enter a nucleotide sequence above to display the converted result for the selected tab.',

      // 検証セクション
      verifyTitle: 'Core Logic Verification & Self-Test',
      verifyDesc: 'All sequence conversion functions are concisely written in converter.js for easy code inspection. Run the built-in unit test suite anytime below.',
      runTestBtn: 'Run Self-Test',

      // 下部：機能・用語リファレンス（SEO・研究者向けガイド）
      guideHeading: 'Quick Reference: DNA / RNA Sequence Converter (塩基配列変換・シーケンスコンバーター)',
      guideIntro: 'A browser-based nucleotide sequence converter for molecular biology, genetics, and bioinformatics research. Supports single sequences, multi-FASTA batch files, IUPAC ambiguity codes, and case preservation.',
      guideCard1Title: "Reverse Complement (逆相補鎖 / 5' → 3')",
      guideCard1Body: "Reverses the sequence order and pairs complementary bases (A↔T/U, G↔C). Standard 5' → 3' output for PCR primer design, cDNA synthesis, and sequence alignment (e.g., 5'-ATGC-3' → 5'-GCAT-3').",
      guideCard2Title: 'Reverse (逆向き配列)',
      guideCard2Body: 'Inverts the sequence from end to start without complementary base pairing (e.g., ATGC → CGTA), optionally normalizing between DNA (T) and RNA (U) notation.',
      guideCard3Title: "Complement (相補鎖 / 3' → 5')",
      guideCard3Body: "Replaces each nucleotide with its Watson-Crick partner in place without reversing order, representing the antiparallel 3' → 5' strand (e.g., 5'-ATGC-3' → 3'-TACG-5').",
      guideCard4Title: 'T ⇔ U Swap & FASTA Formatter (T・U変換 / FASTA整形)',
      guideCard4Body: 'Directly converts Thymine (T) ↔ Uracil (U) for DNA/RNA transcription notation, and switches instantly between wrapped FASTA format (default 60 bp/line) and plain uninterrupted strings.',

      // フッター表記（データ保護・外部送信公表・研究免責）
      footerPrivacyTitle: 'Sequence Privacy & Data Protection:',
      footerPrivacyBody: 'All input sequences and uploaded files are processed strictly in your browser memory and are never transmitted to or stored on any external server. Only your display language preference (EN/JA) is saved locally in your browser.',
      footerAnalyticsTitle: 'Anonymous Usage Statistics (Cookie-Free):',
      footerAnalyticsBody: 'When published online, this site may use GoatCounter (provider: GoatCounter / Martin Tournoij), a cookie-free, privacy-friendly analytics service, solely to count page views and feature usage clicks (such as copy/download actions). Transmitted items are limited to page URL, referrer, browser/screen type, country-level region, and anonymous button event names—nucleotide sequences and file names are never accessed or transmitted.',
      footerDisclaimerTitle: 'Research Use Disclaimer:',
      footerDisclaimerBody: "While the conversion logic is rigorously unit-tested, please verify final sequences and strand orientation (5' → 3' vs. 3' → 5') before ordering primers or conducting experiments.",

      // 動的ステータスメッセージ生成関数
      formatInputStats: (count, bases, hasMixedTU) => {
        const seqWord = count === 1 ? 'sequence' : 'sequences';
        const mixed = hasMixedTU ? ' (Note: input contains both T and U in the same sequence)' : '';
        return `Detected: ${count} ${seqWord} | Total length: ${bases.toLocaleString()} nt${mixed}`;
      },
      formatOutputMeta: (count, bases, outputFormat, lineWidth) => {
        let fmt = '';
        if (outputFormat === 'fasta') {
          fmt = lineWidth > 0 ? `FASTA (${lineWidth} chars/line)` : 'FASTA (single line)';
        } else {
          fmt = count > 1 ? 'Plain String (1 sequence per line)' : 'Plain String (no line breaks)';
        }
        return `Showing: ${count} ${count === 1 ? 'sequence' : 'sequences'} (${bases.toLocaleString()} nt) | Format: ${fmt}`;
      },
      formatFileLoaded: (name, bytes) => `Loaded file: ${name} (${bytes.toLocaleString()} bytes)`,
      formatSingleSampleLoaded: () => 'Loaded sample sequence (1 sequence, 80 nt with mixed case)',
      formatMultiSampleLoaded: () => 'Loaded multi-FASTA sample (2 sequences: DNA & RNA)',
      formatFileSizeError: (mb) => `File size exceeds the 20 MB safety limit (selected file: ${mb} MB).`,
      formatBinaryFileError: (name) => `"${name}" does not appear to be a plain text file. Please select a FASTA (.fasta, .fa) or text (.txt) file.`,
      formatFileReadError: (name) => `An error occurred while reading file "${name}".`,
      formatTestSummaryHeader: (total, passed, failed) =>
        `[Self-Test Result] ${passed} / ${total} checks PASSED (Failed: ${failed})`
    },

    ja: {
      pageTitle: 'シーケンスコンバーター・塩基配列変換ツール｜DNA / RNA 逆相補鎖・相補鎖・逆向き・T⇔U・FASTA変換',
      appTitle: '塩基配列（DNA / RNA）変換システム',
      securityBadge: 'ブラウザ内完結・配列データの外部送信なし',
      securityBadgeTitle: '入力された塩基配列やファイルはお使いのブラウザのメモリ内でのみ処理され、外部サーバーへ送信されることはありません。',

      // 入力セクション
      inputHeading: '1. 塩基配列の入力（単一配列・複数FASTA・ファイル一括対応）',
      inputDesc: '直接貼り付けるか、FASTAファイル・テキストファイル（.fasta, .fa, .txt 等）を選択またはドラッグ＆ドロップしてください。',
      sampleSingleBtn: 'サンプル（1本）',
      sampleMultiBtn: 'サンプル（複数FASTA）',
      clearBtn: '入力クリア',
      chooseFileBtn: 'ファイルを選択して読み込む',
      dropDefaultText: 'または、ここにFASTA / メモ帳ファイルをドラッグ＆ドロップ（上限 20MB）',
      inputPlaceholder:
        '例1（塩基配列のみ）:\n' +
        'atgcGCTAGCTAGCTAGC\n\n' +
        '例2（FASTA形式・複数配列まとめ入力も可）:\n' +
        '>Sample_1\n' +
        'ATGCGATCGATCG\n' +
        '>Sample_2\n' +
        'AUGCCCUUAA',
      allowedCharsLabel: '許可する文字:',
      iupacOffBtn: '基本5文字のみ (A, T, G, C, U)',
      iupacOnBtn: 'IUPAC縮重塩基対応 (N, R, Y等)',
      statsIdle: '配列を入力すると自動で変換・検証されます',
      statsError: '入力エラーあり（上の赤枠をご確認ください）',

      // エラーバナー
      errorBannerTitle: '入力エラー（誤変換防止のため出力を停止しています）',

      // 4つの出力切り替えタブ
      tabRevCompMain: '逆相補鎖',
      tabRevCompSub: 'Reverse Complement',
      tabRevCompPill: "5' → 3'",

      tabRevMain: '逆向き',
      tabRevSub: 'Reverse',
      tabRevPill: '並び順反転',

      tabCompMain: '相補鎖',
      tabCompSub: 'Complement',
      tabCompPill: "3' → 5' 向き注意",

      tabSwapMain: 'T ⇔ U 変換',
      tabSwapSub: 'T / U Swap',
      tabSwapPill: "5' → 3' (T↔U)",

      scrollToInputBtn: '↑ 入力欄へ',

      // 出力モード詳細説明
      modes: {
        reverse_complement: {
          title: '逆相補鎖（Reverse Complement）',
          badge: "5' → 3' 標準表記",
          description: '塩基配列を逆向きにし、対合する相補塩基へ変換した出力です。PCRプライマーの発注や標準的な相補鎖の記述に使用します。'
        },
        reverse: {
          title: '逆向き（Reverse）',
          badge: '並び順の反転（相補変換なし）',
          description: '塩基の種類は対合させず、文字列の並び順のみを末尾から先頭へ反転させた出力です。'
        },
        complement: {
          title: '相補鎖（Complement）',
          badge: "3' → 5' 向き注意",
          description: "元の配列（5' → 3'）とそのまま向き合う相補塩基を並べた出力（3' → 5' 方向）です。※5' → 3' 方向の相補鎖が必要な場合は「逆相補鎖」タブを選択してください。"
        },
        tu_swap: {
          title: 'T ⇔ U 変換（T / U Swap）',
          badge: "5' → 3' (T↔U 直接変換)",
          description: '配列の向きや他の塩基は変えず、チミン（T）をウラシル（U）に、ウラシル（U）をチミン（T）へ直接書き換えた出力です。'
        }
      },

      // 出力操作ボタン＆設定ラベル
      copyBtn: 'ワンクリックでコピー',
      copiedBtn: '✓ コピーしました！',
      copySuccessMsg: 'クリップボードへコピーが完了しました',
      copyManualFallbackMsg: '自動コピーできなかったため、選択された出力欄を Ctrl+C（Macは Cmd+C）でコピーしてください。',
      downloadBtn: 'ファイル保存',

      formatLabel: '出力形式',
      formatFastaBtn: 'FASTA形式',
      formatPlainBtn: '改行なし文字列',

      wrapLabel: 'FASTA折り返し文字数',
      wrapUnit: '文字',
      wrapNoBreakBtn: '改行なし(1行)',
      wrapInputTitle: '0を入力するとヘッダーの下は改行なしの1行になります',

      naLabel: '出力する核酸表記',
      naDnaBtn: 'DNAで出力 (T)',
      naRnaBtn: 'RNAで出力 (U)',
      tuSwapNotice: '※「T ⇔ U 変換」タブでは、入力内の T→U、U→T を直接書き換えます。',

      caseLabel: '大文字・小文字',
      casePreserveBtn: '元の大小を維持',
      caseUpperBtn: 'すべて大文字',
      caseLowerBtn: 'すべて小文字',

      headerSuffixLabel: 'FASTAヘッダー表記',
      suffixOnBtn: '変換名を追記する',
      suffixOffBtn: '元のヘッダーのまま',

      outputIdleMeta: '出力結果がここに大きく表示されます',
      outputErrorMeta: 'エラーが解消されると出力が表示されます',
      outputPlaceholder: '上の入力欄に塩基配列を入力すると、選択中のタブの変換結果がここに表示されます。',

      // 検証セクション
      verifyTitle: '変換ロジックの正確性確認・自己診断テスト',
      verifyDesc: '文字列変換のコア処理はすべて converter.js のみに簡潔に記述されています。下のボタンから既知配列による自動検証テストをいつでも実行できます。',
      runTestBtn: '自己診断テストを実行',

      // 下部：機能・用語リファレンス（SEO・研究者向けガイド）
      guideHeading: 'シーケンスコンバーター（塩基配列変換ツール）機能・用語ガイド',
      guideIntro: '分子生物学・遺伝子工学・バイオインフォマティクス研究向けの無料オンライン配列変換Webアプリです。1本のDNA/RNA配列からマルチFASTAファイルの一括変換、IUPAC縮重塩基、大小文字の保持までブラウザ内完結で対応しています。',
      guideCard1Title: "逆相補鎖（Reverse Complement / 5' → 3'）",
      guideCard1Body: "塩基配列を逆向きにし、対合する相補塩基（A↔T/U, G↔C）へ変換します（例: 5'-ATGC-3' → 5'-GCAT-3'）。PCRプライマー設計や標準的な相補鎖表記に使用します。",
      guideCard2Title: '逆向き（Reverse）',
      guideCard2Body: '相補塩基への置換は行わず、塩基配列の並び順のみを末尾から先頭へ反転します（例: ATGC → CGTA）。DNA表記（T）とRNA表記（U）の切り替えにも対応しています。',
      guideCard3Title: "相補鎖（Complement / 3' → 5'）",
      guideCard3Body: "並び順を変えずに対合塩基へ変換し、元の 5' → 3' 配列とそのまま向き合う 3' → 5' 鎖を表示します（例: 5'-ATGC-3' → 3'-TACG-5'）。",
      guideCard4Title: 'T ⇔ U 変換・FASTA / 改行なし文字列変換',
      guideCard4Body: 'チミン（T）とウラシル（U）を直接書き換えるDNA⇔RNA表記変換に加え、指定文字数（初期値60文字）折り返しのFASTA形式と改行なし文字列をワンクリックで相互変換できます。',

      // フッター表記
      footerPrivacyTitle: '配列データの機密保持・プライバシー保護:',
      footerPrivacyBody: '入力された塩基配列および読み込まれたファイルはお使いのブラウザのメモリ内でのみ処理され、外部サーバーへ送信・保存されることは一切ありません。次回も同じ表示言語で開くための言語設定（EN/JA）のみブラウザ内（localStorage）に保存されます。',
      footerAnalyticsTitle: 'アクセス・利用状況の統計計測について（Cookie不使用）:',
      footerAnalyticsBody: 'Web公開時、本サイトでは閲覧数および機能の利用回数（コピー等の操作回数のみ）を把握する目的で、Cookieを使用しないプライバシー配慮型アクセス解析 GoatCounter（送信先: GoatCounter / Martin Tournoij、送信情報: 閲覧URL・参照元・ブラウザ/画面サイズ種別・国レベルの地域・匿名の操作イベント名、個人の特定や追跡なし）を利用する場合があります。入力された塩基配列やファイル名が送信されることは一切ありません。',
      footerDisclaimerTitle: '研究利用におけるご注意:',
      footerDisclaimerBody: "本ツールの変換ロジックは単体テストにより厳密に検証されていますが、プライマー合成発注や実験等に使用される際は、念のため出力配列と方向（5' → 3' / 3' → 5'）の最終確認を行ってください。",

      // 動的ステータスメッセージ生成関数
      formatInputStats: (count, bases, hasMixedTU) => {
        const mixed = hasMixedTU ? '（※同一配列内に T と U の両方が含まれています）' : '';
        return `認識された配列: ${count} 本 ｜ 合計塩基長: ${bases.toLocaleString()} 塩基 ${mixed}`;
      },
      formatOutputMeta: (count, bases, outputFormat, lineWidth) => {
        let fmt = '';
        if (outputFormat === 'fasta') {
          fmt = lineWidth > 0 ? `FASTA形式（${lineWidth}文字折り返し）` : 'FASTA形式（折り返しなし1行）';
        } else {
          fmt = count > 1 ? '改行なし文字列（1配列につき1行）' : '改行なし文字列';
        }
        return `出力中: ${count} 本（計 ${bases.toLocaleString()} 塩基）｜ 形式: ${fmt}`;
      },
      formatFileLoaded: (name, bytes) => `読み込み完了: ${name}（${bytes.toLocaleString()} バイト）`,
      formatSingleSampleLoaded: () => 'サンプル配列（1本・大小文字混在 80塩基）を読み込みました',
      formatMultiSampleLoaded: () => 'サンプル配列（複数FASTA・DNAとRNAの2本）を読み込みました',
      formatFileSizeError: (mb) => `ファイルサイズが上限（20MB）を超えています（選択されたファイル: ${mb} MB）。`,
      formatBinaryFileError: (name) => `「${name}」はテキスト形式のファイルではありません。FASTAファイル（.fasta, .fa）またはメモ帳テキスト（.txt）を選択してください。`,
      formatFileReadError: (name) => `ファイル「${name}」の読み込み中にエラーが発生しました。`,
      formatTestSummaryHeader: (total, passed, failed) =>
        `【検証結果】 全 ${total} 項目中 ${passed} 項目 合格（失敗: ${failed} 件）`
    }
  };

  globalScope.AppI18n = TRANSLATIONS;
})(typeof window !== 'undefined' ? window : globalThis);
