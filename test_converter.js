/**
 * test_converter.js
 * converter.js の正確性を厳密に検証する自動単体テスト（ブラウザ・Node.js両対応）
 */

(function (globalScope) {
  'use strict';

  const Converter = (typeof module !== 'undefined' && module.exports)
    ? require('./converter.js')
    : globalScope.SequenceConverter;

  function runAllConverterTests() {
    const results = [];

    function expectEqual(testName, actual, expected) {
      const passed = actual === expected;
      results.push({
        name: testName,
        passed,
        actual,
        expected
      });
    }

    // 1. 基本DNA配列（ATGC）の4種変換（DNA出力）
    expectEqual(
      'DNA基本: 逆向き（ATGC -> CGTA）',
      Converter.toReverse('ATGC', 'DNA'),
      'CGTA'
    );
    expectEqual(
      'DNA基本: 相補鎖（ATGC -> TACG）',
      Converter.toComplement('ATGC', 'DNA'),
      'TACG'
    );
    expectEqual(
      'DNA基本: 逆相補鎖（ATGC -> GCAT）',
      Converter.toReverseComplement('ATGC', 'DNA'),
      'GCAT'
    );
    expectEqual(
      'DNA基本: T⇔U変換（ATGCTT -> AUGCUU）',
      Converter.swapTU('ATGCTT'),
      'AUGCUU'
    );

    // 2. RNA出力モードへの切り替え検証
    expectEqual(
      'RNA出力: DNA入力からの逆向き（ATGC -> CGUA）',
      Converter.toReverse('ATGC', 'RNA'),
      'CGUA'
    );
    expectEqual(
      'RNA出力: DNA入力からの相補鎖（ATGC -> UACG）',
      Converter.toComplement('ATGC', 'RNA'),
      'UACG'
    );
    expectEqual(
      'RNA出力: DNA入力からの逆相補鎖（ATGC -> GCAU）',
      Converter.toReverseComplement('ATGC', 'RNA'),
      'GCAU'
    );

    // 3. RNA配列（AUGC）入力からのDNA出力・T⇔U変換検証
    expectEqual(
      'RNA入力→DNA出力: 逆向き（AUGC -> CGTA）',
      Converter.toReverse('AUGC', 'DNA'),
      'CGTA'
    );
    expectEqual(
      'RNA入力→DNA出力: 相補鎖（AUGC -> TACG）',
      Converter.toComplement('AUGC', 'DNA'),
      'TACG'
    );
    expectEqual(
      'RNA入力→DNA出力: 逆相補鎖（AUGC -> GCAT）',
      Converter.toReverseComplement('AUGC', 'DNA'),
      'GCAT'
    );
    expectEqual(
      'RNA入力: T⇔U変換（AUGCUU -> ATGCTT）',
      Converter.swapTU('AUGCUU'),
      'ATGCTT'
    );
    expectEqual(
      'T/U混在配列: T⇔U相互変換（ATuGcU -> AUtGcT）',
      Converter.swapTU('ATuGcU'),
      'AUtGcT'
    );

    // 4. 大文字・小文字の保持とモード切替検証
    expectEqual(
      '大小文字維持: 逆相補鎖（atgcATGC -> GCATgcat）',
      Converter.toReverseComplement('atgcATGC', 'DNA'),
      'GCATgcat'
    );
    expectEqual(
      '大小文字維持: 相補鎖（aTgCu -> tAcGa）',
      Converter.toComplement('aTgCu', 'DNA'),
      'tAcGa'
    );
    expectEqual(
      '大小文字維持: T⇔U変換（tTuUaAgGcC -> uUtTaAgGcC）',
      Converter.swapTU('tTuUaAgGcC'),
      'uUtTaAgGcC'
    );
    expectEqual(
      '大文字変換モード（aTgC -> ATGC）',
      Converter.applyCaseMode('aTgC', 'upper'),
      'ATGC'
    );
    expectEqual(
      '小文字変換モード（aTgC -> atgc）',
      Converter.applyCaseMode('aTgC', 'lower'),
      'atgc'
    );

    // 5. IUPAC縮重塩基の全11種対称性・正確性検証
    const iupacInput = 'RYSWKMBDHVNrYswkmbdhvn';
    const iupacExpectedComp = 'YRSWMKVHDBNyRswmkvhdbn';
    expectEqual(
      'IUPAC縮重塩基: 全種類の相補変換と大小文字保持',
      Converter.toComplement(iupacInput, 'DNA'),
      iupacExpectedComp
    );
    expectEqual(
      'IUPAC縮重塩基: 逆相補鎖を2回適用すると元の配列に完全一致（可逆性証明）',
      Converter.toReverseComplement(
        Converter.toReverseComplement('ATGCGTRYSWKMBDHVNatgc', 'DNA'),
        'DNA'
      ),
      'ATGCGTRYSWKMBDHVNatgc'
    );

    // 6. 入力バリデーション（不正文字・空配列・IUPACモード切替）の厳密検証
    const strictRejectIupac = Converter.parseAndValidateInput('ATGCN', false);
    expectEqual(
      'バリデーション: 基本5文字モードで N を確実にエラー検出',
      strictRejectIupac.ok,
      false
    );

    const allowIupacResult = Converter.parseAndValidateInput('ATGCNryswkmbdhv', true);
    expectEqual(
      'バリデーション: IUPACモードONで縮重塩基を正常受理',
      allowIupacResult.ok,
      true
    );

    const rejectInvalidLetter = Converter.parseAndValidateInput('ATGCX', true);
    expectEqual(
      'バリデーション: IUPACモードONでも未定義文字 X を確実にエラー検出',
      rejectInvalidLetter.ok,
      false
    );

    const rejectNumber = Converter.parseAndValidateInput('1 ATGC 60', true);
    expectEqual(
      'バリデーション: 数字混入を勝手に無視せず確実にエラー検出',
      rejectNumber.ok,
      false
    );

    const rejectFullWidthSpace = Converter.parseAndValidateInput('ATGC\u3000ATGC', true);
    expectEqual(
      'バリデーション: 全角スペース混入を確実にエラー検出',
      rejectFullWidthSpace.ok,
      false
    );

    const rejectEmptyFastaRecord = Converter.parseAndValidateInput('>Seq1\n>Seq2\nATGC', false);
    expectEqual(
      'バリデーション: 空のFASTAレコードを確実にエラー検出',
      rejectEmptyFastaRecord.ok,
      false
    );

    const bomFastaRecord = Converter.parseAndValidateInput('\uFEFF>BOM_Seq\nATGC', false);
    expectEqual(
      'バリデーション: Windowsメモ帳等の先頭UTF-8 BOM付きFASTAを正常受理',
      bomFastaRecord.ok && bomFastaRecord.records[0].name === 'BOM_Seq',
      true
    );

    const rejectTrailingEmptyFasta = Converter.parseAndValidateInput('>Seq1\nATGC\n>Seq2', false);
    expectEqual(
      'バリデーション: 末尾が空のFASTAレコードを確実にエラー検出',
      rejectTrailingEmptyFasta.ok,
      false
    );

    // 追加検証: RNA入力→RNA出力・逆向きの大小維持・IUPAC非破壊性・説明文付きFASTAヘッダー
    expectEqual(
      'RNA入力→RNA出力: 逆向き（AUGC -> CGUA）',
      Converter.toReverse('AUGC', 'RNA'),
      'CGUA'
    );
    expectEqual(
      'RNA入力→RNA出力: 相補鎖（AUGC -> UACG）',
      Converter.toComplement('AUGC', 'RNA'),
      'UACG'
    );
    expectEqual(
      'RNA入力→RNA出力: 逆相補鎖（AUGC -> GCAU）',
      Converter.toReverseComplement('AUGC', 'RNA'),
      'GCAU'
    );
    expectEqual(
      '大小文字維持: 逆向き（atgcATGC -> CGTAcgta）',
      Converter.toReverse('atgcATGC', 'DNA'),
      'CGTAcgta'
    );
    expectEqual(
      'IUPAC縮重塩基: 逆向きでも記号が破壊されない（RYSWKMBDHVN -> NVHDBMKWSYR）',
      Converter.toReverse('RYSWKMBDHVN', 'DNA'),
      'NVHDBMKWSYR'
    );
    expectEqual(
      'IUPAC縮重塩基: T⇔U変換でT/U以外の縮重記号が変化しない',
      Converter.swapTU('ATRYSWKMBDHVNU'),
      'AURYSWKMBDHVNT'
    );

    const parsedDescFasta = Converter.parseAndValidateInput('>NM_001.1 Homo sapiens mRNA\nATGC', false);
    const convertedDescFasta = Converter.convertRecords(parsedDescFasta.records, {
      mode: 'reverse_complement',
      targetNucleicAcid: 'DNA',
      caseMode: 'preserve',
      outputFormat: 'fasta',
      lineWidth: 60,
      appendHeaderSuffix: true
    });
    expectEqual(
      'FASTAヘッダー: IDの後に説明文がある場合はID直後に変換名を付与',
      convertedDescFasta.combinedText,
      '>NM_001.1_reverse_complement Homo sapiens mRNA\nGCAT'
    );

    // 多言語（英語モード）バリデーションメッセージ検証
    const enInvalidResult = Converter.parseAndValidateInput('ATGCN', false, 'en');
    expectEqual(
      '英語モード検証: 未許可文字エラーが英語メッセージで返る (English error message)',
      enInvalidResult.ok === false && enInvalidResult.error.includes('Invalid character "N"'),
      true
    );

    const enEmptyResult = Converter.parseAndValidateInput('   ', false, 'en');
    expectEqual(
      '英語モード検証: 空入力エラーが英語メッセージで返る (English empty input error)',
      enEmptyResult.ok === false && enEmptyResult.error === 'No nucleotide sequence entered.',
      true
    );

    // 7. マルチFASTA一括変換と折り返し文字数（60文字等）の検証
    const multiFastaInput = '>Gene1\nATGC ATGC\nTTAA\n\n>Gene2\nauggcc';
    const parsedMulti = Converter.parseAndValidateInput(multiFastaInput, false);
    expectEqual('マルチFASTA解析: 正常パース', parsedMulti.ok, true);
    expectEqual('マルチFASTA解析: レコード数2件', parsedMulti.records.length, 2);

    const convertedFasta = Converter.convertRecords(parsedMulti.records, {
      mode: 'reverse_complement',
      targetNucleicAcid: 'DNA',
      caseMode: 'preserve',
      outputFormat: 'fasta',
      lineWidth: 4,
      appendHeaderSuffix: true
    });
    expectEqual(
      'マルチFASTA出力: ヘッダー付与と指定文字数（4文字）折り返し',
      convertedFasta.combinedText,
      '>Gene1_reverse_complement\nTTAA\nGCAT\nGCAT\n>Gene2_reverse_complement\nggcc\nat'
    );

    const convertedPlain = Converter.convertRecords(parsedMulti.records, {
      mode: 'reverse_complement',
      targetNucleicAcid: 'DNA',
      caseMode: 'upper',
      outputFormat: 'plain',
      lineWidth: 60,
      appendHeaderSuffix: false
    });
    expectEqual(
      'マルチFASTA改行なし出力: 各配列1行ずつで融合せず大文字出力',
      convertedPlain.combinedText,
      'TTAAGCATGCAT\nGGCCAT'
    );

    // 60文字折り返しの境界テスト（60文字ちょうど、61文字）
    const seq60 = 'A'.repeat(60);
    const seq61 = 'A'.repeat(60) + 'G';
    expectEqual(
      '60文字折り返し: 60文字ちょうどは改行が入らない',
      Converter.wrapSequence(seq60, 60),
      seq60
    );
    expectEqual(
      '60文字折り返し: 61文字は60文字+1文字に分割される',
      Converter.wrapSequence(seq61, 60),
      `${seq60}\nG`
    );

    const passedCount = results.filter((r) => r.passed).length;
    return {
      allPassed: passedCount === results.length,
      total: results.length,
      passedCount,
      failedCount: results.length - passedCount,
      results
    };
  }

  // Node.js から直接実行された場合はコンソールに結果を出力し、失敗時は終了コード1を返す
  if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
    const summary = runAllConverterTests();
    console.log(`=== 塩基配列変換ロジック 自動検証テスト結果: ${summary.passedCount} / ${summary.total} 合格 ===`);
    summary.results.forEach((r, idx) => {
      const mark = r.passed ? '[PASS]' : '[FAIL]';
      console.log(`${String(idx + 1).padStart(2, '0')}. ${mark} ${r.name}`);
      if (!r.passed) {
        console.error(`    期待値: ${JSON.stringify(r.expected)}`);
        console.error(`    実際値: ${JSON.stringify(r.actual)}`);
      }
    });
    if (!summary.allPassed) {
      process.exit(1);
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runAllConverterTests };
  }
  globalScope.ConverterTestSuite = { runAllConverterTests };
})(typeof window !== 'undefined' ? window : globalThis);
