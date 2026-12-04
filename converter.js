/**
 * converter.js
 * 塩基配列（DNA / RNA）変換コアロジック
 *
 * 【研究用途における設計方針】
 * 1. 画面操作（HTML/CSS）の処理を一切混ぜず、文字列変換ロジックのみを簡潔・明快に記述しています。
 * 2. 外部ライブラリを一切使用せず、標準JavaScriptのみで確実に動作します。
 * 3. 許可されていない文字が含まれる場合は推測で無視せず、必ず明確なエラーを返します。
 */

(function (globalScope) {
  'use strict';

  // =========================================================================
  // 1. 塩基対応表（大文字基準・小文字は変換時に自動で元の大小を維持します）
  // =========================================================================

  /** 基本5塩基（A, T, G, C, U）のリスト */
  const BASIC_BASES = new Set(['A', 'T', 'G', 'C', 'U']);

  /** IUPAC縮重塩基を含む全16塩基（NC-IUB国際規格準拠）のリスト */
  const IUPAC_BASES = new Set([
    'A', 'T', 'G', 'C', 'U',
    'R', 'Y', 'S', 'W', 'K', 'M',
    'B', 'D', 'H', 'V', 'N'
  ]);

  /**
   * 相補塩基の対応表（DNA出力用: Aの相補塩基を T とする）
   * - R(A/G) <-> Y(C/T), S(G/C) <-> S(G/C), W(A/T) <-> W(A/T), K(G/T) <-> M(A/C)
   * - B(not A) <-> V(not T), D(not C) <-> H(not G), N(any) <-> N(any)
   */
  const COMPLEMENT_MAP_DNA = {
    A: 'T', T: 'A', U: 'A', G: 'C', C: 'G',
    R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K',
    B: 'V', V: 'B', D: 'H', H: 'D', N: 'N'
  };

  /**
   * 相補塩基の対応表（RNA出力用: Aの相補塩基を U とする）
   */
  const COMPLEMENT_MAP_RNA = {
    A: 'U', T: 'A', U: 'A', G: 'C', C: 'G',
    R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K',
    B: 'V', V: 'B', D: 'H', H: 'D', N: 'N'
  };

  // =========================================================================
  // 2. 1文字単位の変換補助関数（元の小文字・大文字を正確に維持）
  // =========================================================================

  /**
   * 対応表を使って1文字を変換し、元の文字が小文字なら小文字で返します。
   */
  function mapBasePreservingCase(char, mapObject) {
    const upper = char.toUpperCase();
    const mappedUpper = mapObject[upper];
    if (!mappedUpper) {
      throw new Error(`未対応の塩基文字です: ${char}`);
    }
    return char === upper ? mappedUpper : mappedUpper.toLowerCase();
  }

  /**
   * 核酸タイプ（'DNA' または 'RNA'）に合わせて T と U の表記を統一します。
   */
  function normalizeNucleicAcidType(sequence, targetNucleicAcid) {
    if (targetNucleicAcid === 'RNA') {
      return sequence.replace(/T/g, 'U').replace(/t/g, 'u');
    }
    // デフォルトは DNA 表記（U -> T）
    return sequence.replace(/U/g, 'T').replace(/u/g, 't');
  }

  // =========================================================================
  // 3. 4種類の基本変換関数（最も重要なコア処理）
  // =========================================================================

  /**
   * ① 逆向き（Reverse）: 塩基配列の並び順を末尾から先頭へ反転します。
   */
  function toReverse(sequence, targetNucleicAcid = 'DNA') {
    const reversed = sequence.split('').reverse().join('');
    return normalizeNucleicAcidType(reversed, targetNucleicAcid);
  }

  /**
   * ② 相補鎖（Complement）: 並び順は変えず、対合する相補塩基へ変換します（3' -> 5' 方向）。
   */
  function toComplement(sequence, targetNucleicAcid = 'DNA') {
    const map = targetNucleicAcid === 'RNA' ? COMPLEMENT_MAP_RNA : COMPLEMENT_MAP_DNA;
    let result = '';
    for (let i = 0; i < sequence.length; i++) {
      result += mapBasePreservingCase(sequence[i], map);
    }
    return result;
  }

  /**
   * ③ 逆相補鎖（Reverse Complement）: 逆向きかつ相補塩基へ変換します（標準的な 5' -> 3' 方向）。
   */
  function toReverseComplement(sequence, targetNucleicAcid = 'DNA') {
    const map = targetNucleicAcid === 'RNA' ? COMPLEMENT_MAP_RNA : COMPLEMENT_MAP_DNA;
    let result = '';
    for (let i = sequence.length - 1; i >= 0; i--) {
      result += mapBasePreservingCase(sequence[i], map);
    }
    return result;
  }

  /**
   * ④ T ⇔ U 変換（T/U Swap）: 向きや他の塩基は変えず、T を U に、U を T に直接書き換えます。
   */
  function swapTU(sequence) {
    let result = '';
    for (let i = 0; i < sequence.length; i++) {
      const ch = sequence[i];
      if (ch === 'T') result += 'U';
      else if (ch === 't') result += 'u';
      else if (ch === 'U') result += 'T';
      else if (ch === 'u') result += 't';
      else result += ch;
    }
    return result;
  }

  /**
   * 大文字・小文字モード（'preserve' | 'upper' | 'lower'）を適用します。
   */
  function applyCaseMode(sequence, caseMode = 'preserve') {
    if (caseMode === 'upper') return sequence.toUpperCase();
    if (caseMode === 'lower') return sequence.toLowerCase();
    return sequence;
  }

  // =========================================================================
  // 4. 入力テキスト（単一配列 / マルチFASTA）の解析と厳密な文字検査
  // =========================================================================

  /**
   * 入力文字列を解析し、配列レコードのリストに分割・検証します。
   * 半角空白・タブ・改行のみを除去し、不正文字があればエラー詳細（日英対応）を返します。
   */
  function parseAndValidateInput(rawText, allowIupac = false, lang = 'ja') {
    const isEn = lang === 'en';

    if (typeof rawText !== 'string' || rawText.trim() === '') {
      return {
        ok: false,
        error: isEn ? 'No nucleotide sequence entered.' : '塩基配列が入力されていません。'
      };
    }

    const allowedSet = allowIupac ? IUPAC_BASES : BASIC_BASES;
    // Windowsのメモ帳等で付与されることがある先頭のUTF-8 BOM（\uFEFF）を安全に除去
    const cleanedText = rawText.replace(/^\uFEFF/, '');
    const lines = cleanedText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const records = [];
    let currentRecord = null;

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const lineNumber = lineIndex + 1;
      const rawLine = lines[lineIndex];
      const trimmedLeft = rawLine.replace(/^[ \t]+/, '');

      // FASTAヘッダー行（'>' で始まる行）の判定
      if (trimmedLeft.startsWith('>')) {
        if (currentRecord !== null && currentRecord.sequence.length === 0) {
          return {
            ok: false,
            error: isEn
              ? `Sequence is empty for header "${currentRecord.rawHeader}" at line ${currentRecord.headerLineNumber}.`
              : `${currentRecord.headerLineNumber}行目のヘッダー「${currentRecord.rawHeader}」に対応する塩基配列が空です。`
          };
        }
        const headerName = trimmedLeft.slice(1).trim();
        currentRecord = {
          name: headerName || `Sequence_${records.length + 1}`,
          rawHeader: trimmedLeft.trim(),
          hasOriginalHeader: true,
          headerLineNumber: lineNumber,
          sequence: ''
        };
        records.push(currentRecord);
        continue;
      }

      // 空行（半角スペース・タブのみの行）はスキップ
      if (/^[ \t]*$/.test(rawLine)) {
        continue;
      }

      // ヘッダーなしで塩基配列から始まった場合は1本目のレコードを作成
      if (currentRecord === null) {
        currentRecord = {
          name: 'Sequence_1',
          rawHeader: '>Sequence_1',
          hasOriginalHeader: false,
          headerLineNumber: lineNumber,
          sequence: ''
        };
        records.push(currentRecord);
      }

      // 半角スペースとタブのみ除去し、1文字ずつ厳密に検査する
      for (let col = 0; col < rawLine.length; col++) {
        const ch = rawLine[col];
        if (ch === ' ' || ch === '\t') continue;

        const upper = ch.toUpperCase();
        if (!allowedSet.has(upper)) {
          const codePointHex = 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
          const isInvisible = ch.trim() === '' || ch.charCodeAt(0) < 32 || (ch.charCodeAt(0) >= 127 && ch.charCodeAt(0) <= 160) || ch === '\u200B' || ch === '\uFEFF';

          if (isEn) {
            let displayCharEn = `"${ch}"`;
            if (ch === '\u3000') {
              displayCharEn = `full-width space (${codePointHex})`;
            } else if (isInvisible) {
              displayCharEn = `invisible/control character (${codePointHex})`;
            }
            const iupacHintEn = (!allowIupac && IUPAC_BASES.has(upper))
              ? ' (Enable "IUPAC Ambiguity Codes" mode to allow degenerate bases.)'
              : '';
            return {
              ok: false,
              error: `Invalid character ${displayCharEn} found at line ${lineNumber}, column ${col + 1}.${iupacHintEn}`
            };
          }

          let displayCharJa = `「${ch}」`;
          if (ch === '\u3000') {
            displayCharJa = `全角スペース（${codePointHex}）`;
          } else if (isInvisible) {
            displayCharJa = `不可視文字・特殊空白（${codePointHex}）`;
          }
          const iupacHintJa = (!allowIupac && IUPAC_BASES.has(upper))
            ? '（縮重塩基を変換する場合は「IUPAC対応モード」をONにしてください）'
            : '';
          return {
            ok: false,
            error: `${lineNumber}行目（${col + 1}文字目）に許可されていない文字 ${displayCharJa} が含まれています。${iupacHintJa}`
          };
        }
        currentRecord.sequence += ch;
      }
    }

    if (records.length === 0 || (currentRecord !== null && currentRecord.sequence.length === 0)) {
      if (isEn) {
        const targetInfoEn = currentRecord && currentRecord.hasOriginalHeader
          ? ` for header "${currentRecord.rawHeader}" at line ${currentRecord.headerLineNumber}`
          : '';
        return { ok: false, error: `Nucleotide sequence is empty${targetInfoEn}.` };
      }
      const targetInfoJa = currentRecord && currentRecord.hasOriginalHeader
        ? `${currentRecord.headerLineNumber}行目のヘッダー「${currentRecord.rawHeader}」に対応する`
        : '';
      return { ok: false, error: `${targetInfoJa}塩基配列が空です。` };
    }

    return { ok: true, records };
  }

  // =========================================================================
  // 5. 出力フォーマット整形（FASTA形式 / 改行なし文字列）
  // =========================================================================

  const MODE_SUFFIX = {
    reverse: 'reverse',
    complement: 'complement',
    reverse_complement: 'reverse_complement',
    tu_swap: 'tu_swap'
  };

  /**
   * 指定文字数ごとに改行を入れた文字列に整形します（0以下の場合は改行なし1行）。
   */
  function wrapSequence(sequence, lineWidth = 60) {
    const width = Number(lineWidth);
    if (!Number.isFinite(width) || width <= 0) {
      return sequence;
    }
    const safeWidth = Math.floor(width);
    const chunks = [];
    for (let i = 0; i < sequence.length; i += safeWidth) {
      chunks.push(sequence.slice(i, i + safeWidth));
    }
    return chunks.join('\n');
  }

  /**
   * 解析済みレコード群を一括変換し、指定フォーマットの文字列および詳細データを返します。
   */
  function convertRecords(records, options = {}) {
    const {
      mode = 'reverse_complement', // 'reverse' | 'complement' | 'reverse_complement' | 'tu_swap'
      targetNucleicAcid = 'DNA',   // 'DNA' | 'RNA'
      caseMode = 'preserve',       // 'preserve' | 'upper' | 'lower'
      outputFormat = 'fasta',      // 'fasta' | 'plain'
      lineWidth = 60,              // FASTA時の折り返し文字数（0で折り返しなし）
      appendHeaderSuffix = true    // FASTAヘッダーに変換種別を追記するか
    } = options;

    const convertedItems = records.map((rec, index) => {
      let transformed = '';
      if (mode === 'reverse') {
        transformed = toReverse(rec.sequence, targetNucleicAcid);
      } else if (mode === 'complement') {
        transformed = toComplement(rec.sequence, targetNucleicAcid);
      } else if (mode === 'reverse_complement') {
        transformed = toReverseComplement(rec.sequence, targetNucleicAcid);
      } else if (mode === 'tu_swap') {
        transformed = swapTU(rec.sequence);
      } else {
        throw new Error(`未対応の変換モードです: ${mode}`);
      }

      const finalSequence = applyCaseMode(transformed, caseMode);
      const baseName = rec.name || `Sequence_${index + 1}`;
      const suffix = appendHeaderSuffix ? `_${MODE_SUFFIX[mode]}` : '';
      // 標準FASTA規約に準拠し、IDの後に空白区切りの説明文がある場合はID直後に変換種別を付与する
      const spaceIdx = baseName.search(/\s/);
      const headerBody = (appendHeaderSuffix && spaceIdx !== -1)
        ? `${baseName.slice(0, spaceIdx)}${suffix}${baseName.slice(spaceIdx)}`
        : `${baseName}${suffix}`;
      const headerLine = `>${headerBody}`;

      const formattedText = outputFormat === 'fasta'
        ? `${headerLine}\n${wrapSequence(finalSequence, lineWidth)}`
        : finalSequence;

      return {
        index: index + 1,
        originalName: baseName,
        headerLine,
        sequence: finalSequence,
        length: finalSequence.length,
        formattedText
      };
    });

    // FASTA形式および複数配列の改行なし文字列は、各配列を改行で安全に区切る
    const combinedText = convertedItems.map((item) => item.formattedText).join('\n');

    return {
      items: convertedItems,
      combinedText
    };
  }

  // ブラウザ環境（window.SequenceConverter）およびNode.jsテスト環境の両方で利用可能にする
  const SequenceConverter = {
    BASIC_BASES,
    IUPAC_BASES,
    COMPLEMENT_MAP_DNA,
    COMPLEMENT_MAP_RNA,
    toReverse,
    toComplement,
    toReverseComplement,
    swapTU,
    applyCaseMode,
    parseAndValidateInput,
    wrapSequence,
    convertRecords
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SequenceConverter;
  }
  globalScope.SequenceConverter = SequenceConverter;
})(typeof window !== 'undefined' ? window : globalThis);
